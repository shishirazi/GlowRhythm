interface SparkleIconProps {
  size?: number;
  color?: string;
  className?: string;
  animate?: boolean;
}

export default function SparkleIcon({
  size = 24,
  color = "currentColor",
  className = "",
  animate = false,
}: SparkleIconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`${animate ? "animate-pulse-soft" : ""} ${className}`}
    >
      {/* Main 4-point star */}
      <path
        d="M12 2l2.12 6.88L21 12l-6.88 2.12L12 21l-2.12-6.88L3 12l6.88-2.12L12 2z"
        fill={color}
        opacity={0.15}
      />
      <path
        d="M12 2l2.12 6.88L21 12l-6.88 2.12L12 21l-2.12-6.88L3 12l6.88-2.12L12 2z"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Small sparkle */}
      <path
        d="M19 3l.5 1.5L21 5l-1.5.5L19 7l-.5-1.5L17 5l1.5-.5L19 3z"
        fill={color}
        opacity={0.5}
      />
    </svg>
  );
}
