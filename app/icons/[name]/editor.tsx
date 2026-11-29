"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKitController } from "dialkit";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { RotateCcw } from "lucide-react";
import { type AnimatedIconConfig, type AnimationLayer, defaultConfig } from "@/lib/config";
import {
  AnimatedIcon,
  type AnimatedIconHandle,
  type CodeLanguage,
  componentName,
  generateComponent,
  type IconNode,
  INSTALL_COMMAND,
  usageSnippet,
} from "@/lib/engine";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { configFromSearchParams, configToSearchParams } from "@/lib/url-state";
import {
  layerFolder,
  layerFromPanel,
  layerLayout,
  type LayerPanelValues,
  panelConfig,
  panelValues,
  styleFromPanel,
  triggerControl,
  triggerFromPanel,
} from "./panel";

// Built once: DialKit reconciles by path, and a stable id keeps the tuned
// values when you switch to another icon.
const PANEL = { trigger: triggerControl(defaultConfig.trigger), ...panelConfig(defaultConfig.style) };

// The playground and the DialKit panel side by side, with the generated code
// below. The icon list arrives in a later ticket.
export function Editor({ name, nodes }: { name: string; nodes: IconNode }) {
  // The layer the layer folder was last built from. DialKit has no
  // conditional controls, so the folder is rebuilt when the layer's layout
  // (which controls apply) changes; its values become the new defaults.
  const [panelLayer, setPanelLayer] = useState<AnimationLayer>(defaultConfig.layers[0]);
  const panel = useMemo(() => ({ ...PANEL, ...layerFolder(panelLayer) }), [panelLayer]);
  const dial = useDialKitController("Icon", panel, { id: "editor" });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  const icon = useRef<AnimatedIconHandle>(null);
  // Layers after the first: the panel has no controls for them yet, but they
  // still come from and go back to the URL so shared links keep them.
  const [stackedLayers, setStackedLayers] = useState(() => defaultConfig.layers.slice(1));

  const trigger = triggerFromPanel(dial.values.trigger);
  const { size, strokeWidth, absoluteStrokeWidth, color } = styleFromPanel(dial.values);
  // A config loaded from the URL, waiting for the folder to be rebuilt in its
  // layout: DialKit's setValues ignores controls the panel doesn't have yet.
  const [hydrating, setHydrating] = useState<AnimatedIconConfig | null>(null);
  const layerValues = (dial.values as { Layer?: Partial<LayerPanelValues> }).Layer;
  const panelledLayer = useMemo(() => layerFromPanel(layerValues, panelLayer), [layerValues, panelLayer]);
  if (!hydrating && layerLayout(panelledLayer) !== layerLayout(panelLayer)) setPanelLayer(panelledLayer);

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
      layers: [panelledLayer, ...stackedLayers],
    }),
    [trigger, size, strokeWidth, absoluteStrokeWidth, color, panelledLayer, stackedLayers],
  );
  const config = hydrating ?? paneled;
  useUrlState(config, (parsed) => {
    // Synchronously, so DialKit's own follow-up updates (its control list and
    // its values) land in one render, as they do after a click. Otherwise its
    // panel can briefly render a removed control with no value, and throw.
    flushSync(() => {
      setHydrating(parsed);
      setPanelLayer(parsed.layers[0]);
      setStackedLayers(parsed.layers.slice(1));
    });
  });

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-col border-b border-line lg:flex-row">
        <section
          aria-label="Playground"
          className="relative flex h-[80vh] min-w-0 flex-1 items-center justify-center overflow-hidden"
        >
          {/*
            Rendered at the configured size, exactly as the export renders.
            Keyed by trigger so switching to mount, loop or in-view plays it
            as a fresh mount would. It animates under reduced motion too: here
            the animation is the thing being tuned, and Replay is explicit.
          */}
          <AnimatedIcon
            key={trigger}
            ref={icon}
            nodes={nodes}
            defaults={config}
            ignoreReducedMotion
            aria-label={name}
            role="img"
          />
          <button
            type="button"
            onClick={() => icon.current?.start()}
            className="absolute right-4 bottom-4 inline-flex h-11 items-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-sm hover:bg-surface-2"
          >
            <RotateCcw aria-hidden className="size-4" />
            Replay
          </button>
        </section>
        <aside
          aria-label="Controls"
          className="w-full shrink-0 border-t border-line lg:h-[80vh] lg:w-80 lg:overflow-y-auto lg:border-t-0 lg:border-l"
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
            <CopyButton text={usageSnippet(name)} label="usage snippet" />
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
