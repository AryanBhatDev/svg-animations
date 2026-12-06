"use client";
import { createElement, forwardRef, type ReactNode } from "react";
import { motion } from "motion/react";
import type { ArtNode } from "./generate";
import { type IconConfig, type IconHandle, type IconMotion, type IconProps, Part, useIcon } from "./runtime";

export type LiveIconProps = IconProps & {
  art: ArtNode[];
  motion: IconMotion;
  /** The full config; props of the same name still override it. */
  config: IconConfig;
};

/** The art as React elements, the way a generated component writes it. */
function renderArt(art: ArtNode[], iconMotion: IconMotion): ReactNode[] {
  return art.map(([tag, attrs, children], i) =>
    tag === "g" && children ? (
      <Part key={i} of={iconMotion} name={String(attrs["data-part"])}>
        {renderArt(children, iconMotion)}
      </Part>
    ) : (
      createElement(tag, { key: i, ...attrs })
    ),
  );
}

/**
 * The live Motion SVG used by the playground and previews. It runs the same
 * runtime as generated components and mirrors their markup, so what you see
 * is what you copy.
 */
export const AnimatedIcon = forwardRef<IconHandle, LiveIconProps>(function AnimatedIcon(
  { art, motion: iconMotion, config, ...props },
  ref,
) {
  const svgProps = useIcon(iconMotion, config, props, ref);
  return <motion.svg {...svgProps}>{renderArt(art, iconMotion)}</motion.svg>;
});
