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
    <div className="flex w-full flex-col items-center">
      <svg
        viewBox="-58 -12 316 224"
        className="h-auto w-full max-w-[300px]"
        role="img"
        aria-label={
          goals.length
            ? `Skin goals chart. Selected goals: ${goals.join(", ")}.`
            : "Skin goals chart. No goals selected."
        }
      >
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
          const p = getPoint(i, maxR + 14);
          // Anchor side labels away from the chart so long names are not clipped
          const anchor = Math.abs(p.x - cx) < 5 ? "middle" : p.x > cx ? "start" : "end";
          return (
            <text
              key={i}
              x={p.x}
              y={p.y}
              textAnchor={anchor}
              dominantBaseline="central"
              fontSize={10}
              className={goals.includes(g) ? "fill-ink font-bold" : "fill-ink-light"}
            >
              {g.includes(" ") ? (
                g.split(" ").map((word, wi, arr) => (
                  <tspan key={wi} x={p.x} dy={wi === 0 ? `${-(arr.length - 1) * 0.55}em` : "1.1em"}>
                    {word}
                  </tspan>
                ))
              ) : (
                g
              )}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
