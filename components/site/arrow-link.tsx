"use client";

import Link from "next/link";
import { type ComponentProps, useRef } from "react";
import { AnimatedIcon, type AnimatedIconHandle } from "@/lib/engine";
import { ARROW_ICON_CONFIG, SITE_ICON_NODES } from "@/lib/site-icons";

/**
 * A call-to-action link ending in an arrow that redraws, through the Engine,
 * when the link is hovered or focused (the whole link is the target, not just
 * the arrow). Touch taps navigate straight away, so they get no animation.
 */
export function ArrowLink({ children, onPointerEnter, onFocus, ...props }: ComponentProps<typeof Link>) {
  const arrow = useRef<AnimatedIconHandle>(null);

  return (
    <Link
      {...props}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") arrow.current?.start();
        onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(":focus-visible")) arrow.current?.start();
        onFocus?.(event);
      }}
    >
      {children}
      <AnimatedIcon
        ref={arrow}
        nodes={SITE_ICON_NODES["arrow-right"]}
        defaults={ARROW_ICON_CONFIG}
        size={16}
        aria-hidden="true"
        className="shrink-0"
      />
    </Link>
  );
}
