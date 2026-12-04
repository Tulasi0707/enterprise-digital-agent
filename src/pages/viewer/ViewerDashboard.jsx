import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Eye,
  FileBarChart2,
  GitFork,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useEnterprise } from '../../hooks/useEnterpriseContext.jsx';
import { MetricCard } from '../../components/common/MetricCard.jsx';
import { DecisionBadge, HealthBadge, ImpactBadge } from '../../components/common/Badges.jsx';
import { buildGraphTopology } from '../../engine/graphBuilder.js';
import { detectSpofs } from '../../engine/spofDetector.js';
import { formatDateTime } from '../../utils/formatters.js';

export const ViewerDashboard = () => {
  const navigate = useNavigate();
  const { activeBundle, auditEntries, historicalIncidents } = useEnterprise();

  const monitoring = useMemo(() => {
    const comps = activeBundle?.components ?? [];
    const deps = activeBundle?.dependencies ?? [];
    const topology = buildGraphTopology(comps, deps);
    const spofs = detectSpofs(topology, comps);

    const healthyCount = comps.filter((c) => c.health.baseline_status === 'healthy').length;
    const activeActiveCount = comps.filter((c) => c.redundancy === 'active_active').length;
    const healthPct = comps.length > 0 ? Math.round((healthyCount / comps.length) * 100) : 0;
    const redundancyPct =
      comps.length > 0 ? Math.round((activeActiveCount / comps.length) * 100) : 0;
    // Resilience indicator derived strictly from baseline healthy % (60%) + active-active % (40%)
    const baselineResilienceIndex = Math.round(healthPct * 0.6 + redundancyPct * 0.4);

    const highRiskDeps = deps.filter((d) => d.strength === 'hard' && d.slo_sensitivity === 'high');

    // Impact summary across executed simulation reports
    const impactCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    const affectedAppSet = new Set();
    const affectedBizSet = new Set();

    for (const entry of auditEntries) {
      const lvl = entry.overrideLevel ?? entry.impactClassification;
      if (impactCounts[lvl] !== undefined) impactCounts[lvl] += 1;
      for (const bf of entry.affectedBusinessFunctions ?? []) {
        affectedBizSet.add(bf);
      }
      for (const compId of entry.affectedComponentIds ?? []) {
        if (compId.startsWith('APP-')) affectedAppSet.add(compId);
      }
    }

    const latestReport = auditEntries[0] ?? null;

    const impactChartData = [
      { level: 'CRITICAL', count: impactCounts.CRITICAL, color: '#EF4444' },
      { level: 'HIGH', count: impactCounts.HIGH, color: '#F59E0B' },
      { level: 'MEDIUM', count: impactCounts.MEDIUM, color: '#EAB308' },
      { level: 'LOW', count: impactCounts.LOW, color: '#22C55E' },
    ];

    return {
      comps,
      spofs,
      healthyCount,
      healthPct,
      baselineResilienceIndex,
      highRiskDeps,
      impactCounts,
      impactChartData,
      affectedApps: Array.from(affectedAppSet),
      affectedBiz: Array.from(affectedBizSet),
      latestReport,
    };
  }, [activeBundle, auditEntries]);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0B1D33] via-[#102943] to-[#0B1D33] border border-slate-700/60 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-sky-300 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" /> Executive Monitoring Portal • Read-Only
          </div>
          <h2 className="text-xl font-bold text-white mt-1">
            Enterprise Resilience Monitoring Dashboard
          </h2>
          <p className="text-xs text-slate-300 mt-0.5 max-w-3xl">
            Read-only executive visibility into system health ({activeBundle?.scenario.scenario_id}), blast-radius simulation reports, single points of failure, and recovery readiness.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/viewer/dependency-graph')}
            className="px-3.5 py-2 rounded-lg bg-[#071426] hover:bg-slate-900 text-slate-200 border border-slate-700 text-xs font-semibold"
          >
            View Dependency Graph
          </button>
          <button
            type="button"
            onClick={() => navigate('/viewer/reports')}
            className="px-3.5 py-2 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold"
          >
            View Simulation Reports
          </button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Enterprise Health"
          value={`${monitoring.healthPct}%`}
          sublabel={`${monitoring.healthyCount}/${monitoring.comps.length} baseline healthy`}
          icon={CheckCircle2}
          accent="green"
        />
        <MetricCard
          label="Baseline Resilience Index"
          value={`${monitoring.baselineResilienceIndex}/100`}
          sublabel="Derived from health & active-active ratio"
          icon={Activity}
          accent="blue"
          onClick={() => navigate('/viewer/resilience-insights')}
        />
        <MetricCard
          label="Simulation Reports"
          value={auditEntries.length}
          sublabel={`${monitoring.affectedApps.length} apps, ${monitoring.affectedBiz.length} biz functions`}
          icon={FileBarChart2}
          accent="cyan"
          onClick={() => navigate('/viewer/reports')}
        />
        <MetricCard
          label="SPOFs / High-Risk Edges"
          value={`${monitoring.spofs.length} / ${monitoring.highRiskDeps.length}`}
          sublabel="Structural resilience bottlenecks"
          icon={ShieldAlert}
          accent="red"
          onClick={() => navigate('/viewer/resilience-insights')}
        />
      </div>

      {/* Impact Classification Summary + Affected Applications & Business Functions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-1">
            Simulation Impact Classification Summary
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Distribution of Critical / High / Medium / Low across {auditEntries.length} simulation report(s)
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monitoring.impactChartData} margin={{ top: 8, right: 12, left: -16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                <XAxis dataKey="level" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1D33',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Simulations" radius={[4, 4, 0, 0]}>
                  {monitoring.impactChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#102943] border border-slate-700/60 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">
            Affected Applications, Business Functions &amp; Recovery Status
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-3">
              <div className="text-slate-400 font-semibold mb-1.5">Affected Applications (Simulated)</div>
              {monitoring.affectedApps.length === 0 ? (
                <p className="text-slate-500 italic">No simulations executed yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {monitoring.affectedApps.map((id) => (
                    <span
                      key={id}
                      className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono text-[11px]"
                    >
                      {id}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-3">
              <div className="text-slate-400 font-semibold mb-1.5 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-red-400" /> Affected Business Functions
              </div>
              {monitoring.affectedBiz.length === 0 ? (
                <p className="text-slate-500 italic">No business functions impacted yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {monitoring.affectedBiz.map((id) => (
                    <span
                      key={id}
                      className="px-2 py-0.5 rounded bg-red-500/15 text-red-300 border border-red-500/30 font-mono text-[11px]"
                    >
                      {id}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#071426] border border-slate-800 rounded-lg p-3 text-xs flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-white">Latest Recovery Report Status</div>
              <div className="text-slate-400 mt-0.5">
                {monitoring.latestReport
                  ? `${monitoring.latestReport.scenarioId} • Est. ${monitoring.latestReport.resultSnapshot?.estimatedTotalRecoveryMinutes ?? 'N/A'}m vs SLA ${monitoring.latestReport.resultSnapshot?.slaTargetMinutes ?? 'N/A'}m`
                  : 'Awaiting operator simulation execution'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/viewer/recovery-reports')}
              className="px-3 py-1.5 rounded-lg bg-[#102943] hover:bg-[#163656] border border-slate-700 text-sky-300 font-semibold shrink-0"
            >
              Recovery Reports
            </button>
          </div>
        </div>
      </div>

      {/* Simulation Reports + SPOFs & High-Risk Dependencies + Recent Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">Simulation Reports</h3>
            <button
              type="button"
              onClick={() => navigate('/viewer/reports')}
              className="text-xs text-[#38BDF8] hover:underline"
            >
              Open Reports →
            </button>
          </div>
          {auditEntries.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center border border-dashed border-slate-700 rounded-lg">
              No operator simulation reports recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {auditEntries.slice(0, 5).map((entry) => (
                <div
                  key={entry.simulationId}
                  onClick={() => navigate('/viewer/reports')}
                  className="bg-[#0B1D33] hover:bg-[#163656] cursor-pointer border border-slate-700/60 rounded-lg p-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sky-400">{entry.scenarioId}</span>
                    <ImpactBadge level={entry.overrideLevel ?? entry.impactClassification} />
                  </div>
                  <div className="text-slate-200">{entry.triggerComponentId} ({entry.failureMode})</div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{formatDateTime(entry.timestamp)}</span>
                    <DecisionBadge decision={entry.humanDecision} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <GitFork className="w-4 h-4 text-red-400" /> SPOFs &amp; High-Risk Dependencies
            </h3>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {monitoring.spofs.map((s) => (
              <div
                key={s.component.component_id}
                className="bg-[#0B1D33] border border-red-500/25 rounded-lg p-2.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{s.component.component_name}</span>
                  <ImpactBadge level={s.riskSeverity} />
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Dependents: {s.dependentSystemIds.join(', ')}
                </div>
              </div>
            ))}
            {monitoring.highRiskDeps.slice(0, 3).map((d, i) => (
              <div
                key={i}
                className="bg-[#071426] border border-slate-800 rounded-lg p-2 text-[11px] font-mono text-slate-300"
              >
                {d.from_component_id} → {d.to_component_id} ({d.strength} • {d.slo_sensitivity} SLO)
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" /> Recent Historical Incidents
            </h3>
            <span className="text-[11px] text-slate-400">{historicalIncidents.length} records</span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {historicalIncidents.slice(0, 5).map((inc) => (
              <div
                key={inc.historical_incident_id}
                className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-2.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-sky-400">
                    {inc.historical_incident_id}
                  </span>
                  <ImpactBadge level={inc.historical_impact_level} />
                </div>
                <div className="text-slate-200 mt-1">{inc.trigger_pattern}</div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {inc.recovery_outcome}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Component Health Snapshot */}
      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
        <h3 className="text-sm font-bold text-white mb-3">
          Component Baseline Health Snapshot ({activeBundle?.scenario.scenario_id})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {monitoring.comps.map((c) => (
            <div
              key={c.component_id}
              className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-3 text-xs space-y-1.5"
            >
              <div className="font-mono text-[11px] text-sky-400 truncate">{c.component_id}</div>
              <div className="font-semibold text-white truncate">{c.component_name}</div>
              <HealthBadge status={c.health.baseline_status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
