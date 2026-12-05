"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import ProductInput from "@/components/ProductInput";
import RoutineList from "@/components/RoutineList";
import LoadingAgent from "@/components/LoadingAgent";
import GlowRithmLogo from "@/components/icons/GlowRithmLogo";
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
    body: "Spots actives that shouldn't share a routine, like retinol with strong acids.",
    icon: <ConflictIcon size={20} color="currentColor" />,
    tint: "bg-red-50 text-red-600",
  },
  {
    title: "AM / PM order",
    body: "Puts each product in the right layer, from cleanser to SPF.",
    icon: <OrderIcon size={20} color="currentColor" />,
    tint: "bg-forest/10 text-forest",
  },
  {
    title: "Ingredient research",
    body: "Plain-language notes on the key actives in your products.",
    icon: <SkinLayerIcon size={20} color="currentColor" />,
    tint: "bg-gold/15 text-[#8a6a1f]",
  },
  {
    title: "Recommendations",
    body: "Suggestions that fill the gaps for your skin type and goals.",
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
        <h2 id={id} className="text-lg font-bold leading-tight text-ink">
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
      {/* Hero */}
      <section className="hero-gradient relative overflow-hidden px-4 pb-14 pt-14 sm:pb-20 sm:pt-20">
        {/* Floating decorative cards (hidden on small screens where they collide with text) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden overflow-hidden sm:block">
          <div className="animate-float absolute right-[10%] top-[15%] h-16 w-28 rounded-2xl border border-white/40 bg-white/30 shadow-sm backdrop-blur-sm" />
          <div className="animate-float-delayed absolute left-[8%] top-[35%] h-12 w-20 rounded-xl border border-white/40 bg-white/30 shadow-sm backdrop-blur-sm" />
          <div className="animate-float-slow absolute right-[20%] bottom-[20%] h-14 w-24 rounded-2xl border border-white/40 bg-white/30 shadow-sm backdrop-blur-sm" />
        </div>

        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <div className="mb-5 flex justify-center">
            <GlowRithmLogo size="lg" />
          </div>
          <h1 className="mx-auto max-w-lg text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">
            Make every product in your routine work together
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base text-ink-light">
            AI-powered analysis that detects ingredient conflicts, perfects your AM/PM order and
            suggests what your skin is missing.
          </p>
          <ol className="mx-auto mt-6 flex max-w-md flex-wrap items-center justify-center gap-x-1.5 gap-y-2 min-[400px]:gap-x-2 text-xs font-semibold text-forest-dark">
            {["Skin type", "Goals", "Products"].map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 shadow-sm">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-forest text-[10px] text-white">
                    {i + 1}
                  </span>
                  {label}
                </span>
                {i < 2 && <span aria-hidden="true" className="hidden text-forest/50 min-[400px]:inline">→</span>}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Form */}
      <section aria-label="Build your routine" className="mx-auto -mt-6 w-full max-w-2xl px-4">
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
                <DropletIcon size={18} color="#2D6A4F" />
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
              className="btn-press w-full rounded-2xl bg-blush py-4 text-lg font-bold text-forest-dark shadow-lg transition-all hover:bg-blush-dark hover:shadow-xl disabled:cursor-not-allowed disabled:bg-cream-dark disabled:text-ink-light disabled:shadow-none"
            >
              Analyze My Routine
            </button>
            <p id="analyze-hint" aria-live="polite" className="mt-2.5 text-center text-sm text-ink-light">
              {ready ? (
                <>
                  Ready to analyze {products.length} product{products.length !== 1 ? "s" : ""}. This can take
                  up to a minute.
                </>
              ) : (
                <>To analyze, choose {missingText}.</>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* What you'll get */}
      <section aria-labelledby="features-title" className="mx-auto mt-14 w-full max-w-2xl px-4 sm:mt-20">
        <h2 id="features-title" className="text-center text-sm font-bold uppercase tracking-wider text-ink-light">
          What you&apos;ll get
        </h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex gap-3 rounded-2xl border border-cream-dark bg-white/60 p-4">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${f.tint}`}>
                {f.icon}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-ink">{f.title}</h3>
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
