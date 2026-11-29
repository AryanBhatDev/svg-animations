"use client";
import { useEffect, useState } from "react";

/**
 * "On this page": marks the section being read. A section counts as current
 * once its top has passed the upper third of the viewport.
 */
export function DocsNav({ sections }: { sections: readonly { id: string; label: string }[] }) {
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

  return (
    <nav aria-labelledby="docs-nav-heading" className="sticky top-[calc(var(--header-h)+3rem)]">
      <p id="docs-nav-heading" className="mb-3 text-label font-medium text-muted">
        On this page
      </p>
      <ul className="flex flex-col border-l border-line">
        {sections.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={current === id ? "true" : undefined}
              className="-ml-px flex h-9 items-center border-l-2 border-transparent pl-4 text-sm text-muted transition-colors hover:text-ink aria-[current=true]:border-accent aria-[current=true]:font-medium aria-[current=true]:text-ink"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
