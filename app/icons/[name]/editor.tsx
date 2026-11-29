"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKitController } from "dialkit";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { type AnimatedIconConfig, defaultConfig } from "@/lib/config";
import { AnimatedIcon, generateComponent, type IconNode } from "@/lib/engine";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { configFromSearchParams, configToSearchParams } from "@/lib/url-state";
import { panelConfig, panelValues, styleFromPanel } from "./panel";

// Built once: DialKit reconciles by path, and a stable id keeps the tuned
// values when you switch to another icon.
const PANEL = panelConfig(defaultConfig.style);

// The playground and the DialKit panel side by side, with the generated code
// below. The icon list arrives in a later ticket.
export function Editor({ name, nodes }: { name: string; nodes: IconNode }) {
  const dial = useDialKitController("Icon", PANEL, { id: "editor" });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  // Config parts the panel has no controls for yet; they still come from and
  // go back to the URL so shared links keep them.
  const [unpaneled, setUnpaneled] = useState(() => ({
    trigger: defaultConfig.trigger,
    layers: defaultConfig.layers,
  }));

  const { size, strokeWidth, absoluteStrokeWidth, color } = styleFromPanel(dial.values);
  const config = useMemo<AnimatedIconConfig>(
    () => ({ ...unpaneled, style: { size, strokeWidth, absoluteStrokeWidth, color } }),
    [unpaneled, size, strokeWidth, absoluteStrokeWidth, color],
  );
  useUrlState(config, (parsed) => {
    dial.setValues(panelValues(parsed.style));
    setUnpaneled({ trigger: parsed.trigger, layers: parsed.layers });
  });
  const code = useMemo(() => generateComponent({ name, nodes, config }), [name, nodes, config]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-col border-b border-line lg:flex-row">
        <section
          aria-label="Playground"
          className="flex h-[80vh] min-w-0 flex-1 items-center justify-center overflow-hidden"
        >
          {/* Rendered at the configured size, exactly as the export renders. */}
          <AnimatedIcon nodes={nodes} defaults={config} aria-label={name} role="img" />
        </section>
        <aside
          aria-label="Controls"
          className="w-full shrink-0 border-t border-line lg:h-[80vh] lg:w-80 lg:overflow-y-auto lg:border-t-0 lg:border-l"
        >
          <DialRoot mode="inline" theme={theme} productionEnabled />
        </aside>
      </div>
      <CodePanel code={code} />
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

function CodePanel({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section aria-label="Code" className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-medium">Component (TypeScript)</h2>
        <button
          type="button"
          onClick={copy}
          className="h-11 rounded-md border border-line-strong bg-surface px-4 text-sm hover:bg-surface-2"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto rounded-lg border border-line bg-surface p-4 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </section>
  );
}
