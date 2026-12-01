"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatedIcon } from "@/lib/engine";
import { SITE_ICONS } from "@/lib/site-icons";
import { InterfaceIcon } from "./interface-icon";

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
      className="btn btn-quiet gap-1.5 rounded-none px-4 text-label max-[380px]:w-11 max-[380px]:px-0"
    >
      {copied ? (
        // The library's check, written through the Engine as it appears (still under reduced motion).
        <AnimatedIcon {...SITE_ICONS.check} trigger="mount" size={14} aria-hidden="true" className="text-accent" />
      ) : (
        <InterfaceIcon name="copy" size={14} />
      )}
      <span aria-live="polite" className="max-[380px]:sr-only">{copied ? "Copied" : "Copy"}</span>
      <span className="sr-only"> {label}</span>
    </button>
  );
}
