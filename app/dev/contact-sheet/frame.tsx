import { createElement } from "react";
import type { ArtNode } from "@/lib/engine";
import { type Frame, partTransform, type Sampled } from "@/lib/icons/frames";

/**
 * One frame of an icon, drawn as a plain SVG: each part placed in its pose
 * about its pivot, each drawn shape dashed to its share. It never clips
 * (overflow visible), so a stroke that leaves the 24×24 box shows past the
 * box's hairline, and the frame-capture e2e can measure it.
 */
export function FrameSvg({
  icon,
  frame,
  size = 48,
  className,
  ...data
}: {
  icon: Sampled;
  frame: Frame;
  size?: number;
  className?: string;
} & Record<`data-${string}`, string | number>) {
  const shape = ([tag, attrs]: ArtNode, key: number, draw?: number, fromEnd?: boolean) => {
    if (draw === undefined || draw >= 1) return createElement(tag, { key, ...attrs });
    return createElement(tag, {
      key,
      ...attrs,
      pathLength: 1,
      strokeDasharray: `${draw} 2`,
      // A share that runs to the shape's end starts that far before it.
      strokeDashoffset: fromEnd ? draw - 1 : undefined,
      visibility: draw <= 0 ? "hidden" : undefined,
    });
  };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      overflow="visible"
      aria-hidden
      className={className}
      {...data}
    >
      {icon.art.map((node, i) => {
        const [tag, attrs, children = []] = node;
        if (tag !== "g") return shape(node, i);
        const name = String(attrs["data-part"]);
        const pose = frame[name];
        const pivot = icon.motion.parts[name]?.pivot ?? [12, 12];
        return (
          <g key={i} data-part={name} transform={pose && partTransform(pivot, pose)}>
            {children.map((child, k) => shape(child, k, pose?.draw?.[k], pose?.drawFromEnd?.[k]))}
          </g>
        );
      })}
    </svg>
  );
}
