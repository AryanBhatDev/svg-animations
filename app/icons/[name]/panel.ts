// The editor's DialKit panel: maps the animation config to DialKit controls
// and DialKit's returned values back to the config. Only the Style folder so
// far; layer folders, add-layer and replay arrive in later tickets.
import type { IconStyle } from "@/lib/config";

/** The swatch shown when the colour is `currentColor`, until one is picked. */
const FALLBACK_SWATCH = "#10b981";

/**
 * DialKit treats only real colour strings as colour controls (`currentColor`
 * would become a text field), so `currentColor` is a toggle beside a swatch.
 */
export function panelConfig(style: IconStyle) {
  const custom = style.color !== "currentColor";
  return {
    Style: {
      size: [style.size, 8, 256, 1] as [number, number, number, number],
      strokeWidth: [style.strokeWidth, 0.25, 4, 0.25] as [number, number, number, number],
      absoluteStrokeWidth: style.absoluteStrokeWidth,
      useCurrentColor: !custom,
      color: custom ? style.color : FALLBACK_SWATCH,
    },
  };
}

export type PanelValues = {
  Style: {
    size: number;
    strokeWidth: number;
    absoluteStrokeWidth: boolean;
    useCurrentColor: boolean;
    color: string;
  };
};

export function styleFromPanel({ Style }: PanelValues): IconStyle {
  return {
    size: Style.size,
    strokeWidth: Style.strokeWidth,
    absoluteStrokeWidth: Style.absoluteStrokeWidth,
    color: Style.useCurrentColor ? "currentColor" : Style.color,
  };
}

/** The inverse of `styleFromPanel`: values to hand DialKit's `setValues`. */
export function panelValues(style: IconStyle) {
  const custom = style.color !== "currentColor";
  return {
    Style: {
      size: style.size,
      strokeWidth: style.strokeWidth,
      absoluteStrokeWidth: style.absoluteStrokeWidth,
      useCurrentColor: !custom,
      ...(custom && { color: style.color }),
    },
  };
}
