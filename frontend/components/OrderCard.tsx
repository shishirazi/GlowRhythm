"use client";

import { useState } from "react";
import { OrderedProduct } from "@/types";
import RoutineLayerStack from "@/components/visuals/RoutineLayerStack";

interface OrderCardProps {
  amOrder: OrderedProduct[];
  pmOrder: OrderedProduct[];
}

export default function OrderCard({ amOrder, pmOrder }: OrderCardProps) {
  const [activeTab, setActiveTab] = useState<"am" | "pm">("am");
  const items = activeTab === "am" ? amOrder : pmOrder;

  return (
    <div>
      {/* Tab buttons */}
      <div className="mb-5 flex gap-2">
        <button
          onClick={() => setActiveTab("am")}
          className={`btn-press rounded-xl px-5 py-2.5 text-sm font-semibold transition-all ${
            activeTab === "am"
              ? "bg-forest text-white shadow-md"
              : "bg-white text-ink-light border border-cream-dark hover:bg-cream"
          }`}
        >
          AM Routine
        </button>
        <button
          onClick={() => setActiveTab("pm")}
          className={`btn-press rounded-xl px-5 py-2.5 text-sm font-semibold transition-all ${
            activeTab === "pm"
              ? "bg-forest text-white shadow-md"
              : "bg-white text-ink-light border border-cream-dark hover:bg-cream"
          }`}
        >
          PM Routine
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-ink-light">No products for this routine.</p>
      ) : (
        <>
          {/* Visual layer stack */}
          <RoutineLayerStack items={items} />

          {/* Detailed list */}
          <div className="space-y-2">
            {items.map((item, i) => (
              <div
                key={i}
                className="card-hover flex items-start gap-3 rounded-2xl border border-cream-dark bg-white p-4 shadow-sm animate-slide-up"
                style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blush-light text-sm font-bold text-blush-dark">
                  {item.step}
                </span>
                <div>
                  <p className="font-semibold text-ink">{item.product_name}</p>
                  <p className="text-xs text-ink-light">{item.category}</p>
                  <p className="mt-1 text-sm text-ink-light">{item.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
