"use client";
import { useEffect, useRef, useState } from "react";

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

/** "On this page": the sticky rail beside the article, from `lg`. */
export function DocsNav({ sections }: { sections: readonly Section[] }) {
  const current = useCurrentSection(sections);

  return (
    <nav aria-labelledby="docs-nav-heading" className="docs-rail">
      <p id="docs-nav-heading" className="docs-rail__title">
        On this page
      </p>
      <ul>
        {sections.map(({ id, label }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={current === id ? "true" : undefined}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * "On this page" under `lg`: a row of chips that sticks under the header and
 * keeps the current section's chip in view.
 */
export function DocsChips({ sections }: { sections: readonly Section[] }) {
  const current = useCurrentSection(sections);
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scroller = row.current;
    const chip = scroller?.querySelector<HTMLElement>(`[href="#${current}"]`);
    if (!scroller || !chip) return;
    // Scroll the row only (never the page): centre the chip where it can be.
    const left = chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
  }, [current]);

  return (
    <nav aria-label="On this page" className="docs-chips lg:hidden">
      <div ref={row} className="docs-chips__row scrollbar-none">
        <ul>
          {sections.map(({ id, label }) => (
            <li key={id}>
              <a href={`#${id}`} className="chip" aria-current={current === id ? "true" : undefined}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
