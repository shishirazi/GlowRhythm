"use client";

import { Conflict } from "@/types";
import ConflictIcon from "@/components/icons/ConflictIcon";

interface ConflictCardProps {
  conflicts: Conflict[];
}

const severityStyles: Record<string, { badge: string; border: string }> = {
  high: { badge: "bg-red-100 text-red-700", border: "border-l-red-500" },
  medium: { badge: "bg-amber-100 text-amber-700", border: "border-l-amber-500" },
  low: { badge: "bg-green-100 text-green-700", border: "border-l-green-500" },
};

export default function ConflictCard({ conflicts }: ConflictCardProps) {
  if (conflicts.length === 0) {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
        <p className="font-medium text-green-700">No conflicts detected — your routine looks compatible!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {conflicts.map((conflict, i) => {
        const styles = severityStyles[conflict.severity] || severityStyles.medium;
        return (
          <div
            key={i}
            className={`card-hover rounded-2xl border border-cream-dark border-l-4 ${styles.border} bg-white p-5 shadow-sm animate-slide-up`}
            style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
          >
            {/* Severity + ingredients */}
            <div className="mb-3 flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${styles.badge}`}>
                {conflict.severity}
              </span>
              <span className="text-sm font-semibold text-ink">
                {conflict.ingredient_a} + {conflict.ingredient_b}
              </span>
            </div>

            {/* Product pills with lightning */}
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-full bg-cream px-3 py-1 text-xs font-medium text-ink">
                {conflict.product_a}
              </span>
              <ConflictIcon size={16} color="#ef4444" />
              <span className="rounded-full bg-cream px-3 py-1 text-xs font-medium text-ink">
                {conflict.product_b}
              </span>
            </div>

            {/* Reason + recommendation */}
            <p className="text-sm text-ink-light">{conflict.reason}</p>
            <p className="mt-2 text-sm font-medium text-forest">{conflict.recommendation}</p>
          </div>
        );
      })}
    </div>
  );
}
