import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import { EnterpriseGraphCanvas } from '../components/graph/EnterpriseGraphCanvas.jsx';
import { DecisionBadge, ImpactBadge, PriorityBadge } from '../components/common/Badges.jsx';
import {
  formatComponentType,
  formatFailureMode,
  formatRedundancy,
  formatScenarioType,
} from '../utils/formatters.js';

const WORKFLOW_STEPS = [
  '1. Collect Data',
  '2. Build Graph',
  '3. Display Graph',
  '4. Select Component',
  '5. Simulate Failure',
  '6. Graph Traversal',
  '7. Blast Radius',
  '8. Affected Systems',
  '9. Classification',
  '10. SPOFs & Risks',
  '11. Recovery Plan',
  '12. AI Assessment',
  '13. Recommendations',
  '14. Results & Audit',
];

const FAILURE_MODES = ['down', 'failed', 'degraded', 'latency_spike', 'timeout', 'data_stale'];

export const SimulationWalkthrough = () => {
  const {
    scenarios,
    selectedScenarioId,
    selectScenario,
    activeBundle,
    activeSimulation,
    runScenarioSimulation,
    resetActiveSimulation,
    submitHumanDecision,
    scenarioStates,
  } = useEnterprise();

  const [triggerId, setTriggerId] = useState('');
  const [failureMode, setFailureMode] = useState('down');
  const [assumption, setAssumption] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [viewMode, setViewMode] = useState('after');
  const [playbackHop, setPlaybackHop] = useState(undefined);
  const [isPlaying, setIsPlaying] = useState(false);

  const [overrideLevel, setOverrideLevel] = useState('HIGH');
  const [operatorNotes, setOperatorNotes] = useState('');
  const [reviewSavedBanner, setReviewSavedBanner] = useState(null);

  useEffect(() => {
    if (activeBundle) {
      setTriggerId(
        activeSimulation?.scenarioId === activeBundle.scenario.scenario_id
          ? activeSimulation.triggerComponentId
          : activeBundle.scenario.trigger_component_id,
      );
      setFailureMode(
        activeSimulation?.scenarioId === activeBundle.scenario.scenario_id
          ? activeSimulation.failureMode
          : activeBundle.scenario.trigger_failure_mode,
      );
      setAssumption(activeBundle.scenario.initial_assumption);
      setPlaybackHop(undefined);
      setIsPlaying(false);
    }
  }, [activeBundle, activeSimulation]);

  useEffect(() => {
    if (!isPlaying || !activeSimulation) return;
    const maxDepth = activeSimulation.blastRadius.maxPropagationDepth;
    if ((playbackHop ?? 0) >= maxDepth) {
      setIsPlaying(false);
      setPlaybackHop(undefined);
      return;
    }
    const timer = setTimeout(() => {
      setPlaybackHop((prev) => (prev === undefined ? 0 : prev + 1));
    }, 850);
    return () => clearTimeout(timer);
  }, [isPlaying, playbackHop, activeSimulation]);

  const currentStepIndex = useMemo(() => {
    if (!activeBundle) return 0;
    if (!activeSimulation || activeSimulation.scenarioId !== selectedScenarioId) {
      return triggerId ? 4 : 3;
    }
    if (isPlaying && playbackHop !== undefined) {
      return Math.min(13, 5 + playbackHop);
    }
    return 14;
  }, [activeBundle, activeSimulation, selectedScenarioId, triggerId, isPlaying, playbackHop]);

  const components = activeBundle?.components ?? [];
  const dependencies = activeBundle?.dependencies ?? [];
  const activeSimForCase =
    activeSimulation && activeSimulation.scenarioId === selectedScenarioId
      ? activeSimulation
      : null;

  const scenarioMeta = scenarioStates[selectedScenarioId];

  const handleConfirmSimulate = async () => {
    setShowConfirmModal(false);
    setViewMode('after');
    setReviewSavedBanner(null);
    const res = await runScenarioSimulation({
      scenarioId: selectedScenarioId,
      triggerComponentId: triggerId,
      failureMode,
      options: { operatorAssumption: assumption },
    });
    if (res.blastRadius.maxPropagationDepth > 0) {
      setPlaybackHop(0);
      setIsPlaying(true);
    }
  };

  const handleDecision = (decision) => {
    if (!activeSimForCase) return;
    submitHumanDecision(
      activeSimForCase.simulationId,
      decision,
      decision === 'OVERRIDE' ? overrideLevel : undefined,
      operatorNotes.trim() || undefined,
    );
    setReviewSavedBanner(`Human operator decision "${decision}" saved to Audit Trail.`);
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#0B1D33] border border-slate-700/70 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
            Enterprise Digital Agent Execution Sequence (14 Steps)
          </div>
          <div className="text-xs text-slate-400">
            {activeSimForCase ? 'Simulation Complete — Audit Recorded' : 'Configure & Trigger Local Simulation'}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {WORKFLOW_STEPS.map((label, idx) => {
            const done = idx < currentStepIndex;
            const active = idx === currentStepIndex - 1 || (currentStepIndex === 14 && idx === 13);
            return (
              <div
                key={label}
                className={`px-2 py-1.5 rounded-md text-[11px] font-medium border truncate transition-colors ${
                  active
                    ? 'bg-[#2388E8]/25 border-[#2388E8] text-white'
                    : done
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-[#071426] border-slate-800 text-slate-500'
                }`}
                title={label}
              >
                {label}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">
              Simulation Walkthrough — {selectedScenarioId}
            </h2>
            {activeBundle && (
              <p className="text-xs text-slate-300 mt-0.5">
                {formatScenarioType(activeBundle.scenario.scenario_type)} • Domain:{' '}
                <strong className="text-white">{activeBundle.scenario.business_domain}</strong> • Priority:{' '}
                <strong className="text-amber-300">{activeBundle.scenario.simulation_priority}</strong> • SLA:{' '}
                <strong className="text-sky-300">{activeBundle.scenario.target_recovery_sla_minutes} min</strong>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeSimForCase && (
              <>
                <div className="inline-flex rounded-lg bg-[#071426] p-0.5 border border-slate-700">
                  <button
                    type="button"
                    onClick={() => setViewMode('before')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                      viewMode === 'before'
                        ? 'bg-[#2388E8] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Before (Baseline)
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('after')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                      viewMode === 'after'
                        ? 'bg-red-500/80 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    After (Simulated)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setViewMode('after');
                    setPlaybackHop(0);
                    setIsPlaying(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B1D33] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300"
                >
                  <Play className="w-3.5 h-3.5" /> Replay Propagation
                </button>

                <button
                  type="button"
                  onClick={() => {
                    resetActiveSimulation();
                    setPlaybackHop(undefined);
                    setIsPlaying(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-600"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Baseline
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-700/60">
          <div className="lg:col-span-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Scenario Case
            </label>
            <select
              value={selectedScenarioId}
              onChange={(e) => selectScenario(e.target.value)}
              className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#2388E8]"
            >
              {scenarios.map((s) => (
                <option key={s.scenario_id} value={s.scenario_id}>
                  {s.scenario_id} — {s.business_domain}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Trigger Component (or Click Graph)
            </label>
            <select
              value={triggerId}
              onChange={(e) => setTriggerId(e.target.value)}
              className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#2388E8]"
            >
              {components.map((c) => (
                <option key={c.component_id} value={c.component_id}>
                  {c.component_id} ({c.component_name})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Failure Mode
            </label>
            <select
              value={failureMode}
              onChange={(e) => setFailureMode(e.target.value)}
              className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-amber-300 focus:outline-none focus:border-[#2388E8]"
            >
              {FAILURE_MODES.map((m) => (
                <option key={m} value={m}>
                  {formatFailureMode(m)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Operator Assumption
            </label>
            <input
              type="text"
              value={assumption}
              onChange={(e) => setAssumption(e.target.value)}
              className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-[#2388E8]"
            />
          </div>

          <div className="lg:col-span-2 flex items-end">
            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors shadow-lg shadow-red-600/20"
            >
              <Play className="w-3.5 h-3.5" /> Simulate Failure
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs px-1">
          <span className="text-slate-300 font-medium">
            {viewMode === 'before' || !activeSimForCase
              ? `Baseline Topology — Click any node to select it as the failure trigger (${triggerId})`
              : isPlaying && playbackHop !== undefined
                ? `Animating Failure Propagation: Hop ${playbackHop} of ${activeSimForCase.blastRadius.maxPropagationDepth}`
                : `Simulated Blast Radius — ${activeSimForCase.blastRadius.totalImpactedCount} impacted nodes (${activeSimForCase.blastRadius.directImpactedCount} direct, ${activeSimForCase.blastRadius.indirectImpactedCount} indirect)`}
          </span>
          {activeBundle?.matchedRule && (
            <span className="font-mono text-[11px] text-sky-400">
              Rule Engine: {activeBundle.matchedRule.rule_id} + SIM-GLOBAL-001
            </span>
          )}
        </div>

        <EnterpriseGraphCanvas
          components={components}
          dependencies={dependencies}
          selectedNodeId={triggerId}
          triggerComponentId={
            viewMode === 'after' && activeSimForCase ? activeSimForCase.triggerComponentId : triggerId
          }
          affectedComponents={
            viewMode === 'after' && activeSimForCase ? activeSimForCase.affectedComponents : []
          }
          activePropagationStep={viewMode === 'after' ? playbackHop : undefined}
          onSelectNode={(comp) => setTriggerId(comp.component_id)}
          heightClass="h-[520px]"
        />
      </div>

      {activeSimForCase && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#38BDF8]" />
                Step 7: Calculated Blast Radius
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-[#071426] border border-slate-700/70 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Total Impacted</div>
                  <div className="text-2xl font-bold text-white mt-0.5">
                    {activeSimForCase.blastRadius.totalImpactedCount}{' '}
                    <span className="text-xs font-normal text-slate-400">
                      / {activeSimForCase.blastRadius.totalComponentsInModel}
                    </span>
                  </div>
                </div>
                <div className="bg-[#071426] border border-slate-700/70 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Direct Impact (Hop 1)</div>
                  <div className="text-2xl font-bold text-amber-400 mt-0.5">
                    {activeSimForCase.blastRadius.directImpactedCount}
                  </div>
                </div>
                <div className="bg-[#071426] border border-slate-700/70 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Indirect Impact (Hop 2+)</div>
                  <div className="text-2xl font-bold text-yellow-300 mt-0.5">
                    {activeSimForCase.blastRadius.indirectImpactedCount}
                  </div>
                </div>
                <div className="bg-[#071426] border border-slate-700/70 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Business Functions</div>
                  <div className="text-2xl font-bold text-red-400 mt-0.5">
                    {activeSimForCase.blastRadius.impactedBusinessFunctions.length}
                  </div>
                </div>
                <div className="bg-[#071426] border border-slate-700/70 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Critical Systems Hit</div>
                  <div className="text-2xl font-bold text-red-300 mt-0.5">
                    {activeSimForCase.blastRadius.criticalComponentsAffected.length}
                  </div>
                </div>
                <div className="bg-[#071426] border border-slate-700/70 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Max Propagation Depth</div>
                  <div className="text-2xl font-bold text-sky-400 mt-0.5">
                    {activeSimForCase.blastRadius.maxPropagationDepth} hops
                  </div>
                </div>
              </div>

              {activeSimForCase.blastRadius.impactedBusinessFunctions.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-700/60">
                  <div className="text-xs font-semibold text-slate-300 mb-2">
                    Impacted Business Functions & Customer Channels:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeSimForCase.blastRadius.impactedBusinessFunctions.map((bf) => (
                      <div
                        key={bf.component.component_id}
                        className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/35 text-xs flex items-center gap-2"
                      >
                        <span className="font-semibold text-white">
                          {bf.component.component_name}
                        </span>
                        <span className="font-mono text-[11px] text-red-300">
                          ({bf.impactLevel})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-[#102943] border border-slate-700/60 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-white">Step 9: Impact Classification</h3>
                  <ImpactBadge
                    level={activeSimForCase.impactClassification.overallLevel}
                    size="md"
                  />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeSimForCase.impactClassification.explanation}
                </p>
                <div className="mt-4 space-y-2">
                  {activeSimForCase.impactClassification.contributingFactors.map((f, idx) => (
                    <div
                      key={idx}
                      className="text-xs bg-[#071426] border border-slate-800 rounded-lg px-3 py-2 text-slate-300"
                    >
                      {f}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-700/60 flex items-center justify-between text-xs text-slate-400">
                <span>Impacted Owner Teams:</span>
                <span className="text-white font-medium">
                  {activeSimForCase.blastRadius.impactedTeams.length} teams
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
            <h3 className="text-sm font-bold text-white mb-3">
              Step 8: Affected Systems & Propagation Path Evidence
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 uppercase text-[11px]">
                    <th className="py-2 px-3">Component</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Owner Team</th>
                    <th className="py-2 px-3">Impact Kind</th>
                    <th className="py-2 px-3">Severity</th>
                    <th className="py-2 px-3">Score</th>
                    <th className="py-2 px-3">Dependency Path Trace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {activeSimForCase.affectedComponents.map((a) => (
                    <tr key={a.component.component_id} className="hover:bg-[#163656]/50">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-white">{a.component.component_name}</div>
                        <div className="font-mono text-[11px] text-sky-400">
                          {a.component.component_id}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {formatComponentType(a.component.component_type)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">{a.component.owner_team}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold uppercase text-[10px] ${
                            a.impactKind === 'trigger'
                              ? 'bg-red-500/20 text-red-300'
                              : a.impactKind === 'direct'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-yellow-500/20 text-yellow-200'
                          }`}
                        >
                          {a.impactKind} (hop {a.depth})
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <ImpactBadge level={a.impactLevel} />
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-white">
                        {a.impactScore}/100
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-300">
                        {a.dependencyPath.join(' → ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-400" />
                Step 10: Identified SPOFs & Resilience Risks
              </h3>
              {activeSimForCase.spofFindings.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No critical single points of failure detected in this case topology.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeSimForCase.spofFindings.map((spof) => (
                    <div
                      key={spof.component.component_id}
                      className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                        spof.inCurrentBlastRadius
                          ? 'bg-red-500/10 border-red-500/35'
                          : 'bg-[#071426] border-slate-700/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">
                          {spof.component.component_name}{' '}
                          <span className="font-mono text-sky-400">({spof.component.component_id})</span>
                        </span>
                        <ImpactBadge level={spof.riskSeverity} />
                      </div>
                      <div className="text-[11px] text-slate-300">{spof.whyRisky}</div>
                      <div className="text-[11px] text-slate-400">
                        Redundancy:{' '}
                        <strong className="text-red-300">{formatRedundancy(spof.redundancyStatus)}</strong>{' '}
                        • Dependents: {spof.dependentSystemIds.join(', ')}
                      </div>
                      <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded px-2 py-1">
                        Suggestion: {spof.suggestedImprovement}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#38BDF8]" />
                  Step 11: Prioritized Recovery Sequence
                </h3>
                <span
                  className={`text-xs font-mono px-2.5 py-1 rounded border ${
                    activeSimForCase.meetsSlaTarget
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/10 text-amber-300 border-amber-500/35'
                  }`}
                >
                  Est. Path: {activeSimForCase.estimatedTotalRecoveryMinutes}m vs SLA{' '}
                  {activeSimForCase.slaTargetMinutes}m
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400 uppercase text-[11px]">
                      <th className="py-2 px-2.5">Order</th>
                      <th className="py-2 px-2.5">Component</th>
                      <th className="py-2 px-2.5">Owner</th>
                      <th className="py-2 px-2.5">RTO</th>
                      <th className="py-2 px-2.5">Priority</th>
                      <th className="py-2 px-2.5">Recommended Action & Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {activeSimForCase.recoveryPlan.map((step) => (
                      <tr key={step.componentId} className="hover:bg-[#163656]/40">
                        <td className="py-2.5 px-2.5 font-mono font-bold text-[#38BDF8]">
                          #{step.order}
                        </td>
                        <td className="py-2.5 px-2.5">
                          <div className="font-semibold text-white">{step.componentName}</div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {step.componentId}
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 text-slate-300">{step.ownerTeam}</td>
                        <td className="py-2.5 px-2.5 font-mono text-slate-200">
                          {step.rtoMinutes}m
                        </td>
                        <td className="py-2.5 px-2.5">
                          <PriorityBadge priority={step.priority} />
                        </td>
                        <td className="py-2.5 px-2.5">
                          <div className="text-slate-100 font-medium">{step.recoveryAction}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{step.reason}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="bg-[#102943] border border-[#2388E8]/40 rounded-xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#2388E8]/20 border border-[#2388E8]/40 text-[#38BDF8]">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Steps 12–13: Local Explainable AI Impact Assessment & Recommendations
                    <span className="px-2 py-0.5 text-[10px] rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                      Rule-Based Offline Engine
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">{activeSimForCase.confidenceRationale}</p>
                </div>
              </div>
              <div className="text-xs font-mono px-3 py-1.5 rounded-lg bg-[#071426] border border-slate-700 text-sky-300">
                Confidence: {activeSimForCase.confidenceScorePct}%
              </div>
            </div>

            <div className="bg-[#071426] border border-slate-700/80 rounded-lg p-3.5 text-xs text-slate-200 leading-relaxed">
              {activeSimForCase.aiSummary}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {activeSimForCase.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="bg-[#0B1D33] border border-slate-700/70 rounded-xl p-4 flex flex-col justify-between gap-3 text-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#38BDF8]">{rec.id}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-300 font-semibold text-[10px]">
                        {rec.confidenceLevel} ({rec.confidenceScorePct}%)
                      </span>
                    </div>
                    <h4 className="font-bold text-white text-sm">{rec.title}</h4>
                    <p className="text-slate-200">{rec.recommendation}</p>
                    <p className="text-slate-400">
                      <strong className="text-slate-300">Reason:</strong> {rec.reason}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                        Dependency Path Evidence
                      </div>
                      {rec.dependencyPathEvidence.map((p, idx) => (
                        <div
                          key={idx}
                          className="font-mono text-[11px] bg-[#071426] border border-slate-800 rounded px-2 py-1 text-amber-300 mb-1"
                        >
                          {p}
                        </div>
                      ))}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      <strong className="text-slate-300">IDs:</strong>{' '}
                      {rec.supportingComponentIds.join(', ')}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      <strong className="text-slate-300">Business Impact:</strong> {rec.businessImpact}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                Historical Incident Context Comparison (04_historical_incidents/)
              </h4>
              {activeSimForCase.historicalComparisons.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  No historical precedent matches this scenario type; proceeding strictly from graph evidence.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeSimForCase.historicalComparisons.map((hc) => (
                    <div
                      key={hc.incident.historical_incident_id}
                      className="bg-[#071426] border border-slate-700/70 rounded-lg p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-sky-400">
                          {hc.incident.historical_incident_id} — {hc.incident.trigger_pattern}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            hc.alignment === 'SUPPORTS'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : hc.alignment === 'CONTRASTS'
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                          }`}
                        >
                          {hc.alignment}
                        </span>
                      </div>
                      <p className="text-slate-300">{hc.reasoning}</p>
                      <p className="text-[11px] text-slate-400">
                        Historical Outcome: {hc.incident.recovery_outcome}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#0B1D33] border border-slate-700/80 rounded-xl p-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Step 14: Human Operator Decision & Audit Record
                </h3>
                <p className="text-xs text-slate-400">
                  Simulation ID: <span className="font-mono text-sky-300">{activeSimForCase.simulationId}</span> • Human operators retain final authority.
                </p>
              </div>
              <DecisionBadge decision={scenarioMeta?.humanDecision ?? 'PENDING'} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-3">
                <label className="block text-[11px] text-slate-400 mb-1">
                  Override Severity (if overriding)
                </label>
                <select
                  value={overrideLevel}
                  onChange={(e) => setOverrideLevel(e.target.value)}
                  className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </div>
              <div className="md:col-span-5">
                <label className="block text-[11px] text-slate-400 mb-1">
                  Operator Rationale / Notes
                </label>
                <input
                  type="text"
                  value={operatorNotes}
                  onChange={(e) => setOperatorNotes(e.target.value)}
                  placeholder="Optional operator validation notes..."
                  className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />
              </div>
              <div className="md:col-span-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleDecision('ACCEPT')}
                  className="flex-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  ACCEPT
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision('OVERRIDE')}
                  className="flex-1 px-3 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold"
                >
                  OVERRIDE
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision('NEEDS_FURTHER_REVIEW')}
                  className="flex-1 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
                >
                  REVIEW
                </button>
              </div>
            </div>

            {reviewSavedBanner && (
              <div className="mt-3 flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {reviewSavedBanner}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B1D33] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/35">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">Confirm Local Failure Simulation</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
              <p>
                You are about to run a <strong className="text-white">local digital-twin simulation only</strong> on synthetic dataset <span className="font-mono text-sky-400">{selectedScenarioId}</span>:
              </p>
              <div className="bg-[#071426] border border-slate-800 rounded-lg p-3 font-mono text-[11px] space-y-1">
                <div>Trigger: {triggerId}</div>
                <div>Failure Mode: {formatFailureMode(failureMode)}</div>
                <div>Assumption: {assumption}</div>
              </div>
              <p className="text-amber-300">
                No production infrastructure is modified and no automated remediation will be executed. All outputs remain human-in-the-loop recommendations.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSimulate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-bold"
              >
                <Sparkles className="w-3.5 h-3.5" /> Run Local Simulation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
