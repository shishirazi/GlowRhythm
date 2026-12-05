interface ConflictIconProps {
  size?: number;
  color?: string;
  className?: string;
  animate?: boolean;
}

export default function ConflictIcon({
  size = 24,
  color = "currentColor",
  className = "",
  animate = false,
}: ConflictIconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`${animate ? "animate-shake" : ""} ${className}`}
    >
      {/* Two colliding circles */}
      <circle cx="9" cy="12" r="5.5" fill={color} opacity={0.1} />
      <circle cx="15" cy="12" r="5.5" fill={color} opacity={0.1} />
      <circle cx="9" cy="12" r="5.5" stroke={color} strokeWidth={1.5} />
      <circle cx="15" cy="12" r="5.5" stroke={color} strokeWidth={1.5} />
      {/* Lightning bolt in overlap */}
      <path
        d="M13 9l-2 3.5h2L11 16"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
