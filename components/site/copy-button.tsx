"use client";
import { Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatedIcon } from "@/lib/engine";
import { CHECK_ICON_CONFIG, SITE_ICON_NODES } from "@/lib/site-icons";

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
        // The check draws on as it appears, through the Engine (it just appears under reduced motion).
        <AnimatedIcon
          nodes={SITE_ICON_NODES.check}
          defaults={CHECK_ICON_CONFIG}
          size={14}
          aria-hidden="true"
          className="text-accent"
        />
      ) : (
        <Copy aria-hidden className="size-3.5" />
      )}
      <span aria-live="polite" className="max-[380px]:sr-only">{copied ? "Copied" : "Copy"}</span>
      <span className="sr-only"> {label}</span>
    </button>
  );
}
