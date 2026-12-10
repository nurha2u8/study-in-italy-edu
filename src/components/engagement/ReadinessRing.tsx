export interface ReadinessRingProps {
  percentage: number;
  label?: string;
  sublabel?: string;
  size?: number;
}

export function ReadinessRing({
  percentage,
  label = "2026/27 Readiness",
  sublabel = "Complete steps to unlock visa readiness",
  size = 96,
}: ReadinessRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const toneColor = clamped >= 75 ? "#10B981" : clamped >= 40 ? "#D96B27" : "#64748B";

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 shadow-[0_6px_20px_-6px_rgba(17,24,39,0.08)]">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={toneColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-extrabold tabular-nums text-[#111827]">{clamped}%</span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#D96B27]">{label}</p>
        <p className="mt-0.5 text-xs font-medium text-slate-600 leading-snug">{sublabel}</p>
      </div>
    </div>
  );
}
