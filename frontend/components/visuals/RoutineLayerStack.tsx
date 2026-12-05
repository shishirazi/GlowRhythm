"use client";

import { OrderedProduct } from "@/types";

interface RoutineLayerStackProps {
  items: OrderedProduct[];
}

const layerColors = [
  "bg-blue-100 border-blue-300",
  "bg-emerald-100 border-emerald-300",
  "bg-purple-100 border-purple-300",
  "bg-amber-100 border-amber-300",
  "bg-rose-100 border-rose-300",
  "bg-sky-100 border-sky-300",
  "bg-lime-100 border-lime-300",
  "bg-orange-100 border-orange-300",
  "bg-teal-100 border-teal-300",
  "bg-pink-100 border-pink-300",
];

export default function RoutineLayerStack({ items }: RoutineLayerStackProps) {
  if (items.length === 0) return null;

  return (
    <div className="mb-6 rounded-2xl border border-cream-dark bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-ink">Layer stack</h3>
      <p className="mb-4 text-xs text-ink-light">First layer sits closest to your skin.</p>
      <div className="relative mx-auto flex max-w-sm flex-col-reverse gap-1">
        {/* Skin base */}
        <div className="flex h-8 items-center justify-center rounded-b-xl border border-amber-200 bg-amber-50 text-xs font-medium text-amber-800">
          Skin
        </div>

        {items.map((item, i) => (
          <div
            key={i}
            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 animate-layer-in sm:px-4 ${layerColors[i % layerColors.length]}`}
            style={{ animationDelay: `${i * 120}ms`, animationFillMode: "both" }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-ink">
                {item.step}
              </span>
              <span className="truncate text-sm font-medium text-ink" title={item.product_name}>{item.product_name}</span>
            </div>
            <span className="shrink-0 text-[10px] font-medium uppercase text-ink-light">{item.category}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
