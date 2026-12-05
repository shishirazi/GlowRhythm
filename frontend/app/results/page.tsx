"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ConflictCard from "@/components/ConflictCard";
import OrderCard from "@/components/OrderCard";
import RecommendationCard from "@/components/RecommendationCard";
import ConflictIcon from "@/components/icons/ConflictIcon";
import OrderIcon from "@/components/icons/OrderIcon";
import SkinLayerIcon from "@/components/icons/SkinLayerIcon";
import SparkleIcon from "@/components/icons/SparkleIcon";
import GlowRithmLogo from "@/components/icons/GlowRithmLogo";
import IngredientConflictWeb from "@/components/visuals/IngredientConflictWeb";
import SkinProfileRadarChart from "@/components/visuals/SkinProfileRadarChart";
import { useToast } from "@/components/ui/Toast";
import { RoutineAnalysis, IngredientInsight } from "@/types";

type Tab = "conflicts" | "order" | "insights" | "recommendations";

/** Splits a long string into paragraphs on double-newlines, periods followed by spaces, or numbered lists. */
function FormattedText({ text, className = "" }: { text: string; className?: string }) {
  // Split on double newlines, or lines that start with numbers/bullets
  const paragraphs = text
    .split(/\n\n+/)
    .flatMap((block) => block.split(/(?<=\.)\s{2,}/))
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length <= 1) {
    return <p className={className}>{text}</p>;
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

function InsightsList({ insights }: { insights: IngredientInsight[] }) {
  if (insights.length === 0) {
    return (
      <div className="rounded-2xl border border-cream-dark bg-white/50 p-8 text-center">
        <SkinLayerIcon size={32} color="#D4A853" className="mx-auto mb-3" />
        <p className="font-semibold text-ink">No ingredient insights this time</p>
        <p className="mt-1 text-sm text-ink-light">
          Adding ingredient lists to your products gives GlowRithm more to research.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {insights.map((insight, i) => (
        <div
          key={i}
          className="rounded-2xl border border-cream-dark border-l-4 border-l-gold bg-white p-5 shadow-sm animate-slide-up sm:p-6"
          style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
        >
          <div className="mb-3 flex items-center gap-2">
            <SkinLayerIcon size={18} color="#D4A853" />
            <h3 className="text-base font-bold text-ink">{insight.ingredient}</h3>
          </div>

          <FormattedText text={insight.summary} className="text-sm leading-relaxed text-ink-light" />

          {insight.source && (
            <p className="mt-3 border-t border-cream-dark pt-3 text-xs text-ink-light">
              Source: {insight.source}
            </p>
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
    const stored = sessionStorage.getItem("glowrithm_results");
    if (!stored) {
      router.push("/");
      return;
    }
    setAnalysis(JSON.parse(stored));
    setSkinType(sessionStorage.getItem("glowrithm_skin_type") || "");
    try {
      setSkinGoals(JSON.parse(sessionStorage.getItem("glowrithm_skin_goals") || "[]"));
      const prods = JSON.parse(sessionStorage.getItem("glowrithm_products") || "[]");
      setProductCount(prods.length);
    } catch {
      // ignore parse errors
    }
  }, [router]);

  if (!analysis) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream" aria-busy="true">
        <div role="status" className="flex flex-col items-center gap-3 text-sm text-ink-light">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-blush border-t-transparent" />
          Loading your results…
        </div>
      </main>
    );
  }

  const tabs: { key: Tab; label: string; count?: number; icon: React.ReactNode; color: string }[] = [
    {
      key: "conflicts",
      label: "Conflicts",
      count: analysis.conflicts.length,
      icon: <ConflictIcon size={18} color="currentColor" />,
      color: "text-red-600",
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
      color: "text-[#8a6a1f]",
    },
    {
      key: "recommendations",
      label: "Recs",
      count: analysis.recommendations.length,
      icon: <SparkleIcon size={18} color="currentColor" />,
      color: "text-blush-deep",
    },
  ];

  const copyRoutine = () => {
    const lines: string[] = ["My Skincare Routine — Analyzed by GlowRithm", ""];

    if (analysis.conflicts.length > 0) {
      lines.push("CONFLICTS:");
      lines.push("");
      analysis.conflicts.forEach((c) => {
        lines.push(`  ${c.product_a}  x  ${c.product_b}`);
        lines.push(`  Issue: ${c.reason}`);
        lines.push(`  Fix: ${c.recommendation}`);
        lines.push("");
      });
    }

    const addOrder = (label: string, items: typeof analysis.suggested_order_am) => {
      if (items.length === 0) return;
      lines.push(`${label}:`);
      lines.push("");
      items.forEach((item) => {
        lines.push(`  ${item.step}. ${item.product_name} (${item.category})`);
        lines.push(`     ${item.reason}`);
      });
      lines.push("");
    };
    addOrder("AM ROUTINE", analysis.suggested_order_am);
    addOrder("PM ROUTINE", analysis.suggested_order_pm);

    if (analysis.recommendations.length > 0) {
      lines.push("RECOMMENDATIONS:");
      lines.push("");
      analysis.recommendations.forEach((r) => {
        lines.push(`  - ${r.product_name} (${r.category})`);
        lines.push(`    ${r.reason}`);
        lines.push("");
      });
    }

    navigator.clipboard.writeText(lines.join("\n")).then(
      () => toast("Routine copied to clipboard!", "success"),
      () => toast("Couldn't copy. Your browser blocked clipboard access.", "error")
    );
  };

  const startOver = () => {
    sessionStorage.removeItem("glowrithm_results");
    sessionStorage.removeItem("glowrithm_products");
    sessionStorage.removeItem("glowrithm_skin_type");
    sessionStorage.removeItem("glowrithm_skin_goals");
    router.push("/");
  };

  return (
    <main className="min-h-screen bg-cream pb-24">
      {/* Sticky top bar */}
      <header className="sticky top-0 z-30 border-b border-cream-dark bg-cream/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" aria-label="GlowRithm home" className="rounded-lg">
            <GlowRithmLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={startOver}
            className="btn-press shrink-0 rounded-full border border-cream-dark bg-white px-3.5 py-1.5 text-xs font-semibold text-forest transition-colors hover:border-forest"
          >
            New analysis
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4">
        {/* Header section */}
        <section className="pb-8 pt-8 sm:pt-10" aria-labelledby="results-title">
          <h1 id="results-title" className="text-2xl font-bold text-ink sm:text-3xl">
            Your Routine Analysis
          </h1>
          <ul className="mt-3 flex flex-wrap gap-2 text-xs" aria-label="Analysis overview">
            {skinType && (
              <li className="rounded-full bg-forest/10 px-2.5 py-1 font-semibold capitalize text-forest">
                {skinType} skin
              </li>
            )}
            <li className="rounded-full bg-blush-light/70 px-2.5 py-1 font-semibold text-blush-deep">
              {productCount} product{productCount !== 1 ? "s" : ""}
            </li>
            <li
              className={`rounded-full px-2.5 py-1 font-semibold ${
                analysis.conflicts.length > 0 ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800"
              }`}
            >
              {analysis.conflicts.length > 0
                ? `${analysis.conflicts.length} conflict${analysis.conflicts.length !== 1 ? "s" : ""}`
                : "No conflicts"}
            </li>
          </ul>

          <div className="mt-6 grid gap-4 sm:grid-cols-[minmax(0,280px)_1fr]">
            {/* Summary card (first in reading order) */}
            <div className="rounded-2xl border border-cream-dark bg-white p-5 shadow-sm sm:order-2">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-light">
                Summary
              </h2>
              <FormattedText
                text={analysis.summary}
                className="text-sm leading-relaxed text-ink"
              />
            </div>

            {/* Radar chart */}
            <div className="flex flex-col items-center rounded-2xl border border-cream-dark bg-white p-4 shadow-sm sm:order-1">
              <h2 className="self-start text-xs font-bold uppercase tracking-wider text-ink-light">
                Your goals
              </h2>
              <SkinProfileRadarChart goals={skinGoals} />
            </div>
          </div>
        </section>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Results sections"
          className="mb-6 grid grid-cols-4 gap-1 rounded-2xl border border-cream-dark bg-white p-1 sm:mb-8"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                id={`tab-${tab.key}`}
                aria-selected={selected}
                aria-controls={`panel-${tab.key}`}
                onClick={() => setActiveTab(tab.key)}
                className={`btn-press flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-xs font-semibold transition-all sm:flex-row sm:gap-2 sm:px-3 sm:py-2.5 sm:text-sm ${
                  selected ? "bg-forest text-white shadow-md" : "text-ink-light hover:bg-cream"
                }`}
              >
                <span className={selected ? "text-white" : tab.color}>{tab.icon}</span>
                <span className="flex items-center gap-1">
                  {tab.label}
                  {tab.count !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                        selected ? "bg-white/20" : "bg-cream text-ink"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          className="mb-10"
        >
          {activeTab === "conflicts" && (
            <div className="space-y-6">
              {analysis.conflicts.length > 0 && (
                <IngredientConflictWeb conflicts={analysis.conflicts} />
              )}
              <ConflictCard conflicts={analysis.conflicts} />
            </div>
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
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={copyRoutine}
            className="btn-press flex flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-forest bg-white py-3.5 text-sm font-bold text-forest transition-all hover:bg-forest hover:text-white"
          >
            <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            Copy Routine
          </button>
          <button
            type="button"
            onClick={startOver}
            className="btn-press flex-1 rounded-2xl bg-blush py-3.5 text-sm font-bold text-forest-dark shadow-md transition-all hover:bg-blush-dark"
          >
            Start Over
          </button>
        </div>
      </div>
    </main>
  );
}
