"use client";

interface SkinProfileRadarChartProps {
  goals: string[];
  allGoals?: string[];
}

const DEFAULT_ALL_GOALS = [
  "hydration",
  "brightening",
  "anti-aging",
  "acne",
  "pore minimizing",
  "dark spots",
  "redness reduction",
  "firmness",
];

export default function SkinProfileRadarChart({
  goals,
  allGoals = DEFAULT_ALL_GOALS,
}: SkinProfileRadarChartProps) {
  const cx = 100;
  const cy = 100;
  const maxR = 75;
  const levels = 3;
  const n = allGoals.length;

  const angleStep = (2 * Math.PI) / n;

  // Compute points on the polygon
  const getPoint = (index: number, r: number) => {
    const angle = angleStep * index - Math.PI / 2;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  // Build filled polygon from selected goals
  const filledPoints = allGoals.map((g, i) => {
    const value = goals.includes(g) ? maxR : maxR * 0.15;
    return getPoint(i, value);
  });
  const filledPath = filledPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";

  return (
    <div className="inline-flex flex-col items-center">
      <svg width={200} height={200} viewBox="0 0 200 200">
        {/* Grid levels */}
        {Array.from({ length: levels }, (_, li) => {
          const r = (maxR / levels) * (li + 1);
          const pts = allGoals.map((_, i) => getPoint(i, r));
          const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";
          return <path key={li} d={d} fill="none" stroke="#e8ddd4" strokeWidth={0.8} />;
        })}

        {/* Axis lines */}
        {allGoals.map((_, i) => {
          const p = getPoint(i, maxR);
          return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#e8ddd4" strokeWidth={0.6} />;
        })}

        {/* Filled area */}
        <path d={filledPath} fill="#F4A6B0" opacity={0.25} stroke="#F4A6B0" strokeWidth={1.5} />

        {/* Dots on active goals */}
        {allGoals.map((g, i) => {
          if (!goals.includes(g)) return null;
          const p = getPoint(i, maxR);
          return <circle key={i} cx={p.x} cy={p.y} r={3} fill="#F4A6B0" />;
        })}

        {/* Labels */}
        {allGoals.map((g, i) => {
          const p = getPoint(i, maxR + 18);
          return (
            <text
              key={i}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="central"
              className={`text-[7px] ${goals.includes(g) ? "fill-ink font-semibold" : "fill-ink-light"}`}
            >
              {g}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
