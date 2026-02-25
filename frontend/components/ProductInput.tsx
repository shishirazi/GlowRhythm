"use client";

import { useState, useRef } from "react";
import { Product, PRODUCT_CATEGORIES } from "@/types";
import { extractProduct } from "@/lib/api";
import Drawer from "@/components/ui/Drawer";
import { useToast } from "@/components/ui/Toast";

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

type InputMode = "manual" | "camera" | "photo" | "link";

export default function ProductInput({ open, onClose, onAdd }: ProductInputProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [usage, setUsage] = useState<"AM" | "PM" | "AM/PM">("AM/PM");
  const [ingredients, setIngredients] = useState("");
  const [shaking, setShaking] = useState(false);

  const [inputMode, setInputMode] = useState<InputMode>("manual");
  const [linkUrl, setLinkUrl] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const reset = () => {
    setName("");
    setBrand("");
    setCategory("");
    setUsage("AM/PM");
    setIngredients("");
    setLinkUrl("");
    setPreviewSrc(null);
    setInputMode("manual");
  };

  const prefillFromExtracted = (data: {
    name: string;
    brand: string;
    category: string;
    usage: string;
    ingredients?: string | null;
  }) => {
    setName(data.name);
    setBrand(data.brand);
    setCategory(data.category);
    setUsage(data.usage as "AM" | "PM" | "AM/PM");
    setIngredients(data.ingredients || "");
    setInputMode("manual");
    toast("Product details filled in — review and add!", "success");
  };

  const handleImageFile = async (file: File) => {
    setExtracting(true);
    try {
      // Preview
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      const dataUrl = await base64Promise;
      setPreviewSrc(dataUrl);

      const result = await extractProduct({ image_base64: dataUrl });
      prefillFromExtracted(result);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not extract product from image", "error");
    } finally {
      setExtracting(false);
    }
  };

  const handleLinkSubmit = async () => {
    if (!linkUrl.trim()) return;
    setExtracting(true);
    try {
      const result = await extractProduct({ url: linkUrl.trim() });
      prefillFromExtracted(result);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not extract product from link", "error");
    } finally {
      setExtracting(false);
    }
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
    <Drawer open={open} onClose={() => { reset(); onClose(); }} title="Add a Product">
      {/* Quick-add methods */}
      <div className="mb-5">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-light">Quick add</p>
        <div className="grid grid-cols-3 gap-2">
          {/* Camera */}
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={extracting}
            className="btn-press flex flex-col items-center gap-1.5 rounded-xl border-2 border-cream-dark bg-white p-3 text-xs font-medium text-ink-light transition-all hover:border-forest/40 hover:text-forest disabled:opacity-50"
          >
            <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            Camera
          </button>
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImageFile(file);
              e.target.value = "";
            }}
          />

          {/* Photo upload */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={extracting}
            className="btn-press flex flex-col items-center gap-1.5 rounded-xl border-2 border-cream-dark bg-white p-3 text-xs font-medium text-ink-light transition-all hover:border-forest/40 hover:text-forest disabled:opacity-50"
          >
            <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            Photo
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImageFile(file);
              e.target.value = "";
            }}
          />

          {/* Link */}
          <button
            type="button"
            onClick={() => setInputMode(inputMode === "link" ? "manual" : "link")}
            disabled={extracting}
            className={`btn-press flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-xs font-medium transition-all disabled:opacity-50 ${
              inputMode === "link"
                ? "border-forest bg-forest/5 text-forest"
                : "border-cream-dark bg-white text-ink-light hover:border-forest/40 hover:text-forest"
            }`}
          >
            <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            Link
          </button>
        </div>
      </div>

      {/* Extracting spinner */}
      {extracting && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-blush/30 bg-blush-light/30 px-4 py-3">
          <div className="h-4 w-4 rounded-full border-2 border-blush border-t-transparent animate-spin" />
          <span className="text-sm font-medium text-blush-dark">Identifying product...</span>
        </div>
      )}

      {/* Image preview */}
      {previewSrc && !extracting && (
        <div className="mb-4 overflow-hidden rounded-xl border border-cream-dark">
          <img src={previewSrc} alt="Product" className="h-32 w-full object-contain bg-cream" />
        </div>
      )}

      {/* Link URL input */}
      {inputMode === "link" && (
        <div className="mb-5">
          <label className="mb-1 block text-sm font-semibold text-ink">Product URL</label>
          <div className="flex gap-2">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://www.sephora.com/product/..."
              className="flex-1 rounded-xl border border-cream-dark bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-light/50 focus:border-blush focus:outline-none focus:ring-2 focus:ring-blush/30"
            />
            <button
              type="button"
              onClick={handleLinkSubmit}
              disabled={!linkUrl.trim() || extracting}
              className="btn-press rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-dark disabled:opacity-50"
            >
              Go
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-ink-light">Paste a link from Sephora, Ulta, Amazon, or any product page</p>
        </div>
      )}

      {/* Divider */}
      <div className="mb-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-cream-dark" />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-ink-light/50">Product details</span>
        <div className="h-px flex-1 bg-cream-dark" />
      </div>

      {/* Manual form */}
      <form onSubmit={handleSubmit} className={shaking ? "animate-shake" : ""}>
        {/* Category selector */}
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
