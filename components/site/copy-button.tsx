"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatedIcon } from "@/lib/engine";
import { SITE_ICONS } from "@/lib/site-icons";
import { InterfaceIcon } from "./interface-icon";

/**
 * A quiet copy control for code frames (.code-block__bar). `label` names what
 * is copied; with no `text` yet (code still generating) it is disabled.
 * When the clipboard refuses (permission denied, an insecure context), it
 * says "Copy failed" for the same beat instead of failing silently.
 */
export function CopyButton({ text, label }: { text: string | undefined; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copied = state === "copied";
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    if (text === undefined) return;
    let next: typeof state = "copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      next = "failed";
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1600);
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
      {/* The button ends its bar, so its width is held at the "Copied" label's:
          the swap and the swap back 1.6 s later never slide it. (The rare
          "Copy failed" may widen it; that is the error showing.) */}
      <span className="inline-grid max-[380px]:sr-only">
        <span aria-live="polite" className="[grid-area:1/1]">{copied ? "Copied" : state === "failed" ? "Copy failed" : "Copy"}</span>
        <span aria-hidden="true" className="invisible [grid-area:1/1]">Copied</span>
      </span>
      <span className="sr-only"> {label}</span>
    </button>
  );
}
