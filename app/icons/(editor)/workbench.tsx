"use client";
import { DialRoot, useDialKitController } from "dialkit";
import { MotionConfig } from "motion/react";
import { usePathname } from "next/navigation";
import { use, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { IconConfig } from "@/lib/config";
import type { IconEntry } from "@/lib/catalog";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { configFromSearchParams, configToSearchParams } from "@/lib/url-state";
import { useUrlState } from "@/lib/url-state/use-url-state";
import { EditorIconDialog, IconSummaries } from "./sidebar";
import { useEditorVisit, useShownVisit, visitKey } from "./editor-store";
import {
  configFromPanel,
  panelAction,
  panelConfig,
  panelLayout,
  type PanelValues,
  panelValues,
  sameLayout,
} from "./panel";
import { armPanelFlip } from "./panel-flip";
import { Playground, type PlaygroundHandle } from "./playground";
import { CodeSection } from "./code-section";

// The editor: playground, controls and code for the open icon, beside the
// icon list. The layout renders it once for every /icons/<name>, so its DOM
// (the DialKit panel, the stage, the readout) persists while switching icons;
// only the values change. The icon itself comes from its page (editor-store).
//
// On desktop, two columns that run the page's full height: the main column
// (the playground at 80svh, then the code below it on scroll) and the DialKit
// panel, its content stuck under the header and scrolling on its own. Below
// the desktop breakpoint it stacks as playground, controls, code, and the
// icon list opens from a button.
export function EditorWorkbench() {
  const pathname = usePathname();
  const name = decodeURIComponent(pathname.split("/").filter(Boolean)[1] ?? "");
  const known = use(IconSummaries).some((icon) => icon.name === name);
  // (A hidden or not-found tree: nothing to edit.)
  if (!known) return null;
  // No Suspense boundary here: see editor-store.tsx.
  return <Workbench name={name} />;
}

function Workbench({ name }: { name: string }) {
  const { icon, visit } = useEditorVisit(name);
  return <IconEditor icon={icon} visitKey={visitKey(name, visit)} />;
}

/** One DialKit panel for the editor's lifetime: its DOM survives icon switches. */
const PANEL_ID = "editor";

function IconEditor({ icon, visitKey: visit }: { icon: IconEntry; visitKey: string }) {
  const { name, art, motion, defaults } = icon;
  useShownVisit(visit);
  // The icon's tuning, kept stable for the panel, the URL state and the memos.
  const tuning = useMemo(
    () => ({
      defaults: icon.defaults,
      ranges: icon.ranges,
      dials: icon.dials,
      overshoot: icon.overshoot,
      easing: icon.easing,
    }),
    [icon.defaults, icon.ranges, icon.dials, icon.overshoot, icon.easing],
  );

  // A config being loaded into the panel (a new visit's, the link's, Reset's),
  // shown until DialKit holds it, so nothing ever renders the last icon's values.
  const [loading, setLoading] = useState<IconConfig | null>(defaults);
  // Which conditional controls (Curve, Count, Repeat delay) the panel shows,
  // from the config it shows; DialKit keeps the other values across a rebuild.
  const [layout, setLayout] = useState(() => panelLayout(defaults));

  // Every visit (another icon, or a push to this one) starts at the icon's own
  // defaults; nothing carries over (site rule 10: a narrow per-visit reset).
  // The link's params, if any, load in the layout effect below.
  const [shownVisit, setShownVisit] = useState(visit);
  if (shownVisit !== visit) {
    setShownVisit(visit);
    setLoading(defaults);
    setLayout(panelLayout(defaults));
  }

  const panel = useMemo(() => panelConfig(tuning, layout), [tuning, layout]);
  // (DialKit calls the latest `onAction` it was rendered with.)
  const dial = useDialKitController("Icon", panel, {
    id: PANEL_ID,
    onAction: (path) => onPanelAction(path),
  });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  const values = dial.values as PanelValues;

  const paneled = useMemo(() => configFromPanel(values, tuning), [values, tuning]);
  const config = loading ?? paneled;

  const next = panelLayout(config);
  if (!sameLayout(next, layout)) setLayout(next);

  const controls = useRef<HTMLDivElement>(null);
  // Rows that appear, go or move between layouts glide instead of jumping.
  // Armed before DialKit applies the change (in its passive effects).
  useLayoutEffect(() => {
    if (controls.current) return armPanelFlip(controls.current);
  }, [visit, layout]);

  const { setValues } = dial;

  // Declared after useDialKitController, so on a new visit this runs after
  // DialKit's updatePanel has rebuilt the panel with the new icon's controls.
  useEffect(() => {
    if (!loading) return;
    // Wait for the panel to be rebuilt with the loaded config's controls.
    if (!sameLayout(panelLayout(loading), layout)) return;
    // (Cast: DialKit types a slider's update as its tuple config.)
    setValues(panelValues(loading, tuning) as Parameters<typeof setValues>[0]);
    // The external store (DialKit) now holds the config, so read from it again,
    // unless a newer config (the link's, loaded in a layout effect that ran
    // before this effect was flushed) is already waiting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading((current) => (current === loading ? null : current));
  }, [loading, layout, setValues, tuning]);

  // DialKit's curve takes any numbers (its spring sliders run 0 to 1, its
  // Bézier field any four), so write the clamped easing back: the panel
  // always shows the curve the icon plays. Its hidden duration follows Duration.
  const shownCurve = values.Timing?.curve;
  const wantedCurve = panelValues(paneled, tuning).Timing.curve;
  const curveDrift = !loading && shownCurve && wantedCurve && JSON.stringify(shownCurve) !== JSON.stringify(wantedCurve);
  useEffect(() => {
    if (curveDrift && wantedCurve) setValues({ Timing: { curve: wantedCurve } } as Parameters<typeof setValues>[0]);
  }, [curveDrift, wantedCurve, setValues]);

  /** Loads a config into the panel (its layout first, then its values). */
  function load(target: IconConfig) {
    setLoading(target);
    setLayout(panelLayout(target));
  }

  /** Back to the icon's own defaults, on the same panel. */
  const reset = () => load(defaults);

  const playground = useRef<PlaygroundHandle>(null);

  function onPanelAction(path: string) {
    const action = panelAction(path);
    if (action === "replay") playground.current?.replay();
    else if (action === "reset") reset();
  }

  // Default is what the URL leaves out entirely.
  const isDefault = configToSearchParams(config, { defaults }) === "";

  useUrlState(visit, config, loading !== null, (params) => load(configFromSearchParams(params, tuning)), tuning);

  return (
    <div className="grid min-w-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
      <div className="flex h-[70svh] min-w-0 border-b border-line lg:h-[80svh]">
        <Playground
          ref={playground}
          name={name}
          art={art}
          motion={motion}
          config={config}
          onReset={isDefault ? undefined : reset}
          tools={
            <div className="lg:hidden">
              <EditorIconDialog />
            </div>
          }
        />
      </div>
      <aside
        aria-label="Controls"
        // DialKit mounts after hydration: stacked below lg, with the code already
        // on screen under it, the column reserves the folded panel's height (one
        // 36 px row more when the icon has an Intensity dial) so nothing shifts.
        className={`border-b border-line lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-b-0 lg:border-l ${
          icon.dials.intensity ? "max-lg:min-h-[41.5rem]" : "max-lg:min-h-[39.25rem]"
        }`}
      >
        <div
          ref={controls}
          className={`editor-controls ${SIDE_COLUMN} lg:overflow-y-auto lg:overscroll-contain`}
          data-no-bounce={tuning.easing.bounce.max === 0 || undefined}
        >
          {/* versions="menu": DialKit's default thumbnail gallery screenshots
              the whole page (every element's computed style, in one task)
              shortly after each panel mounts, freezing the editor for seconds
              on every icon opened. Versions are hidden for now anyway
              (globals.css); the menu mounts nothing that captures. */}
          {/* Under reduced motion DialKit's own transitions (the select list's rise and
              scale, the chevron) keep only their fade. */}
          <MotionConfig reducedMotion="user">
            <DialRoot mode="inline" theme={theme} versions="menu" productionEnabled />
          </MotionConfig>
        </div>
      </aside>
      <div className="min-w-0 lg:col-start-1 lg:row-start-2">
        <CodeSection icon={icon} config={config} />
      </div>
    </div>
  );
}

/** A side column's content: stuck under the header, one viewport tall (desktop). */
const SIDE_COLUMN = "lg:sticky lg:top-(--header-h) lg:h-[calc(100dvh-var(--header-h))]";
