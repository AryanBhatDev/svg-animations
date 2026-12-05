import { Fragment, type ReactNode } from "react";
import { CodeBlock as Frame } from "@/components/site/code-block";
import { type CodeLang, highlight } from "@/lib/code";

/**
 * The docs' reading primitives, shared by the server page and the client
 * RegistryInstall: body paragraphs at a reading measure, inline code, notes,
 * and highlighted code frames. Styles live in app/docs/docs.css.
 */

export function P({ children }: { children: ReactNode }) {
  return <p className="docs-p">{children}</p>;
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="docs-code">{children}</code>;
}

/** An aside the reader should not miss: a full hairline frame, a label, one or two sentences. */
export function Note({ label = "Note", children }: { label?: string; children: ReactNode }) {
  return (
    <aside className="docs-note" aria-label={label}>
      <p>
        <span className="docs-note__label">{label}</span>
        {children}
      </p>
    </aside>
  );
}

/** The language a frame's label implies: a terminal is shell, everything else reads as TSX. */
function langFor(label: string): CodeLang {
  return label === "Terminal" ? "shell" : "tsx";
}

/** A highlighted code frame, labelled like a file tab, with Copy. `aria` names the code for screen readers. */
export function CodeBlock({ label, aria = label, children }: { label: string; aria?: string; children: string }) {
  const lang = langFor(label);
  return (
    <Frame
      className={`docs-frame${lang === "shell" ? " docs-frame--shell" : ""}`}
      bar={label}
      copy={children}
      copyLabel={aria === label ? label : aria.toLowerCase()}
      label={aria}
      html={highlight(children, lang)}
    />
  );
}

/** "01", "02"…: the docs' section numbers, shared by the headings, the rail and the phone list. */
export function sectionNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

/**
 * A reference table set in hairlines: a name column (mono, with an optional
 * type under it) and a description. A `dl` laid out as a grid, its `dt`/`dd`
 * pairs the rows (no wrapper per row: the icon list alone has 300+), with a
 * visual header row.
 */
export function RefTable({
  head,
  rows,
}: {
  head: [string, string];
  rows: { name: ReactNode; type?: string; detail: ReactNode; key: string }[];
}) {
  return (
    <div className="docs-table">
      <div className="docs-table__head" aria-hidden="true">
        <span>{head[0]}</span>
        <span>{head[1]}</span>
      </div>
      <dl className="docs-table__body">
        {rows.map((row) => (
          <Fragment key={row.key}>
            <dt>
              {row.name}
              {row.type && <span className="docs-table__type">{row.type}</span>}
            </dt>
            <dd>{row.detail}</dd>
          </Fragment>
        ))}
      </dl>
    </div>
  );
}
