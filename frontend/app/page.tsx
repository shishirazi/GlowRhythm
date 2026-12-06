"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import ProductInput from "@/components/ProductInput";
import RoutineList from "@/components/RoutineList";
import LoadingAgent from "@/components/LoadingAgent";
import HeroSky from "@/components/HeroSky";
import ConflictIcon from "@/components/icons/ConflictIcon";
import OrderIcon from "@/components/icons/OrderIcon";
import SkinLayerIcon from "@/components/icons/SkinLayerIcon";
import SparkleIcon from "@/components/icons/SparkleIcon";
import { useToast } from "@/components/ui/Toast";
import { analyzeRoutine } from "@/lib/api";
import { Product, SKIN_TYPES, SKIN_GOALS } from "@/types";

const skinTypeIcons: Record<string, { label: string; hint: string }> = {
  oily:        { label: "Oily",        hint: "Shiny by midday, bigger pores" },
  dry:         { label: "Dry",         hint: "Feels tight, sometimes flaky" },
  combination: { label: "Combination", hint: "Oily T-zone, drier cheeks" },
  sensitive:   { label: "Sensitive",   hint: "Stings or goes red easily" },
  normal:      { label: "Normal",      hint: "Mostly calm and balanced" },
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

function Question({
  n,
  id,
  title,
  hint,
  done,
  children,
}: {
  n: number;
  id: string;
  title: string;
  hint?: string;
  done: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset className="grid gap-x-8 gap-y-5 border-t border-deep/15 py-10 sm:grid-cols-[88px_1fr] sm:py-12">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden="true" className="flex items-center gap-3 sm:block">
        <span
          className={`block font-display text-5xl leading-none transition-colors duration-500 sm:text-6xl ${
            done ? "text-coral" : "text-rose"
          }`}
        >
          {String(n).padStart(2, "0")}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-500 sm:mt-3 ${
            done ? "bg-teal text-white opacity-100" : "opacity-0"
          }`}
        >
          ✓ Done
        </span>
      </div>
      <div className="min-w-0">
        <h3 id={id} className="font-display text-3xl leading-tight text-ink sm:text-4xl">
          <span className="sr-only">Question {n}: </span>
          {title}
        </h3>
        {hint && <p className="mt-2 text-[15px] text-ink-light">{hint}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </fieldset>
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
      sessionStorage.setItem("glowrhythm_results", JSON.stringify(analysis));
      sessionStorage.setItem("glowrhythm_products", JSON.stringify(products));
      sessionStorage.setItem("glowrhythm_skin_type", skinType);
      sessionStorage.setItem("glowrhythm_skin_goals", JSON.stringify(skinGoals));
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

      {/* Questions */}
      <section id="build" aria-labelledby="build-title" className="mx-auto w-full max-w-3xl scroll-mt-4 px-4 pt-16 sm:px-6 sm:pt-24">
        <p className="text-[13px] font-bold uppercase tracking-[0.22em] text-teal">Three quick questions</p>
        <h2 id="build-title" className="mt-2 font-display text-5xl leading-[1.02] text-ink sm:text-6xl">
          Plan your <em>routine</em>
        </h2>
        <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-ink-light">
          About a minute to answer. Then we check every product against the others and put them in order.
        </p>

        {/* Progress */}
        <div className="mt-8 flex items-center gap-3" aria-hidden="true">
          {[!!skinType, skinGoals.length > 0, products.length > 0].map((d, i) => (
            <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-deep/10">
              <span
                className="block h-full rounded-full bg-coral transition-transform duration-700 ease-out"
                style={{ transform: `scaleX(${d ? 1 : 0})`, transformOrigin: "left" }}
              />
            </span>
          ))}
          <span className="shrink-0 text-sm font-semibold text-ink-light">{3 - missing.length} of 3</span>
        </div>

        <div className="mt-10">
          <Question n={1} id="q-skin" title="What's your skin like?" hint="Pick the one that fits most days." done={!!skinType}>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="group" aria-labelledby="q-skin">
              {SKIN_TYPES.map((type) => {
                const info = skinTypeIcons[type];
                const selected = skinType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSkinType(type)}
                    className={`btn-press flex min-h-[104px] flex-col justify-between rounded-3xl border-[1.5px] p-4 text-left transition-all duration-300 ${
                      selected
                        ? "-translate-y-1 border-deep bg-deep text-cream shadow-lg"
                        : "border-deep/20 bg-white/60 text-ink hover:-translate-y-0.5 hover:border-deep"
                    }`}
                  >
                    <span className="font-display text-2xl leading-none">{info.label}</span>
                    <span className={`mt-3 text-[13px] leading-snug ${selected ? "text-cream/85" : "text-ink-light"}`}>
                      {info.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </Question>

          <Question n={2} id="q-goals" title="What do you want to work on?" hint="Pick as many as you like." done={skinGoals.length > 0}>
            <div className="flex flex-wrap gap-2.5" role="group" aria-labelledby="q-goals">
              {SKIN_GOALS.map((goal) => {
                const selected = skinGoals.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGoal(goal)}
                    className={`btn-press inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] px-5 text-[15px] font-semibold transition-all duration-300 ${
                      selected
                        ? "border-coral bg-coral text-white shadow-md"
                        : "border-deep/20 bg-white/60 text-ink hover:border-deep"
                    }`}
                  >
                    {selected && (
                      <svg aria-hidden="true" width={14} height={14} viewBox="0 0 20 20" fill="none">
                        <path d="M5 10.5l3 3 7-7" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                    {goal.charAt(0).toUpperCase() + goal.slice(1)}
                  </button>
                );
              })}
            </div>
          </Question>

          <Question
            n={3}
            id="q-products"
            title="What's on your shelf?"
            hint="Type a product in, take a photo of the bottle, or paste a link."
            done={products.length > 0}
          >
            {products.length > 0 && (
              <div className="mb-4">
                <RoutineList products={products} onRemove={handleRemoveProduct} />
              </div>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`btn-press group flex w-full items-center justify-center gap-4 rounded-3xl border-2 border-dashed border-teal/40 bg-white/50 px-5 text-left transition-all hover:border-teal hover:bg-white ${
                products.length ? "py-5" : "py-9"
              }`}
            >
              <span
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal text-2xl text-white transition-transform duration-300 group-hover:rotate-90"
              >
                +
              </span>
              <span>
                <span className="block font-display text-2xl text-ink">
                  {products.length ? "Add another product" : "Add your first product"}
                </span>
                {!products.length && (
                  <span className="block text-sm text-ink-light">Cleanser, serum, moisturiser, SPF…</span>
                )}
              </span>
            </button>
          </Question>
        </div>

        {error && (
          <div role="alert" className="animate-shake mb-4 rounded-2xl border border-coral/40 bg-coral/10 px-5 py-4 text-[15px] text-coral-dark">
            {error}
          </div>
        )}

        {/* Ready band */}
        <div className="relative overflow-hidden rounded-[36px] bg-deep px-6 py-10 text-cream sm:px-12 sm:py-14">
          <div aria-hidden="true" className="animate-blob absolute -right-16 -top-20 h-60 w-60 bg-coral/45 blur-3xl" />
          <div aria-hidden="true" className="animate-blob-delayed absolute -bottom-24 -left-10 h-56 w-56 bg-teal/70 blur-3xl" />
          <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-4xl leading-tight sm:text-5xl">
                {ready ? <>Ready when <em>you</em> are.</> : <>Almost <em>there</em>.</>}
              </h3>
              <p id="analyze-hint" aria-live="polite" className="mt-2 max-w-sm text-[15px] text-cream/85">
                {ready ? (
                  <>
                    We&apos;ll plan around {products.length} product{products.length !== 1 ? "s" : ""}. It can take up to
                    a minute.
                  </>
                ) : (
                  <>Before we start, choose {missingText}.</>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!ready}
              aria-describedby="analyze-hint"
              className="btn-press inline-flex min-h-14 shrink-0 items-center rounded-full bg-coral px-8 text-lg font-bold text-white shadow-lg transition-all hover:bg-coral-dark disabled:cursor-not-allowed disabled:bg-cream/15 disabled:text-cream/70 disabled:shadow-none"
            >
              Plan my routine →
            </button>
          </div>
        </div>
      </section>

      {/* What you'll get */}
      <section aria-labelledby="features-title" className="mx-auto mt-20 w-full max-w-3xl px-4 sm:mt-28 sm:px-6">
        <h2 id="features-title" className="font-display text-4xl text-ink sm:text-5xl">
          What you&apos;ll <em>get</em>
        </h2>
        <ul className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex gap-4 border-t border-deep/15 pt-6">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${f.tint}`}>{f.icon}</span>
              <div className="min-w-0">
                <h3 className="font-display text-2xl text-ink">{f.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-light">{f.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-auto px-4 pb-10 pt-20 text-center text-sm text-ink-light">
        GlowRhythm offers general skincare guidance, not medical advice. Patch-test new products and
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
