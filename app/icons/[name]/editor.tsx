"use client";
import { useMemo, useState } from "react";
import { defaultConfig } from "@/lib/config";
import { AnimatedIcon, generateComponent, type IconNode } from "@/lib/engine";

// Tracer-bullet editor: the playground plus the generated code. The DialKit
// panel, icon list and URL state arrive in later tickets.
export function Editor({ name, nodes }: { name: string; nodes: IconNode }) {
  const config = defaultConfig;
  const code = useMemo(() => generateComponent({ name, nodes, config }), [name, nodes, config]);

  return (
    <div className="flex flex-1 flex-col">
      <section
        aria-label="Playground"
        className="flex h-[80vh] items-center justify-center border-b border-line"
      >
        <AnimatedIcon nodes={nodes} defaults={config} size={192} aria-label={name} role="img" />
      </section>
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
