import { Fragment, type ReactNode } from "react";

/**
 * A shell command (or several, one per line) set so it wraps only at the
 * spaces between its tokens: each token is a no-wrap span, so `@quiver-svg/bell`
 * never splits at its hyphen. A URL token is the one exception: it may also
 * break after its `=` and after each slash of its path (`<wbr>`, which adds no
 * text), so the registry URL fits a phone's frame instead of being cut.
 */
export function CommandText({ children }: { children: string }) {
  return children.split(/(\s+)/).map((part, i) =>
    /^\s*$/.test(part) ? (
      <Fragment key={i}>{part}</Fragment>
    ) : (
      <span key={i} className="whitespace-nowrap">
        {part.includes("://") ? urlPieces(part) : part}
      </span>
    ),
  );
}

/** Splits a URL token after `=` and after each slash that follows its host. */
function urlPieces(token: string): ReactNode[] {
  const scheme = token.indexOf("://") + 3;
  const pieces: string[] = [];
  let start = 0;
  for (let i = 0; i < token.length - 1; i++) {
    const breakAfter = (token[i] === "=" && i < scheme) || (token[i] === "/" && i >= scheme);
    if (breakAfter) {
      pieces.push(token.slice(start, i + 1));
      start = i + 1;
    }
  }
  pieces.push(token.slice(start));
  return pieces.flatMap((piece, i) => (i === 0 ? [piece] : [<wbr key={i} />, piece]));
}
