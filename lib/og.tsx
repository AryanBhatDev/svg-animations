// Shared pieces of the Open Graph images (app/opengraph-image.tsx and
// app/icons/(editor)/[name]/opengraph-image.tsx). They render through
// next/og's ImageResponse (Satori), so: inline styles, flexbox only, and the
// site's dark palette as hex, mirrored from app/tokens.css. The face is
// ImageResponse's built-in Geist, the site's own sans.
import type { ReactNode } from "react";
import { MARK_PATH, TILE_RADIUS } from "@/lib/brand-mark";
import { THEME } from "@/lib/design/tokens.generated";
import { ICON_SOURCES } from "@/lib/icons/sources.generated";

export const OG_SIZE = { width: 1200, height: 630 };

/** The dark theme's tokens (app/tokens.css). */
export const OG = {
  bg: THEME.dark.bg,
  surface: THEME.dark.surface,
  line: THEME.dark.line,
  ink: THEME.dark.ink,
  muted: THEME.dark.muted,
  accent: THEME.dark.accent,
  accentInk: THEME.dark["accent-ink"],
} as const;

/** An icon's still art as an SVG data URI, stroked in `color` at `size` px. */
export function iconArtUri(name: string, color: string, size: number): string {
  const source = ICON_SOURCES.find((icon) => icon.name === name);
  if (!source) throw new Error(`No icon named ${name}`);
  const svg = source.svg
    .replaceAll("currentColor", color)
    .replace('width="24"', `width="${size}"`)
    .replace('height="24"', `height="${size}"`);
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** The Quiver mark and name, as the header shows them. */
export function OgBrand() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <svg width="48" height="48" viewBox="0 0 24 24">
        <rect width="24" height="24" rx={TILE_RADIUS} fill={OG.accent} />
        <path fill={OG.accentInk} d={MARK_PATH} />
      </svg>
      <div style={{ fontSize: 34, color: OG.ink, letterSpacing: "-0.02em" }}>Quiver</div>
    </div>
  );
}

/** The frame every OG image shares: the page ground, a hairline inset border, generous margins. */
export function OgFrame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: OG.bg,
        padding: 24,
        fontFamily: "Geist",
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          border: `1px solid ${OG.line}`,
          borderRadius: 28,
          padding: "56px 64px",
        }}
      >
        {children}
      </div>
    </div>
  );
}
