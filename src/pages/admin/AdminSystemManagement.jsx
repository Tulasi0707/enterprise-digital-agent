import React, { useState } from 'react';
import { Cpu, Layers } from 'lucide-react';
import { ComponentExplorer } from '../ComponentExplorer.jsx';
import { useEnterprise } from '../../hooks/useEnterpriseContext.jsx';
import { PriorityBadge, WorkflowStatusBadge } from '../../components/common/Badges.jsx';
import { formatFailureMode, formatScenarioType } from '../../utils/formatters.js';

export const AdminSystemManagement = () => {
  const [tab, setTab] = useState('components');
  const { scenarios, scenarioStates, selectScenario } = useEnterprise();

  return (
    <div className="space-y-5">
      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Enterprise System &amp; Scenario Governance</h2>
          <p className="text-xs text-slate-400">
            Inspect all modeled components and synthetic scenarios across the 20 datasets. Original JSON datasets remain intact.
          </p>
        </div>
        <div className="inline-flex rounded-lg bg-[#071426] p-1 border border-slate-700 self-start">
          <button
            type="button"
            onClick={() => setTab('components')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${
              tab === 'components' ? 'bg-[#2388E8] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" /> Components Catalog
          </button>
          <button
            type="button"
            onClick={() => setTab('scenarios')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${
              tab === 'scenarios' ? 'bg-[#2388E8] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Scenarios Catalog ({scenarios.length})
          </button>
        </div>
      </div>

      {tab === 'components' ? (
        <ComponentExplorer readOnly />
      ) : (
        <div className="bg-[#102943] border border-slate-700/60 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0B1D33] border-b border-slate-700 text-slate-400 uppercase text-[11px]">
                  <th className="py-3 px-3">Scenario ID</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Domain</th>
                  <th className="py-3 px-3">Trigger Component</th>
                  <th className="py-3 px-3">Failure Mode</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3">SLA</th>
                  <th className="py-3 px-3">Workflow Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {scenarios.map((s) => (
                  <tr
                    key={s.scenario_id}
                    onClick={() => selectScenario(s.scenario_id)}
                    className="hover:bg-[#163656]/50 cursor-pointer"
                  >
                    <td className="py-3 px-3 font-mono font-bold text-[#38BDF8]">{s.scenario_id}</td>
                    <td className="py-3 px-3 text-slate-200">{formatScenarioType(s.scenario_type)}</td>
                    <td className="py-3 px-3 text-white font-medium">{s.business_domain}</td>
                    <td className="py-3 px-3 font-mono text-slate-200">{s.trigger_component_id}</td>
                    <td className="py-3 px-3 font-mono text-amber-300">
                      {formatFailureMode(s.trigger_failure_mode)}
                    </td>
                    <td className="py-3 px-3">
                      <PriorityBadge priority={s.simulation_priority} />
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">
                      {s.target_recovery_sla_minutes}m
                    </td>
                    <td className="py-3 px-3">
                      <WorkflowStatusBadge
                        status={scenarioStates[s.scenario_id]?.status ?? 'NOT_STARTED'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
