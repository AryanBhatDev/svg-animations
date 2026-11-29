"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Search, X } from "lucide-react";
import type { IconCategory, IconEntry } from "@/lib/catalog";
import { defaultConfig } from "@/lib/config";
import { AnimatedIcon, type AnimatedIconConfigOverride, type AnimatedIconHandle } from "@/lib/engine";
import { createIconSearch } from "@/lib/icon-search";
import { editorHref } from "@/lib/url-state";
import { useVirtualGrid } from "@/lib/virtual/use-virtual-grid";

// Tiles start the preview themselves (on pointer enter and on focus), so the
// icon's own trigger is switched off.
const previewOverride: AnimatedIconConfigOverride = { trigger: "manual" };

const TILE_HEIGHT = 104;
const TILE_MIN_WIDTH = 96;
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
    <div className="mx-auto w-full max-w-7xl px-4 pt-10 pb-16 sm:px-6">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Every Lucide icon, ready to animate
        </h1>
        <p className="mt-3 text-muted text-pretty">
          {numberFormat.format(icons.length)} icons. Hover or focus one to preview the default
          draw-on, then open it to tune the motion and copy the component.
        </p>
      </header>

      <section aria-labelledby="featured-heading" className="mt-10">
        <h2 id="featured-heading" className="text-sm font-medium text-muted">
          Featured
        </h2>
        {/* One row: it scrolls sideways on narrow screens, 6 or 12 across on wider ones. */}
        <ul
          className="-mx-4 mt-3 flex snap-x gap-2 overflow-x-auto scroll-px-4 px-4 pt-1 pb-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0 xl:grid-cols-12"
          aria-label="Featured icons"
        >
          {featured.map((icon) => (
            <li key={icon.name} className="w-24 shrink-0 snap-start md:w-auto">
              <IconTile icon={icon} size={32} reduceMotion={reduceMotion} featured />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="all-heading" className="mt-12">
        <h2 id="all-heading" className="sr-only">
          All icons
        </h2>
        <div className="sticky top-(--header-h) z-10 -mx-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-bg px-4 py-3 sm:-mx-6 sm:flex-nowrap sm:px-6">
          <SearchField value={query} onChange={changeQuery} />
          <label className="sr-only" htmlFor="category-select">
            Category
          </label>
          <select
            id="category-select"
            value={category}
            onChange={(event) => changeCategory(event.target.value)}
            className="h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 text-sm sm:flex-none lg:hidden"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({counts.get(c.id) ?? 0})
              </option>
            ))}
          </select>
          <p aria-live="polite" className="shrink-0 text-sm text-muted tabular-nums sm:ml-auto">
            {summary}
          </p>
        </div>

        <div className="mt-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
          <nav
            aria-label="Categories"
            className="sticky top-[calc(var(--header-h)+5rem)] hidden max-h-[calc(100dvh-var(--header-h)-6.5rem)] self-start overflow-y-auto pr-2 lg:block"
          >
            <ul className="flex flex-col gap-px">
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
              <div className="flex flex-col items-start gap-4 rounded-lg border border-line px-6 py-10">
                <p className="text-ink">{summary}.</p>
                <button
                  type="button"
                  onClick={() => {
                    changeQuery("");
                    changeCategory("");
                  }}
                  className="h-11 rounded-md border border-line-strong bg-surface px-4 text-sm transition-colors hover:bg-surface-2 active:scale-[0.98]"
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

function describeResults(count: number, query: string, categoryTitle?: string) {
  const icons = `${numberFormat.format(count)} ${count === 1 ? "icon" : "icons"}`;
  const where = categoryTitle ? ` in ${categoryTitle}` : "";
  if (!query) return `${icons}${where}`;
  if (count === 0) return `No icons match “${query}”${where}`;
  return `${icons} match “${query}”${where}`;
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative basis-full sm:max-w-sm sm:flex-1 sm:basis-auto">
      <label htmlFor="icon-search" className="sr-only">
        Search icons
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
      />
      <input
        id="icon-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by name, tag or alias"
        autoComplete="off"
        spellCheck={false}
        className="h-11 w-full rounded-md border border-line-strong bg-surface pr-11 pl-9 text-sm placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-md text-muted hover:text-ink"
        >
          <X aria-hidden className="size-4" />
        </button>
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
        className="flex h-9 w-full items-center justify-between gap-3 rounded-md px-3 text-left text-sm text-muted transition-colors hover:bg-surface hover:text-ink aria-pressed:bg-surface-2 aria-pressed:text-ink"
      >
        <span className="truncate">{title}</span>
        <span className="text-xs tabular-nums">{count}</span>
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
      className={`group flex flex-col items-center justify-center gap-3 rounded-lg border border-line bg-surface px-2 text-ink transition-[background-color,border-color,translate,scale] duration-150 ease-out hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface-2 focus-visible:border-line-strong focus-visible:bg-surface-2 active:translate-y-0 active:scale-[0.97] motion-reduce:transition-colors motion-reduce:hover:translate-y-0 ${featured ? "h-28" : "h-full"}`}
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
      <span className="w-full truncate text-center text-xs text-muted group-hover:text-ink group-focus-visible:text-ink">
        {icon.name}
      </span>
    </Link>
  );
}
