import React, { useMemo } from 'react';
import { AlertTriangle, ShieldAlert, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import { buildGraphTopology } from '../engine/graphBuilder.js';
import { detectSpofs } from '../engine/spofDetector.js';
import { HealthBadge, ImpactBadge } from '../components/common/Badges.jsx';
import { formatRedundancy } from '../utils/formatters.js';

export const ResilienceInsights = () => {
  const { activeBundle, allCaseBundles, selectedScenarioId, selectScenario, scenarios } =
    useEnterprise();

  const insights = useMemo(() => {
    const comps = activeBundle?.components ?? [];
    const deps = activeBundle?.dependencies ?? [];
    const topology = buildGraphTopology(comps, deps);
    const spofs = detectSpofs(topology, comps);

    const highDependencyNodes = [...comps]
      .map((c) => ({
        component: c,
        totalConnections: c.inDegree + c.outDegree,
      }))
      .sort((a, b) => b.totalConnections - a.totalConnections)
      .slice(0, 5);

    const teamMap = new Map();
    for (const c of comps) {
      const entry = teamMap.get(c.owner_team) ?? {
        team: c.owner_team,
        critical: 0,
        high: 0,
        spofs: 0,
      };
      if (c.business_criticality === 'critical') entry.critical += 1;
      if (c.business_criticality === 'high') entry.high += 1;
      if (c.redundancy === 'none' && c.component_type !== 'business_function') entry.spofs += 1;
      teamMap.set(c.owner_team, entry);
    }

    const confirmedDegradations = allCaseBundles.flatMap((bundle) =>
      bundle.components
        .filter((c) => c.health.baseline_status !== 'healthy')
        .map((c) => ({
          scenarioId: bundle.scenario.scenario_id,
          businessDomain: bundle.scenario.business_domain,
          component: c,
        })),
    );

    return {
      spofs,
      highDependencyNodes,
      teamStats: Array.from(teamMap.values()),
      confirmedDegradations,
    };
  }, [activeBundle, allCaseBundles]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">
            Enterprise Resilience Insights ({selectedScenarioId})
          </h2>
          <p className="text-xs text-slate-400">
            Clearly distinguishes <strong className="text-amber-300">Confirmed Baseline Health Issues</strong> (from service_health.json) from <strong className="text-sky-300">Heuristic Structural Risk Indicators</strong> (from topology & redundancy metadata).
          </p>
        </div>
        <select
          value={selectedScenarioId}
          onChange={(e) => selectScenario(e.target.value)}
          className="bg-[#0B1D33] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white"
        >
          {scenarios.map((s) => (
            <option key={s.scenario_id} value={s.scenario_id}>
              {s.scenario_id} — {s.business_domain}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#102943] border border-amber-500/35 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Confirmed Baseline Health Degradations (Across All 20 Cases)
            </h3>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-bold uppercase">
              Confirmed Telemetry
            </span>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {insights.confirmedDegradations.map((item, idx) => (
              <div
                key={`${item.scenarioId}-${item.component.component_id}-${idx}`}
                onClick={() => selectScenario(item.scenarioId)}
                className="bg-[#0B1D33] hover:bg-[#163656] cursor-pointer border border-slate-700/60 rounded-lg p-3 text-xs flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-white">
                    <span className="font-mono text-sky-400 mr-1.5">{item.scenarioId}</span>
                    {item.component.component_name} ({item.component.component_id})
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Error rate: {item.component.health.error_rate_pct}% • P95 latency:{' '}
                    {item.component.health.p95_latency_ms}ms • Last incident:{' '}
                    {item.component.health.last_incident_days_ago}d ago
                  </div>
                </div>
                <HealthBadge status={item.component.health.baseline_status} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#102943] border border-red-500/35 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-400" />
              Critical Components Without Redundancy ({selectedScenarioId})
            </h3>
            <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-bold uppercase">
              Heuristic Structural Risk
            </span>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {insights.spofs.map((spof) => (
              <div
                key={spof.component.component_id}
                className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">
                    {spof.component.component_name}{' '}
                    <span className="font-mono text-sky-400">({spof.component.component_id})</span>
                  </span>
                  <ImpactBadge level={spof.riskSeverity} />
                </div>
                <p className="text-slate-300 text-[11px]">{spof.whyRisky}</p>
                <p className="text-emerald-300 text-[11px]">{spof.suggestedImprovement}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-3">
            High-Dependency & Fan-In Bottleneck Nodes ({selectedScenarioId})
          </h3>
          <div className="space-y-2">
            {insights.highDependencyNodes.map(({ component, totalConnections }) => (
              <div
                key={component.component_id}
                className="bg-[#0B1D33] border border-slate-700/60 rounded-lg px-3 py-2.5 text-xs flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-white">
                    {component.component_name}{' '}
                    <span className="font-mono text-sky-400">({component.component_id})</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {component.inDegree} dependent consumers • {component.outDegree} outgoing calls •{' '}
                    {formatRedundancy(component.redundancy)}
                  </div>
                </div>
                <span className="font-mono font-bold text-white bg-[#071426] px-2.5 py-1 rounded border border-slate-700">
                  {totalConnections} edges
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#38BDF8]" />
            Teams Responsible for Critical & High Systems
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Count of critical, high-priority, and single-redundancy components by owner team
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.teamStats} margin={{ top: 8, right: 12, left: -16, bottom: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                <XAxis
                  dataKey="team"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1D33',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="critical" name="Critical" fill="#EF4444" radius={[3, 3, 0, 0]} />
                <Bar dataKey="high" name="High" fill="#F59E0B" radius={[3, 3, 0, 0]} />
                <Bar dataKey="spofs" name="No Redundancy" fill="#38BDF8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
