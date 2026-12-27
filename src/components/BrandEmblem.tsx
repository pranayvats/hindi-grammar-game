interface BrandEmblemProps {
  className?: string;
}

export function BrandEmblem({ className = 'w-7 h-7' }: BrandEmblemProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M20 2L38 20L20 38L2 20L20 2Z"
        stroke="#D4A843"
        strokeWidth="1.5"
        strokeOpacity="0.85"
      />
      <path
        d="M20 8L32 20L20 32L8 20L20 8Z"
        fill="#121B2E"
        stroke="#D4A843"
        strokeWidth="1.5"
      />
      <circle cx="20" cy="20" r="3" fill="#D4A843" />
    </svg>
  );
}
