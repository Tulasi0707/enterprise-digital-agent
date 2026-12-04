import React, { useMemo, useState } from 'react';
import { ArrowRight, Scale, ShieldCheck, TrendingDown } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import { executeSimulation } from '../services/simulationService.js';
import { ImpactBadge } from '../components/common/Badges.jsx';
import { formatFailureMode } from '../utils/formatters.js';

const STRATEGIES = [
  {
    id: 'baseline',
    name: 'Baseline Topology (No Recovery Mitigation)',
    description: 'Uses raw component redundancy and dependencies with no fallback controls.',
    options: { strategyLabel: 'Baseline (No Mitigation)' },
  },
  {
    id: 'active_active_db',
    name: 'Upgrade Database + Trigger to Active-Active',
    description: 'Models active_active multi-AZ replication on DB-CUSTOMER-CORE and trigger node.',
    options: {
      strategyLabel: 'Active-Active DB & Trigger',
      redundancyOverride: {
        'DB-CUSTOMER-CORE': 'active_active',
        'VEN-KYC-GLOBAL': 'active_active',
        'APP-PAYMENTS-SVC': 'active_active',
      },
    },
  },
  {
    id: 'circuit_breaker',
    name: 'Enable Circuit Breakers + Read-Only Fallback',
    description: 'Isolates soft & vendor edges and serves read-only cache during DB/vendor failure.',
    options: {
      strategyLabel: 'Circuit Breakers + Read-Only Fallback',
      enableCircuitBreakers: true,
      enableReadOnlyFallback: true,
    },
  },
  {
    id: 'cross_region',
    name: 'Automated Cross-Region Active-Active Failover',
    description: 'Models multi-region active-active failover across cloud and Kubernetes tiers.',
    options: {
      strategyLabel: 'Cross-Region Active-Active Failover',
      enableCrossRegionFailover: true,
      enableCircuitBreakers: true,
    },
  },
];

const FAILURE_MODES = ['down', 'failed', 'degraded', 'latency_spike', 'timeout', 'data_stale'];

export const WhatIfComparison = () => {
  const { scenarios, selectedScenarioId, selectScenario, activeBundle } = useEnterprise();

  const [triggerId, setTriggerId] = useState('');
  const [failureMode, setFailureMode] = useState('');
  const [strategyAId, setStrategyAId] = useState('baseline');
  const [strategyBId, setStrategyBId] = useState('circuit_breaker');

  const effectiveTrigger =
    triggerId && activeBundle?.components.some((c) => c.component_id === triggerId)
      ? triggerId
      : activeBundle?.scenario.trigger_component_id ?? '';
  const effectiveMode = failureMode || activeBundle?.scenario.trigger_failure_mode || 'down';

  const comparison = useMemo(() => {
    if (!activeBundle || !effectiveTrigger) return null;

    const stratA = STRATEGIES.find((s) => s.id === strategyAId) ?? STRATEGIES[0];
    const stratB = STRATEGIES.find((s) => s.id === strategyBId) ?? STRATEGIES[2];

    const resA = executeSimulation(activeBundle, effectiveTrigger, effectiveMode, {
      ...stratA.options,
    });
    const resB = executeSimulation(activeBundle, effectiveTrigger, effectiveMode, {
      ...stratB.options,
    });

    const impactedDelta = resA.blastRadius.totalImpactedCount - resB.blastRadius.totalImpactedCount;
    const scoreDelta =
      resA.impactClassification.compositeScore - resB.impactClassification.compositeScore;
    const bizDelta =
      resA.blastRadius.impactedBusinessFunctions.length -
      resB.blastRadius.impactedBusinessFunctions.length;
    const recoveryDelta =
      resA.estimatedTotalRecoveryMinutes - resB.estimatedTotalRecoveryMinutes;

    const mapA = new Map(resA.affectedComponents.map((a) => [a.component.component_id, a]));
    const mapB = new Map(resB.affectedComponents.map((b) => [b.component.component_id, b]));

    const componentDiffs = activeBundle.components.map((comp) => ({
      component: comp,
      a: mapA.get(comp.component_id) ?? null,
      b: mapB.get(comp.component_id) ?? null,
    }));

    return {
      stratA,
      stratB,
      resA,
      resB,
      impactedDelta,
      scoreDelta,
      bizDelta,
      recoveryDelta,
      componentDiffs,
    };
  }, [activeBundle, effectiveTrigger, effectiveMode, strategyAId, strategyBId]);

  const chartData = comparison
    ? [
        {
          metric: 'Impacted Nodes',
          [comparison.stratA.options.strategyLabel ?? 'Scenario A']:
            comparison.resA.blastRadius.totalImpactedCount,
          [comparison.stratB.options.strategyLabel ?? 'Scenario B']:
            comparison.resB.blastRadius.totalImpactedCount,
        },
        {
          metric: 'Composite Score',
          [comparison.stratA.options.strategyLabel ?? 'Scenario A']:
            comparison.resA.impactClassification.compositeScore,
          [comparison.stratB.options.strategyLabel ?? 'Scenario B']:
            comparison.resB.impactClassification.compositeScore,
        },
        {
          metric: 'Biz Functions Hit',
          [comparison.stratA.options.strategyLabel ?? 'Scenario A']:
            comparison.resA.blastRadius.impactedBusinessFunctions.length,
          [comparison.stratB.options.strategyLabel ?? 'Scenario B']:
            comparison.resB.blastRadius.impactedBusinessFunctions.length,
        },
        {
          metric: 'Est. Recovery (min)',
          [comparison.stratA.options.strategyLabel ?? 'Scenario A']:
            comparison.resA.estimatedTotalRecoveryMinutes,
          [comparison.stratB.options.strategyLabel ?? 'Scenario B']:
            comparison.resB.estimatedTotalRecoveryMinutes,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#38BDF8]" />
            What-If Resilience & Recovery Strategy Comparison
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Compare two simulation strategies side by side on the live graph engine. Recovery time estimates are deterministic model approximations derived from component RTOs and rule modifiers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-700/60">
          <div>
            <label className="block text-[11px] text-slate-400 uppercase mb-1">Scenario Case</label>
            <select
              value={selectedScenarioId}
              onChange={(e) => {
                setTriggerId('');
                setFailureMode('');
                selectScenario(e.target.value);
              }}
              className="w-full bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-white"
            >
              {scenarios.map((s) => (
                <option key={s.scenario_id} value={s.scenario_id}>
                  {s.scenario_id} ({s.business_domain})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 uppercase mb-1">Trigger Component</label>
            <select
              value={effectiveTrigger}
              onChange={(e) => setTriggerId(e.target.value)}
              className="w-full bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white"
            >
              {(activeBundle?.components ?? []).map((c) => (
                <option key={c.component_id} value={c.component_id}>
                  {c.component_id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 uppercase mb-1">Failure Mode</label>
            <select
              value={effectiveMode}
              onChange={(e) => setFailureMode(e.target.value)}
              className="w-full bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-amber-300"
            >
              {FAILURE_MODES.map((m) => (
                <option key={m} value={m}>
                  {formatFailureMode(m)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 uppercase mb-1">Scenario A Strategy</label>
            <select
              value={strategyAId}
              onChange={(e) => setStrategyAId(e.target.value)}
              className="w-full bg-[#071426] border border-red-500/40 rounded-lg px-2.5 py-2 text-xs text-white"
            >
              {STRATEGIES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 uppercase mb-1">Scenario B Strategy</label>
            <select
              value={strategyBId}
              onChange={(e) => setStrategyBId(e.target.value)}
              className="w-full bg-[#071426] border border-emerald-500/40 rounded-lg px-2.5 py-2 text-xs text-white"
            >
              {STRATEGIES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {comparison && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-4">
              <div className="text-xs text-slate-400">Blast Radius Difference</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-white">
                  {comparison.resA.blastRadius.totalImpactedCount}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span className="text-2xl font-bold text-emerald-400">
                  {comparison.resB.blastRadius.totalImpactedCount}
                </span>
              </div>
              <div className="text-[11px] text-sky-300 mt-1 flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5" />
                {comparison.impactedDelta >= 0
                  ? `${comparison.impactedDelta} fewer component(s) impacted`
                  : `${Math.abs(comparison.impactedDelta)} more impacted`}
              </div>
            </div>

            <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-4">
              <div className="text-xs text-slate-400">Severity & Composite Score</div>
              <div className="mt-1.5 flex items-center gap-2">
                <ImpactBadge level={comparison.resA.impactClassification.overallLevel} />
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <ImpactBadge level={comparison.resB.impactClassification.overallLevel} />
              </div>
              <div className="text-[11px] text-slate-300 mt-2">
                Score: {comparison.resA.impactClassification.compositeScore} →{' '}
                <strong className="text-emerald-400">
                  {comparison.resB.impactClassification.compositeScore}
                </strong>{' '}
                ({comparison.scoreDelta >= 0 ? `-${comparison.scoreDelta}` : `+${Math.abs(comparison.scoreDelta)}`} pts)
              </div>
            </div>

            <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-4">
              <div className="text-xs text-slate-400">Business Functions Affected</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-white">
                  {comparison.resA.blastRadius.impactedBusinessFunctions.length}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span className="text-2xl font-bold text-emerald-400">
                  {comparison.resB.blastRadius.impactedBusinessFunctions.length}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {comparison.bizDelta > 0
                  ? `${comparison.bizDelta} business function(s) protected`
                  : 'Same business function exposure'}
              </div>
            </div>

            <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-4">
              <div className="text-xs text-slate-400">Estimated Recovery Time (Model)</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-white">
                  {comparison.resA.estimatedTotalRecoveryMinutes}m
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span className="text-2xl font-bold text-sky-400">
                  {comparison.resB.estimatedTotalRecoveryMinutes}m
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Target SLA: {comparison.resA.slaTargetMinutes}m (assumption-based)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
              <h3 className="text-sm font-bold text-white mb-3">
                Visual Blast Radius & Severity Comparison
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                    <XAxis dataKey="metric" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B1D33',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey={comparison.stratA.options.strategyLabel ?? 'Scenario A'}
                      fill="#EF4444"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey={comparison.stratB.options.strategyLabel ?? 'Scenario B'}
                      fill="#22C55E"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#102943] border border-slate-700/60 rounded-xl p-5 space-y-4 text-xs">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Resilience Improvements
              </h3>
              <div className="bg-[#0B1D33] border border-red-500/30 rounded-lg p-3 space-y-1">
                <div className="font-bold text-red-300">Strategy A: {comparison.stratA.name}</div>
                <p className="text-slate-300">{comparison.stratA.description}</p>
              </div>
              <div className="bg-[#0B1D33] border border-emerald-500/30 rounded-lg p-3 space-y-1">
                <div className="font-bold text-emerald-300">Strategy B: {comparison.stratB.name}</div>
                <p className="text-slate-300">{comparison.stratB.description}</p>
              </div>
              <p className="text-[11px] text-slate-400">
                Note: Comparison outputs are computed deterministically from the loaded topology and SIM-GLOBAL-001 / scenario rules.
              </p>
            </div>
          </div>

          <div className="bg-[#102943] border border-slate-700/60 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-700/70">
              <h3 className="text-sm font-bold text-white">Component-by-Component Impact Delta</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0B1D33] border-b border-slate-700 text-slate-400 uppercase text-[11px]">
                    <th className="py-2.5 px-3">Component</th>
                    <th className="py-2.5 px-3">Strategy A Impact</th>
                    <th className="py-2.5 px-3">Strategy B Impact</th>
                    <th className="py-2.5 px-3">Score Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {comparison.componentDiffs.map(({ component, a, b }) => {
                    const sA = a?.impactScore ?? 0;
                    const sB = b?.impactScore ?? 0;
                    const diff = sA - sB;
                    return (
                      <tr key={component.component_id} className="hover:bg-[#163656]/50">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-white">{component.component_name}</div>
                          <div className="font-mono text-[11px] text-sky-400">
                            {component.component_id}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          {a ? (
                            <div className="flex items-center gap-2">
                              <ImpactBadge level={a.impactLevel} />
                              <span className="font-mono text-slate-300">{a.impactScore}/100</span>
                            </div>
                          ) : (
                            <span className="text-emerald-400 font-medium">Not Impacted</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {b ? (
                            <div className="flex items-center gap-2">
                              <ImpactBadge level={b.impactLevel} />
                              <span className="font-mono text-slate-300">{b.impactScore}/100</span>
                            </div>
                          ) : (
                            <span className="text-emerald-400 font-medium">Contained / Healthy</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold">
                          {diff > 0 ? (
                            <span className="text-emerald-400">-{diff} pts</span>
                          ) : diff < 0 ? (
                            <span className="text-red-400">+{Math.abs(diff)} pts</span>
                          ) : (
                            <span className="text-slate-500">0 pts</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
