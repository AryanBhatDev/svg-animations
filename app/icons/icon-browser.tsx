"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ChevronDown, Search, SearchX, X } from "lucide-react";
import type { IconCategory, IconEntry } from "@/lib/catalog";
import { defaultConfig } from "@/lib/config";
import { AnimatedIcon, type AnimatedIconConfigOverride, type AnimatedIconHandle } from "@/lib/engine";
import { createIconSearch } from "@/lib/icon-search";
import { editorHref } from "@/lib/url-state";
import { useVirtualGrid } from "@/lib/virtual/use-virtual-grid";

// Tiles start the preview themselves (on pointer enter and on focus), so the
// icon's own trigger is switched off.
const previewOverride: AnimatedIconConfigOverride = { trigger: "manual" };

const TILE_HEIGHT = 112;
const TILE_MIN_WIDTH = 100;
const TILE_GAP = 8;
/** Tiles rendered before the grid has measured itself (server render, first paint). */
const FALLBACK_COUNT = 60;

const numberFormat = new Intl.NumberFormat("en");

type IconBrowserProps = {
  icons: readonly IconEntry[];
  categories: readonly IconCategory[];
  featured: readonly IconEntry[];
};

export function IconBrowser({ icons, categories, featured }: IconBrowserProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const deferredQuery = useDeferredValue(query);
  const reduceMotion = useReducedMotion() ?? false;
  const resultsRef = useRef<HTMLDivElement>(null);

  const search = useMemo(() => createIconSearch(icons), [icons]);
  const results = useMemo(
    () => search({ query: deferredQuery, category }),
    [search, deferredQuery, category],
  );
  const counts = useMemo(() => {
    const byCategory = new Map<string, number>();
    for (const icon of icons) {
      for (const id of icon.categories) byCategory.set(id, (byCategory.get(id) ?? 0) + 1);
    }
    return byCategory;
  }, [icons]);
  const categoryTitle = categories.find((c) => c.id === category)?.title;

  // A new filter shows its first results: if the grid was scrolled past, go
  // back to its top, just under the sticky toolbar. The page's
  // scroll-padding-top clears the site header, the results' own
  // scroll-margin-top the toolbar; scrollIntoView honours both.
  function showResultsTop() {
    const results = resultsRef.current;
    if (!results) return;
    const underToolbar =
      (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) +
      (parseFloat(getComputedStyle(results).scrollMarginTop) || 0);
    if (results.getBoundingClientRect().top < underToolbar) {
      results.scrollIntoView({ block: "start" });
    }
  }
  function changeQuery(value: string) {
    setQuery(value);
    showResultsTop();
  }
  function changeCategory(id: string) {
    setCategory(id);
    showResultsTop();
  }

  const summary = describeResults(results.length, deferredQuery.trim(), categoryTitle);

  return (
    <div className="page-wrap pt-12 pb-20 sm:pt-16">
      <header className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-h1 text-balance">Every Lucide icon, ready to animate</h1>
          <p className="mt-4 text-lead text-pretty text-ink-2">
            Hover or focus an icon to preview the default draw-on, then open it to tune the motion
            and copy the component.
          </p>
        </div>
        <dl className="flex gap-10 lg:pb-1">
          <Stat label="Icons" value={numberFormat.format(icons.length)} />
          <Stat label="Categories" value={numberFormat.format(categories.length)} />
        </dl>
      </header>

      <section aria-labelledby="featured-heading" className="card mt-10 overflow-hidden sm:mt-12">
        <div className="flex h-12 items-center justify-between gap-4 border-b border-line px-4 sm:px-5">
          <h2 id="featured-heading" className="text-h3">
            Featured
          </h2>
          <p className="hidden truncate text-label text-muted sm:block">Multi-part icons that draw on well</p>
        </div>
        {/* One row: it scrolls sideways on narrow screens, 6 or 12 across on wider ones. */}
        <ul
          className="grid snap-x auto-cols-[6.75rem] grid-flow-col gap-px overflow-x-auto bg-line [scrollbar-width:none] md:auto-cols-auto md:grid-flow-row md:grid-cols-6 md:overflow-visible xl:grid-cols-12"
          aria-label="Featured icons"
        >
          {featured.map((icon) => (
            <li key={icon.name} className="snap-start bg-surface">
              <IconTile icon={icon} size={32} reduceMotion={reduceMotion} featured />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="all-heading" className="mt-12 sm:mt-16">
        <h2 id="all-heading" className="sr-only">
          All icons
        </h2>
        <div className="sticky top-(--header-h) z-10 -mx-(--gut) flex flex-wrap items-center gap-x-3 gap-y-2 bg-bg px-(--gut) py-3 after:absolute after:inset-x-(--gut) after:bottom-0 after:h-px after:bg-line sm:flex-nowrap">
          <SearchField value={query} onChange={changeQuery} />
          <div className="relative min-w-0 flex-1 sm:w-60 sm:flex-none lg:hidden">
            <label className="sr-only" htmlFor="category-select">
              Category
            </label>
            <select
              id="category-select"
              value={category}
              onChange={(event) => changeCategory(event.target.value)}
              className="field text-sm"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({counts.get(c.id) ?? 0})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden
              className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted"
            />
          </div>
          {categoryTitle && (
            <button
              type="button"
              onClick={() => changeCategory("")}
              className="chip hidden lg:inline-flex"
              data-selected
            >
              {categoryTitle}
              <X aria-hidden className="-mr-1 size-3.5" />
              <span className="sr-only">, show all categories</span>
            </button>
          )}
          <p aria-live="polite" className="shrink-0 text-sm text-muted tabular-nums sm:ml-auto">
            {summary}
          </p>
        </div>

        <div className="mt-6 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
          <nav
            aria-labelledby="categories-heading"
            className="sticky top-[calc(var(--header-h)+5rem)] hidden max-h-[calc(100dvh-var(--header-h)-6.5rem)] self-start overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin] lg:block"
          >
            <h3 id="categories-heading" className="mb-2 px-3 text-label font-medium text-muted">
              Categories
            </h3>
            <ul className="flex flex-col gap-0.5">
              <CategoryButton
                title="All icons"
                count={icons.length}
                selected={category === ""}
                onSelect={() => changeCategory("")}
              />
              {categories.map((c) => (
                <CategoryButton
                  key={c.id}
                  title={c.title}
                  count={counts.get(c.id) ?? 0}
                  selected={category === c.id}
                  onSelect={() => changeCategory(c.id)}
                />
              ))}
            </ul>
          </nav>

          <div ref={resultsRef} className="scroll-mt-32 sm:scroll-mt-20">
            {results.length > 0 ? (
              <IconGrid icons={results} reduceMotion={reduceMotion} />
            ) : (
              <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-muted">
                  <SearchX aria-hidden className="size-5" />
                </span>
                <p className="max-w-sm text-pretty text-ink-2">
                  {summary}. Try a shorter word or another category.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    changeQuery("");
                    changeCategory("");
                  }}
                  className="btn btn-secondary"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse gap-0.5">
      <dt className="text-label text-muted">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>
    </div>
  );
}

function describeResults(count: number, query: string, categoryTitle?: string) {
  const icons = `${numberFormat.format(count)} ${count === 1 ? "icon" : "icons"}`;
  const where = categoryTitle ? ` in ${categoryTitle}` : "";
  if (!query) return `${icons}${where}`;
  if (count === 0) return `No icons match “${query}”${where}`;
  return `${icons} match “${query}”${where}`;
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);

  // "/" jumps to the search from anywhere on the page, unless typing elsewhere.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      input.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="relative basis-full sm:max-w-md sm:flex-1 sm:basis-auto">
      <label htmlFor="icon-search" className="sr-only">
        Search icons
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
      />
      <input
        ref={input}
        id="icon-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by name, tag or alias"
        autoComplete="off"
        spellCheck={false}
        aria-keyshortcuts="/"
        className="field pr-11 pl-10"
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-md text-muted transition-colors hover:text-ink"
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : (
        <kbd
          aria-hidden
          className="kbd pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 sm:inline-flex [@media(pointer:coarse)]:hidden"
        >
          /
        </kbd>
      )}
    </div>
  );
}

function CategoryButton({
  title,
  count,
  selected,
  onSelect,
}: {
  title: string;
  count: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className="group/cat flex h-9 w-full items-center justify-between gap-3 rounded-md px-3 text-left text-sm text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink aria-pressed:bg-accent-soft aria-pressed:font-medium aria-pressed:text-ink"
      >
        <span className="truncate">{title}</span>
        <span className="text-label font-normal text-muted tabular-nums group-aria-pressed/cat:text-ink-2">{count}</span>
      </button>
    </li>
  );
}

function IconGrid({ icons, reduceMotion }: { icons: readonly IconEntry[]; reduceMotion: boolean }) {
  const { containerRef, columns, start, end, offset, totalHeight } = useVirtualGrid({
    count: icons.length,
    rowHeight: TILE_HEIGHT,
    minItemWidth: TILE_MIN_WIDTH,
    gap: TILE_GAP,
  });
  const measured = columns > 0;
  const visible = measured ? icons.slice(start, end) : icons.slice(0, FALLBACK_COUNT);

  return (
    <div ref={containerRef} style={measured ? { height: totalHeight } : undefined}>
      <ul
        aria-label="Icons"
        className="grid"
        style={{
          gap: TILE_GAP,
          gridAutoRows: TILE_HEIGHT,
          gridTemplateColumns: measured
            ? `repeat(${columns}, minmax(0, 1fr))`
            : `repeat(auto-fill, minmax(${TILE_MIN_WIDTH}px, 1fr))`,
          transform: measured ? `translateY(${offset}px)` : undefined,
        }}
      >
        {visible.map((icon) => (
          <li key={icon.name}>
            <IconTile icon={icon} size={28} reduceMotion={reduceMotion} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function IconTile({
  icon,
  size,
  reduceMotion,
  featured = false,
}: {
  icon: IconEntry;
  size: number;
  reduceMotion: boolean;
  featured?: boolean;
}) {
  const ref = useRef<AnimatedIconHandle>(null);
  const router = useRouter();
  const href = editorHref(icon.name);

  // Prefetching every tile in view would fetch hundreds of pages; fetch the
  // one the visitor is about to open instead.
  function preview() {
    router.prefetch(href);
    if (!reduceMotion) ref.current?.start();
  }

  return (
    <Link
      href={href}
      prefetch={false}
      onPointerEnter={preview}
      onFocus={preview}
      className={
        featured
          ? "group flex h-32 flex-col items-center justify-center gap-3.5 px-2 text-ink transition-colors duration-150 hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:-outline-offset-2"
          : "card card-link group flex h-full flex-col items-center justify-center gap-3 px-2 text-ink"
      }
    >
      <AnimatedIcon
        ref={ref}
        nodes={icon.nodes}
        defaults={defaultConfig}
        config={previewOverride}
        size={size}
        aria-hidden
        focusable="false"
      />
      <span className="w-full truncate text-center text-label text-muted transition-colors group-hover:text-ink group-focus-visible:text-ink">
        {icon.name}
      </span>
    </Link>
  );
}
