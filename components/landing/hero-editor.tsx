"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKit } from "dialkit";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CopyButton } from "@/components/site/copy-button";
import { StaticIcon } from "@/components/site/static-icon";
import { RANGES, type Range } from "@/lib/config";
import { AnimatedIcon, type AnimatedIconHandle, type IconNode, usePrefersReducedMotion } from "@/lib/engine";
import { HERO_DIALS, HERO_ICONS, heroConfig, type HeroIconName } from "@/lib/landing";
import { installCommand } from "@/lib/registry";
import { usePackageManager } from "@/lib/registry/use-package-manager";
import { useSiteUrl } from "@/lib/registry/use-site-url";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { editorHref } from "@/lib/url-state";

// The Custom tab's own dials, on the config's RANGES, so "Open in editor" is lossless.
const dial = (value: number, { min, max, step = 0.05 }: Range) => [value, min, max, step] as [number, number, number, number];
const DIALS = {
  speed: dial(HERO_DIALS.speed, RANGES.speed),
  intensity: dial(HERO_DIALS.intensity, RANGES.intensity),
  loop: HERO_DIALS.loop,
};

/**
 * The hero's mini-editor: six icons on their designed (Custom) motion through
 * the real Engine, the editor's real Custom dials, and the install command for
 * exactly what is on screen. Every change replays the icon; "Open in editor"
 * opens the same values in the full editor.
 */
export function HeroEditor({
  nodes,
  motions,
}: {
  nodes: Record<HeroIconName, IconNode>;
  /** Each icon's one-line motion, from the Custom catalog. */
  motions: Record<HeroIconName, string>;
}) {
  const values = useDialKit("Motion", DIALS, { id: "landing-hero" });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  const icon = useRef<AnimatedIconHandle>(null);
  const [name, setName] = useState<HeroIconName>(HERO_ICONS[0].name);
  const { speed, intensity, loop } = values;
  const config = useMemo(
    () => heroConfig(name, nodes[name], { speed, intensity, loop }),
    [name, nodes, speed, intensity, loop],
  );
  const label = HERO_ICONS.find((item) => item.name === name)!.label;
  const pm = usePackageManager();
  const siteUrl = useSiteUrl();
  const command = installCommand({ name, config, siteUrl }, pm);

  // Under reduced motion the icon only moves once the visitor asks for it
  // (a dial change or Replay); the first play on load and a new pick are
  // decorative, so they show the icon at rest.
  const reduced = usePrefersReducedMotion();
  const [asked, setAsked] = useState(false);

  // Play once the hero has entered, then again shortly after each change.
  const first = useRef(true);
  // A dial change is a change of the dials' values (compared by value, so a
  // re-run of the effect alone never counts as the visitor asking).
  const dials = `${speed}|${intensity}|${loop}`;
  const lastDials = useRef(dials);
  useEffect(() => {
    const dialed = lastDials.current !== dials;
    lastDials.current = dials;
    const wait = first.current ? 900 : 120;
    if (dialed) setAsked(true);
    first.current = false;
    if (reduced && !dialed && !asked) return;
    const timer = setTimeout(() => {
      // Read the preference when the play is due: on the first run the hook
      // may still hold its hydration default.
      const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced && !dialed && !asked) return;
      icon.current?.start();
    }, wait);
    return () => clearTimeout(timer);
    // `asked` and `reduced` are read, not reacted to: only a new config plays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  return (
    <div className="hero-frame">
      <div className="hero-frame__bar">
        <div role="group" aria-label="Icon" className="hero-picks">
          {HERO_ICONS.map((item) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={item.name === name}
              aria-label={item.label}
              title={item.label}
              onClick={() => setName(item.name)}
              className="hero-pick"
            >
              <StaticIcon nodes={nodes[item.name]} size={18} />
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
          className="btn btn-quiet btn-icon ml-auto size-9"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
        </button>
        <Link
          href={editorHref(name, config)}
          prefetch={false}
          className="btn btn-quiet h-9 gap-1.5 px-3 max-sm:w-9 max-sm:px-0"
          aria-label={`Open the ${label.toLowerCase()} in the editor`}
        >
          <span className="max-sm:hidden">Open in editor</span>
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <div className="hero-frame__body">
        <div className="hero-stage stage" data-bg="dots">
          <AnimatedIcon
            key={name}
            ref={icon}
            nodes={nodes[name]}
            defaults={config}
            size={144}
            ignoreReducedMotion={asked}
            className="hero-icon"
            role="img"
            aria-label={`${label} icon`}
          />
          <p className="hero-motion">
            <span className="font-mono">{name}</span>
            {motions[name]}
          </p>
        </div>
        <div className="hero-dials">
          <DialRoot mode="inline" theme={theme} versions="menu" productionEnabled />
        </div>
      </div>
      <div className="hero-frame__cmd">
        <span aria-hidden="true" className="hero-cmd__prompt">
          $
        </span>
        <code aria-label="Install command for this icon" className="hero-cmd">
          {command}
        </code>
        <CopyButton text={command} label="install command" />
      </div>
    </div>
  );
}
