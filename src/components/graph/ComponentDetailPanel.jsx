import React from 'react';
import { X, ArrowDownRight, ArrowUpLeft, Clock, Shield, Users, Activity } from 'lucide-react';
import { ComponentTypeIcon, getComponentTypeAccent } from '../common/ComponentTypeIcon.jsx';
import { HealthBadge, ImpactBadge } from '../common/Badges.jsx';
import { formatComponentType, formatRedundancy } from '../../utils/formatters.js';

export const ComponentDetailPanel = ({
  component,
  dependencies,
  allComponents,
  onClose,
  onSelectComponentId,
  onSimulateComponent,
}) => {
  if (!component) return null;

  const compMap = new Map(allComponents.map((c) => [c.component_id, c]));
  const outgoing = dependencies.filter((d) => d.from_component_id === component.component_id);
  const incoming = dependencies.filter((d) => d.to_component_id === component.component_id);
  const accent = getComponentTypeAccent(component.component_type);

  return (
    <div className="bg-[#0B1D33] border border-slate-700/80 rounded-xl p-5 shadow-2xl flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2.5 rounded-xl border ${accent.bg} ${accent.text} ${accent.border}`}>
            <ComponentTypeIcon type={component.component_type} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-mono text-sky-400">{component.component_id}</div>
            <h3 className="text-base font-bold text-white truncate">{component.component_name}</h3>
            <p className="text-xs text-slate-400">{formatComponentType(component.component_type)}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close detail panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="bg-[#102943] border border-slate-700/60 rounded-lg p-2.5">
          <div className="text-slate-400 flex items-center gap-1 mb-1">
            <Users className="w-3.5 h-3.5" /> Owner Team
          </div>
          <div className="font-semibold text-white">{component.owner_team}</div>
        </div>
        <div className="bg-[#102943] border border-slate-700/60 rounded-lg p-2.5">
          <div className="text-slate-400 mb-1">Business Criticality</div>
          <ImpactBadge level={component.business_criticality} />
        </div>
        <div className="bg-[#102943] border border-slate-700/60 rounded-lg p-2.5">
          <div className="text-slate-400 flex items-center gap-1 mb-1">
            <Clock className="w-3.5 h-3.5" /> Tier / RTO
          </div>
          <div className="font-semibold text-white uppercase">
            {component.tier} • {component.rto_minutes} min
          </div>
        </div>
        <div className="bg-[#102943] border border-slate-700/60 rounded-lg p-2.5">
          <div className="text-slate-400 flex items-center gap-1 mb-1">
            <Shield className="w-3.5 h-3.5" /> Redundancy
          </div>
          <div
            className={`font-semibold ${
              component.redundancy === 'none' ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {formatRedundancy(component.redundancy)}
          </div>
        </div>
      </div>

      <div className="bg-[#102943] border border-slate-700/60 rounded-lg p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#38BDF8]" /> Baseline Service Health
          </span>
          <HealthBadge status={component.health.baseline_status} />
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-700/50">
          <div>
            <div className="text-slate-400 text-[11px]">Error Rate</div>
            <div className="font-mono font-semibold text-white">{component.health.error_rate_pct}%</div>
          </div>
          <div>
            <div className="text-slate-400 text-[11px]">P95 Latency</div>
            <div className="font-mono font-semibold text-white">{component.health.p95_latency_ms} ms</div>
          </div>
          <div>
            <div className="text-slate-400 text-[11px]">Last Incident</div>
            <div className="font-mono font-semibold text-white">
              {component.health.last_incident_days_ago}d ago
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-2">
          <ArrowDownRight className="w-3.5 h-3.5 text-amber-400" />
          Incoming Consumers ({incoming.length}) — Depend on {component.component_id}
        </div>
        {incoming.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No incoming consumer edges.</p>
        ) : (
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {incoming.map((dep, i) => {
              const src = compMap.get(dep.from_component_id);
              return (
                <button
                  key={`${dep.from_component_id}-${i}`}
                  type="button"
                  onClick={() => onSelectComponentId?.(dep.from_component_id)}
                  className="w-full text-left bg-[#102943] hover:bg-[#163656] border border-slate-700/60 rounded-lg px-2.5 py-2 text-xs transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100 truncate">
                      {src?.component_name ?? dep.from_component_id}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {dep.from_component_id} → {dep.to_component_id}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                      dep.strength === 'hard'
                        ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                        : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                    }`}
                  >
                    {dep.strength} • {dep.dependency_type}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-2">
          <ArrowUpLeft className="w-3.5 h-3.5 text-sky-400" />
          Outgoing Dependencies ({outgoing.length}) — {component.component_id} Calls
        </div>
        {outgoing.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No outgoing dependency edges (foundation node).</p>
        ) : (
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {outgoing.map((dep, i) => {
              const tgt = compMap.get(dep.to_component_id);
              return (
                <button
                  key={`${dep.to_component_id}-${i}`}
                  type="button"
                  onClick={() => onSelectComponentId?.(dep.to_component_id)}
                  className="w-full text-left bg-[#102943] hover:bg-[#163656] border border-slate-700/60 rounded-lg px-2.5 py-2 text-xs transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100 truncate">
                      {tgt?.component_name ?? dep.to_component_id}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {dep.from_component_id} → {dep.to_component_id}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                      dep.strength === 'hard'
                        ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                        : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                    }`}
                  >
                    {dep.strength} • {dep.dependency_type}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {onSimulateComponent && (
        <button
          type="button"
          onClick={() => onSimulateComponent(component.component_id)}
          className="w-full py-2 px-3 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
        >
          Simulate Failure on {component.component_id}
        </button>
      )}
    </div>
  );
};
