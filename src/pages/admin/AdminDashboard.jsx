import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AppWindow,
  Cpu,
  Database,
  ScrollText,
  Shield,
  Users,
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
import { useAuth } from '../../hooks/AuthContext.jsx';
import { useEnterprise } from '../../hooks/useEnterpriseContext.jsx';
import { MetricCard } from '../../components/common/MetricCard.jsx';
import { ImpactBadge } from '../../components/common/Badges.jsx';
import { ROLE_LABELS } from '../../services/authService.js';
import { formatDateTime } from '../../utils/formatters.js';

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const { users, activityLogs } = useAuth();
  const { activeBundle, allCaseBundles, auditEntries, scenarios } = useEnterprise();

  const stats = useMemo(() => {
    const comps = activeBundle?.components ?? [];
    const activeUsers = users.filter((u) => u.status === 'ACTIVE').length;
    const totalApps = comps.filter((c) => c.component_type === 'application').length;
    const totalApis = comps.filter((c) => c.component_type === 'api').length;
    const totalDbs = comps.filter((c) => c.component_type === 'database').length;
    const totalCompsAcrossCases = allCaseBundles.reduce((s, b) => s + b.components.length, 0);

    const healthChart = comps
      .filter((c) => c.component_type !== 'business_function')
      .map((c) => ({
        name: c.component_id.replace(/^(APP-|DB-|INF-|VEN-|CLOUD-)/, ''),
        latency: c.health.p95_latency_ms,
        status: c.health.baseline_status,
      }));

    return {
      totalUsers: users.length,
      activeUsers,
      totalComponents: comps.length,
      totalCompsAcrossCases,
      totalApps,
      totalApis,
      totalDbs,
      healthChart,
    };
  }, [users, activeBundle, allCaseBundles]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0B1D33] via-[#102943] to-[#0B1D33] border border-slate-700/60 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" /> Administrator Governance Portal
          </div>
          <h2 className="text-xl font-bold text-white mt-1">Admin Control Dashboard</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Manage registered platform users, assign roles, inspect enterprise architecture catalogs across {scenarios.length} cases, and monitor system activity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/admin/users')}
            className="px-3.5 py-2 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
          >
            Manage Users
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/systems')}
            className="px-3.5 py-2 rounded-lg bg-[#071426] hover:bg-slate-900 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors"
          >
            Manage Systems
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          label="Total Users"
          value={stats.totalUsers}
          sublabel={`${stats.activeUsers} active accounts`}
          icon={Users}
          accent="purple"
          onClick={() => navigate('/admin/users')}
        />
        <MetricCard
          label="Enterprise Components"
          value={stats.totalComponents}
          sublabel={`${stats.totalCompsAcrossCases} across 20 cases`}
          icon={Cpu}
          accent="blue"
          onClick={() => navigate('/admin/systems')}
        />
        <MetricCard
          label="Applications"
          value={stats.totalApps}
          sublabel="Edge & core services"
          icon={AppWindow}
          accent="cyan"
        />
        <MetricCard
          label="APIs"
          value={stats.totalApis}
          sublabel="Enterprise API Gateway"
          icon={Webhook}
          accent="blue"
        />
        <MetricCard
          label="Databases"
          value={stats.totalDbs}
          sublabel="Customer Core DB"
          icon={Database}
          accent="amber"
        />
      </div>

      {/* System Health Overview + Role Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-white">
                System Health Overview ({activeBundle?.scenario.scenario_id})
              </h3>
              <p className="text-xs text-slate-400">
                Baseline P95 latency (ms) across modeled enterprise components
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/systems')}
              className="text-xs text-[#38BDF8] hover:underline"
            >
              Inspect Systems →
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.healthChart} margin={{ top: 8, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} unit="ms" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1D33',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="latency" name="P95 Latency (ms)" radius={[4, 4, 0, 0]}>
                  {stats.healthChart.map((entry, idx) => (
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

        {/* Registered Users Summary */}
        <div className="lg:col-span-5 bg-[#102943] border border-slate-700/60 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Registered Demo Users</h3>
            <button
              type="button"
              onClick={() => navigate('/admin/users')}
              className="text-xs text-[#38BDF8] hover:underline"
            >
              Manage Roles →
            </button>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {users.map((u) => (
              <div
                key={u.id}
                className="bg-[#0B1D33] border border-slate-700/60 rounded-lg px-3 py-2.5 text-xs flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{u.name}</div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">{u.email}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-0.5 rounded bg-[#2388E8]/15 text-sky-300 border border-[#2388E8]/30 text-[10px] font-semibold">
                    {ROLE_LABELS[u.role]}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      u.status === 'ACTIVE'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-red-500/15 text-red-300'
                    }`}
                  >
                    {u.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User Activity + Recent Simulation Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ScrollText className="w-4 h-4 text-[#38BDF8]" /> Recent User & Platform Activity
            </h3>
            <button
              type="button"
              onClick={() => navigate('/admin/activity')}
              className="text-xs text-[#38BDF8] hover:underline"
            >
              Full Logs →
            </button>
          </div>
          {activityLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No platform activity logged yet.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {activityLogs.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-sky-400">{act.action}</span>
                    <span className="text-[10px] text-slate-400">
                      {formatDateTime(act.timestamp)}
                    </span>
                  </div>
                  <div className="text-slate-200 mt-1">{act.details}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Actor: {act.actorEmail} ({act.actorRole})
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" /> Recent Simulation Activity
            </h3>
            <span className="text-xs font-mono text-slate-400">{auditEntries.length} total runs</span>
          </div>
          {auditEntries.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No operator simulations have been executed in this browser session yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {auditEntries.slice(0, 6).map((entry) => (
                <div
                  key={entry.simulationId}
                  className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-2.5 text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-white">
                      {entry.scenarioId} • {entry.triggerComponentId} ({entry.failureMode})
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatDateTime(entry.timestamp)} • Blast: {entry.blastRadiusCount} nodes • Decision: {entry.humanDecision}
                    </div>
                  </div>
                  <ImpactBadge level={entry.overrideLevel ?? entry.impactClassification} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
