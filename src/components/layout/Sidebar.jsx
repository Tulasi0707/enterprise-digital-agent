import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GitBranch,
  History,
  LayoutDashboard,
  Layers,
  ListChecks,
  Network,
  PlayCircle,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { useEnterprise } from '../../hooks/useEnterpriseContext.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/scenarios', label: 'Scenario Dashboard', icon: Layers },
  { to: '/graph', label: 'Dependency Graph', icon: Network },
  { to: '/walkthrough', label: 'Simulation Walkthrough', icon: PlayCircle },
  { to: '/components', label: 'Component Explorer', icon: Cpu },
  { to: '/impact', label: 'Impact Assessment', icon: AlertTriangle },
  { to: '/recovery', label: 'Recovery Planning', icon: ListChecks },
  { to: '/resilience', label: 'Resilience Insights', icon: ShieldAlert },
  { to: '/what-if', label: 'What-If Comparison', icon: Scale },
  { to: '/audit', label: 'Audit Trail', icon: History },
];

export const Sidebar = ({ collapsed, onToggle }) => {
  const { selectedScenarioId, activeSimulation, auditEntries } = useEnterprise();

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex flex-col bg-[#0B1D33] border-r border-slate-800/80 transition-all duration-200 ${
        collapsed ? 'w-[70px]' : 'w-64'
      }`}
    >
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#2388E8]/20 border border-[#2388E8]/40 flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 text-[#38BDF8]" />
            </div>
            <div className="truncate">
              <div className="text-xs font-bold tracking-wider text-white uppercase truncate">
                Digital Twin
              </div>
              <div className="text-[10px] text-sky-400/90 font-medium truncate">
                UC06 Resilience Ops
              </div>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 mx-auto rounded-lg bg-[#2388E8]/20 border border-[#2388E8]/40 flex items-center justify-center">
            <Activity className="w-4 h-4 text-[#38BDF8]" />
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex items-center justify-center w-6 h-6 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#2388E8]/20 text-white border border-[#2388E8]/40 shadow-sm shadow-[#2388E8]/10'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-[#102943]/70 border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0 text-[#38BDF8]" />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && item.to === '/audit' && auditEntries.length > 0 && (
                <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                  {auditEntries.length}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="p-3 border-t border-slate-800/80 bg-[#071426]/60">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
            <span className="flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-[#38BDF8]" />
              Active Case
            </span>
            <span className="font-mono font-semibold text-white">{selectedScenarioId}</span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Simulation</span>
            <span
              className={`font-semibold ${
                activeSimulation ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              {activeSimulation ? activeSimulation.impactClassification.overallLevel : 'Baseline'}
            </span>
          </div>
        </div>
      )}
    </aside>
  );
};
