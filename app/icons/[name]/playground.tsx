"use client";
import { type ReactNode, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { AnimatedIconConfig } from "@/lib/config";
import { AnimatedIcon, type IconNode } from "@/lib/engine";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";

type Background = "light" | "dark" | "checker";
type Zoom = "fit" | "1" | "2" | "4";

const BACKGROUNDS: { value: Background; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "checker", label: "Checker" },
];

const ZOOMS: { value: Zoom; label: string }[] = [
  { value: "fit", label: "Fit" },
  { value: "1", label: "1×" },
  { value: "2", label: "2×" },
  { value: "4", label: "4×" },
];

const STRIP_SIZES = [16, 24, 48];

/** "Fit" magnifies the icon to about half the stage's shorter side. */
const FIT_SHARE = 0.5;

// View-only choices (not part of the exported config, so not in the URL).
// Module level, so they survive switching icons (each icon is its own route).
let savedBackground: Background | null = null;
let savedZoom: Zoom = "fit";

/**
 * The playground: the icon on a light, dark or checkerboard stage, magnified
 * for viewing, with a strip at real sizes underneath. Magnification uses CSS
 * `zoom`, so the icon renders exactly as configured (absolute stroke width
 * included) and stays crisp; the exported size is never changed.
 */
export function Playground({
  name,
  nodes,
  config,
  tools,
}: {
  name: string;
  nodes: IconNode;
  config: AnimatedIconConfig;
  /** Extra toolbar content, e.g. the phone-width icon list button. */
  tools?: ReactNode;
}) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  const [background, setBackground] = useState<Background | null>(() => savedBackground);
  const [zoom, setZoom] = useState<Zoom>(() => savedZoom);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSide, setStageSide] = useState<number | null>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) =>
      setStageSide(Math.min(entry.contentRect.width, entry.contentRect.height)),
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const size = config.style.size;
  const fit = Math.min(16, Math.max(0.25, ((stageSide ?? 384) * FIT_SHARE) / size));
  const scale = zoom === "fit" ? fit : Number(zoom);
  const shownScale = Math.round(scale * 10) / 10;

  return (
    <section aria-label="Playground" className="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="mr-auto truncate font-mono text-sm text-ink">{name}</h1>
        {tools}
        <Segmented
          legend="Background"
          options={BACKGROUNDS}
          value={background ?? theme}
          onChange={(value) => {
            savedBackground = value;
            setBackground(value);
          }}
        />
        <Segmented
          legend="Preview zoom"
          options={ZOOMS}
          value={zoom}
          onChange={(value) => {
            savedZoom = value;
            setZoom(value);
          }}
        />
      </div>

      <div
        data-bg={background ?? theme}
        className="stage relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line"
      >
        <p className="absolute top-3 left-3 text-xs text-(--stage-muted)">
          Preview {shownScale}× · exports at {size} px
        </p>
        <div ref={stageRef} className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
          <div style={{ zoom: scale }} className="flex">
            <AnimatedIcon nodes={nodes} defaults={config} aria-label={name} role="img" />
          </div>
        </div>
        <ul
          aria-label="Real sizes"
          className="flex shrink-0 items-end justify-center gap-8 border-t border-(--stage-muted)/20 px-4 py-4"
        >
          {STRIP_SIZES.map((stripSize) => (
            <li key={stripSize} className="flex flex-col items-center gap-2">
              <div className="flex size-12 items-center justify-center">
                <AnimatedIcon
                  nodes={nodes}
                  defaults={config}
                  size={stripSize}
                  aria-label={`${name} at ${stripSize} px`}
                  role="img"
                />
              </div>
              <span aria-hidden="true" className="font-mono text-xs text-(--stage-muted)">
                {stripSize}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** A segmented control built on native radios, so arrow keys and forms work as usual. */
function Segmented<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  // Unique per instance: Next keeps the previous page mounted (hidden), and
  // radios sharing a name across pages would form one group.
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="flex rounded-md border border-line bg-surface p-0.5">
        {options.map((option) => (
          <label key={option.value} className="relative">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="inline-flex h-11 cursor-pointer items-center rounded px-2.5 text-sm text-muted transition-colors select-none peer-checked:bg-surface-2 peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-accent hover:text-ink lg:h-8">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
