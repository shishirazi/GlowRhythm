"use client";

import { Conflict } from "@/types";
import ConflictIcon from "@/components/icons/ConflictIcon";

interface ConflictCardProps {
  conflicts: Conflict[];
}

const severityStyles: Record<string, { badge: string; border: string }> = {
  high: { badge: "bg-red-100 text-red-700", border: "border-l-red-500" },
  medium: { badge: "bg-amber-100 text-amber-800", border: "border-l-amber-500" },
  low: { badge: "bg-green-100 text-green-800", border: "border-l-green-500" },
};

export default function ConflictCard({ conflicts }: ConflictCardProps) {
  if (conflicts.length === 0) {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
          <svg aria-hidden="true" width={20} height={20} viewBox="0 0 20 20" fill="none">
            <path d="M6 10.5l2.5 2.5 5.5-5.5" stroke="#15803d" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p className="font-semibold text-green-800">No conflicts detected</p>
        <p className="mt-1 text-sm text-green-800/90">Your routine looks compatible — all products can be used together safely.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {conflicts.map((conflict, i) => {
        const styles = severityStyles[conflict.severity] || severityStyles.medium;
        return (
          <div
            key={i}
            className={`rounded-2xl border border-cream-dark border-l-4 ${styles.border} bg-white p-5 shadow-sm animate-slide-up sm:p-6`}
            style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
          >
            {/* Header: severity + ingredients */}
            <div className="mb-4 flex items-start gap-2">
              <span className={`mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${styles.badge}`}>
                {conflict.severity}<span className="sr-only"> severity</span>
              </span>
              <h3 className="text-sm font-bold text-ink">
                {conflict.ingredient_a} + {conflict.ingredient_b}
              </h3>
            </div>

            {/* Products involved */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-cream px-3.5 py-1.5 text-xs font-semibold text-ink">
                {conflict.product_a}
              </span>
              <ConflictIcon size={16} color="#dc2626" />
              <span className="sr-only">conflicts with</span>
              <span className="rounded-full bg-cream px-3.5 py-1.5 text-xs font-semibold text-ink">
                {conflict.product_b}
              </span>
            </div>

            {/* Why it's a problem */}
            <div className="mb-4">
              <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-ink-light">Why it&apos;s a conflict</h4>
              <p className="text-sm leading-relaxed text-ink-light">{conflict.reason}</p>
            </div>

            {/* What to do */}
            <div className="rounded-xl bg-forest/5 px-4 py-3">
              <h4 className="mb-1 text-xs font-bold uppercase tracking-wider text-forest">What to do</h4>
              <p className="text-sm font-medium leading-relaxed text-forest">{conflict.recommendation}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
