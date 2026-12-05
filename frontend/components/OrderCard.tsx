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
      <div className="mb-6 flex gap-2" role="group" aria-label="Routine time">
        <button
          type="button"
          aria-pressed={activeTab === "am"}
          onClick={() => setActiveTab("am")}
          className={`btn-press flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all sm:flex-none sm:px-5 ${
            activeTab === "am"
              ? "bg-forest text-white shadow-md"
              : "bg-white text-ink-light border border-cream-dark hover:bg-cream"
          }`}
        >
          ☀️ AM · {amOrder.length} step{amOrder.length !== 1 ? "s" : ""}
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "pm"}
          onClick={() => setActiveTab("pm")}
          className={`btn-press flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all sm:flex-none sm:px-5 ${
            activeTab === "pm"
              ? "bg-forest text-white shadow-md"
              : "bg-white text-ink-light border border-cream-dark hover:bg-cream"
          }`}
        >
          🌙 PM · {pmOrder.length} step{pmOrder.length !== 1 ? "s" : ""}
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-cream-dark bg-white/60 p-8 text-center">
          <p className="font-semibold text-ink">
            No {activeTab === "am" ? "morning" : "evening"} steps
          </p>
          <p className="mt-1 text-sm text-ink-light">
            None of your products are suggested for {activeTab === "am" ? "the morning" : "the evening"}.
            Check the {activeTab === "am" ? "PM" : "AM"} routine.
          </p>
        </div>
      ) : (
        <>
          {/* Visual layer stack */}
          <div className="mb-6">
            <RoutineLayerStack items={items} />
          </div>

          {/* Detailed step-by-step list */}
          <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-ink-light">
            Step-by-step breakdown
          </h3>

          <ol className="space-y-3">
            {items.map((item, i) => (
              <li
                key={i}
                className="rounded-2xl border border-cream-dark bg-white p-4 shadow-sm animate-slide-up sm:p-5"
                style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  {/* Step number */}
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush-light text-sm font-bold text-blush-deep">
                    <span className="sr-only">Step </span>{item.step}
                  </span>

                  {/* Product info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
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
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
