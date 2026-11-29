"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKit } from "dialkit";
import { useMemo, useState, useSyncExternalStore } from "react";
import { type AnimatedIconConfig, defaultConfig } from "@/lib/config";
import { AnimatedIcon, generateComponent, type IconNode } from "@/lib/engine";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { panelConfig, styleFromPanel } from "./panel";

// Built once: DialKit reconciles by path, and a stable id keeps the tuned
// values when you switch to another icon.
const PANEL = panelConfig(defaultConfig.style);

// The playground and the DialKit panel side by side, with the generated code
// below. The icon list and URL state arrive in later tickets.
export function Editor({ name, nodes }: { name: string; nodes: IconNode }) {
  const values = useDialKit("Icon", PANEL, { id: "editor" });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);

  const { size, strokeWidth, absoluteStrokeWidth, color } = styleFromPanel(values);
  const config = useMemo<AnimatedIconConfig>(
    () => ({ ...defaultConfig, style: { size, strokeWidth, absoluteStrokeWidth, color } }),
    [size, strokeWidth, absoluteStrokeWidth, color],
  );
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
