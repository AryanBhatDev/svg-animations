import type { IconNode } from "@/lib/engine";

/**
 * An icon's still shape, drawn the way Lucide draws it. Decorative: the
 * control it sits in carries the name. With no `nodes` yet, an empty frame.
 */
export function StaticIcon({
  nodes,
  size,
  className,
}: {
  nodes: IconNode | undefined;
  size: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {nodes?.map(([tag, attrs], i) => {
        const Tag = tag as "path";
        return <Tag key={i} {...attrs} />;
      })}
    </svg>
  );
}
