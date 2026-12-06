interface GlowRhythmLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = { sm: "text-2xl", md: "text-3xl", lg: "text-5xl" };

/** Wordmark: "Glow" upright + "Rhythm" in italic, inheriting the current text colour. */
export default function GlowRhythmLogo({ size = "md", className = "" }: GlowRhythmLogoProps) {
  return (
    <span className={`font-display leading-none ${sizes[size]} ${className}`}>
      Glow<em>Rhythm</em>
    </span>
  );
}
