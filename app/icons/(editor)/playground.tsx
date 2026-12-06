"use client";
import {
  type ReactNode,
  type Ref,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { IconConfig } from "@/lib/config";
import { InterfaceIcon } from "@/components/site/interface-icon";
import { Segmented } from "@/components/site/segmented";
import { AnimatedIcon, type ArtNode, componentName, type IconHandle, type IconMotion } from "@/lib/engine";
import { useTheme } from "@/lib/use-theme";
import { knownVisit } from "./editor-store";

type Background = "light" | "dark" | "checker";
type Zoom = "fit" | "1" | "2" | "4";

/** A background's swatch, then its name (from sm; phones show the swatch alone). */
function backgroundLabel(value: Background, name: string) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" data-bg={value} className="stage bg-swatch" />
      <span className="max-sm:sr-only">{name}</span>
    </span>
  );
}

const BACKGROUNDS: { value: Background; label: ReactNode }[] = [
  { value: "light", label: backgroundLabel("light", "Light") },
  { value: "dark", label: backgroundLabel("dark", "Dark") },
  { value: "checker", label: backgroundLabel("checker", "Checker") },
];

const ZOOMS: { value: Zoom; label: string }[] = [
  { value: "fit", label: "Fit" },
  { value: "1", label: "1×" },
  { value: "2", label: "2×" },
  { value: "4", label: "4×" },
];

const STRIP_SIZES = [16, 24, 48];

/** The stage's own buttons: compact for a pointer, a full 44px target on touch. */
const STAGE_BUTTON = "btn btn-secondary gap-1.5 px-3 text-label pointer-fine:h-8";

/**
 * Room left around the magnified icon, as a multiple of its size, so the
 * stage never feels cramped and a motion is never cropped.
 */
const OVERSHOOT = 2;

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
  visit,
  name,
  art,
  motion,
  config,
  onReset,
  tools,
}: {
  ref?: Ref<PlaygroundHandle>;
  /**
   * Which arrival at the icon this is (editor-store's visit key): each new one
   * plays the icon once, from rest. Empty while hydrating, before it is known.
   */
  visit: string;
  name: string;
  art: ArtNode[];
  motion: IconMotion;
  config: IconConfig;
  /** Resets every setting to its default; omitted while they already are. */
  onReset?: () => void;
  /** Extra toolbar content, e.g. the phone-width icon list button. */
  tools?: ReactNode;
}) {
  const theme = useTheme();
  const [background, setBackground] = useState<Background | null>(null);
  const [zoom, setZoom] = useState<Zoom>("fit");
  const stageRef = useRef<HTMLDivElement>(null);
  // The main icon and the strip icons; Replay restarts them all.
  const mainIcon = useRef<IconHandle>(null);
  const stripIcons = [
    useRef<IconHandle>(null),
    useRef<IconHandle>(null),
    useRef<IconHandle>(null),
  ];
  const [stageSide, setStageSide] = useState<number | null>(null);

  function replay() {
    // From rest, so a replay never starts mid-motion.
    [mainIcon, ...stripIcons].forEach((icon) => {
      icon.current?.reset();
      icon.current?.play();
    });
  }
  useImperativeHandle(ref, () => ({ replay }));

  // Every arrival plays the icon once, whatever its trigger: a click in the
  // list, the /icons grid, Back or Forward, a load, or a return to an icon
  // already seen. The stage persists across icons, so the Engine's own Mount
  // trigger fires only on the editor's first load; this covers the rest.
  // (Hydration renders a visit without its bfcache id; the real one follows
  // at once, so that render's arrival is left to it.)
  const replayRef = useRef(replay);
  useLayoutEffect(() => {
    replayRef.current = replay;
  });
  useEffect(() => {
    if (knownVisit(visit)) replayRef.current();
  }, [visit]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // Measured before the first paint, so the readout never shows the
    // fallback's scale and then corrects itself.
    const box = stage.getBoundingClientRect();
    setStageSide(Math.min(box.width, box.height));
    const observer = new ResizeObserver(([entry]) =>
      setStageSide(Math.min(entry.contentRect.width, entry.contentRect.height)),
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const size = config.size;
  // "Fit" is the largest zoom that leaves room for the overshoot; a fixed zoom
  // that would crop is held back to it.
  const fit = Math.min(16, (stageSide ?? 384) / (size * OVERSHOOT));
  const capped = zoom !== "fit" && Number(zoom) > fit;
  const scale = zoom === "fit" ? fit : Math.min(Number(zoom), fit);
  // Always one decimal, left-aligned in a slot as wide as the widest ("16.0×"):
  // the server renders the fallback's scale and hydration swaps in the
  // measured one, so the readout keeps one width and nothing after it rewraps
  // or slides (a right-aligned number would itself move).
  const shownScale = scale.toFixed(1);

  return (
    <section aria-label="Playground" className="playground min-w-0 flex-1 px-(--gut) pt-4 pb-5 lg:px-6 lg:pt-5 lg:pb-6">
      <div className="playground-title flex min-w-0 items-baseline gap-2.5">
        <h1 className="max-w-full shrink-0 truncate text-body leading-6 font-semibold tracking-[-0.01em] text-ink">{name}</h1>
        <span aria-hidden="true" className="truncate font-mono text-xs text-muted">
          {`<${componentName(name)} />`}
        </span>
      </div>
      {tools && <div className="playground-tools">{tools}</div>}

      <div
        data-bg={background ?? theme}
        className="playground-stage stage relative flex min-h-0 flex-col overflow-hidden rounded-xl border border-line shadow-card"
      >
        {/* The caption and the actions share the stage's top row. On phones the
            row takes its own height, so the icon never runs under the buttons and
            the caption wraps beside them; from sm it floats over the stage.
            When even its narrowest form can't sit beside them (large text),
            the buttons wrap onto their own line instead of covering it. */}
        <div className="pointer-events-none z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 p-2.5 sm:absolute sm:inset-x-0 sm:top-0">
          <p className="min-w-min flex-1 basis-0 pl-1.5 font-mono text-caption leading-4 text-balance text-(--stage-muted) tabular-nums">
            <span className="whitespace-nowrap">
              <span className="inline-block w-[5ch]">{shownScale}×</span> preview{capped && ` (${zoom}× would crop)`}
            </span>
            <span aria-hidden="true" className="px-1.5 opacity-60">·</span>
            {/* The spans sit flush, so without this the caption has no break
                and runs under the buttons when large text makes it wide. */}
            <wbr />
            <span className="whitespace-nowrap">{size} px export</span>
          </p>
          <div className="pointer-events-auto ml-auto flex shrink-0 gap-1.5">
            {/*
              aria-disabled rather than disabled, so focus stays on the button
              after a reset instead of falling back to the page.
            */}
            <button
              type="button"
              onClick={onReset}
              aria-disabled={!onReset}
              title={onReset ? "Reset to default" : "Already at the default settings"}
              className={`${STAGE_BUTTON} max-sm:w-11 max-sm:px-0`}
            >
              <InterfaceIcon name="undo" className="size-3.5" />
              {/* Icon-only on phones, where the preview caption needs the room. */}
              <span className="max-sm:sr-only">Reset</span>
              <span className="sr-only"> to default</span>
            </button>
            <button type="button" onClick={replay} className={STAGE_BUTTON}>
              <InterfaceIcon name="rotate-ccw" className="size-3.5" />
              Replay
            </button>
          </div>
        </div>
        <div ref={stageRef} className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
          {/* Hidden until the stage is measured: the server render can only
              guess the fit, and showing the guess would shift the icon. */}
          <div style={{ zoom: scale, visibility: stageSide === null ? "hidden" : undefined }} className="flex">
            {/*
              Not remounted when the trigger changes: the Engine plays a switch
              to mount or in-view itself, and lets a play under way finish
              rather than snapping it to rest.
              It animates under reduced motion too: here the animation is the
              thing being tuned, and Replay is explicit.
            */}
            <AnimatedIcon
              ref={mainIcon}
              art={art}
              motion={motion}
              config={config}
              ignoreReducedMotion
              aria-label={name}
              role="img"
            />
          </div>
        </div>
        <ul
          aria-label="Real sizes"
          // 3rem apart, closing up when large text leaves less room than that
          // (three 3rem cells), so the outer labels never clip at the edges.
          className="flex shrink-0 items-end justify-center gap-[max(0px,min(3rem,calc((100%_-_9rem)/2)))] border-t border-(--stage-muted)/15 px-4 pt-4 pb-3"
        >
          {STRIP_SIZES.map((stripSize, i) => (
            <li key={stripSize} className="flex flex-col items-center gap-1.5">
              <div className="flex size-12 items-center justify-center">
                <AnimatedIcon
                  ref={stripIcons[i]}
                  art={art}
                  motion={motion}
                  config={config}
                  ignoreReducedMotion
                  size={stripSize}
                  aria-label={`${stripSize} px`}
                  role="img"
                />
              </div>
              <span aria-hidden="true" className="font-mono text-caption text-(--stage-muted) tabular-nums">
                {stripSize} px
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* On phones, one row of 44 px targets under the stage, by the thumb;
          from sm they join the title row (editor.css). */}
      <div className="playground-switches flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label="Background"
          options={BACKGROUNDS}
          value={background ?? theme}
          onChange={setBackground}
          size="compact"
        />
        <Segmented label="Preview zoom" options={ZOOMS} value={zoom} onChange={setZoom} size="compact" />
      </div>
    </section>
  );
}
