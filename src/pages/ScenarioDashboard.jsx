import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpDown, ExternalLink, Play, Search } from 'lucide-react';
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import {
  DecisionBadge,
  ImpactBadge,
  PriorityBadge,
  WorkflowStatusBadge,
} from '../components/common/Badges.jsx';
import { formatFailureMode, formatScenarioType } from '../utils/formatters.js';

export const ScenarioDashboard = () => {
  const navigate = useNavigate();
  const { scenarios, scenarioStates, selectScenario, runScenarioSimulation } = useEnterprise();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = scenarios.filter((s) => {
      const st = scenarioStates[s.scenario_id]?.status ?? 'NOT_STARTED';
      const matchesQ =
        !q ||
        s.scenario_id.toLowerCase().includes(q) ||
        s.business_domain.toLowerCase().includes(q) ||
        s.trigger_component_id.toLowerCase().includes(q);
      const matchesType = typeFilter === 'all' || s.scenario_type === typeFilter;
      const matchesPrio = priorityFilter === 'all' || s.simulation_priority === priorityFilter;
      const matchesStatus = statusFilter === 'all' || st === statusFilter;
      return matchesQ && matchesType && matchesPrio && matchesStatus;
    });
    list.sort((a, b) =>
      sortAsc ? a.scenario_id.localeCompare(b.scenario_id) : b.scenario_id.localeCompare(a.scenario_id),
    );
    return list;
  }, [scenarios, scenarioStates, search, typeFilter, priorityFilter, statusFilter, sortAsc]);

  const handleSimulateRow = async (scenarioId) => {
    await runScenarioSimulation({ scenarioId });
    navigate('/operator/simulation');
  };

  const handleOpenRow = async (scenarioId) => {
    await selectScenario(scenarioId);
    navigate('/operator/simulation');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Scenario Dashboard</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            All 20 synthetic incident cases from 02_current_scenarios/ with live simulation status, AI impact classification, and human review decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter scenarios..."
              className="bg-[#0B1D33] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#2388E8] w-48"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-[#0B1D33] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-[#2388E8]"
          >
            <option value="all">All Types</option>
            <option value="application_outage">Application Outage</option>
            <option value="database_failure">Database Failure</option>
            <option value="cloud_region_disruption">Cloud Region Disruption</option>
            <option value="vendor_outage">Vendor Outage</option>
            <option value="deployment_failure">Deployment Failure</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-[#0B1D33] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-[#2388E8]"
          >
            <option value="all">All Priorities</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
            <option value="P3">P3</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#0B1D33] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-[#2388E8]"
          >
            <option value="all">All Statuses</option>
            <option value="NOT_STARTED">NOT STARTED</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="REVIEW_PENDING">REVIEW PENDING</option>
            <option value="SIMULATED">SIMULATED</option>
          </select>
        </div>
      </div>

      <div className="bg-[#102943] border border-slate-700/60 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0B1D33] border-b border-slate-700 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => setSortAsc((v) => !v)}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Scenario ID <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">Scenario Type</th>
                <th className="py-3 px-3">Triggered Component</th>
                <th className="py-3 px-3">Failure Mode</th>
                <th className="py-3 px-3">Business Domain</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">SLA</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">AI Impact Level</th>
                <th className="py-3 px-3">Human Decision</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.map((s) => {
                const st = scenarioStates[s.scenario_id];
                return (
                  <tr
                    key={s.scenario_id}
                    onClick={() => handleOpenRow(s.scenario_id)}
                    className="hover:bg-[#163656]/60 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3 font-mono font-bold text-[#38BDF8]">
                      {s.scenario_id}
                    </td>
                    <td className="py-3 px-3 text-slate-200">{formatScenarioType(s.scenario_type)}</td>
                    <td className="py-3 px-3 font-mono text-white">{s.trigger_component_id}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[11px]">
                        {formatFailureMode(s.trigger_failure_mode)}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-medium text-white">{s.business_domain}</td>
                    <td className="py-3 px-3">
                      <PriorityBadge priority={s.simulation_priority} />
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">
                      {s.target_recovery_sla_minutes}m
                    </td>
                    <td className="py-3 px-3">
                      <WorkflowStatusBadge status={st?.status ?? 'NOT_STARTED'} />
                    </td>
                    <td className="py-3 px-3">
                      {st?.lastImpactLevel ? (
                        <ImpactBadge level={st.lastImpactLevel} />
                      ) : (
                        <span className="text-slate-500 italic">Not simulated</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <DecisionBadge decision={st?.humanDecision ?? 'PENDING'} />
                    </td>
                    <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSimulateRow(s.scenario_id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#2388E8] hover:bg-sky-500 text-white font-semibold text-[11px] transition-colors"
                        >
                          <Play className="w-3 h-3" /> Simulate
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenRow(s.scenario_id)}
                          title="Open Walkthrough"
                          className="p-1.5 rounded bg-[#0B1D33] hover:bg-slate-800 text-slate-300 border border-slate-700"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
