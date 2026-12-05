interface OrderIconProps {
  size?: number;
  color?: string;
  className?: string;
  animate?: boolean;
}

export default function OrderIcon({
  size = 24,
  color = "currentColor",
  className = "",
  animate = false,
}: OrderIconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`${animate ? "animate-pulse-soft" : ""} ${className}`}
    >
      {/* Stacked layers / circles */}
      <ellipse cx="12" cy="17" rx="8" ry="3" fill={color} opacity={0.08} />
      <ellipse cx="12" cy="17" rx="8" ry="3" stroke={color} strokeWidth={1.5} />
      <ellipse cx="12" cy="12" rx="8" ry="3" fill={color} opacity={0.12} />
      <ellipse cx="12" cy="12" rx="8" ry="3" stroke={color} strokeWidth={1.5} />
      <ellipse cx="12" cy="7" rx="8" ry="3" fill={color} opacity={0.18} />
      <ellipse cx="12" cy="7" rx="8" ry="3" stroke={color} strokeWidth={1.5} />
      {/* Connecting lines */}
      <line x1="4" y1="7" x2="4" y2="17" stroke={color} strokeWidth={1.5} opacity={0.3} />
      <line x1="20" y1="7" x2="20" y2="17" stroke={color} strokeWidth={1.5} opacity={0.3} />
    </svg>
  );
}
