"use client";
import { useLayoutEffect, useRef } from "react";

/**
 * Publishes the site footer's live height as `--footer-h` on <html>, so a page
 * can share its last screen with the footer (the landing's close section)
 * without hard-coding a height that changes with the width and the fonts.
 * The footer sits outside <main> (one landmark for every page), so a flex or
 * grid parent can't hold the two together. Render it inside the footer.
 */
export function FooterHeight() {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const footer = ref.current?.closest("footer");
    if (!footer) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--footer-h", `${footer.getBoundingClientRect().height}px`);
    });
    observer.observe(footer);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--footer-h");
    };
  }, []);

  return <span ref={ref} hidden />;
}
