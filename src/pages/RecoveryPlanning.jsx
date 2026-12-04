import React, { useState } from 'react';
import { CheckSquare, Clock, ListChecks, Play, Square } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import { ImpactBadge, PriorityBadge } from '../components/common/Badges.jsx';

export const RecoveryPlanning = ({ readOnly = false }) => {
  const { selectedScenarioId, activeBundle, activeSimulation, runScenarioSimulation, auditEntries } =
    useEnterprise();

  const [completedIds, setCompletedIds] = useState(new Set());

  const sim =
    (activeSimulation && activeSimulation.scenarioId === selectedScenarioId
      ? activeSimulation
      : null) ?? (readOnly ? auditEntries[0]?.resultSnapshot ?? null : null);

  const toggleRecovered = (id) => {
    if (readOnly) return;
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!sim) {
    return (
      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-[#2388E8]/15 border border-[#2388E8]/35 text-[#38BDF8] flex items-center justify-center mx-auto">
          <ListChecks className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-white">Recovery Planning ({selectedScenarioId})</h2>
        <p className="text-xs text-slate-300 max-w-lg mx-auto">
          {readOnly
            ? 'No operator simulation reports have been generated yet. Once an Operator runs a simulation, the ranked recovery report will appear here in read-only mode.'
            : `Simulate ${selectedScenarioId} to compute the ranked recovery sequence ordered by business criticality, RTO, dependency path collapse, and scenario heuristics.`}
        </p>
        {!readOnly && (
          <button
            type="button"
            onClick={() => runScenarioSimulation({ scenarioId: selectedScenarioId })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" /> Generate Recovery Plan
          </button>
        )}
      </div>
    );
  }

  const remainingItems = sim.recoveryPlan.filter((item) => !completedIds.has(item.componentId));
  const chartData = sim.recoveryPlan.map((r) => ({
    name: r.componentId,
    rto: r.rtoMinutes,
    order: r.order,
  }));

  return (
    <div className="space-y-6">
      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            Ordered Recovery Planning — {sim.scenarioId}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Check off simulated recovery actions below to track operator recovery progress. Human execution only — no automated changes are performed.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-[#071426] border border-slate-700 rounded-lg px-3.5 py-2 text-xs">
            <span className="text-slate-400">Progress: </span>
            <strong className="text-white font-mono">
              {completedIds.size}/{sim.recoveryPlan.length} steps
            </strong>
          </div>
          <div
            className={`px-3.5 py-2 rounded-lg border text-xs font-mono ${
              sim.meetsSlaTarget
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/35 text-amber-300'
            }`}
          >
            Est: {sim.estimatedTotalRecoveryMinutes}m / SLA: {sim.slaTargetMinutes}m
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-1">
            Component RTO (minutes) vs Scenario SLA ({sim.slaTargetMinutes}m)
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Ordered left-to-right by recommended recovery sequence
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} unit="m" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1D33',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine
                  y={sim.slaTargetMinutes}
                  stroke="#EF4444"
                  strokeDasharray="4 4"
                  label={{ value: `SLA ${sim.slaTargetMinutes}m`, fill: '#EF4444', fontSize: 11 }}
                />
                <Bar dataKey="rto" name="Component RTO (min)" fill="#38BDF8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#102943] border border-slate-700/60 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#38BDF8]" />
            Rule-Engine Recovery Heuristics
          </h3>
          <div className="space-y-2 text-xs">
            {(activeBundle?.matchedRule?.recovery_heuristics ?? []).map((h, i) => (
              <div
                key={i}
                className="bg-[#0B1D33] border border-slate-700/60 rounded-lg px-3 py-2 text-slate-200"
              >
                <span className="font-mono text-sky-400 mr-2">H{i + 1}.</span>
                {h}
              </div>
            ))}
            {(activeBundle?.globalRule?.recovery_heuristics ?? []).map((h, i) => (
              <div
                key={`g-${i}`}
                className="bg-[#071426] border border-slate-800 rounded-lg px-3 py-2 text-slate-400"
              >
                <span className="font-mono text-slate-500 mr-2">G{i + 1}.</span>
                {h}
              </div>
            ))}
          </div>
          <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-700/60">
            Remaining simulated unrecovered items: <strong className="text-white">{remainingItems.length}</strong>
          </div>
        </div>
      </div>

      <div className="bg-[#102943] border border-slate-700/60 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0B1D33] border-b border-slate-700 text-slate-400 uppercase text-[11px]">
                <th className="py-3 px-3">Done</th>
                <th className="py-3 px-3">Order</th>
                <th className="py-3 px-3">Component</th>
                <th className="py-3 px-3">Owner Team</th>
                <th className="py-3 px-3">Criticality</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">RTO</th>
                <th className="py-3 px-3">Recovery Action & Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {sim.recoveryPlan.map((step) => {
                const isDone = completedIds.has(step.componentId);
                return (
                  <tr
                    key={step.componentId}
                    onClick={() => toggleRecovered(step.componentId)}
                    className={`cursor-pointer transition-colors ${
                      isDone ? 'bg-emerald-500/10 opacity-75' : 'hover:bg-[#163656]/60'
                    }`}
                  >
                    <td className="py-3 px-3">
                      {isDone ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500" />
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#38BDF8]">#{step.order}</td>
                    <td className="py-3 px-3">
                      <div className={`font-semibold ${isDone ? 'line-through text-slate-400' : 'text-white'}`}>
                        {step.componentName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">{step.componentId}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-200">{step.ownerTeam}</td>
                    <td className="py-3 px-3">
                      <ImpactBadge level={step.criticality} />
                    </td>
                    <td className="py-3 px-3">
                      <PriorityBadge priority={step.priority} />
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-200">{step.rtoMinutes}m</td>
                    <td className="py-3 px-3">
                      <div className="text-slate-100 font-medium">{step.recoveryAction}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{step.reason}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
