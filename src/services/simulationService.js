import { buildGraphTopology } from '../engine/graphBuilder.js';
import { runGraphTraversal } from '../engine/traversalEngine.js';
import { calculateBlastRadius } from '../engine/blastRadius.js';
import { classifyImpact } from '../engine/impactClassifier.js';
import { detectSpofs } from '../engine/spofDetector.js';
import { buildRecoveryPlan } from '../engine/recoveryPlanner.js';
import {
  evaluateHistoricalPrecedents,
  generateExplainableRecommendations,
} from '../engine/recommendationEngine.js';

/**
 * Orchestrates a complete local failure simulation for a given scenario bundle.
 */
export function executeSimulation(
  bundle,
  overrideTriggerComponentId,
  overrideFailureMode,
  options = {},
) {
  const scenario = bundle.scenario;
  const triggerComponentId = overrideTriggerComponentId ?? scenario.trigger_component_id;
  const failureMode = overrideFailureMode ?? scenario.trigger_failure_mode;
  const operatorAssumption = options.operatorAssumption ?? scenario.initial_assumption;

  const topology = buildGraphTopology(bundle.components, bundle.dependencies);
  const triggerComponent = topology.nodesById.get(triggerComponentId) ?? bundle.components[0];

  const { affectedComponents, propagationHops } = runGraphTraversal(
    topology,
    triggerComponent.component_id,
    failureMode,
    scenario.scenario_type,
    options,
  );

  const blastRadius = calculateBlastRadius(bundle.components, affectedComponents);

  const impactClassification = classifyImpact(
    affectedComponents,
    blastRadius,
    scenario.scenario_type,
  );

  const spofFindings = detectSpofs(topology, bundle.components, affectedComponents);

  const { recoveryPlan, estimatedTotalRecoveryMinutes, meetsSlaTarget } = buildRecoveryPlan(
    topology,
    affectedComponents,
    scenario.scenario_type,
    bundle.matchedRule,
    scenario.target_recovery_sla_minutes,
  );

  const historicalComparisons = evaluateHistoricalPrecedents(
    bundle.relatedIncidents,
    affectedComponents,
    impactClassification,
  );

  const {
    aiSummary,
    recommendations,
    confidenceScorePct,
    confidenceRationale,
    knownLimitations,
  } = generateExplainableRecommendations({
    scenario: {
      ...scenario,
      trigger_component_id: triggerComponent.component_id,
      trigger_failure_mode: failureMode,
    },
    affectedComponents,
    blastRadius,
    impactClassification,
    spofFindings,
    recoveryPlan,
    matchedRule: bundle.matchedRule,
    globalRule: bundle.globalRule,
    historicalComparisons,
    estimatedTotalRecoveryMinutes,
    options,
  });

  const appliedRuleIds = [bundle.matchedRule?.rule_id, bundle.globalRule?.rule_id].filter(Boolean);
  const simulationId = `SIM-${scenario.scenario_id}-${Date.now().toString(36).toUpperCase()}`;

  return {
    simulationId,
    timestamp: new Date().toISOString(),
    scenarioId: scenario.scenario_id,
    scenarioType: scenario.scenario_type,
    businessDomain: scenario.business_domain,
    triggerComponentId: triggerComponent.component_id,
    triggerComponentName: triggerComponent.component_name,
    failureMode,
    operatorAssumption,
    strategyLabel: options.strategyLabel ?? 'Baseline Topology',
    affectedComponents,
    propagationHops,
    blastRadius,
    impactClassification,
    spofFindings,
    recoveryPlan,
    estimatedTotalRecoveryMinutes,
    slaTargetMinutes: scenario.target_recovery_sla_minutes,
    meetsSlaTarget,
    aiSummary,
    recommendations,
    historicalComparisons,
    appliedRuleIds,
    knownLimitations,
    confidenceScorePct,
    confidenceRationale,
  };
}
