interface GlowRithmLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = { sm: "text-2xl", md: "text-3xl", lg: "text-5xl" };

/** Wordmark: "Glow" upright + "Rithm" in italic, inheriting the current text colour. */
export default function GlowRithmLogo({ size = "md", className = "" }: GlowRithmLogoProps) {
  return (
    <span className={`font-display leading-none ${sizes[size]} ${className}`}>
      Glow<em>Rithm</em>
    </span>
  );
}
