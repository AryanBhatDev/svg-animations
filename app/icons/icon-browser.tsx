"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createElement, type ReactNode, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";
import { InterfaceIcon } from "@/components/site/interface-icon";
import type { Category } from "@/lib/catalog";
import { BASE_CONFIG } from "@/lib/config";
import { AnimatedIcon, type ArtNode, type IconHandle } from "@/lib/engine";
import { createIconSearch, type IconSummary, previewConfig } from "@/lib/icon-search";
import { useSearchShortcut } from "@/lib/search-shortcut";
import { loadPreviewMotions, usePreviewMotion } from "./use-preview-motion";
import { editorHref } from "@/lib/url-state";
import { useRovingFocus } from "@/lib/virtual/use-roving-focus";
import { useVirtualGrid } from "@/lib/virtual/use-virtual-grid";
import { gridMove } from "./grid-keys";

// Tiles start the preview themselves (on pointer enter and on focus), so the
// icon's own trigger is switched off.

/**
 * Grid cell height in px at the default 16px text; cells draw their own
 * hairlines, so there is no gap. These three scale with the visitor's text
 * size (readTextScale), as the tile's rem-sized name does.
 */
const TILE_HEIGHT = 116;
const TILE_MIN_WIDTH = 112;
/** What covers the top of the window over the grid: the site header and the sticky toolbar. */
const GRID_TOP_CLEARANCE = 56 + 92;

/** The root font size over the default 16px: 1.5 with a browser's 24px text setting. */
const readTextScale = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
/** Tiles rendered before the grid has measured itself (server render, first paint). */
const FALLBACK_COUNT = 60;
/**
 * A pointer passing over the grid on its way somewhere else should not set
 * every tile it crosses moving: the preview waits until the pointer has rested
 * on a tile this long (any movement restarts the wait).
 */
const HOVER_INTENT_MS = 80;
/** Words to try when nothing matches; each is a broad, well-populated search. */
const SUGGESTIONS = ["bell", "notification", "alert"];

const numberFormat = new Intl.NumberFormat("en");

/**
 * When the page last scrolled. Tiles sliding under a still pointer during a
 * scroll are not being pointed at, so they do not preview.
 */
let lastScroll = -Infinity;
const SCROLL_QUIET_MS = 150;

/** How long after the page loads the motion table is fetched anyway, if no tile has asked. */
const IDLE_LOAD_MS = 1500;

type FeaturedIcon = { icon: IconSummary; caption?: string };

type IconBrowserProps = {
  icons: readonly IconSummary[];
  categories: readonly Category[];
  featured: readonly FeaturedIcon[];
};

export function IconBrowser({ icons, categories, featured }: IconBrowserProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const deferredQuery = useDeferredValue(query);
  const reduceMotion = useReducedMotion() ?? false;
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => (lastScroll = performance.now());
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The previews' motion is not in the page: fetch it once the page is idle
  // (a tile reached for sooner fetches it itself).
  useEffect(() => {
    const load = () => void loadPreviewMotions().catch(() => {});
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(load, { timeout: IDLE_LOAD_MS });
      return () => cancelIdleCallback(id);
    }
    const timer = setTimeout(load, IDLE_LOAD_MS);
    return () => clearTimeout(timer);
  }, []);

  const search = useMemo(() => createIconSearch(icons), [icons]);
  const results = useMemo(
    () => search({ query: deferredQuery, category }),
    [search, deferredQuery, category],
  );
  // When a category hides every match, say how many the other categories hold.
  const elsewhere = useMemo(
    () => (results.length === 0 && category ? search({ query: deferredQuery, category: "" }).length : 0),
    [search, results.length, deferredQuery, category],
  );
  const counts = useMemo(() => {
    const byCategory = new Map<string, number>();
    for (const icon of icons) {
      for (const id of icon.categories) byCategory.set(id, (byCategory.get(id) ?? 0) + 1);
    }
    return byCategory;
  }, [icons]);
  const categoryTitle = categories.find((c) => c === category);
  const trimmedQuery = deferredQuery.trim();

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

  const summary = describeResults(results.length, trimmedQuery, categoryTitle);

  return (
    <div className="page-wrap pt-10 pb-24 sm:pt-14 lg:pt-16">
      <header className="max-w-[40rem]">
        <h1 className="text-h1 text-balance">Icons</h1>
        <p className="mt-4 text-lead text-pretty text-ink-2">
          {numberFormat.format(icons.length)} {icons.length === 1 ? "icon" : "icons"}, each with one motion designed for what it shows.
          Preview any of them here, then open one to tune it and install the component.
        </p>
      </header>

      <section aria-labelledby="featured-heading" className="mt-12 sm:mt-14">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 id="featured-heading" className="text-label text-ink">
            Featured
          </h2>
          <p className="text-label font-normal text-muted">
            <span className="[@media(pointer:coarse)]:hidden">Hover one to see it move</span>
            <span className="hidden [@media(pointer:coarse)]:inline">Tap one to open it</span>
          </p>
        </div>
        {/* One row that scrolls sideways on phones; two rows of six from md, one of twelve from xl. */}
        <div className="ib-frame">
          <ul
            aria-label="Featured"
            className="ib-cells grid snap-x auto-cols-[8.5rem] grid-flow-col overflow-x-auto scrollbar-none md:grid-flow-row md:grid-cols-6 md:overflow-visible xl:grid-cols-12"
          >
            {featured.map(({ icon, caption }) => (
              <li key={icon.name} className="h-36 snap-start">
                <IconTile icon={icon} size={32} reduceMotion={reduceMotion} caption={caption} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="all-heading" className="mt-8 sm:mt-10">
        <h2 id="all-heading" className="sr-only">
          All icons
        </h2>
        <div className="sticky top-(--header-h) z-10 -mx-(--gut) flex flex-wrap items-center gap-x-3 gap-y-2 bg-bg px-(--gut) py-3 after:absolute after:inset-x-(--gut) after:bottom-0 after:h-px after:bg-line sm:flex-nowrap">
          <SearchField value={query} onChange={changeQuery} />
          <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none lg:hidden">
            <label className="sr-only" htmlFor="category-select">
              Category
            </label>
            <select
              id="category-select"
              value={category}
              onChange={(event) => changeCategory(event.target.value)}
              className="field h-11 text-sm"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c} ({counts.get(c) ?? 0})
                </option>
              ))}
            </select>
            <InterfaceIcon
              name="chevron-down"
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
              <InterfaceIcon name="x" className="-mr-1 size-3.5" />
              <span className="sr-only">, show all categories</span>
            </button>
          )}
          {/* On phones the summary takes its own line: beside the category menu
              its length (which changes as results land, a beat after each
              keystroke) resized the menu. From sm the menu has a fixed width. */}
          <p
            aria-live="polite"
            className="min-w-0 basis-full font-mono text-xs text-muted tabular-nums [overflow-wrap:anywhere] sm:ml-auto sm:basis-auto"
          >
            {summary}
          </p>
        </div>

        <div className="mt-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
          <nav
            aria-labelledby="categories-heading"
            className="sticky top-[calc(var(--header-h)+5.75rem)] hidden max-h-[calc(100dvh-var(--header-h)-7rem)] self-start overflow-y-auto overscroll-contain [scrollbar-width:thin] lg:block"
          >
            {/* The count sits beside the heading, not in it: the nav is named "Categories". */}
            <div className="mb-2 flex items-baseline justify-between pr-2.5 pl-3">
              <h3 id="categories-heading" className="text-label font-medium text-ink">
                Categories
              </h3>
              <span aria-hidden="true" className="font-mono text-xs font-normal text-muted tabular-nums">
                {categories.length}
              </span>
            </div>
            <ul className="flex flex-col gap-px">
              <CategoryButton
                title="All icons"
                count={icons.length}
                selected={category === ""}
                onSelect={() => changeCategory("")}
              />
              {categories.map((c) => (
                <CategoryButton
                  key={c}
                  title={c}
                  count={counts.get(c) ?? 0}
                  selected={category === c}
                  onSelect={() => changeCategory(c)}
                />
              ))}
            </ul>
          </nav>

          <div ref={resultsRef} className="scroll-mt-38 sm:scroll-mt-20">
            {results.length > 0 ? (
              <IconGrid icons={results} reduceMotion={reduceMotion} />
            ) : (
              <EmptyState
                query={trimmedQuery}
                categoryTitle={categoryTitle}
                elsewhere={elsewhere}
                onSearchEverywhere={() => changeCategory("")}
                onSuggest={changeQuery}
                onClear={() => {
                  changeQuery("");
                  changeCategory("");
                }}
              />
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

function EmptyState({
  query,
  categoryTitle,
  elsewhere,
  onSearchEverywhere,
  onSuggest,
  onClear,
}: {
  query: string;
  categoryTitle?: string;
  elsewhere: number;
  onSearchEverywhere: () => void;
  onSuggest: (word: string) => void;
  onClear: () => void;
}) {
  return (
    <div className="ib-frame flex flex-col items-center px-6 py-16 text-center sm:py-24">
      <span className="flex size-11 items-center justify-center rounded-lg border border-line bg-surface text-muted shadow-card">
        <InterfaceIcon name="search-x" className="size-5" />
      </span>
      <h3 className="mt-5 max-w-full text-h3 text-balance [overflow-wrap:anywhere]">
        {query ? <>No icon matches “{query}”</> : "No icons here"}
        {categoryTitle && <span className="text-muted"> in {categoryTitle}</span>}
      </h3>
      <p className="mt-2 max-w-sm text-sm text-pretty text-ink-2">
        {elsewhere > 0
          ? `${numberFormat.format(elsewhere)} ${elsewhere === 1 ? "icon matches" : "icons match"} in other categories.`
          : "Try a shorter word, a synonym, or one of these."}
      </p>
      {elsewhere > 0 ? (
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={onSearchEverywhere} className="btn btn-secondary">
            Search all categories
          </button>
          <button type="button" onClick={onClear} className="btn btn-quiet">
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <ul className="mt-6 flex flex-wrap justify-center gap-2" aria-label="Suggestions">
            {SUGGESTIONS.map((word) => (
              <li key={word}>
                <button type="button" onClick={() => onSuggest(word)} className="chip font-mono">
                  {word}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={onClear} className="btn btn-quiet mt-4">
            Clear filters
          </button>
        </>
      )}
    </div>
  );
}

/** The platform never changes while the page is open: nothing to subscribe to. */
const noSubscription = () => () => {};

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);

  // "/" or Cmd/Ctrl+K jumps to the search from anywhere on the page.
  useSearchShortcut(input);
  // The hint names the platform's modifier (known only in the browser).
  const modifier = useSyncExternalStore(
    noSubscription,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl "),
    () => "⌘",
  );

  return (
    <div className="relative basis-full sm:max-w-md sm:flex-1 sm:basis-auto">
      <label htmlFor="icon-search" className="sr-only">
        Search icons
      </label>
      <InterfaceIcon
        name="search"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
      />
      <input
        ref={input}
        id="icon-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault();
            onChange("");
          }
        }}
        placeholder="Search by name, tag or alias"
        autoComplete="off"
        spellCheck={false}
        aria-keyshortcuts="/ Meta+K Control+K"
        className="field h-11 pr-16 pl-10 text-body"
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-md text-muted transition-colors duration-(--duration-fast) ease-out hover:text-ink active:text-ink"
        >
          <InterfaceIcon name="x" className="size-4" />
        </button>
      ) : (
        <kbd
          aria-hidden
          className="kbd pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 sm:inline-flex [@media(pointer:coarse)]:hidden"
        >
          {modifier}K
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
      <button type="button" aria-pressed={selected} onClick={onSelect} className="ib-cat">
        <span className="truncate">{title}</span>
        <span className="ib-cat__count">{count}</span>
      </button>
    </li>
  );
}

function IconGrid({ icons, reduceMotion }: { icons: readonly IconSummary[]; reduceMotion: boolean }) {
  // Large text widens and heightens the cells with it, so a name like
  // "accessibility" keeps one line instead of breaking or clipping. The text
  // size doesn't change while the page is open: nothing to subscribe to.
  const textScale = useSyncExternalStore(noSubscription, readTextScale, () => 1);
  const tileHeight = Math.round(TILE_HEIGHT * textScale);
  const tileMinWidth = Math.round(TILE_MIN_WIDTH * textScale);
  const topClearance = GRID_TOP_CLEARANCE * textScale;
  const { containerRef, columns, start, end, offset, totalHeight } = useVirtualGrid({
    count: icons.length,
    rowHeight: tileHeight,
    minItemWidth: tileMinWidth,
  });
  const measured = columns > 0;
  const first = measured ? start : 0;
  const visible = measured ? icons.slice(start, end) : icons.slice(0, FALLBACK_COUNT);

  // One Tab stop (site rule 29): the tile last focused, or the first one
  // drawn when that one has scrolled out of the virtual window.
  const [active, setActive] = useState(0);
  const tabStop = active >= first && active < first + visible.length ? active : first;
  const frame = useRef<HTMLDivElement>(null);
  const frameRef = useCallback(
    (element: HTMLDivElement | null) => {
      frame.current = element;
      containerRef(element);
    },
    [containerRef],
  );

  // A tile reached by key may only be drawn once the window has scrolled to it.
  const focusTile = useRovingFocus(frame);

  const indexOf = (target: EventTarget) => Number((target as HTMLElement).closest("[data-index]")?.getAttribute("data-index"));

  function onKeyDown(event: React.KeyboardEvent<HTMLUListElement>) {
    const index = indexOf(event.target);
    if (Number.isNaN(index) || !measured || event.altKey || event.metaKey || event.ctrlKey) return;
    const pageRows = Math.max(1, Math.floor((window.innerHeight - topClearance) / tileHeight) - 1);
    const next = gridMove(event.key, index, { count: icons.length, columns, pageRows });
    if (next === null) return;
    event.preventDefault();
    // Bring the tile's row into view under the sticky toolbar, then focus it.
    const top = (frame.current?.getBoundingClientRect().top ?? 0) + Math.floor(next / columns) * tileHeight;
    if (top < topClearance) window.scrollBy(0, top - topClearance);
    else if (top + tileHeight > window.innerHeight) window.scrollBy(0, top + tileHeight - window.innerHeight);
    setActive(next);
    focusTile(next);
  }

  // The frame's border adds 2px; the last row's own bottom line hides under
  // it (.ib-cells), so the frame is the rows' height plus one.
  return (
    <div
      ref={frameRef}
      className="ib-frame"
      style={measured ? { height: totalHeight + 1 } : undefined}
    >
      <ul
        aria-label="Icons"
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          const index = indexOf(event.target);
          if (!Number.isNaN(index)) setActive(index);
        }}
        className="ib-cells grid"
        style={{
          gridAutoRows: tileHeight,
          gridTemplateColumns: measured
            ? `repeat(${columns}, minmax(0, 1fr))`
            : `repeat(auto-fill, minmax(${tileMinWidth}px, 1fr))`,
          transform: measured ? `translateY(${offset}px)` : undefined,
        }}
      >
        {visible.map((icon, i) => (
          <li key={icon.name}>
            <IconTile icon={icon} size={28} reduceMotion={reduceMotion} index={first + i} tabStop={first + i === tabStop} />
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
  caption,
  index,
  tabStop = true,
}: {
  icon: IconSummary;
  size: number;
  reduceMotion: boolean;
  /** A featured tile's caption (the icon's title). */
  caption?: string;
  /** The tile's place in a key-navigable grid (IconGrid). */
  index?: number;
  /** Whether Tab reaches this tile (the grid's one roving stop). */
  tabStop?: boolean;
}) {
  const ref = useRef<IconHandle>(null);
  // The motion arrives with the page's one lazy fetch; until then the tile
  // draws its still art, which is the motion's rest frame.
  const motion = usePreviewMotion(icon.name);
  // Played once by the tile's hover intent (manual), never looping.
  const config = useMemo(() => motion && previewConfig(motion), [motion]);
  const intent = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Whether this hover has already started the preview (it plays once per visit). */
  const previewed = useRef(false);
  /** A preview asked for before the motion had loaded: it plays when the motion lands. */
  const waiting = useRef(false);
  const router = useRouter();
  const href = editorHref(icon.name);

  useEffect(() => () => clearTimeout(intent.current), []);
  useEffect(() => {
    if (motion && waiting.current) {
      waiting.current = false;
      ref.current?.play();
    }
  }, [motion]);

  // Prefetching every tile in view would fetch hundreds of pages; fetch the
  // one the visitor is about to open instead.
  function preview() {
    clearTimeout(intent.current);
    previewed.current = true;
    router.prefetch(href);
    if (reduceMotion) return;
    if (ref.current) return ref.current.play();
    waiting.current = true;
    void loadPreviewMotions().catch(() => (waiting.current = false));
  }
  function settle() {
    if (previewed.current) return;
    // The pointer is on its way to a tile: start the motion fetch now.
    void loadPreviewMotions().catch(() => {});
    clearTimeout(intent.current);
    intent.current = setTimeout(() => {
      // Still scrolling: wait for the pointer's next move instead.
      if (performance.now() - lastScroll >= SCROLL_QUIET_MS) preview();
    }, HOVER_INTENT_MS);
  }
  function leave() {
    clearTimeout(intent.current);
    previewed.current = false;
    waiting.current = false;
  }

  return (
    <Link
      href={href}
      prefetch={false}
      data-index={index}
      tabIndex={tabStop ? undefined : -1}
      onPointerEnter={(event) => (event.pointerType === "mouse" ? settle() : preview())}
      onPointerMove={(event) => event.pointerType === "mouse" && settle()}
      onPointerLeave={leave}
      // A click focuses the link too: do not restart a preview already playing.
      onFocus={() => previewed.current || preview()}
      // Twelve across at xl leaves a featured tile 96 px: a narrower inset and
      // a step-smaller caption keep the longest one (shopping-cart) whole.
      className={caption ? "ib-tile group px-2 xl:px-1" : "ib-tile group px-2"}
    >
      <span className="ib-glyph">
        {motion && config ? (
          <AnimatedIcon
            ref={ref}
            art={icon.art}
            motion={motion.motion}
            config={config}
            size={size}
            aria-hidden
            focusable="false"
          />
        ) : (
          <TileArt art={icon.art} size={size} />
        )}
      </span>
      {caption ? (
        <>
          {/* One line each, so every tile in the twelve-across row keeps its
              glyph at the same height. The title leads; the slug (the
              link's name) sits under it. */}
          <span className="ib-title mt-4 max-w-full truncate" aria-hidden>
            {caption}
          </span>
          <span className="ib-name mt-0.5 max-w-full truncate font-mono text-caption">{icon.name}</span>
        </>
      ) : (
        <span className="ib-name mt-3.5 min-h-8 font-mono text-xs">{icon.name}</span>
      )}
      <InterfaceIcon name="arrow-up-right" className="ib-open size-3.5" />
    </Link>
  );
}

/**
 * A tile's still art before its motion has loaded: the markup AnimatedIcon
 * draws at rest (part groups included), so the swap to the live icon is
 * invisible.
 */
function TileArt({ art, size }: { art: ArtNode[]; size: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={BASE_CONFIG.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      {drawArt(art)}
    </svg>
  );
}

function drawArt(art: ArtNode[]): ReactNode[] {
  return art.map(([tag, attrs, children], i) =>
    tag === "g" && children ? (
      <g key={i} data-part={String(attrs["data-part"])} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        {drawArt(children)}
      </g>
    ) : (
      createElement(tag, { key: i, ...attrs })
    ),
  );
}
