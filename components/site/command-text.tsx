import { Fragment } from "react";

/**
 * A shell command (or several, one per line) set so it wraps only at the
 * spaces between its tokens: each token is a no-wrap span, so `@quiver-svg/bell`
 * never splits at its hyphen. A token wider than its frame scrolls with the
 * frame (`pre` has overflow-x: auto) instead of breaking.
 */
export function CommandText({ children }: { children: string }) {
  return children.split(/(\s+)/).map((part, i) =>
    /^\s*$/.test(part) ? (
      <Fragment key={i}>{part}</Fragment>
    ) : (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ),
  );
}
