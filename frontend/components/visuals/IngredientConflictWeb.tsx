"use client";

import { useEffect, useState } from "react";
import { Conflict } from "@/types";

interface IngredientConflictWebProps {
  conflicts: Conflict[];
}

const severityColor: Record<string, { stroke: string; fill: string; label: string }> = {
  high:   { stroke: "#ef4444", fill: "#fef2f2", label: "High" },
  medium: { stroke: "#f59e0b", fill: "#fffbeb", label: "Med" },
  low:    { stroke: "#22c55e", fill: "#f0fdf4", label: "Low" },
};

export default function IngredientConflictWeb({ conflicts }: IngredientConflictWebProps) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (conflicts.length === 0) return;
    setVisibleCount(0);
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setVisibleCount(i);
      if (i >= conflicts.length) clearInterval(interval);
    }, 250);
    return () => clearInterval(interval);
  }, [conflicts.length]);

  if (conflicts.length === 0) return null;

  // Collect unique products and assign colors
  const products = Array.from(
    new Set(conflicts.flatMap((c) => [c.product_a, c.product_b]))
  );

  const productColors = [
    "#2D6A4F", "#7C3AED", "#0891B2", "#D97706", "#DC2626",
    "#4F46E5", "#059669", "#DB2777", "#6D28D9", "#CA8A04",
  ];

  const getProductColor = (name: string) =>
    productColors[products.indexOf(name) % productColors.length];

  // Layout: products on left column, conflicts as connections on right
  const nodeSpacing = 56;
  const leftX = 20;
  const rightArea = 280;
  const svgHeight = Math.max(200, products.length * nodeSpacing + 40);
  const svgWidth = 400;

  const productY = (name: string) => {
    const idx = products.indexOf(name);
    return 30 + idx * nodeSpacing;
  };

  return (
    <div className="mb-6 rounded-2xl border border-cream-dark bg-white p-5 shadow-sm">
      <h4 className="mb-4 text-sm font-semibold text-ink">Conflict Map</h4>

      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full"
        style={{ maxHeight: Math.min(svgHeight, 400) }}
      >
        {/* Conflict connections */}
        {conflicts.map((c, i) => {
          if (i >= visibleCount) return null;
          const severity = severityColor[c.severity] || severityColor.medium;
          const y1 = productY(c.product_a);
          const y2 = productY(c.product_b);
          const curveX = rightArea - 20 - i * 18;

          return (
            <g key={`edge-${i}`} className="animate-fade-in">
              {/* Curved path connecting two products */}
              <path
                d={`M ${leftX + 140} ${y1} C ${curveX} ${y1}, ${curveX} ${y2}, ${leftX + 140} ${y2}`}
                fill="none"
                stroke={severity.stroke}
                strokeWidth={2}
                strokeDasharray={c.severity === "low" ? "6 3" : undefined}
                opacity={0.5}
              />
              {/* Severity badge on the curve midpoint */}
              <rect
                x={curveX - 16}
                y={(y1 + y2) / 2 - 9}
                width={32}
                height={18}
                rx={9}
                fill={severity.fill}
                stroke={severity.stroke}
                strokeWidth={1}
              />
              <text
                x={curveX}
                y={(y1 + y2) / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fill={severity.stroke}
                fontSize={8}
                fontWeight={700}
              >
                {severity.label}
              </text>
            </g>
          );
        })}

        {/* Product nodes */}
        {products.map((name, i) => {
          const y = productY(name);
          const color = getProductColor(name);
          return (
            <g key={`node-${i}`} className="animate-node-in" style={{ animationDelay: `${i * 150}ms`, animationFillMode: "both" }}>
              {/* Pill background */}
              <rect
                x={leftX}
                y={y - 14}
                width={136}
                height={28}
                rx={14}
                fill="white"
                stroke={color}
                strokeWidth={1.5}
              />
              {/* Color dot */}
              <circle cx={leftX + 16} cy={y} r={4} fill={color} />
              {/* Product name */}
              <text
                x={leftX + 26}
                y={y}
                dominantBaseline="central"
                fill="#1A1A2E"
                fontSize={10}
                fontWeight={600}
              >
                {name.length > 16 ? name.slice(0, 14) + "..." : name}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="mt-3 flex items-center gap-4 text-xs text-ink-light">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-5 rounded-full bg-red-500" /> High risk
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-5 rounded-full bg-amber-500" /> Moderate
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-5 rounded-full border border-green-500 bg-green-100" /> Low
        </span>
      </div>
    </div>
  );
}
