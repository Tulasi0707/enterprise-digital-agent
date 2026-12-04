import React, { useState } from 'react';
import { Bot, Eye, FileBarChart2, Layers, ShieldAlert } from 'lucide-react';
import { useEnterprise } from '../../hooks/useEnterpriseContext.jsx';
import { DecisionBadge, ImpactBadge } from '../../components/common/Badges.jsx';
import { formatDateTime, formatFailureMode, formatScenarioType } from '../../utils/formatters.js';

export const ViewerReports = () => {
  const { auditEntries } = useEnterprise();
  const [selectedId, setSelectedId] = useState(null);

  const selectedEntry =
    auditEntries.find((e) => e.simulationId === selectedId) ?? auditEntries[0] ?? null;
  const sim = selectedEntry?.resultSnapshot ?? null;

  return (
    <div className="space-y-6">
      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" /> Read-Only Simulation Reports &amp; AI Impact Assessments
          </div>
          <h2 className="text-xl font-bold text-white mt-0.5">
            Simulation Reports ({auditEntries.length})
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Review operator-executed blast-radius analyses, AI impact narratives, recovery plans, and human review decisions. Simulation triggers are disabled for Viewer / Manager.
          </p>
        </div>

        {auditEntries.length > 0 && (
          <select
            value={selectedEntry?.simulationId ?? ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white"
          >
            {auditEntries.map((entry) => (
              <option key={entry.simulationId} value={entry.simulationId}>
                {entry.scenarioId} • {entry.triggerComponentId} ({formatDateTime(entry.timestamp)})
              </option>
            ))}
          </select>
        )}
      </div>

      {!sim ? (
        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 flex items-center justify-center mx-auto">
            <FileBarChart2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white">No Simulation Reports Recorded Yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            An Operator must run a failure simulation before a report appears here. You can still inspect the live dependency topology and resilience insights using the sidebar.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Report Summary Header */}
          <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="font-mono text-xs text-sky-400">
                {sim.simulationId} • {formatScenarioType(sim.scenarioType)}
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {sim.scenarioId} — {sim.triggerComponentName} ({formatFailureMode(sim.failureMode)})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Executed: {formatDateTime(sim.timestamp)} • Assumption: {sim.operatorAssumption}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <ImpactBadge level={selectedEntry.overrideLevel ?? sim.impactClassification.overallLevel} size="md" />
              <DecisionBadge decision={selectedEntry.humanDecision} />
            </div>
          </div>

          {/* Blast Radius & AI Assessment */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-[#102943] border border-slate-700/60 rounded-xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#38BDF8]" /> Blast Radius Summary
              </h4>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="bg-[#071426] rounded-lg p-3">
                  <div className="text-slate-400">Total Impacted</div>
                  <div className="text-xl font-bold text-white">
                    {sim.blastRadius.totalImpactedCount}/{sim.blastRadius.totalComponentsInModel}
                  </div>
                </div>
                <div className="bg-[#071426] rounded-lg p-3">
                  <div className="text-slate-400">Direct / Indirect</div>
                  <div className="text-xl font-bold text-amber-300">
                    {sim.blastRadius.directImpactedCount} / {sim.blastRadius.indirectImpactedCount}
                  </div>
                </div>
                <div className="bg-[#071426] rounded-lg p-3">
                  <div className="text-slate-400">Business Functions</div>
                  <div className="text-xl font-bold text-red-400">
                    {sim.blastRadius.impactedBusinessFunctions.length}
                  </div>
                </div>
                <div className="bg-[#071426] rounded-lg p-3">
                  <div className="text-slate-400">Est. Recovery vs SLA</div>
                  <div className="text-base font-bold font-mono text-sky-300">
                    {sim.estimatedTotalRecoveryMinutes}m / {sim.slaTargetMinutes}m
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-300 pt-1">
                {sim.impactClassification.explanation}
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#102943] border border-slate-700/60 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Bot className="w-4 h-4 text-[#38BDF8]" /> AI Impact Assessment &amp; Recommendations
                </h4>
                <span className="text-xs font-mono text-emerald-300">
                  Confidence: {sim.confidenceScorePct}%
                </span>
              </div>
              <p className="text-xs text-slate-200 bg-[#071426] border border-slate-800 rounded-lg p-3 leading-relaxed">
                {sim.aiSummary}
              </p>
              <div className="space-y-2">
                {sim.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-3 text-xs space-y-1"
                  >
                    <div className="font-bold text-white">
                      <span className="font-mono text-sky-400 mr-1.5">{rec.id}</span>
                      {rec.title}
                    </div>
                    <p className="text-slate-300">{rec.recommendation}</p>
                    <div className="font-mono text-[11px] text-amber-300">
                      Path Evidence: {rec.dependencyPathEvidence.join(' | ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* SPOFs in Report */}
          {sim.spofFindings.length > 0 && (
            <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
              <h4 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
                <ShieldAlert className="w-4 h-4 text-red-400" /> Identified SPOFs in Topology
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {sim.spofFindings.map((spof) => (
                  <div
                    key={spof.component.component_id}
                    className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{spof.component.component_name}</span>
                      <ImpactBadge level={spof.riskSeverity} />
                    </div>
                    <p className="text-slate-300">{spof.whyRisky}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
