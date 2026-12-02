"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKit } from "dialkit";
import { InterfaceIcon } from "@/components/site/interface-icon";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CopyButton } from "@/components/site/copy-button";
import { StaticIcon } from "@/components/site/static-icon";
import type { Range } from "@/lib/config";
import { AnimatedIcon, type IconHandle, usePrefersReducedMotion } from "@/lib/engine";
import { heroConfig, type LandingIcon, landingEditorHref, MOTION_LINES } from "@/lib/landing";
import { installCommand } from "@/lib/registry";
import { usePackageManager } from "@/lib/registry/use-package-manager";
import { useSiteUrl } from "@/lib/registry/use-site-url";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";

// The editor's own dials, on the icon's ranges, so "Open in editor" is lossless.
const dial = (value: number, { min, max, step }: Range) => [value, min, max, step] as [number, number, number, number];

/** The hero's dials for an icon: duration, then intensity and loop where its motion supports them. */
function heroDials({ defaults, ranges, dials }: LandingIcon) {
  return {
    duration: dial(defaults.duration, ranges.duration),
    ...(dials.intensity && { intensity: dial(defaults.intensity, ranges.intensity) }),
    ...(dials.loop && { loop: !!defaults.loop }),
  };
}

/**
 * The hero's mini-editor: the featured icons on their own motion through the
 * real Engine, the editor's dials, and the install command for exactly what
 * is on screen. Every change replays the icon; "Open in editor" opens the
 * same values in the full editor.
 */
export function HeroEditor({ icons }: { icons: readonly LandingIcon[] }) {
  const [name, setName] = useState(icons[0].name);
  const current = icons.find((item) => item.name === name) ?? icons[0];
  // Built from the first icon: the dials stay put while picking icons.
  const [dialConfig] = useState(() => heroDials(icons[0]));
  const values = useDialKit("Motion", dialConfig, { id: "landing-hero" }) as {
    duration: number;
    intensity?: number;
    loop?: boolean;
  };
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  const icon = useRef<IconHandle>(null);
  // Built on the first icon's cycle: untouched, every icon plays its own.
  const duration = values.duration === dialConfig.duration[0] ? undefined : values.duration;
  const intensity = values.intensity ?? current.defaults.intensity;
  const loop = values.loop ?? current.defaults.loop;
  const config = useMemo(() => heroConfig(current, { duration, intensity, loop }), [current, duration, intensity, loop]);
  const label = current.title;
  const pm = usePackageManager();
  const siteUrl = useSiteUrl();
  const command = installCommand({ name, config, defaults: current.defaults, siteUrl }, pm);

  // Under reduced motion the icon only moves once the visitor asks for it
  // (a dial change or Replay); the first play on load and a new pick are
  // decorative, so they show the icon at rest.
  const reduced = usePrefersReducedMotion();
  const [asked, setAsked] = useState(false);

  // Play once the hero has entered, then again shortly after each change.
  const first = useRef(true);
  // A dial change is a change of the dials' values (compared by value, so a
  // re-run of the effect alone never counts as the visitor asking).
  const dials = `${duration}|${intensity}|${loop}`;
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
      icon.current?.play();
    }, wait);
    return () => clearTimeout(timer);
    // `asked` and `reduced` are read, not reacted to: only a new config plays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  return (
    <div className="hero-frame">
      <div className="hero-frame__bar">
        <div role="group" aria-label="Icon" className="hero-picks">
          {icons.map((item) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={item.name === name}
              aria-label={item.title}
              title={item.title}
              onClick={() => setName(item.name)}
              className="hero-pick"
            >
              <StaticIcon art={item.art} size={18} />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setAsked(true);
            // After the re-render that lets it move under reduced motion.
            requestAnimationFrame(() => icon.current?.play());
          }}
          aria-label={`Replay the ${label.toLowerCase()}`}
          title="Replay"
          className="btn btn-quiet btn-icon hit-area ml-auto size-9"
        >
          <InterfaceIcon name="rotate-ccw" className="size-4" />
        </button>
        <Link
          href={landingEditorHref(current, config)}
          prefetch={false}
          className="btn btn-quiet hit-area h-9 gap-1.5 px-3 max-sm:w-9 max-sm:px-0"
          aria-label={`Open the ${label.toLowerCase()} in the editor`}
        >
          <span className="max-sm:hidden">Open in editor</span>
          <InterfaceIcon name="arrow-up-right" className="size-4" />
        </Link>
      </div>
      <div className="hero-frame__body">
        <div className="hero-stage stage" data-bg="dots">
          <AnimatedIcon
            key={name}
            ref={icon}
            art={current.art}
            motion={current.motion}
            config={config}
            size={144}
            ignoreReducedMotion={asked}
            className="hero-icon"
            role="img"
            aria-label={`${label} icon`}
          />
          <p className="hero-motion">
            <span className="font-mono">{name}</span>
            {MOTION_LINES[name] ?? ""}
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
