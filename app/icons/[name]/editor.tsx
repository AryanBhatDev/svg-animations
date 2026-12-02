"use client";
import "dialkit/styles.css";
import "./editor.css";
import { DialRoot, useDialKitController } from "dialkit";
import { MotionConfig } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { IconConfig } from "@/lib/config";
import type { IconEntry } from "@/lib/catalog";
import type { IconSummary } from "@/lib/icon-search";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { configToSearchParams } from "@/lib/url-state";
import { useUrlState } from "@/lib/url-state/use-url-state";
import { IconList, IconListDialog } from "./icon-list";
import { configFromPanel, panelAction, panelConfig, type PanelValues, panelValues } from "./panel";
import { Playground, type PlaygroundHandle } from "./playground";
import { CodeSection } from "./code-section";

// The editor. On desktop, three columns that run the page's full height: the
// icon list, the main column (the playground at 80svh, then the code below it
// on scroll) and the DialKit panel. The two side columns keep their content
// stuck under the header, each scrolling on its own, so the list and the
// controls stay at hand while you read the code. Below the desktop breakpoint
// it stacks as playground, controls, code, and the icon list opens from a
// button.
//
// One DialKit panel with only the icon's supported dials. It always opens at
// the icon's own defaults (or the shared link's config): the page keys the
// editor by icon and each editor instance gets its own panel id, so nothing
// carries over from another icon.
//
// Cache Components keeps a visited page alive in <Activity>, so a <Link> back
// to this icon would otherwise find the old tuning (and write it back to the
// URL). Keyed on `bfcacheId`, a push or replace starts a fresh editor at the
// icon's defaults or the link's params, while Back/Forward restores it.
export function Editor(props: EditorProps) {
  const { bfcacheId } = useRouter();
  return <IconEditor key={bfcacheId} {...props} />;
}

type EditorProps = { icon: IconEntry; icons: readonly IconSummary[] };

function IconEditor({ icon, icons }: EditorProps) {
  const { name, art, motion, defaults } = icon;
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
  const panelId = usePanelId();
  // Bumped by Reset: a fresh panel at the icon's defaults, as on a new visit.
  const [visit, setVisit] = useState(0);
  const panel = useMemo(() => panelConfig(tuning), [tuning]);
  // (DialKit calls the latest `onAction` it was rendered with.)
  const dial = useDialKitController("Icon", panel, {
    id: `${panelId}-${visit}`,
    onAction: (path) => onPanelAction(path),
  });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);

  // A config loaded into the panel (from the URL), shown until DialKit holds it.
  const [hydrating, setHydrating] = useState<IconConfig | null>(null);
  const values = dial.values as PanelValues;

  const { setValues } = dial;
  useEffect(() => {
    if (!hydrating) return;
    // (Cast: DialKit types a slider's update as its tuple config.)
    setValues(panelValues(hydrating, tuning) as Parameters<typeof setValues>[0]);
    // The external store (DialKit) now holds the config, so read from it again.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrating(null);
  }, [hydrating, setValues, tuning]);

  const paneled = useMemo(() => configFromPanel(values, tuning), [values, tuning]);
  const config = hydrating ?? paneled;

  /** Back to the icon's own defaults. */
  function reset() {
    setVisit((n) => n + 1);
    setHydrating(null);
  }

  const playground = useRef<PlaygroundHandle>(null);

  function onPanelAction(path: string) {
    const action = panelAction(path);
    if (action === "replay") playground.current?.replay();
    else if (action === "reset") reset();
  }

  // Default is what the URL leaves out entirely.
  const isDefault = configToSearchParams(config, { defaults }) === "";

  useUrlState(config, setHydrating, tuning);

  return (
    <div className="editor-shell grid flex-1 grid-cols-1 lg:grid-cols-[15rem_minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
      <nav aria-label="Icons" className="hidden border-r border-line lg:row-span-2 lg:block">
        <div className={`${SIDE_COLUMN} flex flex-col`}>
          <IconList icons={icons} current={name} />
        </div>
      </nav>
      <div className="flex h-[70svh] min-w-0 border-b border-line lg:col-start-2 lg:h-[80svh]">
        <Playground
          ref={playground}
          name={name}
          art={art}
          motion={motion}
          config={config}
          onReset={isDefault ? undefined : reset}
          tools={
            <div className="lg:hidden">
              <IconListDialog icons={icons} current={name} />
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
          {/* Under reduced motion DialKit's own transitions (the select list's rise and
              scale, the chevron) keep only their fade. */}
          <MotionConfig reducedMotion="user">
            <DialRoot mode="inline" theme={theme} versions="menu" productionEnabled />
          </MotionConfig>
        </div>
      </aside>
      <div className="min-w-0 lg:col-start-2 lg:row-start-2">
        <CodeSection icon={icon} config={config} />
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
 * newly opened icon starts from its defaults instead of the last icon's
 * values. (Not `useId`: a later editor at the same place in the tree could
 * get the same one.)
 */
function usePanelId() {
  const [id] = useState(() => `editor-${++panels}`);
  return id;
}
