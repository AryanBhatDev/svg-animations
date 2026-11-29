"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKit } from "dialkit";
import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatedIcon, type AnimatedIconHandle, type IconNode } from "@/lib/engine";
import { HERO_DIALS, HERO_ICON, heroConfig } from "@/lib/landing";
import { editorHref } from "@/lib/url-state";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";

// Slider ranges and steps stay inside the config's RANGES (stroke width on its
// 0.25 step), so "Open in editor" is lossless.
const DIALS = {
  bounce: [HERO_DIALS.bounce, 0, 1, 0.05] as [number, number, number, number],
  duration: [HERO_DIALS.duration, 0.1, 1.5, 0.05] as [number, number, number, number],
  strokeWidth: [HERO_DIALS.strokeWidth, 0.5, 3, 0.25] as [number, number, number, number],
};

/**
 * The hero's mini-editor: the bell from the real Engine and three real
 * DialKit dials. Every change replays the bell; the link opens the same
 * values in the full editor.
 */
export function HeroEditor({ nodes }: { nodes: IconNode }) {
  const values = useDialKit("Bell ring", DIALS, { id: "landing-hero" });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  const icon = useRef<AnimatedIconHandle>(null);
  const { bounce, duration, strokeWidth } = values;
  const config = useMemo(() => heroConfig({ bounce, duration, strokeWidth }), [bounce, duration, strokeWidth]);

  // Under reduced motion the bell only moves once the visitor asks for it
  // (a dial change or Replay); the first play on load is decorative.
  const [asked, setAsked] = useState(false);

  // Play once the hero has entered, then again shortly after each dial change.
  const first = useRef(true);
  useEffect(() => {
    const wait = first.current ? 700 : 180;
    if (!first.current) setAsked(true);
    first.current = false;
    const timer = setTimeout(() => icon.current?.start(), wait);
    return () => clearTimeout(timer);
  }, [config]);

  return (
    <div className="hero-window flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line pr-1 pl-4">
        <span className="font-mono text-sm text-muted">{HERO_ICON}</span>
        <Link
          href={editorHref(HERO_ICON, config)}
          prefetch={false}
          className="l-link ml-auto inline-flex h-11 items-center px-3 text-sm"
        >
          Open in editor
        </Link>
      </div>
      <div className="stage relative flex min-h-0 flex-1 items-center justify-center" data-bg="checker">
        <AnimatedIcon
          ref={icon}
          nodes={nodes}
          defaults={config}
          size={160}
          ignoreReducedMotion={asked}
          className="hero-icon"
          role="img"
          aria-label="Bell ring icon"
        />
        <button
          type="button"
          onClick={() => {
            setAsked(true);
            // After the re-render that lets it move under reduced motion.
            requestAnimationFrame(() => icon.current?.start());
          }}
          aria-label="Replay the bell"
          className="l-disc absolute right-3 bottom-3"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="hero-dials shrink-0 border-t border-line">
        <DialRoot mode="inline" theme={theme} versions="menu" productionEnabled />
      </div>
    </div>
  );
}
