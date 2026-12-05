interface LeafIconProps {
  size?: number;
  color?: string;
  className?: string;
  animate?: boolean;
}

export default function LeafIcon({
  size = 24,
  color = "currentColor",
  className = "",
  animate = false,
}: LeafIconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`${animate ? "animate-float" : ""} ${className}`}
    >
      <path
        d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.57 4.79 3 5.5"
        fill={color}
        opacity={0.12}
      />
      <path
        d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.57 4.79 3 5.5"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 15c2-1.5 4.5-2 7-2"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        opacity={0.5}
      />
    </svg>
  );
}
