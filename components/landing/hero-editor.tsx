"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKit } from "dialkit";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatedIcon, type AnimatedIconHandle, type IconNode } from "@/lib/engine";
import { HERO_DIALS, HERO_ICONS, heroConfig, type HeroIconName } from "@/lib/landing";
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
 * The hero's mini-editor: four icons from the real Engine and three real
 * DialKit dials. Every change replays the icon; the link opens the same
 * values in the full editor.
 */
export function HeroEditor({ nodes }: { nodes: Record<HeroIconName, IconNode> }) {
  const values = useDialKit("Spring", DIALS, { id: "landing-hero" });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  const icon = useRef<AnimatedIconHandle>(null);
  const [name, setName] = useState<HeroIconName>(HERO_ICONS[0].name);
  const { bounce, duration, strokeWidth } = values;
  const config = useMemo(
    () => heroConfig(name, { bounce, duration, strokeWidth }),
    [name, bounce, duration, strokeWidth],
  );
  const label = HERO_ICONS.find((item) => item.name === name)!.label;

  // Under reduced motion the icon only moves once the visitor asks for it
  // (a dial change, another icon, Replay); the first play on load is decorative.
  const [asked, setAsked] = useState(false);

  // Play once the hero has entered, then again shortly after each change.
  const first = useRef(true);
  useEffect(() => {
    const wait = first.current ? 700 : 120;
    if (!first.current) setAsked(true);
    first.current = false;
    const timer = setTimeout(() => icon.current?.start(), wait);
    return () => clearTimeout(timer);
  }, [config]);

  return (
    <div className="hero-window card flex h-full min-h-0 flex-col overflow-hidden rounded-xl">
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-line pr-1 pl-1.5">
        <div role="group" aria-label="Icon" className="flex">
          {HERO_ICONS.map((item) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={item.name === name}
              aria-label={item.label}
              title={item.label}
              onClick={() => setName(item.name)}
              className="btn btn-quiet btn-icon size-11 rounded-md"
            >
              <svg
                viewBox="0 0 24 24"
                width={18}
                height={18}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {nodes[item.name].map(([tag, attrs], i) => {
                  const Tag = tag as "path";
                  return <Tag key={i} {...attrs} />;
                })}
              </svg>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setAsked(true);
            // After the re-render that lets it move under reduced motion.
            requestAnimationFrame(() => icon.current?.start());
          }}
          aria-label={`Replay the ${label.toLowerCase()}`}
          title="Replay"
          className="btn btn-quiet btn-icon ml-auto"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
        </button>
        <Link
          href={editorHref(name, config)}
          prefetch={false}
          className="btn btn-quiet gap-1.5 px-3 max-sm:w-11 max-sm:px-0"
          aria-label={`Open the ${label.toLowerCase()} in the editor`}
        >
          <span className="max-sm:hidden">Open in editor</span>
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <div className="hero-stage stage relative flex min-h-0 flex-1 items-center justify-center" data-bg="checker">
        <AnimatedIcon
          key={name}
          ref={icon}
          nodes={nodes[name]}
          defaults={config}
          size={160}
          ignoreReducedMotion={asked}
          className="hero-icon"
          role="img"
          aria-label={`${label} icon`}
        />
      </div>
      <div className="hero-dials shrink-0 border-t border-line">
        <DialRoot mode="inline" theme={theme} versions="menu" productionEnabled />
      </div>
    </div>
  );
}
