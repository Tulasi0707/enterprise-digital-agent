import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, RotateCcw, ShieldCheck, Play } from 'lucide-react';
import { useEnterprise } from '../../hooks/useEnterpriseContext.jsx';
import { ImpactBadge } from '../common/Badges.jsx';

export const TopBar = ({ onMobileToggle }) => {
  const navigate = useNavigate();
  const {
    scenarios,
    selectedScenarioId,
    selectScenario,
    activeSimulation,
    resetActiveSimulation,
  } = useEnterprise();

  const handleScenarioChange = async (e) => {
    await selectScenario(e.target.value);
  };

  return (
    <header className="h-16 bg-[#0B1D33]/95 backdrop-blur border-b border-slate-800/80 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMobileToggle}
          className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-[#102943]"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-sm sm:text-base font-bold tracking-wide text-white truncate">
              ENTERPRISE DIGITAL AGENT
            </h1>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <ShieldCheck className="w-3 h-3" />
              Human-in-the-Loop • Local Sandbox
            </span>
          </div>
          <p className="text-xs text-slate-400 truncate">Predict. Simulate. Prevent Failures.</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {activeSimulation && (
          <div className="hidden xl:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#102943] border border-slate-700/70">
            <span className="text-[11px] text-slate-400">Active Impact:</span>
            <ImpactBadge level={activeSimulation.impactClassification.overallLevel} />
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <label htmlFor="global-case-select" className="hidden sm:inline text-xs text-slate-400">
            Case:
          </label>
          <select
            id="global-case-select"
            value={selectedScenarioId}
            onChange={handleScenarioChange}
            className="bg-[#102943] border border-slate-700 text-slate-100 text-xs font-mono rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2388E8]"
          >
            {scenarios.map((s) => (
              <option key={s.scenario_id} value={s.scenario_id}>
                {s.scenario_id} — {s.business_domain}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => navigate('/walkthrough')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold transition-colors shadow-sm shadow-[#2388E8]/30"
        >
          <Play className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Walkthrough</span>
        </button>

        {activeSimulation && (
          <button
            type="button"
            onClick={resetActiveSimulation}
            title="Reset active simulation to baseline"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#102943] hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>
        )}
      </div>
    </header>
  );
};
