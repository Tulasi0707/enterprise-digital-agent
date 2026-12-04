/**
 * Computes blast radius metrics strictly from traversed graph evidence.
 */
export function calculateBlastRadius(allComponents, affectedComponents) {
  const nonTriggerAffected = affectedComponents.filter((a) => a.impactKind !== 'trigger');
  const directImpacted = affectedComponents.filter((a) => a.impactKind === 'direct');
  const indirectImpacted = affectedComponents.filter((a) => a.impactKind === 'indirect');

  const impactedBusinessFunctions = affectedComponents.filter(
    (a) => a.component.component_type === 'business_function',
  );

  const criticalComponentsAffected = affectedComponents.filter(
    (a) => a.component.business_criticality === 'critical',
  );

  const teamSet = new Set();
  let maxDepth = 0;

  for (const item of affectedComponents) {
    teamSet.add(item.component.owner_team);
    if (item.depth > maxDepth) {
      maxDepth = item.depth;
    }
  }

  const totalModels = allComponents.length;
  const totalImpacted = affectedComponents.length;

  return {
    totalComponentsInModel: totalModels,
    totalImpactedCount: totalImpacted,
    directImpactedCount: directImpacted.length,
    indirectImpactedCount: indirectImpacted.length,
    impactedBusinessFunctions,
    criticalComponentsAffected,
    impactedTeams: Array.from(teamSet),
    maxPropagationDepth: maxDepth,
    blastRadiusPercentage:
      totalModels > 0 ? Math.round(((nonTriggerAffected.length + 1) / totalModels) * 100) : 0,
  };
}
