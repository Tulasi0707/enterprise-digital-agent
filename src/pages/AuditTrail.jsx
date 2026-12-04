import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, History, Trash2, X } from 'lucide-react';
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import { DecisionBadge, ImpactBadge } from '../components/common/Badges.jsx';
import { formatDateTime, formatFailureMode } from '../utils/formatters.js';

export const AuditTrail = ({ readOnly = false }) => {
  const navigate = useNavigate();
  const { auditEntries, clearAllAudit, loadAuditSnapshot } = useEnterprise();
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleOpenInWalkthrough = async (entry) => {
    await loadAuditSnapshot(entry);
    navigate('/operator/simulation');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-[#38BDF8]" />
            Simulation Audit Trail
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Persistent local browser log of executed failure simulations, operator assumptions, graph traversals, and human review decisions.
          </p>
        </div>

        {auditEntries.length > 0 && !readOnly && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/35 text-xs font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Demo History
          </button>
        )}
      </div>

      {auditEntries.length === 0 ? (
        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-300">No simulation audit records stored yet.</p>
          <p className="text-xs text-slate-400">
            {readOnly
              ? 'Operators have not executed any failure simulations yet.'
              : 'Run any scenario simulation from the Scenario Dashboard or Simulation Walkthrough to generate traceable audit logs.'}
          </p>
          {!readOnly && (
            <button
              type="button"
              onClick={() => navigate('/operator/simulation')}
              className="px-4 py-2 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold"
            >
              Go to Simulation Walkthrough
            </button>
          )}
        </div>
      ) : (
        <div className="bg-[#102943] border border-slate-700/60 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0B1D33] border-b border-slate-700 text-slate-400 uppercase text-[11px]">
                  <th className="py-3 px-3">Simulation ID</th>
                  <th className="py-3 px-3">Timestamp</th>
                  <th className="py-3 px-3">Scenario</th>
                  <th className="py-3 px-3">Trigger & Mode</th>
                  <th className="py-3 px-3">Impact</th>
                  <th className="py-3 px-3">Blast Radius</th>
                  <th className="py-3 px-3">Decision</th>
                  <th className="py-3 px-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {auditEntries.map((entry) => (
                  <tr key={entry.simulationId} className="hover:bg-[#163656]/60">
                    <td className="py-3 px-3 font-mono font-bold text-[#38BDF8]">
                      {entry.simulationId}
                    </td>
                    <td className="py-3 px-3 text-slate-300">{formatDateTime(entry.timestamp)}</td>
                    <td className="py-3 px-3 font-mono text-white">{entry.scenarioId}</td>
                    <td className="py-3 px-3">
                      <div className="font-mono text-white">{entry.triggerComponentId}</div>
                      <div className="text-[11px] text-amber-300">
                        {formatFailureMode(entry.failureMode)}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <ImpactBadge level={entry.overrideLevel ?? entry.impactClassification} />
                    </td>
                    <td className="py-3 px-3 text-slate-200">
                      {entry.blastRadiusCount} nodes ({entry.directCount} direct / {entry.indirectCount} indirect)
                    </td>
                    <td className="py-3 px-3">
                      <DecisionBadge decision={entry.humanDecision} />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedEntry(entry)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0B1D33] hover:bg-slate-800 text-sky-300 border border-slate-700 text-[11px] font-semibold"
                      >
                        <Eye className="w-3 h-3" /> Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedEntry && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B1D33] border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="font-mono text-xs text-sky-400">{selectedEntry.simulationId}</div>
                <h3 className="text-base font-bold text-white">
                  Audit Record — {selectedEntry.scenarioId} ({selectedEntry.triggerComponentId})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#102943] rounded-lg p-3">
                <div className="text-slate-400">Timestamp</div>
                <div className="font-semibold text-white mt-0.5">
                  {formatDateTime(selectedEntry.timestamp)}
                </div>
              </div>
              <div className="bg-[#102943] rounded-lg p-3">
                <div className="text-slate-400">Impact Classification</div>
                <div className="mt-1 flex items-center gap-2">
                  <ImpactBadge level={selectedEntry.impactClassification} />
                  {selectedEntry.overrideLevel && (
                    <span className="text-[11px] text-purple-300">
                      Overridden to {selectedEntry.overrideLevel}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-[#102943] rounded-lg p-3 text-xs space-y-1">
              <div className="text-slate-400 font-semibold">Operator Assumptions</div>
              <div className="text-slate-200">{selectedEntry.operatorAssumptions}</div>
              {selectedEntry.operatorNotes && (
                <div className="text-sky-300 pt-1">Operator Note: {selectedEntry.operatorNotes}</div>
              )}
            </div>

            <div className="bg-[#102943] rounded-lg p-3 text-xs space-y-1.5">
              <div className="text-slate-400 font-semibold">
                Affected Components ({selectedEntry.affectedComponentIds.length})
              </div>
              <div className="font-mono text-slate-200">
                {selectedEntry.affectedComponentIds.join(', ')}
              </div>
              <div className="text-slate-400 font-semibold pt-1">Affected Business Functions</div>
              <div className="font-mono text-amber-300">
                {selectedEntry.affectedBusinessFunctions.join(', ') || 'None'}
              </div>
            </div>

            <div className="bg-[#102943] rounded-lg p-3 text-xs space-y-1.5">
              <div className="text-slate-400 font-semibold">Recovery Plan Summary</div>
              <ul className="list-disc list-inside text-slate-200 space-y-0.5">
                {selectedEntry.recoveryPlanSummary.map((item, idx) => (
                  <li key={idx} className="font-mono text-[11px]">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                Close
              </button>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => handleOpenInWalkthrough(selectedEntry)}
                  className="px-4 py-2 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold"
                >
                  Restore in Walkthrough
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {confirmClear && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B1D33] border border-slate-700 rounded-xl max-w-sm w-full p-5 space-y-4">
            <h3 className="text-base font-bold text-white">Clear Local Demo History?</h3>
            <p className="text-xs text-slate-300">
              This removes all {auditEntries.length} local simulation audit entries and resets scenario review statuses to NOT_STARTED.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllAudit();
                  setConfirmClear(false);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
              >
                Confirm Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
