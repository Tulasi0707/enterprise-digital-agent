import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  AppWindow,
  ArrowUpDown,
  Cpu,
  Database,
  GitFork,
  History,
  Play,
  Search,
  ShieldAlert,
  Webhook,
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
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import { MetricCard } from '../components/common/MetricCard.jsx';
import {
  HealthBadge,
  ImpactBadge,
  PriorityBadge,
  WorkflowStatusBadge,
} from '../components/common/Badges.jsx';
import { buildGraphTopology } from '../engine/graphBuilder.js';
import { detectSpofs } from '../engine/spofDetector.js';
import {
  formatDateTime,
  formatFailureMode,
  formatRedundancy,
  formatScenarioType,
} from '../utils/formatters.js';

import { useAuth } from '../hooks/AuthContext.jsx';
import { ROLES } from '../services/authService.js';

export const Overview = ({ readOnly = false }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOperator = user?.role === ROLES.OPERATOR && !readOnly;
  const routePrefix =
    user?.role === ROLES.ADMIN
      ? '/admin'
      : user?.role === ROLES.VIEWER_MANAGER
        ? '/viewer'
        : '/operator';
  const {
    scenarios,
    activeBundle,
    allCaseBundles,
    historicalIncidents,
    auditEntries,
    scenarioStates,
    selectScenario,
    runScenarioSimulation,
  } = useEnterprise();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortField, setSortField] = useState('scenario_id');
  const [sortAsc, setSortAsc] = useState(true);

  const metrics = useMemo(() => {
    const comps = activeBundle?.components ?? [];
    const deps = activeBundle?.dependencies ?? [];
    const topology = buildGraphTopology(comps, deps);
    const spofs = detectSpofs(topology, comps);

    const totalApps = comps.filter((c) => c.component_type === 'application').length;
    const totalApis = comps.filter((c) => c.component_type === 'api').length;
    const totalDbs = comps.filter((c) => c.component_type === 'database').length;
    const criticalComps = comps.filter((c) => c.business_criticality === 'critical').length;

    const totalAcrossAllModels = allCaseBundles.reduce((s, b) => s + b.components.length, 0);
    const totalDepsAcrossAllModels = allCaseBundles.reduce((s, b) => s + b.dependencies.length, 0);

    return {
      totalComponents: comps.length,
      totalAcrossAllModels,
      totalApps,
      totalApis,
      totalDbs,
      totalDependencies: deps.length,
      totalDepsAcrossAllModels,
      criticalComponents: criticalComps,
      activeSimulations: auditEntries.length,
      identifiedSpofs: spofs.length,
      spofs,
    };
  }, [activeBundle, allCaseBundles, auditEntries.length]);

  const healthSummaryData = useMemo(() => {
    const comps = activeBundle?.components ?? [];
    return comps
      .filter((c) => c.component_type !== 'business_function')
      .map((c) => ({
        name: c.component_id.replace(/^(APP-|DB-|INF-|VEN-|CLOUD-)/, ''),
        latency: c.health.p95_latency_ms,
        errorRate: c.health.error_rate_pct,
        status: c.health.baseline_status,
      }));
  }, [activeBundle]);

  const highRiskDeps = useMemo(() => {
    const deps = activeBundle?.dependencies ?? [];
    return deps.filter((d) => d.strength === 'hard' && d.slo_sensitivity === 'high');
  }, [activeBundle]);

  const criticalSystems = useMemo(() => {
    return (activeBundle?.components ?? []).filter((c) => c.business_criticality === 'critical');
  }, [activeBundle]);

  const readinessStats = useMemo(() => {
    const comps = activeBundle?.components ?? [];
    const healthyCount = comps.filter((c) => c.health.baseline_status === 'healthy').length;
    const activeActiveCount = comps.filter((c) => c.redundancy === 'active_active').length;
    const avgRto =
      comps.length > 0
        ? Math.round(comps.reduce((acc, c) => acc + c.rto_minutes, 0) / comps.length)
        : 0;
    const slaTarget = activeBundle?.scenario.target_recovery_sla_minutes ?? 30;
    const withinSla = comps.filter((c) => c.rto_minutes <= slaTarget).length;
    return {
      healthyPct: comps.length > 0 ? Math.round((healthyCount / comps.length) * 100) : 0,
      healthyCount,
      totalCount: comps.length,
      activeActiveCount,
      avgRto,
      slaTarget,
      withinSla,
    };
  }, [activeBundle]);

  const filteredScenarios = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = scenarios.filter((s) => {
      const matchesQ =
        !q ||
        s.scenario_id.toLowerCase().includes(q) ||
        s.business_domain.toLowerCase().includes(q) ||
        s.trigger_component_id.toLowerCase().includes(q) ||
        s.initial_assumption.toLowerCase().includes(q);
      const matchesType = typeFilter === 'all' || s.scenario_type === typeFilter;
      const matchesPriority = priorityFilter === 'all' || s.simulation_priority === priorityFilter;
      return matchesQ && matchesType && matchesPriority;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'target_recovery_sla_minutes') {
        cmp = a.target_recovery_sla_minutes - b.target_recovery_sla_minutes;
      } else {
        cmp = String(a[sortField]).localeCompare(String(b[sortField]));
      }
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [scenarios, search, typeFilter, priorityFilter, sortField, sortAsc]);

  const handleOpenWalkthrough = async (scenario, autoSimulate = false) => {
    await selectScenario(scenario.scenario_id);
    if (isOperator) {
      if (autoSimulate) {
        await runScenarioSimulation({ scenarioId: scenario.scenario_id });
      }
      navigate('/operator/simulation');
    } else if (user?.role === ROLES.VIEWER_MANAGER) {
      navigate('/viewer/reports');
    } else {
      navigate('/admin/systems');
    }
  };

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#0B1D33] via-[#102943] to-[#0B1D33] border border-slate-700/60 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-[#38BDF8]">
            Enterprise Resilience Control Center • Active Model: {activeBundle?.scenario.scenario_id}
          </div>
          <h2 className="text-xl font-bold text-white mt-1">
            Enterprise Digital Twin Overview
          </h2>
          <p className="text-sm text-slate-300 mt-0.5 max-w-3xl">
            Real-time topology visibility across {scenarios.length} synthetic failure scenarios,{' '}
            {historicalIncidents.length} historical incident precedents, and local rule-based blast-radius simulation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              navigate(
                routePrefix === '/admin' ? '/admin/systems' : `${routePrefix}/dependency-graph`,
              )
            }
            className="px-3.5 py-2 rounded-lg bg-[#071426] hover:bg-slate-900 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors"
          >
            {routePrefix === '/admin' ? 'Inspect Systems' : 'Inspect Topology Graph'}
          </button>
          {isOperator && (
            <button
              type="button"
              onClick={() => navigate('/operator/simulation')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold transition-colors shadow-lg shadow-[#2388E8]/25"
            >
              <Play className="w-3.5 h-3.5" />
              Launch Simulation Walkthrough
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Enterprise Components"
          value={metrics.totalComponents}
          sublabel={`${metrics.totalAcrossAllModels} records across 20 cases`}
          icon={Cpu}
          accent="blue"
          onClick={
            routePrefix === '/admin'
              ? () => navigate('/admin/systems')
              : isOperator
                ? () => navigate('/operator/components')
                : undefined
          }
        />
        <MetricCard
          label="Applications"
          value={metrics.totalApps}
          sublabel="Digital Channel, Payments, Risk"
          icon={AppWindow}
          accent="cyan"
        />
        <MetricCard
          label="APIs"
          value={metrics.totalApis}
          sublabel="Enterprise API Gateway"
          icon={Webhook}
          accent="purple"
        />
        <MetricCard
          label="Databases"
          value={metrics.totalDbs}
          sublabel="Customer Core Data Store"
          icon={Database}
          accent="amber"
        />
        <MetricCard
          label="Dependencies"
          value={metrics.totalDependencies}
          sublabel={`${metrics.totalDepsAcrossAllModels} edges across 20 models`}
          icon={GitFork}
          accent="blue"
          onClick={
            routePrefix !== '/admin' ? () => navigate(`${routePrefix}/dependency-graph`) : undefined
          }
        />
        <MetricCard
          label="Critical Components"
          value={metrics.criticalComponents}
          sublabel="Tier-1 business critical nodes"
          icon={AlertOctagon}
          accent="red"
        />
        <MetricCard
          label="Simulations Executed"
          value={metrics.activeSimulations}
          sublabel="Stored in local audit trail"
          icon={Activity}
          accent="green"
          onClick={
            routePrefix === '/admin'
              ? () => navigate('/admin/activity')
              : () => navigate(`${routePrefix}/audit-trail`)
          }
        />
        <MetricCard
          label="Identified SPOFs"
          value={metrics.identifiedSpofs}
          sublabel="No-redundancy critical bottlenecks"
          icon={ShieldAlert}
          accent="red"
          onClick={
            routePrefix === '/viewer'
              ? () => navigate('/viewer/resilience-insights')
              : isOperator
                ? () => navigate('/operator/resilience')
                : undefined
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">
                Enterprise Health Summary ({activeBundle?.scenario.scenario_id})
              </h3>
              <p className="text-xs text-slate-400">
                Baseline P95 latency (ms) & health state from service_health.json
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded bg-[#071426] text-emerald-400 border border-emerald-500/30">
              {readinessStats.healthyCount}/{readinessStats.totalCount} Healthy ({readinessStats.healthyPct}%)
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={healthSummaryData} margin={{ top: 8, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} unit="ms" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1D33',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="latency" name="P95 Latency (ms)" radius={[4, 4, 0, 0]}>
                  {healthSummaryData.map((entry, idx) => (
                    <Cell
                      key={`cell-${idx}`}
                      fill={entry.status === 'degraded' ? '#F59E0B' : '#2388E8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-white">Recovery Readiness</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Component RTO readiness vs {readinessStats.slaTarget}m scenario SLA
            </p>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-[#071426]/80 border border-slate-700/70 rounded-lg p-3">
                <div className="text-[11px] text-slate-400">Mean Component RTO</div>
                <div className="text-xl font-bold text-white mt-0.5">{readinessStats.avgRto} min</div>
              </div>
              <div className="bg-[#071426]/80 border border-slate-700/70 rounded-lg p-3">
                <div className="text-[11px] text-slate-400">Active-Active Nodes</div>
                <div className="text-xl font-bold text-emerald-400 mt-0.5">
                  {readinessStats.activeActiveCount}/{readinessStats.totalCount}
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Critical Systems ({criticalSystems.length})
            </h4>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {criticalSystems.map((c) => (
                <div
                  key={c.component_id}
                  className="flex items-center justify-between text-xs bg-[#0B1D33] border border-slate-700/60 rounded-lg px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{c.component_name}</div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {formatRedundancy(c.redundancy)} • RTO {c.rto_minutes}m
                    </div>
                  </div>
                  <HealthBadge status={c.health.baseline_status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">High-Risk Dependencies</h3>
            <span className="text-[11px] font-mono text-red-400">{highRiskDeps.length} Hard+High SLO</span>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {highRiskDeps.map((d, i) => (
              <div
                key={`${d.from_component_id}-${d.to_component_id}-${i}`}
                className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-2.5 text-xs"
              >
                <div className="font-mono text-slate-100 font-semibold">
                  {d.from_component_id} → {d.to_component_id}
                </div>
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400">
                  <span className="capitalize">{d.dependency_type.replace('_', ' ')}</span>
                  <span className="text-red-400 font-semibold uppercase">
                    {d.strength} • {d.slo_sensitivity} SLO
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#38BDF8]" /> Recent Simulations
            </h3>
            <button
              type="button"
              onClick={() =>
                navigate(routePrefix === '/admin' ? '/admin/activity' : `${routePrefix}/audit-trail`)
              }
              className="text-xs text-[#38BDF8] hover:underline"
            >
              View All
            </button>
          </div>
          {auditEntries.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center text-xs text-slate-400 border border-dashed border-slate-700 rounded-lg p-4">
              <p>No simulations executed yet in this browser session.</p>
              {isOperator && (
                <button
                  type="button"
                  onClick={() => navigate('/operator/simulation')}
                  className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#2388E8] text-white font-semibold"
                >
                  Run First Simulation
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {auditEntries.slice(0, 5).map((entry) => (
                <div
                  key={entry.simulationId}
                  className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-2.5 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">
                      {entry.scenarioId} • {entry.triggerComponentId}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatDateTime(entry.timestamp)} • Blast: {entry.blastRadiusCount} nodes
                    </div>
                  </div>
                  <ImpactBadge level={entry.impactClassification} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">Historical Incident Precedents</h3>
            <span className="text-[11px] text-slate-400">{historicalIncidents.length} records</span>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {historicalIncidents.slice(0, 5).map((inc) => (
              <div
                key={inc.historical_incident_id}
                className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-sky-400">
                    {inc.historical_incident_id}
                  </span>
                  <ImpactBadge level={inc.historical_impact_level} />
                </div>
                <div className="font-medium text-slate-200 mt-1">{inc.trigger_pattern}</div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  Path: {inc.key_dependency_path}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-white">
              Failure Scenarios ({filteredScenarios.length} of {scenarios.length})
            </h3>
            <p className="text-xs text-slate-400">
              Loaded directly from 02_current_scenarios/CASE-001..020.json. Click any scenario to open its walkthrough.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, domain, component..."
                className="bg-[#071426] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#2388E8] w-56"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-[#2388E8]"
            >
              <option value="all">All Scenario Types</option>
              <option value="application_outage">Application Outage</option>
              <option value="database_failure">Database Failure</option>
              <option value="cloud_region_disruption">Cloud Region Disruption</option>
              <option value="vendor_outage">Vendor Outage</option>
              <option value="deployment_failure">Deployment Failure</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-[#2388E8]"
            >
              <option value="all">All Priorities</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
              <option value="P3">P3</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-700/80 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('scenario_id')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Scenario ID <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3">Scenario Type</th>
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('business_domain')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Business Domain <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3">Trigger Component</th>
                <th className="py-2.5 px-3">Failure Mode</th>
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('simulation_priority')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Priority <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('target_recovery_sla_minutes')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Recovery SLA <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3">Initial Assumption</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredScenarios.map((s) => {
                const state = scenarioStates[s.scenario_id];
                return (
                  <tr
                    key={s.scenario_id}
                    onClick={() => handleOpenWalkthrough(s, false)}
                    className="hover:bg-[#163656]/60 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3 font-mono font-bold text-[#38BDF8]">
                      {s.scenario_id}
                    </td>
                    <td className="py-3 px-3 text-slate-200">{formatScenarioType(s.scenario_type)}</td>
                    <td className="py-3 px-3 font-medium text-white">{s.business_domain}</td>
                    <td className="py-3 px-3 font-mono text-slate-200">{s.trigger_component_id}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[11px]">
                        {formatFailureMode(s.trigger_failure_mode)}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <PriorityBadge priority={s.simulation_priority} />
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-200">
                      {s.target_recovery_sla_minutes} min
                    </td>
                    <td className="py-3 px-3 text-slate-400 max-w-xs truncate" title={s.initial_assumption}>
                      {s.initial_assumption}
                    </td>
                    <td className="py-3 px-3">
                      <WorkflowStatusBadge status={state?.status ?? 'NOT_STARTED'} />
                    </td>
                    <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {isOperator ? (
                        <button
                          type="button"
                          onClick={() => handleOpenWalkthrough(s, true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#2388E8] hover:bg-sky-500 text-white font-semibold text-[11px] transition-colors"
                        >
                          <Play className="w-3 h-3" /> Simulate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenWalkthrough(s, false)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0B1D33] hover:bg-slate-800 text-sky-300 border border-slate-700 font-semibold text-[11px] transition-colors"
                        >
                          Inspect
                        </button>
                      )}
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
