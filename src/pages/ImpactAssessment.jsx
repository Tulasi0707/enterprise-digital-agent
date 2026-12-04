import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Play, ShieldAlert, Sparkles } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import { ImpactBadge } from '../components/common/Badges.jsx';
import { formatScenarioType } from '../utils/formatters.js';

export const ImpactAssessment = () => {
  const navigate = useNavigate();
  const { selectedScenarioId, activeBundle, activeSimulation, runScenarioSimulation } =
    useEnterprise();

  const sim =
    activeSimulation && activeSimulation.scenarioId === selectedScenarioId ? activeSimulation : null;

  if (!sim) {
    return (
      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-[#2388E8]/15 border border-[#2388E8]/35 text-[#38BDF8] flex items-center justify-center mx-auto">
          <Bot className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-white">Impact Assessment for {selectedScenarioId}</h2>
        <p className="text-xs text-slate-300 max-w-lg mx-auto">
          Run a local simulation on <span className="font-mono text-sky-400">{selectedScenarioId}</span> ({activeBundle?.scenario.business_domain}) to generate explainable blast-radius scoring, business function impact, and rule-based recommendations.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => runScenarioSimulation({ scenarioId: selectedScenarioId })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" /> Run Assessment Now
          </button>
          <button
            type="button"
            onClick={() => navigate('/operator/simulation')}
            className="px-4 py-2 rounded-lg bg-[#0B1D33] hover:bg-slate-800 border border-slate-700 text-xs text-slate-200"
          >
            Open Walkthrough
          </button>
        </div>
      </div>
    );
  }

  const scoreBreakdownData = [
    { name: 'Direct (0.55)', score: sim.impactClassification.directScoreComponent },
    { name: 'Indirect (0.30)', score: sim.impactClassification.indirectScoreComponent },
    { name: 'Criticality (0.15)', score: sim.impactClassification.criticalityScoreComponent },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-sky-400">
            {sim.simulationId} • {formatScenarioType(sim.scenarioType)}
          </div>
          <h2 className="text-xl font-bold text-white mt-0.5">
            Explainable AI Impact Assessment ({sim.scenarioId})
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Trigger: <strong className="text-white">{sim.triggerComponentId}</strong> ({sim.failureMode.toUpperCase()}) • Rules Applied: {sim.appliedRuleIds.join(', ')}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <ImpactBadge level={sim.impactClassification.overallLevel} size="md" />
          <div className="text-right">
            <div className="text-xs text-slate-400">Composite Score</div>
            <div className="text-xl font-bold text-white font-mono">
              {sim.impactClassification.compositeScore}/100
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#102943] border border-slate-700/60 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#38BDF8]" /> Executive Impact Narrative
            </h3>
            <span className="text-xs font-mono text-emerald-300">
              Model Confidence: {sim.confidenceScorePct}%
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed bg-[#071426] border border-slate-800 rounded-lg p-3.5">
            {sim.aiSummary}
          </p>

          <div>
            <h4 className="text-xs font-semibold text-slate-300 mb-1.5">
              Customer Impact Hint vs Simulated Business Impact
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-3">
                <div className="text-[11px] text-slate-400 mb-1">Scenario Input Hint</div>
                <div className="text-slate-200">{activeBundle?.scenario.customer_impact_hint}</div>
              </div>
              <div className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-3">
                <div className="text-[11px] text-slate-400 mb-1">Simulated Business Functions</div>
                <div className="text-white font-semibold">
                  {sim.blastRadius.impactedBusinessFunctions.length > 0
                    ? sim.blastRadius.impactedBusinessFunctions
                        .map((b) => `${b.component.component_name} (${b.impactLevel})`)
                        .join(', ')
                    : 'No leaf business functions directly degraded'}
                </div>
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-400 pt-2 border-t border-slate-700/60">
            <strong className="text-slate-300">Confidence Rationale:</strong> {sim.confidenceRationale}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#102943] border border-slate-700/60 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-1">SIM-GLOBAL-001 Score Breakdown</h3>
            <p className="text-xs text-slate-400 mb-3">
              Weighted contribution to composite severity score
            </p>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scoreBreakdownData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" horizontal={false} />
                  <XAxis type="number" domain={[0, 60]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#e2e8f0', fontSize: 11 }} width={105} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B1D33',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="score" name="Weighted Points" fill="#2388E8" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-3 bg-[#071426] border border-slate-800 rounded-lg p-3 text-xs">
            <div className="font-semibold text-amber-300 flex items-center gap-1.5 mb-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Known Model Limitations
            </div>
            <ul className="list-disc list-inside text-slate-400 space-y-0.5">
              {sim.knownLimitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-white">
          Evidence-Grounded Recommendations ({sim.recommendations.length})
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {sim.recommendations.map((rec) => (
            <div
              key={rec.id}
              className="bg-[#0B1D33] border border-slate-700/70 rounded-xl p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#38BDF8]">{rec.id}</span>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-300 font-semibold">
                  {rec.confidenceLevel} ({rec.confidenceScorePct}%)
                </span>
              </div>
              <h4 className="text-sm font-bold text-white">{rec.title}</h4>
              <p className="text-slate-200">{rec.recommendation}</p>
              <p className="text-slate-400">
                <strong className="text-slate-300">Rationale:</strong> {rec.reason}
              </p>
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <div className="text-[10px] uppercase text-slate-400">Supporting Path Trace</div>
                {rec.dependencyPathEvidence.map((p, i) => (
                  <div key={i} className="font-mono text-[11px] text-amber-300 bg-[#071426] px-2 py-1 rounded">
                    {p}
                  </div>
                ))}
                <div className="text-[11px] text-slate-400">
                  <strong className="text-slate-300">Assumptions:</strong> {rec.relevantAssumptions.join(' ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
