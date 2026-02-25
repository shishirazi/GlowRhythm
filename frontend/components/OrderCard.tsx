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
      <div className="mb-6 flex gap-2">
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
        <div className="rounded-2xl border border-cream-dark bg-white/50 p-8 text-center">
          <p className="text-ink-light">No products for this routine.</p>
        </div>
      ) : (
        <>
          {/* Visual layer stack */}
          <div className="mb-6">
            <RoutineLayerStack items={items} />
          </div>

          {/* Detailed step-by-step list */}
          <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-ink-light/60">
            Step-by-step breakdown
          </h3>

          <div className="space-y-3">
            {items.map((item, i) => (
              <div
                key={i}
                className="card-hover rounded-2xl border border-cream-dark bg-white p-5 shadow-sm animate-slide-up"
                style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
              >
                <div className="flex items-start gap-4">
                  {/* Step number */}
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush-light text-sm font-bold text-blush-dark">
                    {item.step}
                  </span>

                  {/* Product info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-ink">{item.product_name}</h4>
                      <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-semibold uppercase text-ink-light">
                        {item.category}
                      </span>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-ink-light">
                      {item.reason}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
