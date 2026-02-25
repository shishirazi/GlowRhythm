"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ConflictCard from "@/components/ConflictCard";
import OrderCard from "@/components/OrderCard";
import RecommendationCard from "@/components/RecommendationCard";
import ConflictIcon from "@/components/icons/ConflictIcon";
import OrderIcon from "@/components/icons/OrderIcon";
import SkinLayerIcon from "@/components/icons/SkinLayerIcon";
import SparkleIcon from "@/components/icons/SparkleIcon";
import GlowgorithmLogo from "@/components/icons/GlowgorithmLogo";
import IngredientConflictWeb from "@/components/visuals/IngredientConflictWeb";
import SkinProfileRadarChart from "@/components/visuals/SkinProfileRadarChart";
import { useToast } from "@/components/ui/Toast";
import { RoutineAnalysis, IngredientInsight } from "@/types";

type Tab = "conflicts" | "order" | "insights" | "recommendations";

function InsightsList({ insights }: { insights: IngredientInsight[] }) {
  if (insights.length === 0) {
    return (
      <div className="rounded-2xl border border-cream-dark bg-white/50 p-6 text-center">
        <p className="text-ink-light">No ingredient insights available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {insights.map((insight, i) => (
        <div
          key={i}
          className="card-hover rounded-2xl border border-cream-dark border-l-4 border-l-gold bg-white p-5 shadow-sm animate-slide-up"
          style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
        >
          <p className="font-semibold text-ink">{insight.ingredient}</p>
          <p className="mt-2 text-sm text-ink-light">{insight.summary}</p>
          {insight.source && (
            <p className="mt-1 text-xs text-ink-light/60">Source: {insight.source}</p>
          )}
        </div>
      ))}
    </div>
  );
}

export default function ResultsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [analysis, setAnalysis] = useState<RoutineAnalysis | null>(null);
  const [skinType, setSkinType] = useState("");
  const [skinGoals, setSkinGoals] = useState<string[]>([]);
  const [productCount, setProductCount] = useState(0);
  const [activeTab, setActiveTab] = useState<Tab>("conflicts");

  useEffect(() => {
    const stored = sessionStorage.getItem("glowgorithm_results");
    if (!stored) {
      router.push("/");
      return;
    }
    setAnalysis(JSON.parse(stored));
    setSkinType(sessionStorage.getItem("glowgorithm_skin_type") || "");
    try {
      setSkinGoals(JSON.parse(sessionStorage.getItem("glowgorithm_skin_goals") || "[]"));
      const prods = JSON.parse(sessionStorage.getItem("glowgorithm_products") || "[]");
      setProductCount(prods.length);
    } catch {
      // ignore parse errors
    }
  }, [router]);

  if (!analysis) return null;

  const tabs: { key: Tab; label: string; count?: number; icon: React.ReactNode; color: string }[] = [
    {
      key: "conflicts",
      label: "Conflicts",
      count: analysis.conflicts.length,
      icon: <ConflictIcon size={18} color="currentColor" />,
      color: "text-red-500",
    },
    {
      key: "order",
      label: "Order",
      icon: <OrderIcon size={18} color="currentColor" />,
      color: "text-forest",
    },
    {
      key: "insights",
      label: "Insights",
      count: analysis.ingredient_insights.length,
      icon: <SkinLayerIcon size={18} color="currentColor" />,
      color: "text-gold",
    },
    {
      key: "recommendations",
      label: "Recs",
      count: analysis.recommendations.length,
      icon: <SparkleIcon size={18} color="currentColor" />,
      color: "text-blush",
    },
  ];

  const copyRoutine = () => {
    const lines: string[] = ["My Skincare Routine — Analyzed by Growrithm\n"];

    if (analysis.conflicts.length > 0) {
      lines.push("CONFLICTS:");
      analysis.conflicts.forEach((c) =>
        lines.push(`  - ${c.product_a} x ${c.product_b}: ${c.reason}`)
      );
      lines.push("");
    }

    const addOrder = (label: string, items: typeof analysis.suggested_order_am) => {
      if (items.length === 0) return;
      lines.push(`${label}:`);
      items.forEach((item) => lines.push(`  ${item.step}. ${item.product_name} (${item.category})`));
      lines.push("");
    };
    addOrder("AM ROUTINE", analysis.suggested_order_am);
    addOrder("PM ROUTINE", analysis.suggested_order_pm);

    if (analysis.recommendations.length > 0) {
      lines.push("RECOMMENDATIONS:");
      analysis.recommendations.forEach((r) =>
        lines.push(`  - ${r.product_name} (${r.category}): ${r.reason}`)
      );
    }

    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      toast("Routine copied to clipboard!", "success");
    });
  };

  return (
    <main className="min-h-screen pb-20">
      {/* Sticky top bar */}
      <div className="sticky top-0 z-30 border-b border-cream-dark bg-cream/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <GlowgorithmLogo size="sm" />
          <div className="flex items-center gap-3 text-xs">
            <span className="rounded-full bg-forest/10 px-2.5 py-1 font-semibold text-forest capitalize">{skinType}</span>
            <span className="rounded-full bg-blush/10 px-2.5 py-1 font-semibold text-blush-dark">{productCount} products</span>
            {analysis.conflicts.length > 0 && (
              <span className="rounded-full bg-red-100 px-2.5 py-1 font-semibold text-red-600">
                {analysis.conflicts.length} conflict{analysis.conflicts.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pt-8">
        {/* Header + Radar chart */}
        <div className="mb-8 flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left sm:gap-6">
          <SkinProfileRadarChart goals={skinGoals} />
          <div className="mt-4 sm:mt-6">
            <h1 className="text-2xl font-bold text-ink">Your Routine Analysis</h1>
            <p className="mt-2 text-sm text-ink-light leading-relaxed">{analysis.summary}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`btn-press flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                activeTab === tab.key
                  ? "bg-forest text-white shadow-md"
                  : "bg-white text-ink-light border border-cream-dark hover:bg-cream"
              }`}
            >
              <span className={activeTab === tab.key ? "text-white" : tab.color}>{tab.icon}</span>
              {tab.label}
              {tab.count !== undefined && (
                <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === tab.key ? "bg-white/20" : "bg-cream"
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="mb-8">
          {activeTab === "conflicts" && (
            <>
              {analysis.conflicts.length > 0 && (
                <IngredientConflictWeb conflicts={analysis.conflicts} />
              )}
              <ConflictCard conflicts={analysis.conflicts} />
            </>
          )}
          {activeTab === "order" && (
            <OrderCard
              amOrder={analysis.suggested_order_am}
              pmOrder={analysis.suggested_order_pm}
            />
          )}
          {activeTab === "insights" && <InsightsList insights={analysis.ingredient_insights} />}
          {activeTab === "recommendations" && (
            <RecommendationCard recommendations={analysis.recommendations} />
          )}
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <button
            onClick={copyRoutine}
            className="btn-press flex-1 rounded-2xl border-2 border-forest py-3.5 text-sm font-bold text-forest transition-all hover:bg-forest hover:text-white"
          >
            Copy Routine
          </button>
          <button
            onClick={() => {
              sessionStorage.removeItem("glowgorithm_results");
              sessionStorage.removeItem("glowgorithm_products");
              sessionStorage.removeItem("glowgorithm_skin_type");
              sessionStorage.removeItem("glowgorithm_skin_goals");
              router.push("/");
            }}
            className="btn-press flex-1 rounded-2xl bg-blush py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-blush-dark"
          >
            Start Over
          </button>
        </div>
      </div>
    </main>
  );
}
