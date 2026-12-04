// Manages local browser persistence (localStorage) for simulation audit logs
// and per-scenario human-in-the-loop review states.

const AUDIT_STORAGE_KEY = 'eda_uc06_audit_trail_v1';
const SCENARIO_STATE_KEY = 'eda_uc06_scenario_states_v1';

export function getAuditEntries() {
  try {
    const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function recordSimulationAudit(result) {
  const entry = {
    simulationId: result.simulationId,
    timestamp: result.timestamp,
    scenarioId: result.scenarioId,
    scenarioType: result.scenarioType,
    triggerComponentId: result.triggerComponentId,
    triggerComponentName: result.triggerComponentName,
    failureMode: result.failureMode,
    impactClassification: result.impactClassification.overallLevel,
    compositeScore: result.impactClassification.compositeScore,
    blastRadiusCount: result.blastRadius.totalImpactedCount,
    directCount: result.blastRadius.directImpactedCount,
    indirectCount: result.blastRadius.indirectImpactedCount,
    affectedComponentIds: result.affectedComponents.map((a) => a.component.component_id),
    affectedBusinessFunctions: result.blastRadius.impactedBusinessFunctions.map(
      (b) => b.component.component_id,
    ),
    recoveryPlanSummary: result.recoveryPlan
      .slice(0, 4)
      .map((r) => `#${r.order} ${r.componentId} (${r.priority}, RTO ${r.rtoMinutes}m)`),
    operatorAssumptions: result.operatorAssumption,
    humanDecision: 'PENDING',
    resultSnapshot: result,
  };

  const existing = getAuditEntries();
  const updated = [entry, ...existing].slice(0, 100);
  localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updated));

  upsertScenarioState(result.scenarioId, {
    status: 'REVIEW_PENDING',
    lastImpactLevel: result.impactClassification.overallLevel,
    humanDecision: 'PENDING',
    lastSimulationId: result.simulationId,
    lastUpdated: result.timestamp,
  });

  return entry;
}

export function updateAuditDecision(simulationId, decision, overrideLevel, operatorNotes) {
  const entries = getAuditEntries();
  const updated = entries.map((e) => {
    if (e.simulationId !== simulationId) return e;
    const next = {
      ...e,
      humanDecision: decision,
      overrideLevel: decision === 'OVERRIDE' ? overrideLevel : undefined,
      operatorNotes,
    };
    upsertScenarioState(e.scenarioId, {
      status: decision === 'NEEDS_FURTHER_REVIEW' ? 'REVIEW_PENDING' : 'SIMULATED',
      lastImpactLevel:
        decision === 'OVERRIDE' && overrideLevel ? overrideLevel : e.impactClassification,
      humanDecision: decision,
      overrideImpactLevel: decision === 'OVERRIDE' ? overrideLevel : undefined,
      operatorNotes,
      lastSimulationId: simulationId,
      lastUpdated: new Date().toISOString(),
    });
    return next;
  });

  localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function clearAuditHistory() {
  localStorage.removeItem(AUDIT_STORAGE_KEY);
  localStorage.removeItem(SCENARIO_STATE_KEY);
}

export function getAllScenarioStates() {
  try {
    const raw = localStorage.getItem(SCENARIO_STATE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function getScenarioState(scenarioId) {
  const all = getAllScenarioStates();
  return (
    all[scenarioId] ?? {
      scenarioId,
      status: 'NOT_STARTED',
      humanDecision: 'PENDING',
    }
  );
}

export function upsertScenarioState(scenarioId, patch) {
  const all = getAllScenarioStates();
  const prev = all[scenarioId] ?? {
    scenarioId,
    status: 'NOT_STARTED',
    humanDecision: 'PENDING',
  };
  const next = { ...prev, ...patch, scenarioId };
  all[scenarioId] = next;
  localStorage.setItem(SCENARIO_STATE_KEY, JSON.stringify(all));
  return next;
}
