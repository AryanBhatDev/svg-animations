import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { getAllIcons, getIcon } from "@/lib/catalog";
import { MOTION_LINES } from "@/lib/icons/motion-lines.generated";
import { iconArtUri, OG, OG_SIZE, OgBrand, OgFrame } from "@/lib/og";

// One image per icon, prerendered at build like the pages. Twitter falls back
// to the Open Graph image, so there is no twitter-image file.
export const alt = "An animated icon from Quiver";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllIcons().map((icon) => ({ name: icon.name }));
}

export default async function Image({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const icon = getIcon(name);
  if (!icon) notFound();
  const line = MOTION_LINES[name];

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <OgBrand />
          <div style={{ display: "flex", flexDirection: "column", gap: 20, paddingRight: 40 }}>
            <div style={{ fontSize: 92, lineHeight: 1, color: OG.ink, letterSpacing: "-0.035em" }}>{icon.title}</div>
            {line && <div style={{ fontSize: 34, lineHeight: 1.3, color: OG.muted, maxWidth: 560 }}>{line}</div>}
          </div>
          <div style={{ fontSize: 24, color: OG.muted, letterSpacing: "0.01em" }}>Animated icon for React</div>
        </div>
        <div
          style={{
            width: 430,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: OG.surface,
            border: `1px solid ${OG.line}`,
            borderRadius: 24,
          }}
        >
          <img src={iconArtUri(name, OG.accent, 280)} width={280} height={280} alt="" />
        </div>
      </OgFrame>
    ),
    size,
  );
}
