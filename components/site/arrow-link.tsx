"use client";
import Link from "next/link";
import { type ComponentProps, useRef } from "react";
import { AnimatedIcon, type IconHandle } from "@/lib/engine";
import { SITE_ICONS } from "@/lib/site-icons";

/**
 * A call-to-action link ending in the library's arrow-right, which travels
 * the way it points, through the Engine, when the link is hovered or focused
 * from the keyboard (the whole link is the target, not just the arrow).
 * Touch taps navigate straight away, so they get no animation; under reduced
 * motion the arrow stays still.
 */
export function ArrowLink({ children, onPointerEnter, onFocus, ...props }: ComponentProps<typeof Link>) {
  const arrow = useRef<IconHandle>(null);

  return (
    <Link
      {...props}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") arrow.current?.play();
        onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(":focus-visible")) arrow.current?.play();
        onFocus?.(event);
      }}
    >
      {children}
      <AnimatedIcon ref={arrow} {...SITE_ICONS["arrow-right"]} size={16} aria-hidden="true" className="shrink-0" />
    </Link>
  );
}
