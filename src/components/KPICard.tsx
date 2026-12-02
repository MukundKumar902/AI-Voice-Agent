import React from 'react';
import { MoreHorizontal } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string;
  delta: string;
  accentColor?: 'purple' | 'cyan' | 'green' | 'amber' | 'blue';
}

const ACCENT_MAP = {
  purple: { bg: 'bg-violet-500/15 border-violet-500/45', dot: 'bg-violet-400' },
  cyan: { bg: 'bg-cyan-500/15 border-cyan-500/45', dot: 'bg-cyan-400' },
  green: { bg: 'bg-emerald-500/15 border-emerald-500/45', dot: 'bg-emerald-400' },
  amber: { bg: 'bg-amber-500/15 border-amber-500/45', dot: 'bg-amber-400' },
  blue: { bg: 'bg-blue-500/15 border-blue-500/45', dot: 'bg-blue-400' },
};

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  delta,
  accentColor = 'cyan',
}) => {
  const accent = ACCENT_MAP[accentColor];
  const isNegative = delta.trim().startsWith('↓');

  return (
    <div className="rounded-2xl bg-[#15123A] border border-[#2D2A6E] p-5 flex flex-col justify-between gap-4 hover:border-violet-500/60 transition">
      <div className="flex items-center justify-between">
        <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${accent.bg}`}>
          <span className={`w-2.5 h-2.5 rounded-full ${accent.dot}`} />
        </div>
        <MoreHorizontal className="w-4 h-4 text-[#7C7AAE]" />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-medium text-[#B4B2DC]">{title}</p>
        <p className="text-[28px] leading-tight font-bold text-white tracking-tight">{value}</p>
        <p className={`text-xs font-semibold ${isNegative ? 'text-sky-400' : 'text-emerald-400'}`}>
          {delta}
        </p>
      </div>
    </div>
  );
};
