"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import ProductInput from "@/components/ProductInput";
import RoutineList from "@/components/RoutineList";
import LoadingAgent from "@/components/LoadingAgent";
import HeroSky from "@/components/HeroSky";
import DropletIcon from "@/components/icons/DropletIcon";
import ConflictIcon from "@/components/icons/ConflictIcon";
import OrderIcon from "@/components/icons/OrderIcon";
import SkinLayerIcon from "@/components/icons/SkinLayerIcon";
import SparkleIcon from "@/components/icons/SparkleIcon";
import { useToast } from "@/components/ui/Toast";
import { analyzeRoutine } from "@/lib/api";
import { Product, SKIN_TYPES, SKIN_GOALS } from "@/types";

const skinTypeIcons: Record<string, { icon: string; label: string; hint: string }> = {
  oily:        { icon: "💧", label: "Oily",      hint: "Shiny, larger pores" },
  dry:         { icon: "🏜", label: "Dry",       hint: "Tight, flaky" },
  combination: { icon: "🌓", label: "Combo",     hint: "Oily T-zone, dry cheeks" },
  sensitive:   { icon: "🌸", label: "Sensitive", hint: "Reacts easily" },
  normal:      { icon: "✨", label: "Normal",    hint: "Balanced" },
};

const FEATURES: { title: string; body: string; icon: ReactNode; tint: string }[] = [
  {
    title: "Conflict check",
    body: "Tells you which products shouldn't be used together, like retinol and strong acids.",
    icon: <ConflictIcon size={20} color="currentColor" />,
    tint: "bg-coral/10 text-coral-dark",
  },
  {
    title: "Morning and night order",
    body: "What goes on first, what goes on last, from cleanser to SPF.",
    icon: <OrderIcon size={20} color="currentColor" />,
    tint: "bg-forest/10 text-forest",
  },
  {
    title: "Ingredient research",
    body: "Short, plain notes on the main ingredients in what you own.",
    icon: <SkinLayerIcon size={20} color="currentColor" />,
    tint: "bg-rose/25 text-deep",
  },
  {
    title: "Recommendations",
    body: "Products worth adding for your skin type and goals, if anything's missing.",
    icon: <SparkleIcon size={20} color="currentColor" />,
    tint: "bg-blush-light text-blush-deep",
  },
];

function StepHeader({
  n,
  title,
  subtitle,
  done,
  id,
}: {
  n: number;
  title: string;
  subtitle?: string;
  done: boolean;
  id: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors ${
          done ? "bg-forest text-white" : "bg-forest/10 text-forest"
        }`}
      >
        {done ? (
          <svg width={14} height={14} viewBox="0 0 20 20" fill="none">
            <path d="M5 10.5l3 3 7-7" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          n
        )}
      </span>
      <div className="min-w-0">
        <h2 id={id} className="font-display text-2xl leading-tight text-ink">
          <span className="sr-only">Step {n}: </span>
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-sm text-ink-light">{subtitle}</p>}
      </div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [skinType, setSkinType] = useState("");
  const [skinGoals, setSkinGoals] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleAddProduct = (product: Product) => {
    setProducts((prev) => [...prev, product]);
    toast(`${product.name} added to routine`);
  };

  const handleRemoveProduct = (id: string) => {
    const product = products.find((p) => p.id === id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (product) toast(`${product.name} removed`, "info");
  };

  const scrollToBuild = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("build")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };

  const toggleGoal = (goal: string) => {
    setSkinGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const missing: string[] = [];
  if (!skinType) missing.push("your skin type");
  if (!skinGoals.length) missing.push("at least one goal");
  if (!products.length) missing.push("at least one product");
  const ready = missing.length === 0;
  const missingText =
    missing.length > 1
      ? `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}`
      : missing[0];

  const handleAnalyze = async () => {
    if (!ready) {
      setError(`Please choose ${missingText}.`);
      return;
    }

    setError("");
    setLoading(true);

    try {
      const analysis = await analyzeRoutine(products, skinType, skinGoals);
      sessionStorage.setItem("glowrithm_results", JSON.stringify(analysis));
      sessionStorage.setItem("glowrithm_products", JSON.stringify(products));
      sessionStorage.setItem("glowrithm_skin_type", skinType);
      sessionStorage.setItem("glowrithm_skin_goals", JSON.stringify(skinGoals));
      router.push("/results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  if (loading) return <LoadingAgent />;

  return (
    <main className="flex min-h-screen flex-col">
      <HeroSky onStart={scrollToBuild} />

      {/* Form */}
      <section id="build" aria-labelledby="build-title" className="mx-auto w-full max-w-2xl scroll-mt-6 px-4 pt-14 sm:pt-20">
        <div className="mb-8 text-center">
          <h2 id="build-title" className="font-display text-4xl leading-tight text-ink sm:text-5xl">
            Plan your routine
          </h2>
          <p className="mx-auto mt-3 max-w-md text-base text-ink-light">
            Three quick steps. It takes about a minute, then the analysis runs for up to a minute more.
          </p>
        </div>
        <div className="relative z-10 space-y-4">
          {/* Step 1: Skin type */}
          <fieldset className="rounded-3xl border border-cream-dark bg-white p-5 shadow-sm sm:p-6">
            <legend className="sr-only">Skin type</legend>
            <StepHeader n={1} id="step-skin" title="What's your skin type?" done={!!skinType} />
            <div className="grid grid-cols-3 gap-2 min-[380px]:grid-cols-5 min-[380px]:gap-1.5 sm:gap-3" role="group" aria-labelledby="step-skin">
              {SKIN_TYPES.map((type) => {
                const info = skinTypeIcons[type];
                const selected = skinType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={selected}
                    title={info.hint}
                    onClick={() => setSkinType(type)}
                    className={`btn-press flex min-w-0 flex-col items-center gap-1 rounded-2xl border-2 px-1 py-2.5 transition-all sm:gap-1.5 sm:p-3 ${
                      selected
                        ? "border-forest bg-forest/5 shadow-sm"
                        : "border-cream-dark bg-white hover:border-forest/40"
                    }`}
                  >
                    <span aria-hidden="true" className="text-xl sm:text-2xl">{info.icon}</span>
                    <span
                      className={`max-w-full truncate text-[11px] font-semibold sm:text-xs ${
                        selected ? "text-forest" : "text-ink-light"
                      }`}
                    >
                      {info.label}
                    </span>
                  </button>
                );
              })}
            </div>
            {skinType && (
              <p className="mt-3 text-xs text-ink-light">
                <span className="font-semibold text-forest">{skinTypeIcons[skinType].label}:</span>{" "}
                {skinTypeIcons[skinType].hint}
              </p>
            )}
          </fieldset>

          {/* Step 2: Goals */}
          <fieldset className="rounded-3xl border border-cream-dark bg-white p-5 shadow-sm sm:p-6">
            <legend className="sr-only">Skin goals</legend>
            <StepHeader
              n={2}
              id="step-goals"
              title="What are your skin goals?"
              subtitle="Pick as many as you like."
              done={skinGoals.length > 0}
            />
            <div className="flex flex-wrap gap-2">
              {SKIN_GOALS.map((goal) => {
                const selected = skinGoals.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGoal(goal)}
                    className={`btn-press inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-medium transition-all sm:px-4 sm:py-2 ${
                      selected
                        ? "border-blush bg-blush-light text-forest-dark shadow-sm"
                        : "border-cream-dark text-ink-light hover:border-blush hover:text-ink"
                    }`}
                  >
                    {selected && (
                      <svg aria-hidden="true" width={12} height={12} viewBox="0 0 20 20" fill="none">
                        <path d="M5 10.5l3 3 7-7" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                    {goal.charAt(0).toUpperCase() + goal.slice(1)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Step 3: Products */}
          <div className="rounded-3xl border border-cream-dark bg-white p-5 shadow-sm sm:p-6">
            <StepHeader
              n={3}
              id="step-products"
              title="Your products"
              subtitle="Type it in, snap a photo or paste a product link."
              done={products.length > 0}
            />

            {products.length > 0 && (
              <div className="mb-3">
                <RoutineList products={products} onRemove={handleRemoveProduct} />
              </div>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`btn-press flex w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-forest/30 bg-cream/60 text-forest transition-all hover:border-forest hover:bg-forest/5 ${
                products.length ? "py-3.5" : "py-7"
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <DropletIcon size={18} color="#346174" />
                {products.length ? "Add another product" : "Add your first product"}
              </span>
              {!products.length && (
                <span className="text-xs text-ink-light">Cleanser, serum, moisturizer, SPF…</span>
              )}
            </button>
          </div>

          {/* Error */}
          {error && (
            <div role="alert" className="animate-shake rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* CTA */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!ready}
              aria-describedby="analyze-hint"
              className="btn-press w-full rounded-full bg-coral py-4 text-lg font-bold text-white shadow-lg transition-all hover:bg-coral-dark hover:shadow-xl disabled:cursor-not-allowed disabled:bg-cream-dark disabled:text-ink-light disabled:shadow-none"
            >
              Plan my routine
            </button>
            <p id="analyze-hint" aria-live="polite" className="mt-2.5 text-center text-sm text-ink-light">
              {ready ? (
                <>
                  Ready to plan around {products.length} product{products.length !== 1 ? "s" : ""}. This can take
                  up to a minute.
                </>
              ) : (
                <>Before we start, choose {missingText}.</>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* What you'll get */}
      <section aria-labelledby="features-title" className="mx-auto mt-14 w-full max-w-2xl px-4 sm:mt-20">
        <h2 id="features-title" className="font-display text-center text-3xl text-ink">
          What you&apos;ll get
        </h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex gap-3 rounded-2xl border border-cream-dark bg-white/60 p-4">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${f.tint}`}>
                {f.icon}
              </span>
              <div className="min-w-0">
                <h3 className="font-sans text-sm font-bold text-ink">{f.title}</h3>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-light">{f.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-auto px-4 pb-8 pt-14 text-center text-xs text-ink-light">
        GlowRithm offers general skincare guidance, not medical advice. Patch-test new products and
        see a dermatologist for skin conditions.
      </footer>

      {/* Product Input Drawer */}
      <ProductInput
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onAdd={handleAddProduct}
      />
    </main>
  );
}
