"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKitController } from "dialkit";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { type AnimatedIconConfig, type AnimationLayer, defaultConfig } from "@/lib/config";
import {
  type CodeLanguage,
  componentName,
  generateComponent,
  type IconNode,
  INSTALL_COMMAND,
  usageSnippet,
} from "@/lib/engine";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { configFromSearchParams, configToSearchParams } from "@/lib/url-state";
import { IconList, IconListDialog } from "./icon-list";
import {
  layerAction,
  layerFolders,
  layersFromPanel,
  layersLayout,
  MAX_LAYERS,
  NEW_LAYER,
  panelConfig,
  panelValues,
  styleFromPanel,
  triggerControl,
  triggerFromPanel,
} from "./panel";
import { Playground } from "./playground";

// Built once: DialKit reconciles by path, and a stable id keeps the tuned
// values when you switch to another icon.
const PANEL = { trigger: triggerControl(defaultConfig.trigger), ...panelConfig(defaultConfig.style) };

// The editor: icon list, playground and DialKit panel side by side (80vh on
// desktop), the generated code below. Below the desktop breakpoint it stacks
// as playground, controls, code, and the icon list opens from a button.
export function Editor({ name, nodes }: { name: string; nodes: IconNode }) {
  // The layers the layer folders were last built from. DialKit has no
  // conditional controls, so the folders are rebuilt when a layer's layout
  // (which controls apply) changes; their values become the new defaults.
  const [panelLayers, setPanelLayers] = useState<AnimationLayer[]>(defaultConfig.layers);
  const panel = useMemo(() => ({ ...PANEL, ...layerFolders(panelLayers) }), [panelLayers]);
  // (DialKit calls the latest `onAction` it was rendered with.)
  const dial = useDialKitController("Icon", panel, { id: "editor", onAction: (path) => onPanelAction(path) });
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

  const { setValues } = dial;
  useEffect(() => {
    if (!hydrating) return;
    // (Cast: DialKit types a conditional slider's update as its tuple config.)
    setValues(panelValues(hydrating) as Parameters<typeof setValues>[0]);
    // The external store (DialKit) now holds the config, so read from it again.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrating(null);
  }, [hydrating, panel, setValues]);

  const paneled = useMemo<AnimatedIconConfig>(
    () => ({
      trigger,
      style: { size, strokeWidth, absoluteStrokeWidth, color },
      layers: panelledLayers,
    }),
    [trigger, size, strokeWidth, absoluteStrokeWidth, color, panelledLayers],
  );
  const config = hydrating ?? paneled;

  /** Puts a whole config on the panel, rebuilding the layer folders for it. */
  function load(next: AnimatedIconConfig) {
    // Synchronously, so DialKit's own follow-up updates (its control list and
    // its values) land in one render, as they do after a click. Otherwise its
    // panel can briefly render a removed control with no value, and throw.
    flushSync(() => {
      setHydrating(next);
      setPanelLayers(next.layers);
    });
  }

  function onPanelAction(path: string) {
    const action = layerAction(path);
    if (!action) return;
    const layers =
      action.type === "add"
        ? [...config.layers, NEW_LAYER].slice(0, MAX_LAYERS)
        : config.layers.filter((_, index) => index !== action.index);
    if (layers.length) load({ ...config, layers });
  }

  useUrlState(config, load);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-col border-b border-line lg:h-[80vh] lg:flex-row">
        <nav
          aria-label="Icons"
          className="hidden w-56 shrink-0 flex-col border-r border-line lg:flex"
        >
          <IconList current={name} />
        </nav>
        <div className="flex h-[70svh] min-w-0 lg:h-auto lg:flex-1">
          <Playground
            name={name}
            nodes={nodes}
            config={config}
            tools={
              <div className="lg:hidden">
                <IconListDialog current={name} />
              </div>
            }
          />
        </div>
        <aside
          aria-label="Controls"
          className="editor-controls w-full shrink-0 border-t border-line lg:w-80 lg:overflow-y-auto lg:border-t-0 lg:border-l"
        >
          <DialRoot mode="inline" theme={theme} productionEnabled />
        </aside>
      </div>
      <CodePanel name={name} nodes={nodes} config={config} />
    </div>
  );
}

/**
 * Hydrates from the URL once on mount (only when it carries params, so an
 * icon switch without params keeps the current settings), then mirrors every
 * config change into the URL with `replaceState`: no navigation, no history
 * entry per change.
 */
function useUrlState(config: AnimatedIconConfig, hydrate: (config: AnimatedIconConfig) => void) {
  const hydrated = useRef(false);
  const hydrateRef = useRef(hydrate);
  useEffect(() => {
    hydrateRef.current = hydrate;
  });

  useEffect(() => {
    const { pathname, search, hash } = window.location;
    if (!hydrated.current) {
      hydrated.current = true;
      const params = new URLSearchParams(search);
      // The re-render with the hydrated config writes it back (normalised).
      if (params.size > 0) return hydrateRef.current(configFromSearchParams(params));
    }
    const query = configToSearchParams(config);
    const url = `${pathname}${query && `?${query}`}${hash}`;
    if (url !== `${pathname}${search}${hash}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [config]);
}

const LANGUAGES: { value: CodeLanguage; label: string }[] = [
  { value: "ts", label: "TypeScript" },
  { value: "js", label: "JavaScript" },
];

function CodePanel({ name, nodes, config }: { name: string; nodes: IconNode; config: AnimatedIconConfig }) {
  const [language, setLanguage] = useState<CodeLanguage>("ts");
  // The last generated code, tagged with its inputs so a stale result is
  // never shown as current. Generation is async (the formatter loads lazily).
  const [generated, setGenerated] = useState<{ code: string; key: object; language: CodeLanguage }>();
  const inputs = useMemo(() => ({ name, nodes, config }), [name, nodes, config]);

  useEffect(() => {
    let cancelled = false;
    generateComponent({ ...inputs, language }).then((code) => {
      if (!cancelled) setGenerated({ code, key: inputs, language });
    });
    return () => {
      cancelled = true;
    };
  }, [inputs, language]);

  const code = generated?.key === inputs && generated.language === language ? generated.code : undefined;
  const fileName = `${componentName(name)}.${language}x`;

  return (
    <section aria-label="Code" className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-2 flex h-11 items-center justify-between gap-3">
            <h2 className="text-sm font-medium">Install</h2>
            <CopyButton text={INSTALL_COMMAND} label="install command" />
          </div>
          <Snippet>{INSTALL_COMMAND}</Snippet>
        </div>
        <div className="min-w-0">
          <div className="mb-2 flex h-11 items-center justify-between gap-3">
            <h2 className="text-sm font-medium">Usage</h2>
            <div className="flex items-center gap-2">
              <Link
                href="/docs"
                className="inline-flex h-11 items-center px-2 text-sm text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-accent"
              >
                Props and triggers
              </Link>
              <CopyButton text={usageSnippet(name)} label="usage snippet" />
            </div>
          </div>
          <Snippet>{usageSnippet(name)}</Snippet>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-mono text-sm font-medium">{fileName}</h2>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="Language" className="flex rounded-md border border-line-strong p-0.5">
            {LANGUAGES.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={language === option.value}
                onClick={() => setLanguage(option.value)}
                className="h-10 rounded px-3 text-sm text-muted hover:text-ink aria-pressed:bg-surface-2 aria-pressed:text-ink"
              >
                {option.label}
              </button>
            ))}
          </div>
          <CopyButton text={code} label={fileName} />
        </div>
      </div>
      <pre
        aria-busy={code === undefined}
        className="max-h-[70vh] overflow-auto rounded-lg border border-line bg-surface p-4 font-mono text-xs leading-relaxed"
      >
        <code>{code ?? generated?.code ?? "Generating…"}</code>
      </pre>
    </section>
  );
}

function Snippet({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-line bg-surface p-4 font-mono text-xs leading-relaxed">
      <code>{children}</code>
    </pre>
  );
}

function CopyButton({ text, label }: { text: string | undefined; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (text === undefined) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={copy}
      disabled={text === undefined}
      className="h-11 shrink-0 rounded-md border border-line-strong bg-surface px-4 text-sm hover:bg-surface-2 disabled:opacity-50"
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      <span className="sr-only"> {label}</span>
    </button>
  );
}
