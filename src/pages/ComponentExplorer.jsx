import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import { ComponentDetailPanel } from '../components/graph/ComponentDetailPanel.jsx';
import { HealthBadge, ImpactBadge } from '../components/common/Badges.jsx';
import { ComponentTypeIcon } from '../components/common/ComponentTypeIcon.jsx';
import { formatComponentType, formatRedundancy } from '../utils/formatters.js';

export const ComponentExplorer = ({ readOnly = false }) => {
  const navigate = useNavigate();
  const {
    scenarios,
    selectedScenarioId,
    selectScenario,
    activeBundle,
    runScenarioSimulation,
  } = useEnterprise();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [criticalityFilter, setCriticalityFilter] = useState('all');
  const [teamFilter, setTeamFilter] = useState('all');
  const [redundancyFilter, setRedundancyFilter] = useState('all');
  const [healthFilter, setHealthFilter] = useState('all');
  const [selectedComp, setSelectedComp] = useState(null);

  const components = activeBundle?.components ?? [];
  const dependencies = activeBundle?.dependencies ?? [];

  const teams = useMemo(
    () => Array.from(new Set(components.map((c) => c.owner_team))).sort(),
    [components],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return components.filter((c) => {
      const matchesQ =
        !q ||
        c.component_id.toLowerCase().includes(q) ||
        c.component_name.toLowerCase().includes(q) ||
        c.owner_team.toLowerCase().includes(q);
      const matchesType = typeFilter === 'all' || c.component_type === typeFilter;
      const matchesCrit = criticalityFilter === 'all' || c.business_criticality === criticalityFilter;
      const matchesTeam = teamFilter === 'all' || c.owner_team === teamFilter;
      const matchesRed = redundancyFilter === 'all' || c.redundancy === redundancyFilter;
      const matchesHealth = healthFilter === 'all' || c.health.baseline_status === healthFilter;
      return matchesQ && matchesType && matchesCrit && matchesTeam && matchesRed && matchesHealth;
    });
  }, [components, search, typeFilter, criticalityFilter, teamFilter, redundancyFilter, healthFilter]);

  const handleSimulate = async (componentId) => {
    if (readOnly) return;
    await runScenarioSimulation({
      scenarioId: selectedScenarioId,
      triggerComponentId: componentId,
    });
    navigate('/operator/simulation');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Component Explorer ({selectedScenarioId})</h2>
          <p className="text-xs text-slate-400">
            Searchable inventory of all architecture components, owner teams, RTO targets, redundancy postures, and baseline health telemetry.
          </p>
        </div>

        <select
          value={selectedScenarioId}
          onChange={(e) => {
            setSelectedComp(null);
            selectScenario(e.target.value);
          }}
          className="bg-[#0B1D33] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white"
        >
          {scenarios.map((s) => (
            <option key={s.scenario_id} value={s.scenario_id}>
              {s.scenario_id} — {s.business_domain}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-4 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, or owner team..."
            className="w-full bg-[#071426] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
        >
          <option value="all">All Types</option>
          <option value="application">Application</option>
          <option value="api">API</option>
          <option value="database">Database</option>
          <option value="cloud_resource">Cloud Resource</option>
          <option value="infrastructure">Infrastructure</option>
          <option value="vendor_service">Vendor Service</option>
          <option value="business_function">Business Function</option>
        </select>

        <select
          value={criticalityFilter}
          onChange={(e) => setCriticalityFilter(e.target.value)}
          className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
        >
          <option value="all">All Criticality</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
        >
          <option value="all">All Owner Teams</option>
          {teams.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={redundancyFilter}
          onChange={(e) => setRedundancyFilter(e.target.value)}
          className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
        >
          <option value="all">All Redundancy</option>
          <option value="active_active">Active-Active</option>
          <option value="active_passive">Active-Passive</option>
          <option value="none">None</option>
        </select>

        <select
          value={healthFilter}
          onChange={(e) => setHealthFilter(e.target.value)}
          className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
        >
          <option value="all">All Health</option>
          <option value="healthy">Healthy</option>
          <option value="degraded">Degraded</option>
          <option value="down">Down</option>
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className={selectedComp ? 'xl:col-span-8' : 'xl:col-span-12'}>
          <div className="bg-[#102943] border border-slate-700/60 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0B1D33] border-b border-slate-700 text-slate-400 uppercase text-[11px]">
                    <th className="py-3 px-3">Component</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Owner Team</th>
                    <th className="py-3 px-3">Criticality</th>
                    <th className="py-3 px-3">RTO</th>
                    <th className="py-3 px-3">Redundancy</th>
                    <th className="py-3 px-3">Health</th>
                    <th className="py-3 px-3">Fan-In / Out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filtered.map((comp) => (
                    <tr
                      key={comp.component_id}
                      onClick={() => setSelectedComp(comp)}
                      className={`cursor-pointer transition-colors ${
                        selectedComp?.component_id === comp.component_id
                          ? 'bg-[#2388E8]/15'
                          : 'hover:bg-[#163656]/60'
                      }`}
                    >
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <ComponentTypeIcon type={comp.component_type} className="w-4 h-4 text-[#38BDF8]" />
                          <div>
                            <div className="font-semibold text-white">{comp.component_name}</div>
                            <div className="font-mono text-[11px] text-sky-400">{comp.component_id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-300">{formatComponentType(comp.component_type)}</td>
                      <td className="py-3 px-3 text-slate-200">{comp.owner_team}</td>
                      <td className="py-3 px-3">
                        <ImpactBadge level={comp.business_criticality} />
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-200">{comp.rto_minutes}m</td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-medium ${
                            comp.redundancy === 'none' ? 'text-red-400' : 'text-emerald-300'
                          }`}
                        >
                          {formatRedundancy(comp.redundancy)}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <HealthBadge status={comp.health.baseline_status} />
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-300">
                        {comp.inDegree} in / {comp.outDegree} out
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {selectedComp && (
          <div className="xl:col-span-4">
            <ComponentDetailPanel
              component={selectedComp}
              dependencies={dependencies}
              allComponents={components}
              onClose={() => setSelectedComp(null)}
              onSelectComponentId={(id) =>
                setSelectedComp(components.find((c) => c.component_id === id) ?? null)
              }
              onSimulateComponent={readOnly ? undefined : handleSimulate}
            />
          </div>
        )}
      </div>
    </div>
  );
};
