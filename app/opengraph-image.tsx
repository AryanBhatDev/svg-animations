import { ImageResponse } from "next/og";
import { iconArtUri, OG, OG_SIZE, OgBrand, OgFrame } from "@/lib/og";

// The site's image, for every page without its own (icon pages have theirs).
// Twitter falls back to the Open Graph image.
export const alt = "Quiver: original animated icons for React";
export const size = OG_SIZE;
export const contentType = "image/png";

/** A row of featured icons, as the landing wall shows them. */
const ROW = ["bell", "heart", "rocket", "settings", "mail", "camera"];

export default function Image() {
  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <OgBrand />
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ fontSize: 84, lineHeight: 1.02, color: OG.ink, letterSpacing: "-0.035em", maxWidth: 900 }}>
              Icons that move like they mean it
            </div>
            <div style={{ fontSize: 32, lineHeight: 1.3, color: OG.muted, maxWidth: 820 }}>
              Original animated icons for React. Tune each one’s motion, then copy the component.
            </div>
          </div>
          <div style={{ display: "flex", gap: 14 }}>
            {ROW.map((name, i) => (
              <div
                key={name}
                style={{
                  width: 76,
                  height: 76,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: OG.surface,
                  border: `1px solid ${OG.line}`,
                  borderRadius: 18,
                }}
              >
                <img src={iconArtUri(name, i === 0 ? OG.accent : OG.ink, 40)} width={40} height={40} alt="" />
              </div>
            ))}
          </div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
