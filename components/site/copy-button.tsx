"use client";
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * A quiet copy control for code frames (.code-block__bar). `label` names what
 * is copied; with no `text` yet (code still generating) it is disabled.
 */
export function CopyButton({ text, label }: { text: string | undefined; label: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    if (text === undefined) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      type="button"
      onClick={copy}
      disabled={text === undefined}
      className="btn btn-quiet gap-1.5 rounded-none px-4 text-label"
    >
      {copied ? (
        <Check aria-hidden className="size-3.5 text-accent" />
      ) : (
        <Copy aria-hidden className="size-3.5" />
      )}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      <span className="sr-only"> {label}</span>
    </button>
  );
}
