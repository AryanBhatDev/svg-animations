"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKitController } from "dialkit";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { type AnimatedIconConfig, type AnimationLayer, defaultConfig } from "@/lib/config";
import type { IconNode } from "@/lib/engine";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { useUrlState } from "@/lib/url-state/use-url-state";
import { IconList, IconListDialog } from "./icon-list";
import { configToSearchParams } from "@/lib/url-state";
import {
  applyPanelAction,
  layerFolders,
  layersFromPanel,
  layersLayout,
  panelAction,
  panelConfig,
  panelValues,
  REPLAY_ACTION,
  RESET_ACTION,
  styleFromPanel,
  triggerControl,
  triggerFromPanel,
} from "./panel";
import { Playground, type PlaygroundHandle } from "./playground";
import { CodeSection } from "./code-section";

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
export function Editor({ name, nodes }: { name: string; nodes: IconNode }) {
  const panelId = usePanelId();
  // The layers the layer folders were last built from. DialKit has no
  // conditional controls, so the folders are rebuilt when a layer's layout
  // (which controls apply) changes; their values become the new defaults.
  const [panelLayers, setPanelLayers] = useState<AnimationLayer[]>(defaultConfig.layers);
  const panel = useMemo(() => ({ ...PANEL, ...layerFolders(panelLayers) }), [panelLayers]);
  // (DialKit calls the latest `onAction` it was rendered with.)
  const dial = useDialKitController("Icon", panel, { id: panelId, onAction: (path) => onPanelAction(path) });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);

  const trigger = triggerFromPanel(dial.values.trigger);
  const { size, strokeWidth, absoluteStrokeWidth, color } = styleFromPanel(dial.values);
  // A config loaded into the panel (from the URL, or after adding or removing
  // a layer), waiting for the folders to be rebuilt in its layout: DialKit's
  // setValues ignores controls the panel doesn't have yet.
  const [hydrating, setHydrating] = useState<AnimatedIconConfig | null>(null);
  const values = dial.values as Record<string, unknown>;
  const panelledLayers = useMemo(() => layersFromPanel(values, panelLayers), [values, panelLayers]);
  if (!hydrating && layersLayout(panelledLayers) !== layersLayout(panelLayers)) setPanelLayers(panelledLayers);

  const { setValues, resetValues } = dial;
  useEffect(() => {
    if (!hydrating) return;
    // The panel's own defaults are the default config (its colour swatch too).
    if (hydrating === defaultConfig) resetValues();
    // (Cast: DialKit types a conditional slider's update as its tuple config.)
    else setValues(panelValues(hydrating) as Parameters<typeof setValues>[0]);
    // The external store (DialKit) now holds the config, so read from it again.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrating(null);
  }, [hydrating, panel, setValues, resetValues]);

  const paneled = useMemo<AnimatedIconConfig>(
    () => ({
      trigger,
      style: { size, strokeWidth, absoluteStrokeWidth, color },
      layers: panelledLayers,
    }),
    [trigger, size, strokeWidth, absoluteStrokeWidth, color, panelledLayers],
  );
  const config = hydrating ?? paneled;

  /**
   * Puts a whole config on the panel, rebuilding the layer folders for it.
   * Only called from a click or from useUrlState's layout effect: React
   * renders both synchronously, so DialKit's follow-up updates (its control
   * list and its values) land in the same render and its panel never shows a
   * removed control with no value. (No flushSync: React rejects it inside an
   * effect.)
   */
  function load(next: AnimatedIconConfig) {
    setHydrating(next);
    setPanelLayers(next.layers);
  }

  const playground = useRef<PlaygroundHandle>(null);

  function onPanelAction(path: string) {
    const action = panelAction(path);
    if (!action) return;
    if (action.type === "replay") return playground.current?.replay();
    const next = applyPanelAction(config, action);
    if (next !== config) load(next);
  }

  // Default is what the URL leaves out entirely.
  const isDefault = configToSearchParams(config) === "";

  useUrlState(config, load);

  return (
    <div className="grid flex-1 grid-cols-1 lg:grid-cols-[14rem_minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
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
          onReset={isDefault ? undefined : () => load(defaultConfig)}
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

