interface SkinLayerIconProps {
  size?: number;
  color?: string;
  className?: string;
  animate?: boolean;
}

export default function SkinLayerIcon({
  size = 24,
  color = "currentColor",
  className = "",
  animate = false,
}: SkinLayerIconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`${animate ? "animate-float" : ""} ${className}`}
    >
      {/* Cross-section skin layers */}
      <rect x="2" y="3" width="20" height="5" rx="1" fill={color} opacity={0.08} />
      <rect x="2" y="3" width="20" height="5" rx="1" stroke={color} strokeWidth={1.2} />
      <rect x="2" y="9" width="20" height="5" rx="1" fill={color} opacity={0.15} />
      <rect x="2" y="9" width="20" height="5" rx="1" stroke={color} strokeWidth={1.2} />
      <rect x="2" y="15" width="20" height="5" rx="1" fill={color} opacity={0.25} />
      <rect x="2" y="15" width="20" height="5" rx="1" stroke={color} strokeWidth={1.2} />
      {/* Dots for cells */}
      <circle cx="7" cy="11.5" r="1" fill={color} opacity={0.4} />
      <circle cx="12" cy="11.5" r="1" fill={color} opacity={0.4} />
      <circle cx="17" cy="11.5" r="1" fill={color} opacity={0.4} />
      {/* Wavy line for dermis */}
      <path d="M4 17.5c2-1 4 1 6 0s4 1 6 0" stroke={color} strokeWidth={0.8} opacity={0.4} />
    </svg>
  );
}
