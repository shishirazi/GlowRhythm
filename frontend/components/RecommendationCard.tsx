"use client";

import { Recommendation } from "@/types";
import Accordion from "@/components/ui/Accordion";
import SparkleIcon from "@/components/icons/SparkleIcon";

interface RecommendationCardProps {
  recommendations: Recommendation[];
}

const categoryColor: Record<string, string> = {
  cleanser: "bg-blue-100 text-blue-700",
  toner: "bg-cyan-100 text-cyan-700",
  exfoliant: "bg-amber-100 text-amber-700",
  serum: "bg-purple-100 text-purple-700",
  "eye cream": "bg-indigo-100 text-indigo-700",
  moisturizer: "bg-emerald-100 text-emerald-700",
  "face oil": "bg-lime-100 text-lime-700",
  spf: "bg-yellow-100 text-yellow-700",
  retinoid: "bg-rose-100 text-rose-700",
};

export default function RecommendationCard({ recommendations }: RecommendationCardProps) {
  if (recommendations.length === 0) {
    return (
      <div className="rounded-2xl border border-cream-dark bg-white/50 p-8 text-center">
        <SparkleIcon size={32} color="#CB434E" className="mx-auto mb-3" />
        <p className="font-semibold text-ink">No additional recommendations</p>
        <p className="mt-1 text-sm text-ink-light">Your routine already covers the essentials for your goals.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {recommendations.map((rec, i) => (
        <div
          key={i}
          className="animate-slide-up"
          style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
        >
          <Accordion
            title={rec.product_name}
            defaultOpen={i === 0}
          >
            <div className="space-y-3">
              {/* Category badge */}
              <div className="flex items-center gap-2">
                <SparkleIcon size={18} color="#CB434E" />
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${categoryColor[rec.category] || "bg-gray-100 text-gray-700"}`}>
                  {rec.category}
                </span>
              </div>

              {/* Why it's recommended */}
              <div>
                <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-ink-light">
                  Why this works for you
                </h4>
                <p className="text-sm leading-relaxed text-ink-light">{rec.reason}</p>
              </div>
            </div>
          </Accordion>
        </div>
      ))}
    </div>
  );
}
