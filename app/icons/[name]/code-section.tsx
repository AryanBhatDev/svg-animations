"use client";
import { FileCode2 } from "lucide-react";
import Link from "next/link";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CopyButton } from "@/components/site/copy-button";
import { type CodeLang, highlight } from "@/lib/code";
import type { AnimatedIconConfig } from "@/lib/config";
import { type CodeLanguage, generateComponent, type IconNode, usageSnippet } from "@/lib/engine";
import {
  componentsJsonRegistries,
  dependencyInstallCommands,
  installCommands,
  installsByName,
  namespaceCommands,
  PACKAGE_MANAGERS,
  type PackageManager,
  REGISTRY_NAMESPACE,
} from "@/lib/registry";
import { useSiteUrl } from "@/lib/registry/use-site-url";

type Method = "cli" | "manual";

const METHODS: { value: Method; label: string }[] = [
  { value: "cli", label: "CLI" },
  { value: "manual", label: "Manual" },
];

const LANGUAGES: { value: CodeLanguage; label: string }[] = [
  { value: "ts", label: "TS" },
  { value: "js", label: "JS" },
];

/** Lines shown before a long file folds behind "Show all". */
const FOLDED_LINES = 22;

// View choices that survive switching icons (each icon is its own route).
let savedMethod: Method = "cli";
let savedLanguage: CodeLanguage = "ts";
const rememberMethod = (method: Method) => {
  savedMethod = method;
};

// The package manager is a visitor preference shared by every command on the
// page (and remembered across visits). Storage can be missing or throw (a
// private window, blocked site data), so it falls back to memory.
const PM_KEY = "quiver:package-manager";
let packageManager: PackageManager | null = null;
const pmListeners = new Set<() => void>();

function getPackageManager(): PackageManager {
  if (packageManager) return packageManager;
  try {
    const stored = localStorage.getItem(PM_KEY);
    packageManager = PACKAGE_MANAGERS.find((pm) => pm === stored) ?? "npm";
  } catch {
    packageManager = "npm";
  }
  return packageManager;
}

function setPackageManager(next: PackageManager) {
  packageManager = next;
  try {
    localStorage.setItem(PM_KEY, next);
  } catch {}
  pmListeners.forEach((listener) => listener());
}

function subscribePackageManager(listener: () => void) {
  pmListeners.add(listener);
  return () => pmListeners.delete(listener);
}

function usePackageManager() {
  return useSyncExternalStore(subscribePackageManager, getPackageManager, () => "npm" as const);
}

/**
 * Installation (CLI or manual, per package manager) and usage for the icon as
 * configured. Every command and file follows the live config.
 */
export function CodeSection({ name, nodes, config }: { name: string; nodes: IconNode; config: AnimatedIconConfig }) {
  const [method, setMethod] = useState<Method>(() => savedMethod);
  const tabsId = useId();
  const filePath = `components/icons/${name}`;

  function choose(next: Method) {
    rememberMethod(next);
    setMethod(next);
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    const index = METHODS.findIndex((m) => m.value === method);
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = METHODS[(index + step + METHODS.length) % METHODS.length].value;
    choose(next);
    document.getElementById(`${tabsId}-${next}-tab`)?.focus();
  }

  return (
    <section aria-label="Code" className="flex flex-col gap-14 px-3 pt-10 pb-16 sm:px-4 lg:pt-12">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line">
          <h2 className="pb-3 text-h2">Installation</h2>
          <div role="tablist" aria-label="Install with" className="-mb-px flex">
            {METHODS.map((option) => (
              <button
                key={option.value}
                id={`${tabsId}-${option.value}-tab`}
                type="button"
                role="tab"
                aria-selected={method === option.value}
                aria-controls={`${tabsId}-${option.value}`}
                tabIndex={method === option.value ? 0 : -1}
                onClick={() => choose(option.value)}
                onKeyDown={onTabKey}
                className="h-11 px-4 text-sm font-medium text-muted transition-colors duration-150 ease-out-quint hover:text-ink focus-visible:-outline-offset-2 aria-selected:text-ink aria-selected:shadow-[inset_0_-2px_0_var(--accent)]"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div
          role="tabpanel"
          id={`${tabsId}-cli`}
          aria-labelledby={`${tabsId}-cli-tab`}
          hidden={method !== "cli"}
          className="pt-6"
        >
          <CliInstall name={name} config={config} filePath={filePath} />
        </div>
        <div
          role="tabpanel"
          id={`${tabsId}-manual`}
          aria-labelledby={`${tabsId}-manual-tab`}
          hidden={method !== "manual"}
          className="pt-6"
        >
          <ManualInstall name={name} nodes={nodes} config={config} filePath={filePath} />
        </div>
      </div>

      <div>
        <h2 className="border-b border-line pb-3 text-h2">Usage</h2>
        <p className="mt-5 max-w-prose leading-7 text-ink-2">
          Import it like any component. Props, triggers and the ref API are in the{" "}
          <Link href="/docs" className="link text-ink">
            docs
          </Link>
          .
        </p>
        <CodeFrame
          className="mt-5"
          bar={<FileTab>example.tsx</FileTab>}
          code={usageSnippet(name, `@/${filePath}`)}
          lang="tsx"
          copyLabel="usage snippet"
        />
      </div>
    </section>
  );
}

function CliInstall({ name, config, filePath }: { name: string; config: AnimatedIconConfig; filePath: string }) {
  const pm = usePackageManager();
  const siteUrl = useSiteUrl();
  const command = useMemo(() => installCommands({ name, config, siteUrl }), [name, config, siteUrl])[pm];
  const adds = (
    <>
      It adds <code className="code-inline">{filePath}.tsx</code> with your settings and installs{" "}
      <code className="code-inline">motion</code>.
    </>
  );

  // A namespace name can't carry a config: tuned settings install from their URL.
  if (!installsByName(config)) {
    return (
      <>
        <p className="max-w-prose leading-7 text-ink-2">
          Run this in a project set up for shadcn (one with a <code className="code-inline">components.json</code>).
          Tuned settings install from their own URL, so no registry setup is needed. {adds}
        </p>
        <CodeFrame
          className="mt-5"
          bar={<PackageManagerSwitch />}
          code={command}
          lang="shell"
          label="Install command"
          copyLabel="install command"
        />
      </>
    );
  }

  return (
    <ol className="flex flex-col">
      <Step number={1} title="Add the Quiver registry (once per project)">
        <p className="max-w-prose leading-7 text-ink-2">
          Run this in a project set up for shadcn (one with a <code className="code-inline">components.json</code>).
          It registers the <code className="code-inline">{REGISTRY_NAMESPACE}</code> namespace.
        </p>
        <CodeFrame
          className="mt-4"
          bar={<PackageManagerSwitch />}
          code={namespaceCommands(siteUrl)[pm]}
          lang="shell"
          label="Registry setup command"
          copyLabel="registry setup command"
        />
        <p className="mt-4 max-w-prose leading-7 text-ink-2">
          Or add it to <code className="code-inline">components.json</code> by hand:
        </p>
        <CodeFrame
          className="mt-4"
          bar={<FileTab>components.json</FileTab>}
          code={componentsJsonRegistries(siteUrl)}
          lang="tsx"
          label="components.json registries entry"
          copyLabel="registries entry"
        />
      </Step>
      <Step number={2} title="Add the icon" last>
        <p className="max-w-prose leading-7 text-ink-2">{adds}</p>
        <CodeFrame
          className="mt-4"
          bar={<PackageManagerSwitch />}
          code={command}
          lang="shell"
          label="Install command"
          copyLabel="install command"
        />
      </Step>
    </ol>
  );
}

function ManualInstall({
  name,
  nodes,
  config,
  filePath,
}: {
  name: string;
  nodes: IconNode;
  config: AnimatedIconConfig;
  filePath: string;
}) {
  const pm = usePackageManager();
  const [language, setLanguage] = useState<CodeLanguage>(() => savedLanguage);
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
  const fileName = `${name}.${language}x`;

  return (
    <ol className="flex flex-col">
      <Step number={1} title="Install the dependency">
        <CodeFrame
          bar={<PackageManagerSwitch />}
          code={dependencyInstallCommands("motion")[pm]}
          lang="shell"
          copyLabel="dependency install command"
        />
      </Step>
      <Step number={2} title="Add the component" last>
        <p className="max-w-prose leading-7 text-ink-2">
          Create <code className="code-inline">{`${filePath}.${language}x`}</code> and paste this in. It carries the
          settings you tuned above, and the icon&apos;s shapes, so nothing else is needed.
        </p>
        <CodeFrame
          className="mt-4"
          bar={
            <>
              <FileTab>{fileName}</FileTab>
              <div role="group" aria-label="Language" className="segmented shrink-0 border-0 bg-transparent [&>button]:px-2.5">
                {LANGUAGES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={language === option.value}
                    onClick={() => {
                      savedLanguage = option.value;
                      setLanguage(option.value);
                    }}
                  >
                    <span aria-hidden>{option.label}</span>
                    <span className="sr-only">{option.value === "ts" ? "TypeScript" : "JavaScript"}</span>
                  </button>
                ))}
              </div>
            </>
          }
          code={code}
          placeholder={generated?.code ?? "Generating…"}
          lang={language === "ts" ? "tsx" : "jsx"}
          copyLabel={fileName}
          foldable
        />
      </Step>
    </ol>
  );
}

function Step({
  number,
  title,
  last = false,
  children,
}: {
  number: number;
  title: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="relative grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-4 pb-10 last:pb-0">
      {!last && <span aria-hidden className="absolute top-9 bottom-1 left-[0.8125rem] w-px bg-line-strong" />}
      <span
        aria-hidden
        className="flex size-7 items-center justify-center rounded-full border border-line-strong bg-surface-2 font-mono text-label text-ink"
      >
        {number}
      </span>
      <div className="min-w-0">
        <h3 className="flex min-h-7 items-center text-h3">
          <span className="sr-only">Step {number}: </span>
          {title}
        </h3>
        <div className="mt-3">{children}</div>
      </div>
    </li>
  );
}

function PackageManagerSwitch() {
  const pm = usePackageManager();
  return (
    <div role="group" aria-label="Package manager" className="segmented shrink-0 border-0 bg-transparent [&>button]:px-2.5">
      {PACKAGE_MANAGERS.map((option) => (
        <button key={option} type="button" aria-pressed={pm === option} onClick={() => setPackageManager(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}

function FileTab({ children }: { children: string }) {
  return (
    <span className="mr-1 inline-flex shrink-0 items-center gap-2 font-mono text-ink">
      <FileCode2 aria-hidden className="size-3.5 text-muted" />
      {children}
    </span>
  );
}

/**
 * A .code-block: a bar (tabs, switches) with a copy control, and the code,
 * syntax-highlighted. A long file folds behind "Show all" (`foldable`). With
 * no `code` yet it shows `placeholder`, marked busy, and can't be copied.
 */
function CodeFrame({
  bar,
  code,
  placeholder = "",
  lang,
  label,
  copyLabel,
  foldable = false,
  className = "",
}: {
  bar: ReactNode;
  code: string | undefined;
  placeholder?: string;
  lang: CodeLang;
  /** Accessible name for the code itself. */
  label?: string;
  copyLabel: string;
  foldable?: boolean;
  className?: string;
}) {
  const shown = code ?? placeholder;
  const html = useMemo(() => highlight(shown, lang), [shown, lang]);
  const lines = shown.replace(/\n$/, "").split("\n").length;
  const folds = foldable && lines > FOLDED_LINES + 4;
  const [open, setOpen] = useState(false);
  const folded = folds && !open;
  const frame = useRef<HTMLDivElement>(null);
  const preId = useId();

  function toggle() {
    setOpen(!open);
    // Folding up from far down the file: bring its top back into view.
    if (open && frame.current && frame.current.getBoundingClientRect().top < 0) {
      frame.current.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div ref={frame} className={`code-block ${className}`}>
      <div className="code-block__bar">
        <div className="-mx-1 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-1">{bar}</div>
        <CopyButton text={code} label={copyLabel} />
      </div>
      <div className="relative">
        <pre
          id={preId}
          aria-label={label}
          aria-busy={foldable ? code === undefined : undefined}
          tabIndex={0}
          className={folded ? "overflow-y-hidden" : undefined}
          style={folded ? { maxHeight: `${FOLDED_LINES * 1.7 + 2}em` } : undefined}
        >
          <code dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
        {folds && (
          <div
            className={
              folded
                ? "pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-surface from-30% to-transparent pt-24 pb-5"
                : "flex justify-center border-t border-line py-3"
            }
          >
            <button
              type="button"
              aria-expanded={open}
              aria-controls={preId}
              onClick={toggle}
              className="btn btn-secondary pointer-events-auto shadow-card"
            >
              {open ? "Fold the file" : `Show all ${lines} lines`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
