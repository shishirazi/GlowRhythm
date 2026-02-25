"use client";

interface IngredientScoreBadgeProps {
  score: number; // 1-10
  size?: number;
}

export default function IngredientScoreBadge({
  score,
  size = 48,
}: IngredientScoreBadgeProps) {
  const clamped = Math.max(1, Math.min(10, Math.round(score)));
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const progress = (clamped / 10) * circumference;
  const offset = circumference - progress;

  // Color gradient: green (10) -> amber (5) -> red (1)
  let color: string;
  if (clamped >= 8) color = "#22c55e";
  else if (clamped >= 5) color = "#f59e0b";
  else color = "#ef4444";

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 44 44" className="-rotate-90">
        {/* Background track */}
        <circle cx={22} cy={22} r={radius} fill="none" stroke="#f0e8df" strokeWidth={3} />
        {/* Score arc */}
        <circle
          cx={22}
          cy={22}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="animate-score-fill"
          style={{ "--tw-animate-score-fill-from": circumference } as React.CSSProperties}
        />
      </svg>
      <span
        className="absolute text-xs font-bold"
        style={{ color }}
      >
        {clamped}
      </span>
    </div>
  );
}
