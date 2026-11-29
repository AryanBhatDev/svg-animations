"use client";
import "dialkit/styles.css";
import { DialRoot, useDialKit } from "dialkit";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { type AnimatedIconConfig, defaultConfig } from "@/lib/config";
import {
  type CodeLanguage,
  componentName,
  generateComponent,
  type IconNode,
  INSTALL_COMMAND,
  usageSnippet,
} from "@/lib/engine";
import { DEFAULT_THEME, getTheme, subscribeTheme } from "@/lib/theme";
import { IconList, IconListDialog } from "./icon-list";
import { panelConfig, styleFromPanel } from "./panel";
import { Playground } from "./playground";

// Built once: DialKit reconciles by path, and a stable id keeps the tuned
// values when you switch to another icon.
const PANEL = panelConfig(defaultConfig.style);

// The editor: icon list, playground and DialKit panel side by side (80vh on
// desktop), the generated code below. Below the desktop breakpoint it stacks
// as playground, controls, code, and the icon list opens from a button.
export function Editor({ name, nodes }: { name: string; nodes: IconNode }) {
  const values = useDialKit("Icon", PANEL, { id: "editor" });
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);

  const { size, strokeWidth, absoluteStrokeWidth, color } = styleFromPanel(values);
  const config = useMemo<AnimatedIconConfig>(
    () => ({ ...defaultConfig, style: { size, strokeWidth, absoluteStrokeWidth, color } }),
    [size, strokeWidth, absoluteStrokeWidth, color],
  );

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
          className="w-full shrink-0 border-t border-line lg:w-80 lg:overflow-y-auto lg:border-t-0 lg:border-l"
        >
          <DialRoot mode="inline" theme={theme} productionEnabled />
        </aside>
      </div>
      <CodePanel name={name} nodes={nodes} config={config} />
    </div>
  );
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
