"use client";

import { Product } from "@/types";

interface RoutineListProps {
  products: Product[];
  onRemove: (id: string) => void;
}

const categoryColor: Record<string, string> = {
  cleanser: "bg-blue-100 text-blue-700",
  toner: "bg-cyan-100 text-cyan-700",
  exfoliant: "bg-amber-100 text-amber-700",
  serum: "bg-purple-100 text-purple-700",
  "eye cream": "bg-indigo-100 text-indigo-700",
  moisturizer: "bg-emerald-100 text-emerald-700",
  "face oil": "bg-lime-100 text-lime-700",
  spf: "bg-yellow-100 text-yellow-700",
  retinoid: "bg-rose-100 text-rose-700",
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
          className="flex items-center justify-between gap-2 rounded-2xl border border-cream-dark bg-white py-3 pl-3 pr-2 shadow-sm animate-slide-up sm:pl-4"
          style={{ animationDelay: `${i * 60}ms`, animationFillMode: "both" }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold uppercase ${categoryColor[product.category] || "bg-gray-100 text-gray-700"}`}>
              {product.category}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink" title={product.name}>{product.name}</p>
              <p className="truncate text-xs text-ink-light">{product.brand} &middot; {product.usage === "AM/PM" ? "AM & PM" : product.usage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onRemove(product.id)}
            aria-label={`Remove ${product.name}`}
            className="btn-press shrink-0 rounded-lg p-2.5 text-ink-light transition-colors hover:bg-red-50 hover:text-red-600"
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
