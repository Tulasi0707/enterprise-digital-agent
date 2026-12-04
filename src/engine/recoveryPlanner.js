const CRITICALITY_SCORE = {
  critical: 100,
  high: 70,
  medium: 40,
  low: 15,
};

function getRecoveryActionText(item, scenarioType, matchedRule) {
  const comp = item.component;
  if (comp.component_type === 'cloud_resource') {
    return (
      matchedRule?.recovery_heuristics?.[0] ??
      'Route traffic to secondary region and stabilize cloud control plane'
    );
  }
  if (comp.component_type === 'infrastructure') {
    return 'Recover Kubernetes cluster control plane and verify node pool capacity';
  }
  if (comp.component_type === 'database') {
    return comp.redundancy === 'none'
      ? 'Restore primary database volume, recover write path, and reconcile queued transactions'
      : 'Promote healthy database replica, restore write path, and reconcile replication lag';
  }
  if (comp.component_type === 'vendor_service') {
    return 'Activate circuit breaker fallback mode and defer non-critical vendor calls';
  }
  if (comp.component_type === 'api') {
    return 'Shed excess edge load, autoscale API gateway pods, and restore ingress routing';
  }
  if (scenarioType === 'deployment_failure' && item.impactKind === 'trigger') {
    return 'Halt progressive rollout immediately, execute verified rollback, and validate schema compatibility';
  }
  if (comp.component_type === 'business_function') {
    return 'Validate end-to-end business workflow health and drain backlogged customer operations';
  }
  return `Stabilize ${comp.component_name}, verify dependency health checks, and drain retry queues`;
}

/**
 * Generates an ordered recovery sequence using criticality, RTO, dependency path collapse,
 * and impacted business functions.
 */
export function buildRecoveryPlan(
  topology,
  affectedComponents,
  scenarioType,
  matchedRule,
  slaTargetMinutes,
) {
  const technicalNodes = affectedComponents.filter(
    (a) => a.component.component_type !== 'business_function',
  );
  const businessNodes = affectedComponents.filter(
    (a) => a.component.component_type === 'business_function',
  );

  const affectedIds = new Set(affectedComponents.map((a) => a.component.component_id));

  const scoredTechnical = technicalNodes.map((item) => {
    const comp = item.component;
    const incomingAffected = (topology.incomingById.get(comp.component_id) ?? []).filter((e) =>
      affectedIds.has(e.from_component_id),
    ).length;

    const isFoundation =
      comp.component_type === 'cloud_resource' ||
      comp.component_type === 'infrastructure' ||
      comp.component_type === 'database' ||
      item.impactKind === 'trigger';

    const impactedBizCount = affectedComponents.filter(
      (b) =>
        b.component.component_type === 'business_function' &&
        b.dependencyPath.includes(comp.component_id),
    ).length;

    const priorityScore =
      (CRITICALITY_SCORE[comp.business_criticality] ?? 40) * 1.4 +
      incomingAffected * 22 +
      impactedBizCount * 28 +
      (isFoundation ? 35 : 0) +
      (item.impactKind === 'trigger' ? 40 : 0) -
      comp.rto_minutes * 0.45;

    return {
      item,
      incomingAffected,
      impactedBizCount,
      priorityScore,
    };
  });

  scoredTechnical.sort((a, b) => b.priorityScore - a.priorityScore);

  const recoveryPlan = [];
  let order = 1;

  for (const entry of scoredTechnical) {
    const comp = entry.item.component;
    const priority =
      order <= 2 || comp.business_criticality === 'critical'
        ? 'P1'
        : comp.business_criticality === 'high'
          ? 'P2'
          : 'P3';

    const reasonParts = [
      `Criticality: ${comp.business_criticality.toUpperCase()}`,
      `RTO: ${comp.rto_minutes}m`,
    ];
    if (entry.item.impactKind === 'trigger') {
      reasonParts.push('Root trigger component');
    }
    if (entry.incomingAffected > 0) {
      reasonParts.push(`Collapses ${entry.incomingAffected} direct impacted consumer path(s)`);
    }
    if (entry.impactedBizCount > 0) {
      reasonParts.push(`Unblocks ${entry.impactedBizCount} business function(s)`);
    }

    recoveryPlan.push({
      order,
      componentId: comp.component_id,
      componentName: comp.component_name,
      componentType: comp.component_type,
      ownerTeam: comp.owner_team,
      rtoMinutes: comp.rto_minutes,
      priority,
      criticality: comp.business_criticality,
      impactedBusinessFunctionsCount: entry.impactedBizCount,
      collapsedDependentPaths: entry.incomingAffected,
      recoveryAction: getRecoveryActionText(entry.item, scenarioType, matchedRule),
      reason: reasonParts.join(' • '),
    });
    order += 1;
  }

  for (const biz of businessNodes) {
    const comp = biz.component;
    recoveryPlan.push({
      order,
      componentId: comp.component_id,
      componentName: comp.component_name,
      componentType: comp.component_type,
      ownerTeam: comp.owner_team,
      rtoMinutes: comp.rto_minutes,
      priority: comp.business_criticality === 'critical' ? 'P1' : 'P2',
      criticality: comp.business_criticality,
      impactedBusinessFunctionsCount: 1,
      collapsedDependentPaths: 0,
      recoveryAction: getRecoveryActionText(biz, scenarioType, matchedRule),
      reason: `Business validation & backlog reconciliation after upstream technical recovery (RTO: ${comp.rto_minutes}m).`,
    });
    order += 1;
  }

  const maxTechRto = technicalNodes.reduce((max, n) => Math.max(max, n.component.rto_minutes), 0);
  const triggerRto = technicalNodes.find((n) => n.impactKind === 'trigger')?.component.rto_minutes ?? 0;
  const sequentialHandoffBuffer = Math.max(0, (technicalNodes.length - 1) * 5);
  const estimatedTotalRecoveryMinutes = Math.max(triggerRto, maxTechRto) + sequentialHandoffBuffer;

  return {
    recoveryPlan,
    estimatedTotalRecoveryMinutes,
    meetsSlaTarget: estimatedTotalRecoveryMinutes <= slaTargetMinutes,
  };
}
