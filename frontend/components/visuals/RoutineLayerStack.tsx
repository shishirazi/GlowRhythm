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
      <h4 className="mb-4 text-sm font-semibold text-ink-light">Layer Stack</h4>
      <div className="relative mx-auto flex max-w-sm flex-col-reverse gap-1">
        {/* Skin base */}
        <div className="flex h-8 items-center justify-center rounded-b-xl bg-amber-50 border border-amber-200 text-xs text-amber-600 font-medium">
          Skin
        </div>

        {items.map((item, i) => (
          <div
            key={i}
            className={`flex items-center justify-between rounded-lg border px-4 py-2.5 animate-layer-in ${layerColors[i % layerColors.length]}`}
            style={{ animationDelay: `${i * 120}ms`, animationFillMode: "both" }}
          >
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-bold text-ink">
                {item.step}
              </span>
              <span className="text-sm font-medium text-ink">{item.product_name}</span>
            </div>
            <span className="text-[10px] text-ink-light">{item.category}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
