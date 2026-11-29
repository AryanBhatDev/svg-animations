/** Quiver's mark: an arrow in flight on the accent tile. Decorative; the name carries the meaning. */
export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <rect width="24" height="24" rx="7" fill="var(--accent)" />
      <g
        fill="none"
        stroke="var(--accent-ink)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 17 16.5 7.5" />
        <path d="M11 7h6v6" />
        <path d="M7 13v4h4" />
      </g>
    </svg>
  );
}
