import { MARK_PATH, TILE_RADIUS } from "@/lib/brand-mark";

/**
 * Quiver's mark (lib/brand-mark.ts). Decorative; the name beside it carries
 * the meaning. `tile` (default) sets it on the accent tile, as the favicon
 * does; `glyph` draws the Q alone in currentColor, for quiet placements.
 */
export function LogoMark({
  className = "size-6",
  variant = "tile",
}: {
  className?: string;
  variant?: "tile" | "glyph";
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      {variant === "tile" && <rect width="24" height="24" rx={TILE_RADIUS} fill="var(--accent)" />}
      <path fill={variant === "tile" ? "var(--accent-ink)" : "currentColor"} d={MARK_PATH} />
    </svg>
  );
}
