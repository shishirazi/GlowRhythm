interface GlowRithmLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: { text: "text-xl", icon: 20 },
  md: { text: "text-3xl", icon: 28 },
  lg: { text: "text-5xl", icon: 40 },
};

export default function GlowRithmLogo({
  size = "md",
  className = "",
}: GlowRithmLogoProps) {
  const s = sizes[size];
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Integrated droplet + leaf mark */}
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Droplet body */}
        <path
          d="M20 4C20 4 9 16 9 24a11 11 0 0 0 22 0c0-8-11-20-11-20z"
          fill="#F4A6B0"
          opacity={0.25}
        />
        <path
          d="M20 4C20 4 9 16 9 24a11 11 0 0 0 22 0c0-8-11-20-11-20z"
          stroke="#F4A6B0"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Small leaf inside */}
        <path
          d="M16 26c2-4 6-7 10-8-1 4-4 7-7 9l-3-1z"
          fill="#2D6A4F"
          opacity={0.6}
        />
        <path
          d="M18 24c1.5-1.5 3.5-2.5 5.5-3"
          stroke="#2D6A4F"
          strokeWidth={1}
          strokeLinecap="round"
          opacity={0.8}
        />
        {/* Shine */}
        <path
          d="M15 20a4 4 0 0 1 3-4"
          stroke="white"
          strokeWidth={1.5}
          strokeLinecap="round"
          opacity={0.5}
        />
      </svg>
      <span className={`${s.text} font-extrabold tracking-tight`}>
        <span className="text-forest">Glow</span>
        <span className="text-blush">Rithm</span>
      </span>
    </div>
  );
}
