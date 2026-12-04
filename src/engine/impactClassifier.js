/**
 * Classifies overall simulation severity using SIM-GLOBAL-001 transparent heuristic weights:
 *   - direct impact weight: 0.55
 *   - indirect impact weight: 0.30
 *   - business criticality weight: 0.15
 */
export function classifyImpact(affectedComponents, blastRadius, scenarioType) {
  const directNodes = affectedComponents.filter(
    (a) => a.impactKind === 'direct' || a.impactKind === 'trigger',
  );
  const indirectNodes = affectedComponents.filter((a) => a.impactKind === 'indirect');

  const avgDirect =
    directNodes.length > 0
      ? directNodes.reduce((acc, n) => acc + n.impactScore, 0) / directNodes.length
      : 0;

  const avgIndirect =
    indirectNodes.length > 0
      ? Math.min(
          100,
          (indirectNodes.reduce((acc, n) => acc + n.impactScore, 0) / indirectNodes.length) *
            (0.75 + Math.min(0.35, indirectNodes.length * 0.07)),
        )
      : 0;

  const criticalRatio =
    blastRadius.totalComponentsInModel > 0
      ? (blastRadius.criticalComponentsAffected.length /
          Math.max(1, blastRadius.totalImpactedCount)) *
        100
      : 0;
  const bizFuncBoost = Math.min(35, blastRadius.impactedBusinessFunctions.length * 18);
  const criticalityScore = Math.min(100, criticalRatio * 0.65 + bizFuncBoost);

  const directScoreComponent = Number((avgDirect * 0.55).toFixed(1));
  const indirectScoreComponent = Number((avgIndirect * 0.3).toFixed(1));
  const criticalityScoreComponent = Number((criticalityScore * 0.15).toFixed(1));

  let compositeScore = Math.round(
    directScoreComponent + indirectScoreComponent + criticalityScoreComponent,
  );

  if (
    (scenarioType === 'cloud_region_disruption' || scenarioType === 'database_failure') &&
    blastRadius.impactedBusinessFunctions.length >= 2 &&
    compositeScore < 75
  ) {
    compositeScore = Math.min(100, compositeScore + 6);
  }

  let overallLevel = 'LOW';
  if (compositeScore >= 72 || (blastRadius.criticalComponentsAffected.length >= 3 && avgDirect >= 80)) {
    overallLevel = 'CRITICAL';
  } else if (compositeScore >= 52) {
    overallLevel = 'HIGH';
  } else if (compositeScore >= 32) {
    overallLevel = 'MEDIUM';
  }

  const contributingFactors = [
    `Direct & trigger impact average: ${Math.round(avgDirect)}/100 (55% weight -> ${directScoreComponent} pts)`,
    `Indirect transitive cascade (${indirectNodes.length} nodes): ${Math.round(avgIndirect)}/100 (30% weight -> ${indirectScoreComponent} pts)`,
    `Business criticality & functions (${blastRadius.impactedBusinessFunctions.length} functions, ${blastRadius.criticalComponentsAffected.length} critical systems): ${Math.round(criticalityScore)}/100 (15% weight -> ${criticalityScoreComponent} pts)`,
  ];

  const explanation = `Classified as ${overallLevel} (Composite Score: ${compositeScore}/100) using SIM-GLOBAL-001 weights (0.55 direct, 0.30 indirect, 0.15 business criticality). Blast radius affects ${blastRadius.totalImpactedCount} of ${blastRadius.totalComponentsInModel} components across ${blastRadius.impactedBusinessFunctions.length} business function(s) at max depth ${blastRadius.maxPropagationDepth}.`;

  return {
    overallLevel,
    compositeScore,
    directScoreComponent,
    indirectScoreComponent,
    criticalityScoreComponent,
    explanation,
    contributingFactors,
  };
}
