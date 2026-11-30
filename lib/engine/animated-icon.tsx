"use client";
import { createElement, forwardRef } from "react";
import { motion } from "motion/react";
import type { IconNode } from "./generate";
import {
  type AnimatedIconConfig,
  type AnimatedIconHandle,
  type AnimatedIconProps,
  LayerGroups,
  useAnimatedIcon,
} from "./runtime";

export type LiveAnimatedIconProps = AnimatedIconProps & {
  nodes: IconNode;
  /** The full config; `config` (the override prop) still merges over it. */
  defaults: AnimatedIconConfig;
};

/**
 * The live Motion SVG used by the playground and previews. It runs the same
 * runtime as generated components and mirrors their markup, so what you see
 * is what you copy.
 */
export const AnimatedIcon = forwardRef<AnimatedIconHandle, LiveAnimatedIconProps>(
  function AnimatedIcon({ nodes, defaults, ...props }, ref) {
    const { svgProps, layers, choreography } = useAnimatedIcon(defaults, props, ref);
    return (
      <motion.svg {...svgProps}>
        <LayerGroups layers={layers} choreography={choreography}>
          {nodes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
        </LayerGroups>
      </motion.svg>
    );
  },
);
