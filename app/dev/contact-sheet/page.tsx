import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllIcons, type IconEntry } from "@/lib/catalog";
import { AnimatedIcon } from "@/lib/engine";
import { cycleDuration, frameAt } from "@/lib/icons/frames";
import { configFromSearchParams } from "@/lib/url-state";
import { FrameSvg } from "./frame";

// The owner's review sheet for icon art and motion: every catalog icon at
// rest (hover it to play the real runtime) and its motion sampled at 0, 25,
// 50, 75 and 100% of a cycle, in both themes. Frames come from
// lib/icons/frames (sampled at a progress, never the clock), so they are the
// same on every load, and e2e/icon-frames.spec.ts measures them here.
//
// Development only: not linked, and a 404 in a production build (the build
// prerenders the page, and notFound() before any streaming sets the status).
//
// Query (for the e2e and close looks): ?icon=<name> shows one icon,
// ?frames=<n> samples n evenly spaced frames, ?intensity=max|<number> plays at
// that intensity (clamped to the icon's range), ?theme=light|dark shows one,
// and ?ease=<easing> (the share link's: a curve, spring:<bounce> or
// physics:<stiffness>,<damping>,<mass>) samples and plays with that easing,
// held to each icon's safe overshoot as the runtime holds it (?ease=spring:1
// is the most bounce an icon allows).
export const metadata: Metadata = {
  title: "Contact sheet (dev)",
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;

const THEMES = ["light", "dark"] as const;
type Theme = (typeof THEMES)[number];

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** The sheet's options from its query. */
function optionsOf(search: Search) {
  const frames = Math.round(Number(first(search.frames)));
  const theme = first(search.theme);
  return {
    icon: first(search.icon),
    frames: frames >= 2 && frames <= 241 ? frames : 5,
    intensity: first(search.intensity) ?? "1",
    ease: first(search.ease),
    themes: THEMES.includes(theme as Theme) ? [theme as Theme] : [...THEMES],
  };
}

/** An icon's intensity for the sheet: "max" is the top of its range; any number is clamped to it. */
function intensityFor(icon: IconEntry, asked: string) {
  const range = icon.motion.intensity ?? { min: 1, max: 1 };
  const value = asked === "max" ? range.max : Number(asked) || 1;
  return Math.min(range.max, Math.max(range.min, value));
}

const percent = (progress: number) => `${Math.round(progress * 1000) / 10}%`;

function IconRow({
  icon,
  progresses,
  asked,
  ease,
  theme,
}: {
  icon: IconEntry;
  progresses: number[];
  asked: string;
  ease?: string;
  theme: Theme;
}) {
  const intensity = intensityFor(icon, asked);
  const { easing } = configFromSearchParams(new URLSearchParams(ease ? { ease } : {}), icon);
  return (
    <li
      data-icon={icon.name}
      data-theme-panel={theme}
      data-seamless={icon.motion.seamless ? "" : undefined}
      data-duration={Math.round(cycleDuration(icon) * 1000)}
      className="grid grid-cols-[11rem_auto_1fr] items-center gap-8 border-t border-line py-6 first:border-t-0"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{icon.title}</p>
        <p className="mt-1 font-mono text-xs text-muted">
          {icon.name} · {Math.round(cycleDuration(icon) * 1000)} ms
          {icon.motion.seamless ? " · loops" : ""}
        </p>
      </div>
      <figure className="flex flex-col items-center gap-2">
        <div className="grid size-20 place-items-center rounded-xl border border-line bg-surface">
          <AnimatedIcon
            art={icon.art}
            motion={icon.motion}
            config={{ ...icon.defaults, trigger: "hover", loop: false, intensity, easing }}
            size={48}
            data-live=""
            aria-label={`${icon.name}, at rest`}
            role="img"
          />
        </div>
        <figcaption className="text-[11px] text-muted">Rest</figcaption>
      </figure>
      <ol className="flex flex-wrap gap-3" aria-label={`${icon.name} frames`}>
        {progresses.map((progress) => (
          <li key={progress} className="flex flex-col items-center gap-2">
            <div className="grid size-20 place-items-center rounded-xl bg-surface">
              <FrameSvg
                icon={icon}
                frame={frameAt(icon, progress, intensity, { easing, duration: icon.defaults.duration })}
                data-frame={progress}
                data-intensity={intensity}
                className="outline outline-1 outline-offset-0 outline-dashed outline-line-strong"
              />
            </div>
            <span className="font-mono text-[11px] text-muted tabular-nums">{percent(progress)}</span>
          </li>
        ))}
      </ol>
    </li>
  );
}

async function Sheet({ searchParams }: { searchParams: Promise<Search> }) {
  const options = optionsOf(await searchParams);
  const icons = getAllIcons().filter((icon) => !options.icon || icon.name === options.icon);
  const progresses = Array.from({ length: options.frames }, (_, i) => i / (options.frames - 1));
  const link = (change: Partial<Record<"intensity" | "frames", string>>) => {
    const query = new URLSearchParams();
    const merged = { icon: options.icon, intensity: options.intensity, ...change };
    for (const [key, value] of Object.entries(merged)) if (value && value !== "1") query.set(key, value);
    const text = query.toString();
    return text ? `?${text}` : "?";
  };
  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted">Intensity</span>
        {["1", "max"].map((value) => (
          <Link
            key={value}
            href={`/dev/contact-sheet${link({ intensity: value })}`}
            aria-current={options.intensity === value ? "true" : undefined}
            className="rounded-full border border-line px-3 py-1 text-ink-2 aria-[current]:border-accent-line aria-[current]:text-ink"
          >
            {value === "1" ? "1×" : "Max"}
          </Link>
        ))}
        <span className="ml-4 text-muted">
          {icons.length} {icons.length === 1 ? "icon" : "icons"} · hover a rest icon to play it
        </span>
      </div>
      <div className="mt-10 flex flex-col gap-8">
        {options.themes.map((theme) => (
          <section
            key={theme}
            data-theme={theme}
            aria-label={theme === "light" ? "Light theme" : "Dark theme"}
            className="rounded-2xl border border-line bg-bg px-8 py-4 text-ink"
          >
            <h2 className="pt-4 text-xs font-medium tracking-wide text-muted uppercase">
              {theme === "light" ? "Light" : "Dark"}
            </h2>
            <ul>
              {icons.map((icon) => (
                <IconRow
                  key={icon.name}
                  icon={icon}
                  progresses={progresses}
                  asked={options.intensity}
                  ease={options.ease}
                  theme={theme}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

export default function ContactSheetPage({ searchParams }: { searchParams: Promise<Search> }) {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-16">
      <p className="font-mono text-xs text-muted">/dev/contact-sheet</p>
      <h1 className="mt-3 text-3xl font-medium tracking-tight text-ink">Contact sheet</h1>
      <p className="mt-3 max-w-xl text-sm text-ink-2">
        Every icon at rest and its motion at each share of one cycle. The dashed square is the 24×24 box.
      </p>
      <Suspense fallback={null}>
        <Sheet searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
