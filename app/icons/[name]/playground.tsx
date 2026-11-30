"use client";
import {
  type ReactNode,
  type Ref,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { AnimatedIconConfig } from "@/lib/config";
import { RotateCcw, Undo2 } from "lucide-react";
import { Segmented } from "@/components/site/segmented";
import { AnimatedIcon, type AnimatedIconHandle, type IconNode } from "@/lib/engine";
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

/**
 * How far past its box a preset can carry the icon, as a multiple of its
 * size: a pop on a full-bounce spring peaks near 1.9×. The magnified icon
 * times this always fits the stage's shorter side, so it is never cropped.
 */
const OVERSHOOT = 2;

// View-only choices (not part of the exported config, so not in the URL).
// Module level, so they survive switching icons (each icon is its own route).
let savedBackground: Background | null = null;
let savedZoom: Zoom = "fit";

/** What the editor can ask of the playground (the panel's Replay action). */
export type PlaygroundHandle = { replay: () => void };

/**
 * The playground: the icon on a light, dark or checkerboard stage, magnified
 * for viewing, with a strip at real sizes underneath. Magnification uses CSS
 * `zoom`, so the icon renders exactly as configured (absolute stroke width
 * included) and stays crisp; the exported size is never changed.
 */
export function Playground({
  ref,
  name,
  nodes,
  config,
  onReset,
  tools,
}: {
  ref?: Ref<PlaygroundHandle>;
  name: string;
  nodes: IconNode;
  config: AnimatedIconConfig;
  /** Resets every setting to its default; omitted while they already are. */
  onReset?: () => void;
  /** Extra toolbar content, e.g. the phone-width icon list button. */
  tools?: ReactNode;
}) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  const [background, setBackground] = useState<Background | null>(() => savedBackground);
  const [zoom, setZoom] = useState<Zoom>(() => savedZoom);
  const stageRef = useRef<HTMLDivElement>(null);
  // The main icon and the strip icons; Replay restarts them all.
  const mainIcon = useRef<AnimatedIconHandle>(null);
  const stripIcons = [
    useRef<AnimatedIconHandle>(null),
    useRef<AnimatedIconHandle>(null),
    useRef<AnimatedIconHandle>(null),
  ];
  const [stageSide, setStageSide] = useState<number | null>(null);

  function replay() {
    [mainIcon, ...stripIcons].forEach((icon) => icon.current?.start());
  }
  useImperativeHandle(ref, () => ({ replay }));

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
  // "Fit" is the largest zoom that leaves room for the overshoot; a fixed zoom
  // that would crop is held back to it.
  const fit = Math.min(16, (stageSide ?? 384) / (size * OVERSHOOT));
  const capped = zoom !== "fit" && Number(zoom) > fit;
  const scale = zoom === "fit" ? fit : Math.min(Number(zoom), fit);
  const shownScale = Math.round(scale * 10) / 10;

  return (
    <section aria-label="Playground" className="flex min-w-0 flex-1 flex-col gap-3 px-(--gut) py-4 lg:p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="mr-auto truncate font-mono text-sm text-ink">{name}</h1>
        {tools}
        <Segmented
          label="Background"
          options={BACKGROUNDS}
          value={background ?? theme}
          onChange={(value) => {
            savedBackground = value;
            setBackground(value);
          }}
          size="compact"
        />
        <Segmented
          label="Preview zoom"
          options={ZOOMS}
          value={zoom}
          onChange={(value) => {
            savedZoom = value;
            setZoom(value);
          }}
          size="compact"
        />
      </div>

      <div
        data-bg={background ?? theme}
        className="stage relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line"
      >
        {/* The caption and the actions share the stage's top row. On phones the
            row takes its own height, so the icon never runs under the buttons and
            the caption wraps beside them; from sm it floats over the stage. */}
        <div className="pointer-events-none z-10 flex shrink-0 items-start justify-between gap-2 p-2 sm:absolute sm:inset-x-0 sm:top-0">
          <p className="min-w-0 pt-1 pl-1 text-xs text-balance text-(--stage-muted)">
            Preview {shownScale}×{capped && ` (${zoom}× would crop)`} · exports at {size} px
          </p>
          <div className="pointer-events-auto flex shrink-0 gap-2">
            {/*
              aria-disabled rather than disabled, so focus stays on the button
              after a reset instead of falling back to the page.
            */}
            <button
              type="button"
              onClick={onReset}
              aria-disabled={!onReset}
              title={onReset ? "Reset to default" : "Already at the default settings"}
              className="btn btn-secondary max-sm:w-11 max-sm:px-0"
            >
              <Undo2 aria-hidden="true" className="size-4" />
              {/* Icon-only on phones, where the preview caption needs the room. */}
              <span className="max-sm:sr-only">Reset</span>
              <span className="sr-only"> to default</span>
            </button>
            <button
              type="button"
              onClick={replay}
              className="btn btn-secondary"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Replay
            </button>
          </div>
        </div>
        <div ref={stageRef} className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
          <div style={{ zoom: scale }} className="flex">
            {/*
              Not remounted when the trigger changes: the Engine plays a switch
              to mount, loop or in-view itself, and lets a play under way
              finish (a spin brakes to rest) rather than snapping it to rest.
              It animates under reduced motion too: here the animation is the
              thing being tuned, and Replay is explicit.
            */}
            <AnimatedIcon
              ref={mainIcon}
              nodes={nodes}
              defaults={config}
              ignoreReducedMotion
              aria-label={name}
              role="img"
            />
          </div>
        </div>
        <ul
          aria-label="Real sizes"
          className="flex shrink-0 items-end justify-center gap-8 border-t border-(--stage-muted)/20 px-4 py-4"
        >
          {STRIP_SIZES.map((stripSize, i) => (
            <li key={stripSize} className="flex flex-col items-center gap-2">
              <div className="flex size-12 items-center justify-center">
                <AnimatedIcon
                  ref={stripIcons[i]}
                  nodes={nodes}
                  defaults={config}
                  ignoreReducedMotion
                  size={stripSize}
                  aria-label={`${stripSize} px`}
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
