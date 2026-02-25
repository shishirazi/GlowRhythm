"use client";

import { useState } from "react";
import { Product, PRODUCT_CATEGORIES } from "@/types";
import Drawer from "@/components/ui/Drawer";

interface ProductInputProps {
  open: boolean;
  onClose: () => void;
  onAdd: (product: Product) => void;
}

const categoryIcons: Record<string, { emoji: string; color: string }> = {
  cleanser:    { emoji: "💧", color: "bg-blue-100 text-blue-700 border-blue-200" },
  toner:       { emoji: "🌊", color: "bg-cyan-100 text-cyan-700 border-cyan-200" },
  exfoliant:   { emoji: "✨", color: "bg-amber-100 text-amber-700 border-amber-200" },
  serum:       { emoji: "🧪", color: "bg-purple-100 text-purple-700 border-purple-200" },
  "eye cream": { emoji: "👁", color: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  moisturizer: { emoji: "🧴", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  "face oil":  { emoji: "🫒", color: "bg-lime-100 text-lime-700 border-lime-200" },
  spf:         { emoji: "☀️", color: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  retinoid:    { emoji: "🌙", color: "bg-rose-100 text-rose-700 border-rose-200" },
};

export default function ProductInput({ open, onClose, onAdd }: ProductInputProps) {
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [usage, setUsage] = useState<"AM" | "PM" | "AM/PM">("AM/PM");
  const [ingredients, setIngredients] = useState("");
  const [shaking, setShaking] = useState(false);

  const reset = () => {
    setName("");
    setBrand("");
    setCategory("");
    setUsage("AM/PM");
    setIngredients("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !brand.trim() || !category) {
      setShaking(true);
      setTimeout(() => setShaking(false), 500);
      return;
    }

    onAdd({
      id: crypto.randomUUID(),
      name: name.trim(),
      brand: brand.trim(),
      category,
      usage,
      ingredients: ingredients.trim() || undefined,
    });
    reset();
    onClose();
  };

  return (
    <Drawer open={open} onClose={onClose} title="Add a Product">
      <form onSubmit={handleSubmit} className={shaking ? "animate-shake" : ""}>
        {/* Category selector - icon badges */}
        <label className="mb-2 block text-sm font-semibold text-ink">Category *</label>
        <div className="mb-5 grid grid-cols-3 gap-2">
          {PRODUCT_CATEGORIES.map((cat) => {
            const icon = categoryIcons[cat] || { emoji: "📦", color: "bg-gray-100 text-gray-700 border-gray-200" };
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`btn-press flex flex-col items-center gap-1 rounded-xl border-2 p-3 text-xs font-medium transition-all ${
                  category === cat
                    ? `${icon.color} border-current shadow-sm`
                    : "border-transparent bg-cream text-ink-light hover:bg-cream-dark"
                }`}
              >
                <span className="text-lg">{icon.emoji}</span>
                <span className="capitalize">{cat}</span>
              </button>
            );
          })}
        </div>

        {/* Name */}
        <div className="mb-4">
          <label className="mb-1 block text-sm font-semibold text-ink">Product Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Hydrating Cleanser"
            className="w-full rounded-xl border border-cream-dark bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-light/50 focus:border-blush focus:outline-none focus:ring-2 focus:ring-blush/30"
          />
        </div>

        {/* Brand */}
        <div className="mb-4">
          <label className="mb-1 block text-sm font-semibold text-ink">Brand *</label>
          <input
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="e.g. CeraVe"
            className="w-full rounded-xl border border-cream-dark bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-light/50 focus:border-blush focus:outline-none focus:ring-2 focus:ring-blush/30"
          />
        </div>

        {/* Usage time */}
        <div className="mb-4">
          <label className="mb-1 block text-sm font-semibold text-ink">Usage Time *</label>
          <div className="flex gap-2">
            {(["AM", "PM", "AM/PM"] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUsage(u)}
                className={`btn-press flex-1 rounded-xl border-2 py-2 text-sm font-medium transition-all ${
                  usage === u
                    ? "border-forest bg-forest text-white"
                    : "border-cream-dark text-ink-light hover:border-forest/40"
                }`}
              >
                {u === "AM" ? "Morning" : u === "PM" ? "Evening" : "Both"}
              </button>
            ))}
          </div>
        </div>

        {/* Ingredients */}
        <div className="mb-6">
          <div className="mb-1 flex items-center justify-between">
            <label className="text-sm font-semibold text-ink">
              Ingredients <span className="font-normal text-ink-light">(optional)</span>
            </label>
            <span className="text-xs text-ink-light">{ingredients.length}/500</span>
          </div>
          <textarea
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value.slice(0, 500))}
            placeholder="Paste from INCI list..."
            rows={3}
            className="w-full rounded-xl border border-cream-dark bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-light/50 focus:border-blush focus:outline-none focus:ring-2 focus:ring-blush/30"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          className="btn-press w-full rounded-xl bg-forest py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-forest-dark"
        >
          + Add to Routine
        </button>
      </form>
    </Drawer>
  );
}
