"use client";
import "dialkit/styles.css";
import "./editor.css";
import { DialRoot, useDialKitController } from "dialkit";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Segmented } from "@/components/site/segmented";
import { type AnimatedIconConfig, type AnimationLayer, defaultConfig } from "@/lib/config";
import { customConfig } from "@/lib/custom";
import type { IconNode } from "@/lib/engine";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { useUrlState } from "@/lib/url-state/use-url-state";
import { IconList, IconListDialog } from "./icon-list";
import { configToSearchParams, type EditorMode } from "@/lib/url-state";
import {
  applyPanelAction,
  customFromPanel,
  customPanelConfig,
  type CustomPanelValues,
  customPanelValues,
  layerFolders,
  layersFromPanel,
  layersLayout,
  panelAction,
  panelConfig,
  type PanelValues,
  panelValues,
  REPLAY_ACTION,
  RESET_ACTION,
  styleFromPanel,
  triggerControl,
  triggerFromPanel,
} from "./panel";
import { Playground, type PlaygroundHandle } from "./playground";
import { CodeSection } from "./code-section";

const MODES = [
  { value: "custom", label: "Custom" },
  { value: "normal", label: "Normal" },
] as const;

// Built once: DialKit reconciles by path.
const PANEL = {
  ...REPLAY_ACTION,
  ...RESET_ACTION,
  trigger: triggerControl(defaultConfig.trigger),
  ...panelConfig(defaultConfig.style),
};

// The editor. On desktop, three columns that run the page's full height: the
// icon list, the main column (the playground at 80svh, then the code below it
// on scroll) and the DialKit panel. The two side columns keep their content
// stuck under the header, each scrolling on its own, so the list and the
// controls stay at hand while you read the code. Below the desktop breakpoint
// it stacks as playground, controls, code, and the icon list opens from a
// button.
//
// The controls have two tabs. Custom (the default) plays the icon's own
// choreography, with only trigger, speed, intensity, loop and colour. Normal
// is the preset-and-layers editor, starting from the global default. Each
// tab is its own DialKit panel (DialRoot shows every registered panel, so
// only the open tab's is registered); DialKit keeps a panel's values under
// its id while it is away, so each tab keeps its tweaks during a visit.
export function Editor({ name, nodes }: { name: string; nodes: IconNode }) {
  const panelId = usePanelId();
  const customDefault = useMemo(() => customConfig(name, nodes), [name, nodes]);
  const [mode, setMode] = useState<EditorMode>("custom");
  // Bumped by Reset to default: both tabs get fresh panels, as on a new visit.
  const [visit, setVisit] = useState(0);
  const isCustomTab = mode === "custom";
  // The layers the layer folders were last built from. DialKit has no
  // conditional controls, so the folders are rebuilt when a layer's layout
  // (which controls apply) changes; their values become the new defaults.
  const [panelLayers, setPanelLayers] = useState<AnimationLayer[]>(defaultConfig.layers);
  const normalPanel = useMemo(() => ({ ...PANEL, ...layerFolders(panelLayers) }), [panelLayers]);
  const customPanel = useMemo(() => customPanelConfig(customDefault), [customDefault]);
  const panel = isCustomTab ? customPanel : normalPanel;
  // (DialKit calls the latest `onAction` it was rendered with.)
  const dial = useDialKitController("Icon", panel, {
    id: `${panelId}-${visit}-${mode}`,
    onAction: (path) => onPanelAction(path),
  });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);

  // A config loaded into the panel (from the URL, or after adding or removing
  // a layer), waiting for the folders to be rebuilt in its layout: DialKit's
  // setValues ignores controls the panel doesn't have yet.
  const [hydrating, setHydrating] = useState<AnimatedIconConfig | null>(null);
  const values = dial.values as Record<string, unknown>;
  const panelledLayers = useMemo(
    () => (isCustomTab ? panelLayers : layersFromPanel(values, panelLayers)),
    [isCustomTab, values, panelLayers],
  );
  if (!isCustomTab && !hydrating && layersLayout(panelledLayers) !== layersLayout(panelLayers)) {
    setPanelLayers(panelledLayers);
  }

  const { setValues, resetValues } = dial;
  useEffect(() => {
    if (!hydrating) return;
    // The panels' own defaults are the defaults (their colour swatches too).
    if (hydrating === defaultConfig || hydrating === customDefault) resetValues();
    // (Cast: DialKit types a conditional slider's update as its tuple config.)
    else if (hydrating.custom) setValues(customPanelValues(hydrating) as Parameters<typeof setValues>[0]);
    else setValues(panelValues(hydrating) as Parameters<typeof setValues>[0]);
    // The external store (DialKit) now holds the config, so read from it again.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrating(null);
  }, [hydrating, panel, setValues, resetValues, customDefault]);

  const paneled = useMemo<AnimatedIconConfig>(() => {
    if (isCustomTab) return customFromPanel(values as CustomPanelValues, customDefault);
    const { size, strokeWidth, absoluteStrokeWidth, color } = styleFromPanel(values as PanelValues);
    return {
      trigger: triggerFromPanel(values.trigger as string),
      style: { size, strokeWidth, absoluteStrokeWidth, color },
      layers: panelledLayers,
    };
  }, [isCustomTab, values, customDefault, panelledLayers]);
  const config = hydrating ?? paneled;

  /**
   * Puts a whole config on its tab's panel, rebuilding the layer folders for
   * it. Only called from a click or from useUrlState's layout effect: React
   * renders both synchronously, so DialKit's follow-up updates (its control
   * list and its values) land in the same render and its panel never shows a
   * removed control with no value. (No flushSync: React rejects it inside an
   * effect.)
   */
  function load(next: AnimatedIconConfig) {
    setHydrating(next);
    setMode(next.custom ? "custom" : "normal");
    if (!next.custom) setPanelLayers(next.layers);
  }

  /** Back to how the icon opens: Custom, untuned, and Normal at the global default. */
  function reset() {
    setVisit((n) => n + 1);
    setMode("custom");
    setPanelLayers(defaultConfig.layers);
    setHydrating(null);
  }

  const playground = useRef<PlaygroundHandle>(null);

  function onPanelAction(path: string) {
    const action = panelAction(path);
    if (!action) return;
    if (action.type === "replay") return playground.current?.replay();
    if (action.type === "reset") return reset();
    const next = applyPanelAction(config, action);
    if (next !== config) load(next);
  }

  // Default is what the URL leaves out entirely: the untuned Custom animation.
  const isDefault = configToSearchParams(config) === "";

  useUrlState(config, load, customDefault);

  return (
    <div className="editor-shell grid flex-1 grid-cols-1 lg:grid-cols-[15rem_minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
      <nav aria-label="Icons" className="hidden border-r border-line lg:row-span-2 lg:block">
        <div className={`${SIDE_COLUMN} flex flex-col`}>
          <IconList current={name} />
        </div>
      </nav>
      <div className="flex h-[70svh] min-w-0 border-b border-line lg:col-start-2 lg:h-[80svh]">
        <Playground
          ref={playground}
          name={name}
          nodes={nodes}
          config={config}
          onReset={isDefault ? undefined : reset}
          tools={
            <div className="lg:hidden">
              <IconListDialog current={name} />
            </div>
          }
        />
      </div>
      <aside
        aria-label="Controls"
        className="border-b border-line lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:border-b-0 lg:border-l"
      >
        <div className={`editor-controls ${SIDE_COLUMN} lg:overflow-y-auto lg:overscroll-contain`}>
          <div className="px-(--gut) pt-4 pb-3 lg:px-4">
            <Segmented
              label="Animation"
              options={MODES}
              value={mode}
              onChange={setMode}
              size="compact"
              className="editor-modes grid w-full grid-cols-2"
            />
          </div>
          {/* versions="menu": DialKit's default thumbnail gallery screenshots
              the whole page (every element's computed style, in one task)
              shortly after each panel mounts, freezing the editor for seconds
              on every icon opened. Versions are hidden for now anyway
              (globals.css); the menu mounts nothing that captures. */}
          <DialRoot mode="inline" theme={theme} versions="menu" productionEnabled />
        </div>
      </aside>
      <div className="min-w-0 lg:col-start-2 lg:row-start-2">
        <CodeSection name={name} nodes={nodes} config={config} />
      </div>
    </div>
  );
}

/** A side column's content: stuck under the header, one viewport tall (desktop). */
const SIDE_COLUMN = "lg:sticky lg:top-(--header-h) lg:h-[calc(100dvh-var(--header-h))]";

let panels = 0;

/**
 * A DialKit panel id of this editor's own. DialKit keeps a panel's values
 * under its id after unmount, which is what restores an editor Next brings
 * back (Back to a page it kept hidden). A new id per editor instance means a
 * newly opened icon starts from the defaults instead of the last icon's
 * values. (Not `useId`: a later editor at the same place in the tree could
 * get the same one.)
 */
function usePanelId() {
  const [id] = useState(() => `editor-${++panels}`);
  return id;
}

