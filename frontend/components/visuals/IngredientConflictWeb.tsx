"use client";

import { useEffect, useState } from "react";
import { Conflict } from "@/types";

interface IngredientConflictWebProps {
  conflicts: Conflict[];
}

const severityColor: Record<string, string> = {
  high: "#ef4444",
  medium: "#f59e0b",
  low: "#22c55e",
};

export default function IngredientConflictWeb({ conflicts }: IngredientConflictWebProps) {
  const [visibleNodes, setVisibleNodes] = useState(0);

  // Collect unique product names
  const products = Array.from(
    new Set(conflicts.flatMap((c) => [c.product_a, c.product_b]))
  );

  const nodeCount = products.length;

  useEffect(() => {
    if (nodeCount === 0) return;
    setVisibleNodes(0);
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setVisibleNodes(i);
      if (i >= nodeCount) clearInterval(interval);
    }, 300);
    return () => clearInterval(interval);
  }, [nodeCount]);

  if (conflicts.length === 0) return null;

  // Position nodes in a circle
  const cx = 200;
  const cy = 150;
  const radius = 100;
  const nodePositions = products.map((_, i) => {
    const angle = (2 * Math.PI * i) / nodeCount - Math.PI / 2;
    return {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  });

  return (
    <div className="mb-6 rounded-2xl border border-cream-dark bg-white p-4 shadow-sm">
      <h4 className="mb-3 text-sm font-semibold text-ink-light">Conflict Map</h4>
      <svg viewBox="0 0 400 300" className="w-full" style={{ maxHeight: 260 }}>
        {/* Edges (conflicts) */}
        {conflicts.map((c, i) => {
          const ai = products.indexOf(c.product_a);
          const bi = products.indexOf(c.product_b);
          if (ai === -1 || bi === -1) return null;
          if (ai >= visibleNodes || bi >= visibleNodes) return null;
          const a = nodePositions[ai];
          const b = nodePositions[bi];
          return (
            <line
              key={`edge-${i}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={severityColor[c.severity] || "#ef4444"}
              strokeWidth={2}
              strokeDasharray={c.severity === "low" ? "6 3" : undefined}
              opacity={0.6}
              className="animate-fade-in"
            />
          );
        })}

        {/* Nodes */}
        {products.map((name, i) => {
          if (i >= visibleNodes) return null;
          const pos = nodePositions[i];
          return (
            <g key={`node-${i}`} className="animate-node-in">
              <circle cx={pos.x} cy={pos.y} r={28} fill="#FDFAF6" stroke="#2D6A4F" strokeWidth={1.5} />
              <text
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-ink text-[9px] font-medium"
              >
                {name.length > 14 ? name.slice(0, 12) + "..." : name}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="mt-2 flex items-center gap-4 text-xs text-ink-light">
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-4 rounded bg-red-500" /> High</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-4 rounded bg-amber-500" /> Medium</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-4 rounded border border-dashed border-green-500" /> Low</span>
      </div>
    </div>
  );
}
