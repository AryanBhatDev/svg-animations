"use client";
import { useEffect, useRef, useState } from "react";
import { InterfaceIcon } from "@/components/site/interface-icon";
import { sectionNumber } from "./prose";

type Section = { id: string; label: string };

/**
 * The section being read. A section counts as current once its top has
 * passed the upper third of the viewport; at the very bottom of the page the
 * last section is current.
 */
function useCurrentSection(sections: readonly Section[]) {
  const [current, setCurrent] = useState<string>(sections[0]?.id ?? "");

  useEffect(() => {
    const elements = sections
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    let frame = 0;
    function measure() {
      frame = 0;
      const line = window.innerHeight / 3;
      let active = elements[0]?.id ?? "";
      for (const element of elements) {
        if (element.getBoundingClientRect().top <= line) active = element.id;
      }
      // At the very bottom, the last section is the one being read.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        active = elements.at(-1)?.id ?? active;
      }
      setCurrent(active);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  return current;
}

/** The numbered section links, marked current by weight and an ember tick. */
function SectionLinks({
  sections,
  current,
  onChoose,
}: {
  sections: readonly Section[];
  current: string;
  onChoose?: () => void;
}) {
  return (
    <ol className="docs-toc">
      {sections.map(({ id, label }, index) => (
        <li key={id}>
          <a href={`#${id}`} aria-current={current === id ? "true" : undefined} onClick={onChoose}>
            <span className="docs-toc__num" aria-hidden="true">
              {sectionNumber(index)}
            </span>
            {label}
          </a>
        </li>
      ))}
    </ol>
  );
}

/** "On this page": the sticky rail beside the article, from `lg`. */
export function DocsNav({ sections }: { sections: readonly Section[] }) {
  const current = useCurrentSection(sections);

  return (
    <nav aria-labelledby="docs-nav-heading" className="docs-rail">
      <p id="docs-nav-heading" className="docs-rail__title">
        On this page
      </p>
      <SectionLinks sections={sections} current={current} />
    </nav>
  );
}

/**
 * "On this page" under `lg`: a bar that sticks under the header, naming the
 * section being read. It opens the sections in a full-screen dialog;
 * choosing one closes it and goes there.
 */
export function DocsMobileNav({ sections }: { sections: readonly Section[] }) {
  const current = useCurrentSection(sections);
  const dialog = useRef<HTMLDialogElement>(null);
  const index = Math.max(0, sections.findIndex(({ id }) => id === current));

  // Next keeps a page you leave mounted but hidden; a modal dialog left open
  // there would make the next page inert.
  useEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  return (
    <nav aria-label="On this page" className="docs-mnav lg:hidden">
      <button
        type="button"
        aria-haspopup="dialog"
        className="docs-mnav__bar"
        onClick={() => dialog.current?.showModal()}
      >
        <span className="docs-mnav__label">On this page</span>
        <span className="docs-mnav__current">
          <span className="docs-toc__num" aria-hidden="true">
            {sectionNumber(index)}
          </span>
          <span className="truncate">{sections[index]?.label}</span>
        </span>
        <InterfaceIcon name="chevron-down" className="docs-mnav__chevron size-4" />
      </button>
      <dialog ref={dialog} aria-labelledby="docs-mnav-title" className="docs-sheet sheet">
        <div className="docs-sheet__head">
          <h2 id="docs-mnav-title" className="docs-sheet__title">
            On this page
          </h2>
          <button type="button" onClick={() => dialog.current?.close()} className="btn btn-quiet px-3">
            Close
          </button>
        </div>
        <SectionLinks sections={sections} current={current} onChoose={() => dialog.current?.close()} />
      </dialog>
    </nav>
  );
}
