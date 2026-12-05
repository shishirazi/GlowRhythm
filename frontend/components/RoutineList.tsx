"use client";

import { Product } from "@/types";

interface RoutineListProps {
  products: Product[];
  onRemove: (id: string) => void;
}

const categoryColor: Record<string, string> = {
  cleanser: "bg-teal/15 text-deep",
  toner: "bg-teal/15 text-deep",
  exfoliant: "bg-coral/15 text-coral-dark",
  serum: "bg-rose/30 text-deep",
  "eye cream": "bg-rose/30 text-deep",
  moisturizer: "bg-teal/15 text-deep",
  "face oil": "bg-rose/30 text-deep",
  spf: "bg-deep text-cream",
  retinoid: "bg-coral/15 text-coral-dark",
};

export default function RoutineList({ products, onRemove }: RoutineListProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-cream-dark p-6 text-center">
        <p className="text-sm text-ink-light">No products yet. Add your first one to start building your routine.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-2" aria-label="Products in your routine">
      {products.map((product, i) => (
        <li
          key={product.id}
          className="flex items-center justify-between gap-2 rounded-3xl bg-white py-3.5 pl-4 pr-2 shadow-sm animate-slide-up sm:pl-5"
          style={{ animationDelay: `${i * 60}ms`, animationFillMode: "both" }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${categoryColor[product.category] || "bg-cream-dark text-deep"}`}>
              {product.category}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg leading-tight text-ink" title={product.name}>{product.name}</p>
              <p className="truncate text-xs text-ink-light">{product.brand} &middot; {product.usage === "AM/PM" ? "Morning & night" : product.usage === "AM" ? "Morning" : "Night"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onRemove(product.id)}
            aria-label={`Remove ${product.name}`}
            className="btn-press shrink-0 rounded-full p-2.5 text-ink-light transition-colors hover:bg-coral/10 hover:text-coral-dark"
          >
            <svg aria-hidden="true" width={16} height={16} viewBox="0 0 16 16" fill="none">
              <path d="M4 4l8 8M12 4L4 12" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}
