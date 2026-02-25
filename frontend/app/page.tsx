"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ProductInput from "@/components/ProductInput";
import RoutineList from "@/components/RoutineList";
import LoadingAgent from "@/components/LoadingAgent";
import GlowgorithmLogo from "@/components/icons/GlowgorithmLogo";
import DropletIcon from "@/components/icons/DropletIcon";
import { useToast } from "@/components/ui/Toast";
import { analyzeRoutine } from "@/lib/api";
import { Product, SKIN_TYPES, SKIN_GOALS } from "@/types";

const skinTypeIcons: Record<string, { icon: string; label: string }> = {
  oily:        { icon: "💧", label: "Oily" },
  dry:         { icon: "🏜", label: "Dry" },
  combination: { icon: "🌓", label: "Combo" },
  sensitive:   { icon: "🌸", label: "Sensitive" },
  normal:      { icon: "✨", label: "Normal" },
};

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

  const handleAnalyze = async () => {
    if (!products.length || !skinType || !skinGoals.length) {
      setError("Please add at least one product, select your skin type, and choose at least one skin goal.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const analysis = await analyzeRoutine(products, skinType, skinGoals);
      sessionStorage.setItem("glowgorithm_results", JSON.stringify(analysis));
      sessionStorage.setItem("glowgorithm_products", JSON.stringify(products));
      sessionStorage.setItem("glowgorithm_skin_type", skinType);
      sessionStorage.setItem("glowgorithm_skin_goals", JSON.stringify(skinGoals));
      router.push("/results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  if (loading) return <LoadingAgent />;

  return (
    <main className="min-h-screen">
      {/* Hero */}
      <section className="hero-gradient relative overflow-hidden px-4 pb-16 pt-20">
        {/* Floating decorative cards */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-float absolute right-[10%] top-[15%] h-16 w-28 rounded-2xl border border-white/40 bg-white/30 shadow-sm backdrop-blur-sm" />
          <div className="animate-float-delayed absolute left-[8%] top-[35%] h-12 w-20 rounded-xl border border-white/40 bg-white/30 shadow-sm backdrop-blur-sm" />
          <div className="animate-float-slow absolute right-[20%] bottom-[20%] h-14 w-24 rounded-2xl border border-white/40 bg-white/30 shadow-sm backdrop-blur-sm" />
        </div>

        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <div className="mb-4 flex justify-center">
            <GlowgorithmLogo size="lg" />
          </div>
          <p className="mx-auto max-w-md text-ink-light">
            AI-powered skincare routine analysis — detect conflicts, perfect your application order, and discover personalized recommendations.
          </p>
        </div>
      </section>

      {/* Form */}
      <section className="mx-auto max-w-2xl px-4 py-10">
        {/* Skin Type — illustrated icon cards */}
        <div className="mb-8">
          <h2 className="mb-3 text-lg font-bold text-ink">What&apos;s your skin type?</h2>
          <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {SKIN_TYPES.map((type) => {
              const info = skinTypeIcons[type];
              return (
                <button
                  key={type}
                  onClick={() => setSkinType(type)}
                  className={`btn-press flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 transition-all ${
                    skinType === type
                      ? "border-forest bg-forest/5 shadow-sm"
                      : "border-cream-dark bg-white hover:border-forest/30"
                  }`}
                >
                  <span className="text-2xl">{info.icon}</span>
                  <span className={`text-xs font-semibold ${skinType === type ? "text-forest" : "text-ink-light"}`}>
                    {info.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Skin Goals — pill toggles */}
        <div className="mb-8">
          <h2 className="mb-3 text-lg font-bold text-ink">What are your skin goals?</h2>
          <div className="flex flex-wrap gap-2">
            {SKIN_GOALS.map((goal) => (
              <button
                key={goal}
                onClick={() => toggleGoal(goal)}
                className={`btn-press rounded-full border-2 px-4 py-2 text-sm font-medium transition-all ${
                  skinGoals.includes(goal)
                    ? "border-blush bg-blush text-white shadow-sm"
                    : "border-cream-dark text-ink-light hover:border-blush/50 hover:text-blush-dark"
                }`}
              >
                {goal.charAt(0).toUpperCase() + goal.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Add product button */}
        <div className="mb-4">
          <h2 className="mb-3 text-lg font-bold text-ink">Your products</h2>
          <button
            onClick={() => setDrawerOpen(true)}
            className="btn-press flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-forest/30 bg-white py-4 text-sm font-semibold text-forest transition-all hover:border-forest hover:bg-forest/5"
          >
            <DropletIcon size={18} color="#2D6A4F" />
            Add a Product
          </button>
        </div>

        {/* Product list */}
        <div className="mb-8">
          <RoutineList products={products} onRemove={handleRemoveProduct} />
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 animate-shake rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* CTA */}
        <button
          onClick={handleAnalyze}
          disabled={!products.length}
          className="btn-press w-full rounded-2xl bg-blush py-4 text-lg font-bold text-white shadow-lg transition-all hover:bg-blush-dark hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-40"
        >
          Analyze My Routine
        </button>
      </section>

      {/* Product Input Drawer */}
      <ProductInput
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onAdd={handleAddProduct}
      />
    </main>
  );
}
