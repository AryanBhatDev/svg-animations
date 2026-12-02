// Shared pieces of the Open Graph images (app/opengraph-image.tsx and
// app/icons/(editor)/[name]/opengraph-image.tsx). They render through
// next/og's ImageResponse (Satori), so: inline styles, flexbox only, and the
// site's dark palette as hex (Satori has no oklch). The face is ImageResponse's
// built-in Geist, the site's own sans.
import type { ReactNode } from "react";
import { ICON_SOURCES } from "@/lib/icons/sources.generated";

export const OG_SIZE = { width: 1200, height: 630 };

/** The dark theme's tokens (app/globals.css), as hex. */
export const OG = {
  bg: "#090a0c",
  surface: "#0f1013",
  line: "rgba(244, 245, 247, 0.09)",
  ink: "#f4f5f7",
  muted: "#96989d",
  accent: "#fb794a",
  accentInk: "#1d0d07",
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
        <rect width="24" height="24" rx="7" fill={OG.accent} />
        <g fill="none" stroke={OG.accentInk} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 17 16.5 7.5" />
          <path d="M11 7h6v6" />
          <path d="M7 13v4h4" />
        </g>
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
