"use client";

import { useState, useEffect } from "react";
import GlowRhythmLogo from "@/components/icons/GlowRhythmLogo";

const STEPS = [
  "Reading your routine",
  "Checking what clashes",
  "Looking up ingredients",
  "Putting it in order",
  "Checking what's missing",
];

export default function LoadingAgent() {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < STEPS.length - 1) return prev + 1;
        return prev;
      });
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-cream px-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      {/* Animated background blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="animate-blob absolute -left-20 -top-20 h-72 w-72 bg-blush opacity-20 blur-3xl" />
        <div className="animate-blob-delayed absolute -bottom-20 -right-20 h-80 w-80 bg-forest opacity-10 blur-3xl" />
        <div className="animate-blob absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 bg-gold opacity-10 blur-3xl" />
      </div>

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center py-10">
        {/* Logo */}
        <div className="mb-6 animate-pulse-soft">
          <GlowRhythmLogo size="md" />
        </div>

        <h1 className="text-center text-3xl text-ink">Working out your routine</h1>
        <p className="mt-1 text-center text-sm text-ink-light">
          This can take up to a minute. Please keep this tab open.
        </p>

        {/* Steps */}
        <ol className="mt-8 w-full space-y-3 rounded-2xl border border-cream-dark bg-white/80 p-5 shadow-sm backdrop-blur-sm">
          {STEPS.map((step, i) => {
            const done = i < currentStep;
            const active = i === currentStep;
            return (
              <li
                key={i}
                aria-current={active ? "step" : undefined}
                className={`flex items-center gap-3 transition-all duration-500 ${
                  done || active ? "opacity-100" : "opacity-60"
                }`}
              >
                {/* Checkmark or spinner */}
                <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                  {done ? (
                    <svg aria-hidden="true" width={20} height={20} viewBox="0 0 20 20" fill="none">
                      <circle cx={10} cy={10} r={9} fill="#346174" opacity={0.15} />
                      <path
                        d="M6 10.5l2.5 2.5 5.5-5.5"
                        stroke="#346174"
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={20}
                        strokeDashoffset={0}
                        className="animate-check-draw"
                      />
                    </svg>
                  ) : active ? (
                    <div className="h-5 w-5 rounded-full border-2 border-blush border-t-transparent animate-spin" />
                  ) : (
                    <div className="h-2 w-2 rounded-full bg-ink-light/30" />
                  )}
                </div>
                <span
                  className={`text-sm ${
                    done ? "font-medium text-forest" : active ? "font-semibold text-ink" : "text-ink-light"
                  }`}
                >
                  {step}{active ? "…" : ""}
                  {done && <span className="sr-only"> (done)</span>}
                </span>
              </li>
            );
          })}
        </ol>

        {/* Progress bar */}
        <div
          className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-cream-dark"
          role="progressbar"
          aria-label="Analysis progress"
          aria-valuemin={0}
          aria-valuemax={STEPS.length}
          aria-valuenow={currentStep + 1}
        >
          <div
            className="h-full rounded-full bg-blush transition-all duration-700 ease-out"
            style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
