import type { ComponentProps, ReactNode, Ref } from "react";
import { CopyButton } from "@/components/site/copy-button";

/**
 * The site's code frame (`.code-block`): a bar with the frame's label (or tabs,
 * switches) and a copy control, then the code in a focusable, scrollable `pre`.
 * Pass the code as `children`, or as already highlighted `html`. With no
 * `copy` text yet (code still generating) the copy control is disabled.
 * `after` sits under the `pre` (e.g. a fold control).
 */
export function CodeBlock({
  ref,
  bar,
  copy,
  copyLabel,
  label,
  html,
  children,
  pre,
  after,
  className = "",
  ...rest
}: {
  ref?: Ref<HTMLDivElement>;
  /** The bar's content: a label (a string, shown in mono) or controls. */
  bar: ReactNode;
  /** What the copy control copies. */
  copy: string | undefined;
  /** Names what is copied ("install command"). */
  copyLabel: string;
  /** The code's accessible name. */
  label?: string;
  html?: string;
  children?: ReactNode;
  /** Extra props for the `pre` (id, busy state, fold styles). */
  pre?: Omit<ComponentProps<"pre">, "children" | "tabIndex" | "aria-label">;
  after?: ReactNode;
  className?: string;
} & Omit<ComponentProps<"div">, "children" | "className" | "ref">) {
  const code = html === undefined ? <code>{children}</code> : <code dangerouslySetInnerHTML={{ __html: html }} />;
  const preElement = (
    <pre {...pre} tabIndex={0} aria-label={label}>
      {code}
    </pre>
  );
  return (
    <div ref={ref} className={`code-block ${className}`} {...rest}>
      <div className="code-block__bar">
        {typeof bar === "string" ? <span className="font-mono">{bar}</span> : bar}
        <CopyButton text={copy} label={copyLabel} />
      </div>
      {after === undefined ? (
        preElement
      ) : (
        <div className="relative">
          {preElement}
          {after}
        </div>
      )}
    </div>
  );
}
