import GlowRhythmLogo from "@/components/icons/GlowRhythmLogo";

const STARS: [number, number, number, number][] = [
  // left %, top %, size px, delay s
  [8, 12, 3, 0], [22, 30, 2, 1], [38, 8, 3, 0.5], [55, 22, 2, 2], [64, 6, 4, 1.5],
  [76, 28, 2, 0.8], [88, 14, 3, 2.4], [94, 36, 2, 1.1], [48, 40, 2, 0.3], [70, 46, 3, 1.9],
];

const WAVES = [
  { h: "min(22vh,220px)", d: "M0 120 Q360 40 720 120 T1440 120 T2160 120 T2880 120 V260 H0Z", vb: "0 0 2880 260", fill: "#346174", dur: "26s" },
  { h: "min(17vh,170px)", d: "M0 110 Q360 170 720 110 T1440 110 T2160 110 T2880 110 V220 H0Z", vb: "0 0 2880 220", fill: "#DE979A", dur: "18s" },
  { h: "min(11vh,110px)", d: "M0 80 Q360 30 720 80 T1440 80 T2160 80 T2880 80 V160 H0Z", vb: "0 0 2880 160", fill: "#CB434E", dur: "13s" },
  { h: "min(7vh,70px)", d: "M0 60 Q360 100 720 60 T1440 60 T2160 60 T2880 60 V120 H0Z", vb: "0 0 2880 120", fill: "#F6EFE4", dur: "22s" },
];

/**
 * Full-screen home banner. The whole banner cycles from dawn to day to sunset to night
 * on a 22s loop: the sun rises and sets behind rolling waves, then a moon and stars cross
 * the night sky. Text colour flips with the sky so it stays readable.
 */
export default function HeroSky({ onStart }: { onStart: () => void }) {
  return (
    <section
      className="sky-cycle relative flex flex-col overflow-hidden"
      style={{ minHeight: "min(100svh, 960px)" }}
    >
      <div aria-hidden="true" className="sky-stars pointer-events-none absolute inset-0">
        {STARS.map(([x, y, s, d], i) => (
          <span
            key={i}
            className="sky-star absolute rounded-full bg-cream"
            style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${d}s` }}
          />
        ))}
      </div>

      {/* Sun and moon swing on a long arm pivoting below the banner */}
      <div aria-hidden="true" className="pointer-events-none absolute" style={{ left: "62%", top: "calc(100% + 30vh)" }}>
        <div className="sky-sun absolute bottom-0 -left-0.5 w-1" style={{ height: "80vh", transformOrigin: "50% 100%" }}>
          <span
            className="absolute rounded-full"
            style={{ top: -55, left: -53, width: 110, height: 110, background: "#CB434E", boxShadow: "0 0 90px 30px rgba(203,67,78,.35)" }}
          />
        </div>
        <div className="sky-moon absolute bottom-0 -left-0.5 w-1" style={{ height: "80vh", transformOrigin: "50% 100%" }}>
          <span
            className="absolute rounded-full"
            style={{ top: -40, left: -38, width: 80, height: 80, background: "#F6EFE4", boxShadow: "0 0 70px 20px rgba(246,239,228,.3), inset -18px -6px 0 0 #DE979A" }}
          />
        </div>
      </div>

      <div
        className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-4 sm:px-6"
        style={{ paddingBottom: "calc(min(22vh,220px) + 8px)" }}
      >
        <header className="flex items-center justify-between gap-4" style={{ padding: "clamp(14px,3vh,28px) 0" }}>
          <GlowRhythmLogo size="sm" />
          <button
            type="button"
            onClick={onStart}
            className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-current px-5 text-[15px] font-semibold"
          >
            Start
          </button>
        </header>

        <div className="flex flex-1 flex-wrap items-center justify-between gap-x-12" style={{ rowGap: "clamp(20px,4vh,40px)" }}>
          <div className="min-w-0 max-w-[780px] flex-[1_1_520px]">
            <p className="mb-4 text-[13px] font-bold uppercase tracking-[0.22em]">
              Let&apos;s figure out the algorithm for your glow
            </p>
            <h1 className="leading-[0.98]" style={{ fontSize: "clamp(40px, min(6vw, 8vh), 88px)" }}>
              Stop guessing what goes on <em>first</em>.
            </h1>
            <p className="max-w-[560px] leading-relaxed" style={{ marginTop: "clamp(14px,2.6vh,28px)", fontSize: "clamp(16px,2.2vh,19px)" }}>
              Add the products you already own. We&apos;ll sort them into a morning and a night routine, and tell
              you which ones shouldn&apos;t be used together.
            </p>
            <div style={{ marginTop: "clamp(18px,3.4vh,36px)" }}>
              <button
                type="button"
                onClick={onStart}
                className="sky-btn btn-press inline-flex min-h-14 items-center rounded-full bg-coral px-7 text-lg font-bold text-white transition-colors hover:bg-coral-dark"
              >
                Plan my routine →
              </button>
            </div>
          </div>

          <div aria-hidden="true" className="relative h-[90px] min-w-[280px] flex-[0_1_380px] self-end">
            <div className="sky-am absolute inset-0">
              <p className="mb-1.5 text-[13px] font-bold uppercase tracking-[0.2em]">7:30 am · morning</p>
              <p className="font-display text-[26px] sm:text-[30px]">Cleanse · Vitamin C · SPF 50</p>
            </div>
            <div className="sky-pm absolute inset-0">
              <p className="mb-1.5 text-[13px] font-bold uppercase tracking-[0.2em]">9:40 pm · night</p>
              <p className="font-display text-[26px] sm:text-[30px]">Cleanse · Retinol · Ceramides</p>
            </div>
          </div>
        </div>
      </div>

      {WAVES.map((w, i) => (
        <svg
          key={i}
          aria-hidden="true"
          className="wave"
          viewBox={w.vb}
          preserveAspectRatio="none"
          style={{ height: w.h, animationDuration: w.dur }}
        >
          <path d={w.d} fill={w.fill} />
        </svg>
      ))}
    </section>
  );
}
