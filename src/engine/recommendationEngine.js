/**
 * Compares simulated graph paths against historical incidents without copying impact levels blindly.
 */
export function evaluateHistoricalPrecedents(
  relatedIncidents,
  affectedComponents,
  impactClassification,
) {
  if (!relatedIncidents || relatedIncidents.length === 0) {
    return [];
  }

  const affectedIdSet = new Set(affectedComponents.map((a) => a.component.component_id));
  const affectedBizSet = new Set(
    affectedComponents
      .filter((a) => a.component.component_type === 'business_function')
      .map((a) => a.component.component_id),
  );

  return relatedIncidents.map((inc) => {
    const pathTokens = inc.key_dependency_path
      .split('->')
      .map((t) => t.trim())
      .filter(Boolean);

    const verifiedPresent = pathTokens.filter((id) => affectedIdSet.has(id));
    const bizOverlap = inc.impacted_business_functions.filter((b) => affectedBizSet.has(b));

    const pathMatchRatio = pathTokens.length > 0 ? verifiedPresent.length / pathTokens.length : 0;
    const sameSeverity = inc.historical_impact_level === impactClassification.overallLevel;

    let alignment = 'PARTIAL';
    let reasoning = '';

    if (pathMatchRatio >= 0.75 && (sameSeverity || bizOverlap.length > 0)) {
      alignment = 'SUPPORTS';
      reasoning = `SUPPORTS current simulation: ${verifiedPresent.length}/${pathTokens.length} nodes from historical path (${inc.key_dependency_path}) are actively impacted in this topology, and business function overlap (${bizOverlap.join(', ') || 'none'}) aligns with ${inc.historical_impact_level} historical severity.`;
    } else if (pathMatchRatio < 0.5 || (!sameSeverity && bizOverlap.length === 0)) {
      alignment = 'CONTRASTS';
      reasoning = `CONTRASTS with current simulation: historical incident hit ${inc.historical_impact_level} via [${inc.key_dependency_path}], whereas current graph traversal yields ${impactClassification.overallLevel} due to case-specific redundancy/health topology (${verifiedPresent.length}/${pathTokens.length} path nodes matched).`;
    } else {
      alignment = 'PARTIAL';
      reasoning = `PARTIAL precedent: pattern "${inc.relevant_pattern}" shares ${verifiedPresent.length}/${pathTokens.length} path nodes (${verifiedPresent.join(', ')}), though historical severity (${inc.historical_impact_level}) differs from current (${impactClassification.overallLevel}) due to case redundancy and failure mode modifiers.`;
    }

    return {
      incident: inc,
      alignment,
      reasoning,
      verifiedPathsPresent: verifiedPresent,
    };
  });
}

/**
 * Generates grounded, explainable AI-style recommendations strictly referencing real component IDs,
 * actual dependency paths, and rule heuristics. Never fabricates IDs or paths.
 */
export function generateExplainableRecommendations(params) {
  const {
    scenario,
    affectedComponents,
    blastRadius,
    impactClassification,
    spofFindings,
    recoveryPlan,
    matchedRule,
    globalRule,
    historicalComparisons,
    estimatedTotalRecoveryMinutes,
    options,
  } = params;

  const knownLimitations = [
    ...(matchedRule?.known_limitations ?? []),
    ...(globalRule?.known_limitations ?? []),
  ];

  const softEdgeCount = affectedComponents.reduce(
    (acc, a) => acc + a.edgePath.filter((e) => e.strength === 'soft').length,
    0,
  );
  let confidenceScorePct = 88;
  const confidenceNotes = [];

  if (softEdgeCount > 0) {
    const penalty = Math.min(12, softEdgeCount * 4);
    confidenceScorePct -= penalty;
    confidenceNotes.push(
      `-${penalty}% due to ${softEdgeCount} soft dependency path(s) whose runtime timeout/fallback tolerance varies in production`,
    );
  }
  if (!matchedRule) {
    confidenceScorePct -= 10;
    confidenceNotes.push('-10% because no scenario-specific rule file matched');
  }
  if (knownLimitations.length > 0) {
    confidenceScorePct -= 6;
    confidenceNotes.push(
      `-6% reflecting ${knownLimitations.length} documented rule limitations (simplified topology / static weights)`,
    );
  }
  if (historicalComparisons.some((h) => h.alignment === 'SUPPORTS')) {
    confidenceScorePct = Math.min(95, confidenceScorePct + 4);
    confidenceNotes.push('+4% corroborated by matching historical incident dependency path');
  }

  confidenceScorePct = Math.max(45, Math.min(95, confidenceScorePct));
  const confidenceLabel =
    confidenceScorePct >= 78 ? 'HIGH' : confidenceScorePct >= 60 ? 'MEDIUM' : 'LOW';

  const confidenceRationale = `Rule-based explainable confidence: ${confidenceScorePct}% (${confidenceLabel}). ${confidenceNotes.join('; ')}.`;

  const recommendations = [];

  const topRecovery = recoveryPlan[0];
  if (topRecovery) {
    const topAffected = affectedComponents.find(
      (a) => a.component.component_id === topRecovery.componentId,
    );
    const pathEvidence = topAffected
      ? [topAffected.dependencyPath.join(' -> ')]
      : [topRecovery.componentId];

    recommendations.push({
      id: 'REC-001',
      title: `Prioritize P1 Recovery of ${topRecovery.componentName} (${topRecovery.componentId})`,
      recommendation: `${topRecovery.recoveryAction}. Engage ${topRecovery.ownerTeam} immediately.`,
      reason: `${topRecovery.reason}. Recovering this node first collapses downstream disruption across ${blastRadius.impactedBusinessFunctions.length} business function(s).`,
      supportingComponentIds: [
        topRecovery.componentId,
        ...blastRadius.impactedBusinessFunctions.map((b) => b.component.component_id),
      ].filter((v, i, a) => a.indexOf(v) === i),
      dependencyPathEvidence: pathEvidence,
      businessImpact: `Target recovery SLA is ${scenario.target_recovery_sla_minutes}m; model estimated recovery path is ${estimatedTotalRecoveryMinutes}m (${estimatedTotalRecoveryMinutes <= scenario.target_recovery_sla_minutes ? 'within SLA' : 'exceeds SLA — parallel mitigation needed'}).`,
      confidenceLevel: confidenceLabel,
      confidenceScorePct,
      relevantAssumptions: [
        options?.operatorAssumption || scenario.initial_assumption,
        `Component RTO (${topRecovery.rtoMinutes}m) reflects baseline recovery capability.`,
      ],
    });
  }

  const primarySpof = spofFindings[0];
  if (primarySpof) {
    const spofAffected = affectedComponents.find(
      (a) => a.component.component_id === primarySpof.component.component_id,
    );
    const pathStr = spofAffected
      ? spofAffected.dependencyPath.join(' -> ')
      : `${primarySpof.component.component_id} <- [${primarySpof.dependentSystemIds.slice(0, 3).join(', ')}]`;

    recommendations.push({
      id: 'REC-002',
      title: `Eliminate Single Point of Failure on ${primarySpof.component.component_id}`,
      recommendation: primarySpof.suggestedImprovement,
      reason: primarySpof.whyRisky,
      supportingComponentIds: [
        primarySpof.component.component_id,
        ...primarySpof.dependentSystemIds.slice(0, 4),
      ],
      dependencyPathEvidence: [pathStr],
      businessImpact: `Protects ${primarySpof.transitiveConsumerCount} transitive dependent system(s) against single-node outage amplification.`,
      confidenceLevel: confidenceLabel,
      confidenceScorePct: Math.max(55, confidenceScorePct - 3),
      relevantAssumptions: [
        `Current metadata lists redundancy='${primarySpof.redundancyStatus}' and criticality='${primarySpof.component.business_criticality}'.`,
      ],
    });
  }

  const bizPaths = blastRadius.impactedBusinessFunctions.map((b) =>
    b.dependencyPath.join(' -> '),
  );
  const softOrVendorNodes = affectedComponents.filter((a) =>
    a.edgePath.some((e) => e.strength === 'soft' || e.dependency_type === 'vendor_dependency'),
  );

  if (blastRadius.impactedBusinessFunctions.length > 0 || softOrVendorNodes.length > 0) {
    const ruleHeuristic =
      matchedRule?.recovery_heuristics?.[1] ??
      globalRule?.recovery_heuristics?.[1] ??
      'Isolate soft dependencies via graceful degradation';

    recommendations.push({
      id: 'REC-003',
      title: `Contain Business Blast Radius via ${softOrVendorNodes.length > 0 ? 'Circuit Breakers & Fallback' : 'Traffic Shedding'}`,
      recommendation: `Apply "${ruleHeuristic}" to protect ${blastRadius.impactedBusinessFunctions.map((b) => b.component.component_name).join(', ') || scenario.business_domain}.`,
      reason:
        softOrVendorNodes.length > 0
          ? `${softOrVendorNodes.length} impacted node(s) propagate over soft/vendor links (${softOrVendorNodes.map((n) => n.component.component_id).join(', ')}) which can be isolated with fallback modes.`
          : `All ${blastRadius.impactedBusinessFunctions.length} impacted business function(s) sit on hard dependency chains requiring upstream edge traffic shaping.`,
      supportingComponentIds: [
        ...blastRadius.impactedBusinessFunctions.map((b) => b.component.component_id),
        ...softOrVendorNodes.map((n) => n.component.component_id),
      ].filter((v, i, a) => a.indexOf(v) === i),
      dependencyPathEvidence:
        bizPaths.length > 0
          ? bizPaths
          : affectedComponents.slice(1, 4).map((a) => a.dependencyPath.join(' -> ')),
      businessImpact: scenario.customer_impact_hint,
      confidenceLevel: softOrVendorNodes.length > 0 ? 'MEDIUM' : confidenceLabel,
      confidenceScorePct: Math.max(50, confidenceScorePct - 5),
      relevantAssumptions: [
        'Assumes fallback / circuit-breaker feature flags can be toggled by human operators without schema changes.',
      ],
    });
  }

  const impactedBizNames =
    blastRadius.impactedBusinessFunctions.map((b) => b.component.component_name).join(' and ') ||
    'no direct business function leaves';

  const aiSummary = `Local Explainable Rule Engine (${matchedRule?.rule_id ?? 'SIM-GLOBAL-001'}): Simulated ${String(scenario.trigger_failure_mode).toUpperCase()} on ${scenario.trigger_component_id} propagates across ${blastRadius.directImpactedCount} direct and ${blastRadius.indirectImpactedCount} indirect component(s) (max depth ${blastRadius.maxPropagationDepth}), affecting ${impactedBizNames}. Overall classification is ${impactClassification.overallLevel} (${impactClassification.compositeScore}/100). Operator review is required before taking any operational action.`;

  return {
    aiSummary,
    recommendations,
    confidenceScorePct,
    confidenceRationale,
    knownLimitations,
  };
}
