import React, { useMemo, useState } from 'react';
import { ScrollText, Search } from 'lucide-react';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { useEnterprise } from '../../hooks/useEnterpriseContext.jsx';
import { ImpactBadge } from '../../components/common/Badges.jsx';
import { formatDateTime } from '../../utils/formatters.js';

export const AdminActivityLogs = () => {
  const { activityLogs } = useAuth();
  const { auditEntries } = useEnterprise();
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activityLogs.filter(
      (l) =>
        !q ||
        l.action.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q),
    );
  }, [activityLogs, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-[#38BDF8]" /> Platform Activity Logs
          </h2>
          <p className="text-xs text-slate-400">
            Combined security events, role governance changes, and operator simulation activity.
          </p>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter logs..."
            className="bg-[#0B1D33] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white w-56"
          />
        </div>
      </div>

      <div className="bg-[#102943] border border-slate-700/60 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0B1D33] border-b border-slate-700 text-slate-400 uppercase text-[11px]">
                <th className="py-3 px-3">Event ID</th>
                <th className="py-3 px-3">Timestamp</th>
                <th className="py-3 px-3">Action</th>
                <th className="py-3 px-3">Actor</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No activity events recorded yet.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#163656]/50">
                    <td className="py-2.5 px-3 font-mono text-slate-400">{log.id}</td>
                    <td className="py-2.5 px-3 text-slate-300">{formatDateTime(log.timestamp)}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-sky-400">{log.action}</td>
                    <td className="py-2.5 px-3 font-mono text-white">{log.actorEmail}</td>
                    <td className="py-2.5 px-3 text-slate-300">{log.actorRole}</td>
                    <td className="py-2.5 px-3 text-slate-200">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {auditEntries.length > 0 && (
        <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-3">
            Simulation Audit Summary ({auditEntries.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {auditEntries.slice(0, 6).map((e) => (
              <div
                key={e.simulationId}
                className="bg-[#0B1D33] border border-slate-700/60 rounded-lg p-3 text-xs flex items-center justify-between"
              >
                <div>
                  <div className="font-mono font-bold text-sky-400">{e.simulationId}</div>
                  <div className="text-slate-200 mt-0.5">
                    {e.scenarioId} • {e.triggerComponentId}
                  </div>
                </div>
                <ImpactBadge level={e.overrideLevel ?? e.impactClassification} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
