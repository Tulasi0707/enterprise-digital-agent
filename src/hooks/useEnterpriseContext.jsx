import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  loadAllCaseBundles,
  loadAllHistoricalIncidents,
  loadAllScenarios,
  loadAllSimulationRules,
  loadCaseBundle,
} from '../services/dataLoader.js';
import { executeSimulation } from '../services/simulationService.js';
import {
  clearAuditHistory,
  getAllScenarioStates,
  getAuditEntries,
  recordSimulationAudit,
  updateAuditDecision,
  upsertScenarioState,
} from '../services/auditService.js';
import { getCurrentSession, logPlatformActivity } from '../services/authService.js';

const EnterpriseContext = createContext(null);

export const EnterpriseProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [scenarios, setScenarios] = useState([]);
  const [allCaseBundles, setAllCaseBundles] = useState([]);
  const [historicalIncidents, setHistoricalIncidents] = useState([]);
  const [simulationRules, setSimulationRules] = useState([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState('CASE-001');
  const [activeBundle, setActiveBundle] = useState(null);
  const [activeSimulation, setActiveSimulation] = useState(null);
  const [auditEntries, setAuditEntries] = useState(() => getAuditEntries());
  const [scenarioStates, setScenarioStates] = useState(() => getAllScenarioStates());

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        setLoading(true);
        const [loadedScenarios, loadedBundles, loadedIncidents, loadedRules] = await Promise.all([
          loadAllScenarios(),
          loadAllCaseBundles(),
          loadAllHistoricalIncidents(),
          loadAllSimulationRules(),
        ]);
        if (!mounted) return;
        setScenarios(loadedScenarios);
        setAllCaseBundles(loadedBundles);
        setHistoricalIncidents(loadedIncidents);
        setSimulationRules(loadedRules);

        const defaultBundle =
          loadedBundles.find((b) => b.scenario.scenario_id === 'CASE-001') ?? loadedBundles[0];
        if (defaultBundle) {
          setSelectedScenarioId(defaultBundle.scenario.scenario_id);
          setActiveBundle(defaultBundle);
        }
        setError(null);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Failed to load synthetic enterprise dataset.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const selectScenario = useCallback(async (scenarioId) => {
    setSelectedScenarioId(scenarioId);
    const bundle = await loadCaseBundle(scenarioId);
    setActiveBundle(bundle);
    setActiveSimulation((prev) => (prev && prev.scenarioId === scenarioId ? prev : null));
    return bundle;
  }, []);

  const runScenarioSimulation = useCallback(
    async (params = {}) => {
      const targetId = params.scenarioId ?? selectedScenarioId;
      const bundle = params.bundleOverride ?? (await loadCaseBundle(targetId));
      setSelectedScenarioId(targetId);
      setActiveBundle(bundle);

      upsertScenarioState(targetId, { status: 'IN_PROGRESS' });
      const result = executeSimulation(
        bundle,
        params.triggerComponentId,
        params.failureMode,
        params.options,
      );

      setActiveSimulation(result);
      recordSimulationAudit(result);
      setAuditEntries(getAuditEntries());
      setScenarioStates(getAllScenarioStates());

      const session = getCurrentSession();
      logPlatformActivity(
        'SIMULATION_EXECUTED',
        session?.user?.email ?? 'operator@wellsfargo-demo.com',
        session?.user?.role ?? 'OPERATOR',
        `Simulated ${result.failureMode.toUpperCase()} on ${result.triggerComponentId} (${result.scenarioId}) -> ${result.impactClassification.overallLevel}`,
      );

      return result;
    },
    [selectedScenarioId],
  );

  const resetActiveSimulation = useCallback(() => {
    setActiveSimulation(null);
  }, []);

  const submitHumanDecision = useCallback((simulationId, decision, overrideLevel, notes) => {
    const nextEntries = updateAuditDecision(simulationId, decision, overrideLevel, notes);
    setAuditEntries(nextEntries);
    setScenarioStates(getAllScenarioStates());

    const session = getCurrentSession();
    logPlatformActivity(
      'HUMAN_DECISION_RECORDED',
      session?.user?.email ?? 'operator@wellsfargo-demo.com',
      session?.user?.role ?? 'OPERATOR',
      `Marked ${simulationId} as ${decision}${overrideLevel ? ` (${overrideLevel})` : ''}`,
    );
  }, []);

  const clearAllAudit = useCallback(() => {
    clearAuditHistory();
    setAuditEntries([]);
    setScenarioStates({});
    setActiveSimulation(null);
  }, []);

  const loadAuditSnapshot = useCallback(async (entry) => {
    const bundle = await loadCaseBundle(entry.scenarioId);
    setSelectedScenarioId(entry.scenarioId);
    setActiveBundle(bundle);
    setActiveSimulation(entry.resultSnapshot);
  }, []);

  return (
    <EnterpriseContext.Provider
      value={{
        loading,
        error,
        scenarios,
        allCaseBundles,
        historicalIncidents,
        simulationRules,
        selectedScenarioId,
        activeBundle,
        activeSimulation,
        auditEntries,
        scenarioStates,
        selectScenario,
        runScenarioSimulation,
        resetActiveSimulation,
        submitHumanDecision,
        clearAllAudit,
        loadAuditSnapshot,
      }}
    >
      {children}
    </EnterpriseContext.Provider>
  );
};

export function useEnterprise() {
  const ctx = useContext(EnterpriseContext);
  if (!ctx) {
    throw new Error('useEnterprise must be used inside EnterpriseProvider');
  }
  return ctx;
}
