interface DropletIconProps {
  size?: number;
  color?: string;
  className?: string;
  animate?: boolean;
}

export default function DropletIcon({
  size = 24,
  color = "currentColor",
  className = "",
  animate = false,
}: DropletIconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`${animate ? "animate-pulse-soft" : ""} ${className}`}
    >
      <path
        d="M12 2.5C12 2.5 5 10.5 5 15a7 7 0 0 0 14 0c0-4.5-7-12.5-7-12.5z"
        fill={color}
        opacity={0.15}
      />
      <path
        d="M12 2.5C12 2.5 5 10.5 5 15a7 7 0 0 0 14 0c0-4.5-7-12.5-7-12.5z"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 16a2.5 2.5 0 0 0 2.5 2.5"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        opacity={0.5}
      />
    </svg>
  );
}
