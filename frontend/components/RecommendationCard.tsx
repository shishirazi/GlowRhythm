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
      <div className="rounded-2xl border border-cream-dark bg-white/50 p-6 text-center">
        <p className="text-ink-light">No additional product recommendations at this time.</p>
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
            <div className="flex items-start gap-3">
              <SparkleIcon size={20} color="#D4A853" />
              <div>
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${categoryColor[rec.category] || "bg-gray-100 text-gray-700"}`}>
                  {rec.category}
                </span>
                <p className="mt-2 text-sm text-ink-light">{rec.reason}</p>
              </div>
            </div>
          </Accordion>
        </div>
      ))}
    </div>
  );
}
