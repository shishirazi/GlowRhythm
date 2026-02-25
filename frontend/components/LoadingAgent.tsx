"use client";

import { useState, useEffect } from "react";
import GlowgorithmLogo from "@/components/icons/GlowgorithmLogo";

const STEPS = [
  "Reading your routine",
  "Checking conflicts",
  "Researching ingredients",
  "Determining order",
  "Finding recommendations",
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-cream">
      {/* Animated background blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="animate-blob absolute -left-20 -top-20 h-72 w-72 bg-blush opacity-20 blur-3xl" />
        <div className="animate-blob-delayed absolute -bottom-20 -right-20 h-80 w-80 bg-forest opacity-10 blur-3xl" />
        <div className="animate-blob absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 bg-gold opacity-10 blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col items-center">
        {/* Logo */}
        <div className="mb-10 animate-pulse-soft">
          <GlowgorithmLogo size="lg" />
        </div>

        {/* Steps */}
        <div className="w-72 space-y-3">
          {STEPS.map((step, i) => {
            const done = i < currentStep;
            const active = i === currentStep;
            return (
              <div
                key={i}
                className={`flex items-center gap-3 transition-all duration-500 ${
                  done || active ? "opacity-100" : "opacity-30"
                }`}
              >
                {/* Checkmark or spinner */}
                <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                  {done ? (
                    <svg width={20} height={20} viewBox="0 0 20 20" fill="none">
                      <circle cx={10} cy={10} r={9} fill="#2D6A4F" opacity={0.15} />
                      <path
                        d="M6 10.5l2.5 2.5 5.5-5.5"
                        stroke="#2D6A4F"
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
                  {step}{active ? "..." : ""}
                </span>
              </div>
            );
          })}
        </div>

        {/* Progress bar */}
        <div className="mt-8 h-1 w-48 overflow-hidden rounded-full bg-cream-dark">
          <div
            className="h-full rounded-full bg-blush transition-all duration-700 ease-out"
            style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
