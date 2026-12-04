/**
 * Builds an explicit directed graph topology from components and dependencies.
 * Preserves exact schema semantics:
 *   from_component_id -> to_component_id
 * where `from_component_id` is the consumer/caller and `to_component_id` is the dependency/provider.
 */
export function buildGraphTopology(components, dependencies) {
  const nodesById = new Map();
  const outgoingById = new Map();
  const incomingById = new Map();
  const schemaWarnings = [];

  for (const comp of components) {
    nodesById.set(comp.component_id, comp);
    outgoingById.set(comp.component_id, []);
    incomingById.set(comp.component_id, []);
  }

  for (const dep of dependencies) {
    if (!nodesById.has(dep.from_component_id)) {
      schemaWarnings.push(
        `Missing source component ${dep.from_component_id} for edge to ${dep.to_component_id}`,
      );
      continue;
    }
    if (!nodesById.has(dep.to_component_id)) {
      schemaWarnings.push(
        `Missing target component ${dep.to_component_id} for edge from ${dep.from_component_id}`,
      );
      continue;
    }
    outgoingById.get(dep.from_component_id).push(dep);
    incomingById.get(dep.to_component_id).push(dep);
  }

  return {
    nodesById,
    outgoingById,
    incomingById,
    edges: dependencies,
    schemaWarnings,
  };
}

/**
 * Deterministic layered positions for React Flow visualization.
 * Arranges tiers cleanly from Business Functions (top) down to Cloud Region (bottom).
 */
export function computeTopologicalPositions(components) {
  const preset = {
    'BUS-ONBOARDING': { x: 80, y: 30 },
    'BUS-PAYMENTS': { x: 650, y: 30 },
    'APP-CHANNEL-WEB': { x: 80, y: 200 },
    'APP-API-GW': { x: 350, y: 200 },
    'APP-PAYMENTS-SVC': { x: 540, y: 380 },
    'APP-RISK-SVC': { x: 160, y: 380 },
    'DB-CUSTOMER-CORE': { x: 250, y: 570 },
    'VEN-KYC-GLOBAL': { x: 560, y: 570 },
    'INF-K8S-CLUSTER-A': { x: 860, y: 570 },
    'CLOUD-REGION-PRIMARY': { x: 860, y: 740 },
  };

  const positions = {};
  const tierOrder = {
    business_function: 0,
    application: 1,
    api: 1,
    database: 3,
    vendor_service: 3,
    infrastructure: 3,
    cloud_resource: 4,
  };

  let fallbackCol = 0;
  for (const comp of components) {
    if (preset[comp.component_id]) {
      positions[comp.component_id] = preset[comp.component_id];
    } else {
      const row = tierOrder[comp.component_type] ?? 2;
      positions[comp.component_id] = {
        x: 120 + fallbackCol * 280,
        y: 60 + row * 170,
      };
      fallbackCol += 1;
    }
  }

  return positions;
}
