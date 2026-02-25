"use client";

import { useEffect, type ReactNode } from "react";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export default function Drawer({ open, onClose, title, children }: DrawerProps) {
  // Lock body scroll when open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/30 animate-fade-in"
        onClick={onClose}
      />

      {/* Drawer panel */}
      <div className="absolute right-0 top-0 h-full w-full max-w-md animate-slide-in-right bg-cream shadow-2xl">
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-cream-dark px-6 py-4">
            {title && <h2 className="text-lg font-bold text-forest">{title}</h2>}
            <button
              onClick={onClose}
              className="btn-press ml-auto rounded-lg p-2 text-ink-light transition-colors hover:bg-cream-dark"
            >
              <svg width={20} height={20} viewBox="0 0 20 20" fill="none">
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
