import { createElement, type ReactNode } from "react";
import type { ArtNode } from "@/lib/engine";

/** The art's shapes, with each part group's children in place of the group. */
function shapes(art: ArtNode[]): ArtNode[] {
  return art.flatMap((node) => (node[0] === "g" && node[2] ? shapes(node[2]) : [node]));
}

function flatShapes(art: ArtNode[]): ReactNode[] {
  return shapes(art).map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }));
}

/**
 * An icon's still frame, drawn the way Quiver draws it (1.5 stroke, round
 * caps and joins). Decorative: the control it sits in carries the name.
 */
export function StaticIcon({
  art,
  size,
  strokeWidth = 1.5,
  className,
}: {
  art: ArtNode[];
  size: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {flatShapes(art)}
    </svg>
  );
}
