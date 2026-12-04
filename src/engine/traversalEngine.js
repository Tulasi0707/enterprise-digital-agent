// Local BFS graph traversal engine for failure propagation simulation.

const FAILURE_BASE_SEVERITY = {
  down: 100,
  failed: 100,
  timeout: 84,
  data_stale: 76,
  degraded: 68,
  latency_spike: 62,
};

const CRITICALITY_BONUS = {
  critical: 12,
  high: 6,
  medium: 0,
  low: -8,
};

function scoreToImpactLevel(score) {
  if (score >= 76) return 'CRITICAL';
  if (score >= 52) return 'HIGH';
  if (score >= 28) return 'MEDIUM';
  return 'LOW';
}

function getEffectiveRedundancy(comp, options) {
  if (options?.redundancyOverride?.[comp.component_id]) {
    return options.redundancyOverride[comp.component_id];
  }
  if (
    options?.enableCrossRegionFailover &&
    (comp.component_type === 'cloud_resource' || comp.component_type === 'infrastructure')
  ) {
    return 'active_active';
  }
  return comp.redundancy;
}

function scoreToSimulatedStatus(score, failureMode, isTrigger) {
  if (isTrigger) {
    if (failureMode === 'down' || failureMode === 'failed') return 'DOWN';
    if (failureMode === 'latency_spike') return 'LATENCY_ELEVATED';
    return 'DEGRADED';
  }
  if (score >= 82) return 'FAILED';
  if (score >= 52) return 'DEGRADED';
  return 'LATENCY_ELEVATED';
}

/**
 * Traverses the dependency graph using BFS starting from `triggerComponentId`.
 *
 * Semantic rules per How_To_Use_Data.md:
 * - Edges are stored as `from_component_id -> to_component_id` (caller -> dependency).
 * - Primary propagation (Provider -> Consumer): when node `to` fails, incoming edges
 *   (`from -> to`) carry impact upward to dependent consumers `from`.
 * - Conditional downstream cascade (Caller -> Target): for `deployment_failure` or `data_stale`,
 *   faulty data or toxic traffic can also propagate along outgoing `data_flow` / `runtime_call` edges.
 */
export function runGraphTraversal(
  topology,
  triggerComponentId,
  failureMode,
  scenarioType,
  options = {},
) {
  const triggerNode = topology.nodesById.get(triggerComponentId);
  if (!triggerNode) {
    return { affectedComponents: [], propagationHops: [] };
  }

  const effectiveTriggerRedundancy = getEffectiveRedundancy(triggerNode, options);
  let triggerScore = FAILURE_BASE_SEVERITY[failureMode] ?? 80;

  const triggerMitigations = [];
  if (effectiveTriggerRedundancy === 'active_active') {
    triggerScore = Math.max(40, triggerScore - 16);
    triggerMitigations.push(
      `${triggerNode.component_id} has active_active redundancy, reducing immediate failure severity by 16 pts`,
    );
  } else if (effectiveTriggerRedundancy === 'active_passive') {
    triggerScore = Math.max(48, triggerScore - 6);
    triggerMitigations.push(
      `${triggerNode.component_id} has active_passive redundancy (failover delay window applies, -6 pts)`,
    );
  } else {
    triggerMitigations.push(`${triggerNode.component_id} has NO redundancy (none), full impact applies`);
  }

  if (triggerNode.health.baseline_status === 'degraded') {
    triggerScore = Math.min(100, triggerScore + 8);
    triggerMitigations.push(
      `Baseline service_health is already 'degraded' (error rate ${triggerNode.health.error_rate_pct}%), amplifying trigger impact (+8 pts)`,
    );
  }

  if (
    options?.enableReadOnlyFallback &&
    (triggerNode.component_type === 'database' || scenarioType === 'database_failure')
  ) {
    triggerScore = Math.max(35, triggerScore - 18);
    triggerMitigations.push('What-If Read-Only Fallback enabled: read paths preserved (-18 pts)');
  }

  if (
    options?.enableCircuitBreakers &&
    (triggerNode.component_type === 'vendor_service' || scenarioType === 'vendor_outage')
  ) {
    triggerScore = Math.max(35, triggerScore - 15);
    triggerMitigations.push('What-If Circuit Breaker & Manual Fallback active (-15 pts)');
  }

  const visitedBestScore = new Map();
  const affectedMap = new Map();
  const propagationHops = [];

  const queue = [
    {
      nodeId: triggerComponentId,
      depth: 0,
      score: triggerScore,
      path: [triggerComponentId],
      edgePath: [],
      direction: 'trigger',
      mitigationNotes: triggerMitigations,
      reason: `Trigger component under simulated ${String(failureMode).toUpperCase()} failure mode.`,
    },
  ];

  visitedBestScore.set(triggerComponentId, triggerScore);

  let hopCounter = 0;

  while (queue.length > 0) {
    const current = queue.shift();
    const currentNode = topology.nodesById.get(current.nodeId);

    affectedMap.set(current.nodeId, {
      component: currentNode,
      impactKind: current.depth === 0 ? 'trigger' : current.depth === 1 ? 'direct' : 'indirect',
      depth: current.depth,
      impactLevel: scoreToImpactLevel(
        current.score + (CRITICALITY_BONUS[currentNode.business_criticality] ?? 0) * 0.4,
      ),
      impactScore: Math.round(current.score),
      simulatedStatus: scoreToSimulatedStatus(current.score, failureMode, current.depth === 0),
      propagationDirection: current.direction,
      dependencyPath: current.path,
      edgePath: current.edgePath,
      mitigationNotes: current.mitigationNotes,
      reason: current.reason,
    });

    // 1. Primary propagation: incoming edges (consumer -> currentNode)
    const dependentEdges = topology.incomingById.get(current.nodeId) ?? [];
    for (const edge of dependentEdges) {
      const consumerId = edge.from_component_id;
      if (current.path.includes(consumerId)) continue;

      const consumerNode = topology.nodesById.get(consumerId);
      if (!consumerNode) continue;

      const { nextScore, mitigation, rationale } = computeEdgePropagation(
        current.score,
        currentNode,
        consumerNode,
        edge,
        'consumer_impact',
        scenarioType,
        failureMode,
        options,
      );

      if (nextScore < 20) continue;

      const prevBest = visitedBestScore.get(consumerId) ?? -1;
      if (nextScore > prevBest) {
        visitedBestScore.set(consumerId, nextScore);
        hopCounter += 1;
        propagationHops.push({
          stepIndex: hopCounter,
          sourceNodeId: current.nodeId,
          targetNodeId: consumerId,
          edge,
          direction: 'consumer_impact',
          propagatedScore: Math.round(nextScore),
          rationale,
          mitigationApplied: mitigation,
        });

        queue.push({
          nodeId: consumerId,
          depth: current.depth + 1,
          score: nextScore,
          path: [...current.path, consumerId],
          edgePath: [...current.edgePath, edge],
          direction: 'consumer_impact',
          mitigationNotes: mitigation
            ? [...current.mitigationNotes, mitigation]
            : current.mitigationNotes,
          reason: rationale,
        });
      }
    }

    // 2. Conditional downstream cascade (currentNode -> downstreamTarget)
    const shouldCascadeDownstream =
      current.depth === 0 &&
      (scenarioType === 'deployment_failure' || failureMode === 'data_stale');

    if (shouldCascadeDownstream) {
      const targetEdges = topology.outgoingById.get(current.nodeId) ?? [];
      for (const edge of targetEdges) {
        if (edge.dependency_type === 'infrastructure' || edge.dependency_type === 'vendor_dependency') {
          continue;
        }
        const targetId = edge.to_component_id;
        if (current.path.includes(targetId)) continue;

        const targetNode = topology.nodesById.get(targetId);
        if (!targetNode) continue;

        const { nextScore, mitigation, rationale } = computeEdgePropagation(
          current.score,
          currentNode,
          targetNode,
          edge,
          'downstream_cascade',
          scenarioType,
          failureMode,
          options,
        );

        if (nextScore < 22) continue;

        const prevBest = visitedBestScore.get(targetId) ?? -1;
        if (nextScore > prevBest) {
          visitedBestScore.set(targetId, nextScore);
          hopCounter += 1;
          propagationHops.push({
            stepIndex: hopCounter,
            sourceNodeId: current.nodeId,
            targetNodeId: targetId,
            edge,
            direction: 'downstream_cascade',
            propagatedScore: Math.round(nextScore),
            rationale,
            mitigationApplied: mitigation,
          });

          queue.push({
            nodeId: targetId,
            depth: current.depth + 1,
            score: nextScore,
            path: [...current.path, targetId],
            edgePath: [...current.edgePath, edge],
            direction: 'downstream_cascade',
            mitigationNotes: mitigation
              ? [...current.mitigationNotes, mitigation]
              : current.mitigationNotes,
            reason: rationale,
          });
        }
      }
    }
  }

  const affectedComponents = Array.from(affectedMap.values()).sort((a, b) => {
    if (a.depth !== b.depth) return a.depth - b.depth;
    return b.impactScore - a.impactScore;
  });

  return { affectedComponents, propagationHops };
}

function computeEdgePropagation(
  sourceScore,
  sourceNode,
  affectedNode,
  edge,
  direction,
  scenarioType,
  failureMode,
  options,
) {
  let factor = edge.strength === 'hard' ? 0.88 : 0.56;

  if (edge.slo_sensitivity === 'high') {
    factor += 0.06;
  } else if (edge.slo_sensitivity === 'low') {
    factor -= 0.1;
  }

  if (scenarioType === 'cloud_region_disruption' && edge.dependency_type === 'infrastructure') {
    factor = Math.min(0.96, factor + 0.08);
  }
  if (scenarioType === 'database_failure' && edge.dependency_type === 'data_flow') {
    factor = edge.strength === 'hard' ? 0.94 : 0.62;
  }
  if (direction === 'downstream_cascade') {
    factor = edge.dependency_type === 'data_flow' ? 0.72 : 0.45;
  }

  let nextScore = sourceScore * factor;
  const mitigations = [];

  const effRedundancy = getEffectiveRedundancy(affectedNode, options);
  if (effRedundancy === 'active_active') {
    nextScore -= 14;
    mitigations.push(`${affectedNode.component_id} active_active redundancy mitigates impact (-14 pts)`);
  } else if (effRedundancy === 'active_passive') {
    nextScore -= 5;
    mitigations.push(`${affectedNode.component_id} active_passive failover absorbs partial shock (-5 pts)`);
  }

  if (
    options?.enableCircuitBreakers &&
    (edge.strength === 'soft' || edge.dependency_type === 'vendor_dependency')
  ) {
    nextScore -= 22;
    mitigations.push(`Circuit breaker isolates ${edge.strength} ${edge.dependency_type} edge (-22 pts)`);
  }

  if (options?.enableReadOnlyFallback && edge.dependency_type === 'data_flow' && failureMode !== 'down') {
    nextScore -= 15;
    mitigations.push(`Read-only cache fallback preserves partial reads on ${edge.to_component_id} (-15 pts)`);
  }

  if (affectedNode.health.baseline_status === 'degraded') {
    nextScore += 8;
    mitigations.push(`${affectedNode.component_id} baseline health is already 'degraded' (+8 pts)`);
  }

  if (affectedNode.component_type === 'business_function' && edge.strength === 'hard') {
    nextScore += 4;
  }

  nextScore = Math.max(0, Math.min(100, nextScore));

  const dirText =
    direction === 'consumer_impact'
      ? `${affectedNode.component_id} depends on ${sourceNode.component_id} via ${edge.strength} ${edge.dependency_type} (${edge.from_component_id} -> ${edge.to_component_id})`
      : `${sourceNode.component_id} propagates ${failureMode} state downstream to ${affectedNode.component_id} via ${edge.dependency_type}`;

  const rationale = `${dirText} with ${edge.slo_sensitivity} SLO sensitivity.`;

  return {
    nextScore,
    mitigation: mitigations.length > 0 ? mitigations.join('; ') : null,
    rationale,
  };
}
