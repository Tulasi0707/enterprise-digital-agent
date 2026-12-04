/**
 * Computes transitive dependent consumers (nodes that directly or transitively depend on `nodeId`
 * via incoming edges `consumer -> nodeId`).
 */
function getTransitiveConsumers(topology, nodeId) {
  const visited = new Set();
  const queue = [...(topology.incomingById.get(nodeId) ?? []).map((e) => e.from_component_id)];

  while (queue.length > 0) {
    const curr = queue.shift();
    if (visited.has(curr) || curr === nodeId) continue;
    visited.add(curr);
    const parents = topology.incomingById.get(curr) ?? [];
    for (const p of parents) {
      if (!visited.has(p.from_component_id)) {
        queue.push(p.from_component_id);
      }
    }
  }

  return Array.from(visited);
}

/**
 * Identifies Single Points of Failure (SPOFs) strictly from component metadata and graph topology.
 */
export function detectSpofs(topology, components, affectedComponents = []) {
  const affectedIds = new Set(affectedComponents.map((a) => a.component.component_id));
  const findings = [];

  for (const comp of components) {
    if (comp.component_type === 'business_function') continue;

    const directConsumers = (topology.incomingById.get(comp.component_id) ?? []).map(
      (e) => e.from_component_id,
    );
    const transitiveConsumers = getTransitiveConsumers(topology, comp.component_id);

    if (transitiveConsumers.length === 0) continue;

    const isNoRedundancy = comp.redundancy === 'none';
    const isCriticalOrHigh =
      comp.business_criticality === 'critical' || comp.business_criticality === 'high';
    const isSingleFailoverBottleneck =
      comp.redundancy === 'active_passive' &&
      transitiveConsumers.length >= 3 &&
      comp.business_criticality === 'critical';

    if ((isNoRedundancy && isCriticalOrHigh) || isSingleFailoverBottleneck) {
      const dependentNames = transitiveConsumers.map(
        (id) => topology.nodesById.get(id)?.component_name ?? id,
      );

      let riskSeverity = 'MEDIUM';
      if (isNoRedundancy && comp.business_criticality === 'critical') {
        riskSeverity = 'CRITICAL';
      } else if (isNoRedundancy || transitiveConsumers.length >= 4) {
        riskSeverity = 'HIGH';
      }

      const whyRisky = isNoRedundancy
        ? `${comp.component_name} (${comp.component_id}) has redundancy='none' and ${comp.business_criticality} criticality, yet ${directConsumers.length} direct and ${transitiveConsumers.length} transitive consumers (${transitiveConsumers.join(', ')}) depend on it.`
        : `${comp.component_name} (${comp.component_id}) relies on '${comp.redundancy}' failover with ${transitiveConsumers.length} transitive dependent components, creating failover window exposure.`;

      findings.push({
        component: comp,
        dependentSystemIds: transitiveConsumers,
        dependentSystemNames: dependentNames,
        transitiveConsumerCount: transitiveConsumers.length,
        riskSeverity,
        redundancyStatus: comp.redundancy,
        whyRisky,
        suggestedImprovement: getResilienceSuggestion(comp),
        inCurrentBlastRadius: affectedIds.has(comp.component_id),
      });
    }
  }

  const order = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
  return findings.sort((a, b) => {
    if (a.inCurrentBlastRadius !== b.inCurrentBlastRadius) {
      return a.inCurrentBlastRadius ? -1 : 1;
    }
    if (order[b.riskSeverity] !== order[a.riskSeverity]) {
      return order[b.riskSeverity] - order[a.riskSeverity];
    }
    return b.transitiveConsumerCount - a.transitiveConsumerCount;
  });
}

function getResilienceSuggestion(comp) {
  switch (comp.component_type) {
    case 'database':
      return `Add active-active multi-AZ read/write replication or automated warm-standby promotion to eliminate single-node DB outage risk (current RTO: ${comp.rto_minutes}m).`;
    case 'vendor_service':
      return 'Introduce circuit breakers, asynchronous request buffering, and a secondary KYC/vendor fallback provider.';
    case 'cloud_resource':
      return 'Adopt active-active multi-region traffic routing with automated DNS/control-plane health checks.';
    case 'infrastructure':
      return 'Distribute workloads across active-active multi-cluster Kubernetes control planes.';
    default:
      return `Upgrade redundancy from '${comp.redundancy}' to 'active_active' with automated health-based traffic draining.`;
  }
}
