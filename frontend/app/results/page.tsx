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
import GlowRhythmLogo from "@/components/icons/GlowRhythmLogo";
import IngredientConflictWeb from "@/components/visuals/IngredientConflictWeb";
import { useToast } from "@/components/ui/Toast";
import { RoutineAnalysis, IngredientInsight, GoalCoverage } from "@/types";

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
        <SkinLayerIcon size={32} color="#CB434E" className="mx-auto mb-3" />
        <p className="font-semibold text-ink">No ingredient insights this time</p>
        <p className="mt-1 text-sm text-ink-light">
          Adding ingredient lists to your products gives GlowRhythm more to research.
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
            <SkinLayerIcon size={18} color="#CB434E" />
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

function GoalBars({ coverage, goals }: { coverage?: GoalCoverage[]; goals: string[] }) {
  if (!coverage || coverage.length === 0) {
    return (
      <div>
        <ul className="flex flex-wrap gap-2">
          {goals.map((g) => (
            <li key={g} className="rounded-full bg-rose/25 px-3 py-1 text-sm font-medium capitalize text-ink">
              {g}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-ink-light">Run a new analysis to see how well your routine covers each goal.</p>
      </div>
    );
  }
  return (
    <ul className="space-y-4">
      {coverage.map((c, i) => {
        const score = Math.max(0, Math.min(100, Math.round(c.score)));
        const label = score >= 75 ? "Well covered" : score >= 40 ? "Partly covered" : "Not covered yet";
        return (
          <li key={c.goal}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold capitalize text-ink">{c.goal}</span>
              <span className="shrink-0 text-xs font-semibold text-ink-light">{label}</span>
            </div>
            <div
              className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-cream-dark"
              role="meter"
              aria-label={`${c.goal}: ${label}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={score}
            >
              <div
                className={`goal-fill h-full rounded-full ${score >= 75 ? "bg-teal" : score >= 40 ? "bg-rose" : "bg-coral"}`}
                style={{ width: `${score}%`, animationDelay: `${i * 120}ms` }}
              />
            </div>
            {c.note && <p className="mt-1.5 text-sm leading-snug text-ink-light">{c.note}</p>}
          </li>
        );
      })}
    </ul>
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
    const stored = sessionStorage.getItem("glowrhythm_results");
    if (!stored) {
      router.push("/");
      return;
    }
    setAnalysis(JSON.parse(stored));
    setSkinType(sessionStorage.getItem("glowrhythm_skin_type") || "");
    try {
      setSkinGoals(JSON.parse(sessionStorage.getItem("glowrhythm_skin_goals") || "[]"));
      const prods = JSON.parse(sessionStorage.getItem("glowrhythm_products") || "[]");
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
      label: "Clashes",
      count: analysis.conflicts.length,
      icon: <ConflictIcon size={18} color="currentColor" />,
      color: "text-coral-dark",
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
      color: "text-[#9A2F38]",
    },
    {
      key: "recommendations",
      label: "Add",
      count: analysis.recommendations.length,
      icon: <SparkleIcon size={18} color="currentColor" />,
      color: "text-blush-deep",
    },
  ];

  const copyRoutine = () => {
    const lines: string[] = ["My skincare routine, from GlowRhythm", ""];
    (analysis.summary_points ?? []).forEach((p) => lines.push(`${p.label}: ${p.text}`));
    if (analysis.summary_points?.length) lines.push("");

    if (analysis.conflicts.length > 0) {
      lines.push("CLASHES:");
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
    addOrder("MORNING", analysis.suggested_order_am);
    addOrder("NIGHT", analysis.suggested_order_pm);

    if (analysis.recommendations.length > 0) {
      lines.push("WORTH ADDING:");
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
    sessionStorage.removeItem("glowrhythm_results");
    sessionStorage.removeItem("glowrhythm_products");
    sessionStorage.removeItem("glowrhythm_skin_type");
    sessionStorage.removeItem("glowrhythm_skin_goals");
    router.push("/");
  };

  return (
    <main className="min-h-screen bg-cream pb-24">
      {/* Sticky top bar */}
      <header className="sticky top-0 z-30 border-b border-cream-dark bg-cream/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" aria-label="GlowRhythm home" className="rounded-lg">
            <GlowRhythmLogo size="sm" />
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

      {/* Title band */}
      <section aria-labelledby="results-title" className="relative overflow-hidden bg-deep text-cream">
        <div aria-hidden="true" className="animate-blob absolute -right-24 -top-24 h-72 w-72 bg-coral/40 blur-3xl" />
        <div aria-hidden="true" className="animate-blob-delayed absolute -bottom-28 left-1/4 h-64 w-64 bg-teal/60 blur-3xl" />
        <div className="relative mx-auto max-w-3xl px-4 pb-24 pt-10 sm:pt-14">
          <p className="text-[13px] font-bold uppercase tracking-[0.22em] text-rose">Your results</p>
          <h1 id="results-title" className="mt-2 text-4xl leading-tight sm:text-6xl">
            Your routine is <em>ready</em>.
          </h1>
          <ul className="mt-5 flex flex-wrap gap-2 text-sm" aria-label="Analysis overview">
            {skinType && (
              <li className="rounded-full border border-cream/40 px-3 py-1 font-semibold capitalize">{skinType} skin</li>
            )}
            <li className="rounded-full border border-cream/40 px-3 py-1 font-semibold">
              {productCount} product{productCount !== 1 ? "s" : ""}
            </li>
            <li className={`rounded-full px-3 py-1 font-semibold ${analysis.conflicts.length > 0 ? "bg-coral text-white" : "bg-cream text-deep"}`}>
              {analysis.conflicts.length > 0
                ? `${analysis.conflicts.length} clash${analysis.conflicts.length !== 1 ? "es" : ""} found`
                : "Nothing clashes"}
            </li>
          </ul>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4">
        <section className="relative z-10 -mt-14 grid gap-4 pb-10 sm:grid-cols-2">
          <div className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="font-display text-2xl text-ink">In short</h2>
            {analysis.summary_points && analysis.summary_points.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {analysis.summary_points.map((p, i) => (
                  <li key={i} className="flex gap-3">
                    <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${["bg-coral", "bg-teal", "bg-rose", "bg-deep"][i % 4]}`} />
                    <p className="text-[15px] leading-relaxed text-ink">
                      <span className="font-bold">{p.label}:</span> {p.text}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <FormattedText text={analysis.summary} className="mt-4 text-[15px] leading-relaxed text-ink" />
            )}
          </div>
          <div className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-display text-2xl text-ink">Your goals</h2>
            <GoalBars coverage={analysis.goal_coverage} goals={skinGoals} />
          </div>
        </section>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Results sections"
          className="mb-6 grid grid-cols-4 gap-1 rounded-full bg-white p-1.5 shadow-sm sm:mb-8"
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
                className={`btn-press flex min-w-0 flex-col items-center justify-center gap-1 rounded-full px-1 py-2 text-xs font-semibold transition-all sm:flex-row sm:gap-2 sm:px-3 sm:py-2.5 sm:text-sm ${
                  selected ? "bg-deep text-cream shadow-md" : "text-ink-light hover:bg-cream"
                }`}
              >
                <span className={selected ? "text-cream" : tab.color}>{tab.icon}</span>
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
            className="btn-press flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-deep bg-white py-3.5 text-sm font-bold text-deep transition-all hover:bg-deep hover:text-cream"
          >
            <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            Copy my routine
          </button>
          <button
            type="button"
            onClick={startOver}
            className="btn-press flex-1 rounded-full bg-coral py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-coral-dark"
          >
            Start over
          </button>
        </div>
      </div>
    </main>
  );
}
