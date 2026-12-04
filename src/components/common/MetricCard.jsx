import React from 'react';

const ACCENT_MAP = {
  blue: 'bg-[#2388E8]/15 text-[#38BDF8] border-[#2388E8]/30',
  red: 'bg-red-500/15 text-red-400 border-red-500/30',
  amber: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  green: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  cyan: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  purple: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
};

export const MetricCard = ({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'blue',
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`bg-[#102943] border border-slate-700/60 rounded-xl p-4 shadow-lg shadow-black/20 transition-all ${
        onClick ? 'cursor-pointer hover:border-[#2388E8]/60 hover:bg-[#13304f]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-white tabular-nums">{value}</p>
          {sublabel && <p className="mt-1 text-xs text-slate-400">{sublabel}</p>}
        </div>
        <div className={`p-2.5 rounded-lg border ${ACCENT_MAP[accent] ?? ACCENT_MAP.blue}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
