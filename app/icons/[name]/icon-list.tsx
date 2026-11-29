"use client";
import { LayoutGrid, List, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type KeyboardEvent,
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { IconNode } from "@/lib/engine";
import { createIconSearch, type SearchableIcon } from "@/lib/icon-search";
import { editorHref } from "@/lib/url-state";
import { useVirtualGrid } from "@/lib/virtual/use-virtual-grid";

// The editor's virtualized, searchable sidebar of every icon, as a list (an
// icon beside each name) or an icons-only grid (the name on hover or focus).
// Every editor page is its own route, so the sidebar remounts on each switch;
// the query and scroll positions live at module level to survive that.
type View = "list" | "grid";
let savedQuery = "";
const savedScrollTop: Record<View, number | null> = { list: null, grid: null };

// The view is a visitor preference, remembered across visits. Storage can be
// missing or throw (a private window, blocked site data): memory then.
const VIEW_KEY = "quiver:icon-list-view";
let view: View | null = null;
const viewListeners = new Set<() => void>();

function getView(): View {
  if (view) return view;
  try {
    view = localStorage.getItem(VIEW_KEY) === "grid" ? "grid" : "list";
  } catch {
    view = "list";
  }
  return view;
}

function setView(next: View) {
  view = next;
  try {
    localStorage.setItem(VIEW_KEY, next);
  } catch {}
  viewListeners.forEach((listener) => listener());
}

function subscribeView(listener: () => void) {
  viewListeners.add(listener);
  return () => viewListeners.delete(listener);
}

function useView() {
  return useSyncExternalStore(subscribeView, getView, () => "list" as const);
}

/** Loads a client chunk once per visit and hands its value to every mount. */
function lazyChunk<T>(load: () => Promise<T>) {
  let promise: Promise<T> | null = null;
  let loaded: T | null = null;
  return function useChunk() {
    // Already loaded on an earlier editor page: no loading frame on remount.
    const [value, setValue] = useState<T | null>(() => loaded);
    useEffect(() => {
      let live = true;
      promise ??= load().then((result) => (loaded = result));
      promise.then((result) => {
        if (live) setValue(result);
      });
      return () => {
        live = false;
      };
    }, []);
    return value;
  };
}

const useIconIndex = lazyChunk<SearchableIcon[]>(() => import("./icon-index").then((m) => m.iconIndex));
// The shapes come separately, once the page is idle, so names, search and the
// editor's first code generation are not held up by parsing every icon.
const whenIdle = () =>
  new Promise<void>((resolve) =>
    "requestIdleCallback" in window ? requestIdleCallback(() => resolve(), { timeout: 1500 }) : setTimeout(resolve, 200),
  );
const useIconGlyphs = lazyChunk<Record<string, IconNode>>(() =>
  whenIdle()
    .then(() => import("./icon-glyphs"))
    .then((m) => m.iconGlyphs),
);

/** Rows rendered above and below the visible window. */
const OVERSCAN = 8;
/** Wider than any container, so the virtual grid is a single-column list. */
const ONE_COLUMN = 10_000;
const GRID_GAP = 4;
/** The scroller's top and bottom padding (`py-2`), clear of its faded edges. */
const EDGE = 8;

/** Item geometry per view and density, in px. */
const SIZES = {
  compact: { list: { rowHeight: 36, minWidth: ONE_COLUMN }, grid: { rowHeight: 48, minWidth: 44 } },
  touch: { list: { rowHeight: 44, minWidth: ONE_COLUMN }, grid: { rowHeight: 56, minWidth: 52 } },
};

/** An icon's still shape. Memoized: rows re-render as the window scrolls. */
const Glyph = memo(function Glyph({ nodes, size }: { nodes: IconNode | undefined; size: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {nodes?.map(([tag, attrs], i) => {
        const Tag = tag as "path";
        return <Tag key={i} {...attrs} />;
      })}
    </svg>
  );
});

type Tip = { name: string; rect: DOMRect };

/**
 * The grid's name label. Fixed to the viewport (the scroller would clip it),
 * placed above the tile, or below it near the top, and kept on screen.
 */
function IconTip({ tip }: { tip: Tip | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !tip) return;
    const { rect } = tip;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const left = Math.min(
      Math.max(8, rect.left + rect.width / 2 - width / 2),
      document.documentElement.clientWidth - width - 8,
    );
    const above = rect.top - height - 6;
    element.style.left = `${left}px`;
    element.style.top = `${above >= 8 ? above : rect.bottom + 6}px`;
  }, [tip]);
  if (!tip) return null;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-testid="icon-tip"
      className="pointer-events-none fixed top-0 left-0 z-50 rounded-sm bg-ink px-2 py-1 text-label whitespace-nowrap text-bg shadow-pop"
    >
      {tip.name}
    </div>
  );
}

export function IconList({
  current,
  density = "compact",
  autoFocus = false,
}: {
  /** The icon whose editor is open. */
  current: string;
  /** `touch` gives larger rows and tiles (the phone dialog). */
  density?: keyof typeof SIZES;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const icons = useIconIndex();
  const glyphs = useIconGlyphs();
  const view = useView();
  const [query, setQuery] = useState(() => savedQuery);
  const search = useMemo(() => (icons ? createIconSearch(icons) : null), [icons]);
  const results = useMemo(() => (search ? search({ query }) : []), [search, query]);
  const isGrid = view === "grid";
  const { rowHeight, minWidth } = SIZES[density][view];
  const gap = isGrid ? GRID_GAP : 0;
  const stride = rowHeight + gap;

  const inputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  /** The item reached by Tab (roving tabindex); -1 means "the current icon". */
  const [active, setActive] = useState(-1);
  const pendingFocus = useRef<number | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);

  const currentIndex = results.findIndex((icon) => icon.name === current);
  const tabItem = active >= 0 && active < results.length ? active : Math.max(currentIndex, 0);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const { containerRef, columns, start, end, totalHeight } = useVirtualGrid({
    count: results.length,
    rowHeight,
    minItemWidth: minWidth,
    gap,
    overscan: OVERSCAN,
    scrollRef: viewportRef,
  });

  // Once the index arrives, and on each view switch once measured: restore
  // that view's last scroll position if the current icon is in view there,
  // otherwise centre the current icon.
  const restored = useRef<View | null>(null);
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !results.length || !columns || restored.current === view) return;
    restored.current = view;
    const height = viewport.clientHeight;
    const saved = savedScrollTop[view];
    const rowTop = EDGE + Math.floor(currentIndex / columns) * stride;
    const keep =
      saved !== null && (currentIndex < 0 || (rowTop >= saved && rowTop + rowHeight <= saved + height));
    viewport.scrollTop = keep ? (saved ?? 0) : Math.max(0, rowTop - height / 2 + rowHeight / 2);
  }, [results.length, currentIndex, columns, view, stride, rowHeight]);

  useEffect(() => {
    const index = pendingFocus.current;
    if (index === null) return;
    // Kept until the item is rendered (the grid may not be measured yet).
    const item = viewportRef.current?.querySelector<HTMLAnchorElement>(`[data-index="${index}"]`);
    if (!item) return;
    pendingFocus.current = null;
    item.focus({ preventScroll: true });
  });

  function focusItem(index: number) {
    const viewport = viewportRef.current;
    if (!viewport || !results.length) return;
    const i = Math.min(Math.max(index, 0), results.length - 1);
    const top = EDGE + Math.floor(i / Math.max(columns, 1)) * stride;
    if (top - EDGE < viewport.scrollTop) viewport.scrollTop = top - EDGE;
    else if (top + rowHeight + EDGE > viewport.scrollTop + viewport.clientHeight) {
      viewport.scrollTop = top + rowHeight + EDGE - viewport.clientHeight;
    }
    pendingFocus.current = i;
    setActive(i);
  }

  /** Opens an icon's editor with its default settings (they never carry over). */
  function open(name: string) {
    savedScrollTop[view] = viewportRef.current?.scrollTop ?? null;
    router.push(editorHref(name), { scroll: false });
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusItem(query ? 0 : tabItem);
    } else if (event.key === "Enter" && results.length) {
      event.preventDefault();
      open(results[0].name);
    }
  }

  function onListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = Number((event.target as HTMLElement).dataset.index);
    if (Number.isNaN(index)) return;
    const cols = Math.max(columns, 1);
    const viewportHeight = viewportRef.current?.clientHeight ?? 0;
    const page = Math.max(1, Math.floor(viewportHeight / stride) - 1) * cols;
    const moves: Record<string, number> = {
      ArrowDown: index + cols,
      ArrowUp: index - cols,
      PageDown: index + page,
      PageUp: index - page,
      Home: 0,
      End: results.length - 1,
      ...(isGrid && { ArrowRight: index + 1, ArrowLeft: index - 1 }),
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    if (event.key === "ArrowUp" && index < cols) inputRef.current?.focus();
    else focusItem(moves[event.key]);
  }

  const items: number[] = [];
  for (let i = start; i < end; i++) items.push(i);
  // The Tab stop is always rendered, so keyboard focus can always land.
  if (columns && results.length && (tabItem < start || tabItem >= end)) items.push(tabItem);

  const showTip = (name: string, element: HTMLElement) =>
    setTip({ name, rect: element.getBoundingClientRect() });
  const hideTip = () => setTip(null);

  const glyphSize = isGrid ? 20 : 16;
  const itemWidth = `calc((100% - ${(columns - 1) * gap}px) / ${columns})`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2 px-2 pt-2">
        <div className="flex items-center justify-between gap-2 pl-1">
          <p aria-hidden="true" className="text-label text-muted tabular-nums">
            {!icons
              ? ""
              : query
                ? `${results.length.toLocaleString("en")} found`
                : `${icons.length.toLocaleString("en")} icons`}
          </p>
          <div role="group" aria-label="View" className="segmented">
            {(
              [
                ["list", "List view", List],
                ["grid", "Grid view", LayoutGrid],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                aria-pressed={view === value}
                onClick={() => {
                  hideTip();
                  setView(value);
                }}
                className="grid w-9 place-items-center px-0"
              >
                <Icon aria-hidden="true" className="size-4" />
              </button>
            ))}
          </div>
        </div>
        <label className="relative block">
          <span className="sr-only">Search icons</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              savedQuery = event.target.value;
              setQuery(event.target.value);
              setActive(-1);
              hideTip();
              if (viewportRef.current) viewportRef.current.scrollTop = 0;
            }}
            onKeyDown={onInputKeyDown}
            placeholder={icons ? `Search ${icons.length.toLocaleString("en")} icons` : "Search icons"}
            autoComplete="off"
            spellCheck={false}
            className="field pl-9"
          />
        </label>
        <p aria-live="polite" className="sr-only">
          {icons && query ? `${results.length} icons found` : ""}
        </p>
      </div>
      <div
        ref={viewportRef}
        data-icon-scroller=""
        onScroll={(event) => {
          savedScrollTop[view] = event.currentTarget.scrollTop;
          if (tip) hideTip();
        }}
        onKeyDown={onListKeyDown}
        // No scrollbar: soft edges show there is more.
        className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2 [mask-image:linear-gradient(to_bottom,transparent,#000_10px,#000_calc(100%-10px),transparent)]"
      >
        {!icons ? (
          <p className="px-2.5 py-2 text-sm text-muted">Loading icons…</p>
        ) : !results.length ? (
          <p className="px-2.5 py-2 text-sm text-muted">No icons match “{query.trim()}”.</p>
        ) : (
          <ul ref={containerRef} data-columns={columns || undefined} className="relative" style={{ height: totalHeight }}>
            {items.map((i) => {
              const { name } = results[i];
              const column = i % columns;
              return (
                <li
                  key={name}
                  aria-setsize={results.length}
                  aria-posinset={i + 1}
                  className="absolute top-0 left-0"
                  style={{
                    width: itemWidth,
                    height: rowHeight,
                    transform: `translate(calc(${column} * (100% + ${gap}px)), ${Math.floor(i / columns) * stride}px)`,
                  }}
                >
                  <Link
                    href={editorHref(name)}
                    data-index={i}
                    tabIndex={i === tabItem ? 0 : -1}
                    aria-label={isGrid ? name : undefined}
                    aria-current={name === current ? "page" : undefined}
                    // Prefetched on intent, not as rows scroll by.
                    prefetch={false}
                    onPointerEnter={(event) => {
                      router.prefetch(editorHref(name));
                      if (isGrid) showTip(name, event.currentTarget);
                    }}
                    onPointerLeave={isGrid ? hideTip : undefined}
                    onFocus={(event) => {
                      setActive(i);
                      router.prefetch(editorHref(name));
                      if (isGrid) showTip(name, event.currentTarget);
                    }}
                    onBlur={isGrid ? hideTip : undefined}
                    onNavigate={(event) => {
                      event.preventDefault();
                      open(name);
                    }}
                    className={`flex h-full items-center rounded-md text-ink-2 transition-colors duration-150 ease-out-quint hover:bg-surface-2 hover:text-ink focus-visible:-outline-offset-2 aria-[current=page]:text-ink ${
                      isGrid
                        ? "justify-center aria-[current=page]:bg-accent-soft aria-[current=page]:shadow-[inset_0_0_0_1px_var(--accent-line)]"
                        : "gap-2.5 px-2.5 text-sm aria-[current=page]:bg-surface-2 aria-[current=page]:shadow-[inset_2px_0_0_var(--accent)]"
                    }`}
                  >
                    <Glyph nodes={glyphs?.[name]} size={glyphSize} />
                    {!isGrid && <span className="min-w-0 truncate">{name}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {isGrid && <IconTip tip={tip} />}
    </div>
  );
}

/** Below the desktop breakpoint the list lives in a full-screen dialog behind a search button. */
export function IconListDialog({ current }: { current: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  // Next keeps a page you navigate away from mounted but hidden; a modal
  // dialog left open there would make the next page inert.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          dialogRef.current?.showModal();
          setOpen(true);
        }}
        className="inline-flex h-11 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm text-ink transition-[background-color,transform] hover:bg-surface-2 active:scale-[0.97]"
      >
        <Search aria-hidden="true" className="size-4 text-muted" />
        Icons
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Icons"
        onClose={() => setOpen(false)}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-bg p-0 text-ink backdrop:bg-black/50 open:flex open:flex-col"
      >
        <div className="flex h-(--header-h) shrink-0 items-center justify-between border-b border-line px-4">
          <h2 className="text-sm font-medium">Icons</h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="-mr-2.5 inline-flex h-11 items-center rounded-md px-3 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            Close
          </button>
        </div>
        {open && <IconList current={current} density="touch" autoFocus />}
      </dialog>
    </>
  );
}
