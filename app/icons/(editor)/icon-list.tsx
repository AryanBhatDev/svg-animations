"use client";
import { InterfaceIcon } from "@/components/site/interface-icon";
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
} from "react";
import { Segmented, type SegmentedOption } from "@/components/site/segmented";
import { StaticIcon } from "@/components/site/static-icon";
import type { ArtNode } from "@/lib/engine";
import { createIconSearch, type IconSummary } from "@/lib/icon-search";
import { createStoredPreference } from "@/lib/stored-preference";
import { editorHref } from "@/lib/url-state";
import { useVirtualGrid } from "@/lib/virtual/use-virtual-grid";

// The editor's virtualized, searchable sidebar of every icon, as a list (an
// icon beside each name) or an icons-only grid (the name on hover or focus).
// The desktop sidebar is rendered by the editor's layout, so it stays mounted
// across icon switches: its query, scroll and focus are plain component state.
type View = "list" | "grid";

// The view is a visitor preference, remembered across visits.
const viewPreference = createStoredPreference<View>("quiver:icon-list-view", ["list", "grid"], "list");
const setView = viewPreference.set;
const useView = viewPreference.use;

const VIEW_OPTIONS: SegmentedOption<View>[] = [
  { value: "list", name: "List view", label: <InterfaceIcon name="list" className="size-4" /> },
  { value: "grid", name: "Grid view", label: <InterfaceIcon name="layout-grid" className="size-4" /> },
];

/** "1 icon", "300 icons". */
const plural = (count: number, word: string) => `${count.toLocaleString("en")} ${word}${count === 1 ? "" : "s"}`;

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
const Glyph = memo(function Glyph({ art, size }: { art: ArtNode[]; size: number }) {
  return <StaticIcon art={art} size={size} className="shrink-0" />;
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

const NO_ICONS: readonly IconSummary[] = [];

export function IconList({
  icons: loaded,
  total,
  current,
  density = "compact",
  autoFocus = false,
  onChoose,
}: {
  /** Every icon, in list order; null while the summaries load (./summaries.ts). */
  icons: readonly IconSummary[] | null;
  /** How many icons there are, known before the summaries load. */
  total: number;
  /** The icon whose editor is open. */
  current: string;
  /** `touch` gives larger rows and tiles (the phone dialog). */
  density?: keyof typeof SIZES;
  autoFocus?: boolean;
  /** Called when an icon is chosen (the phone dialog closes). */
  onChoose?: () => void;
}) {
  const router = useRouter();
  const icons = loaded ?? NO_ICONS;
  const view = useView();
  const [query, setQuery] = useState("");
  // The row the pointer or focus is on: its link turns on a per-link prefetch.
  const [intent, setIntent] = useState<string | null>(null);
  const search = useMemo(() => createIconSearch(icons), [icons]);
  const results = useMemo(() => search({ query }), [search, query]);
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

  // On first measure (a cold load) and on each view switch, before paint:
  // centre the current icon. Choosing another icon from the list leaves the
  // scroll exactly where it is (this effect only re-runs for a new view).
  const centred = useRef<View | null>(null);
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !results.length || !columns || centred.current === view) return;
    centred.current = view;
    if (currentIndex < 0) return;
    const rowTop = EDGE + Math.floor(currentIndex / columns) * stride;
    viewport.scrollTop = Math.max(0, rowTop - viewport.clientHeight / 2 + rowHeight / 2);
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
    // Focus it now if it is rendered: when `i` is already the active item,
    // setActive changes nothing and no render would come to focus it.
    const item = viewport.querySelector<HTMLAnchorElement>(`[data-index="${i}"]`);
    if (item) item.focus({ preventScroll: true });
    else pendingFocus.current = i;
    setActive(i);
  }

  /** Opens an icon's editor with its default settings (they never carry over). */
  function open(name: string) {
    onChoose?.();
    router.push(editorHref(name));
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
  // The phone dialog's list starts on the page gutter, under its title.
  const inset = density === "touch" ? "px-(--gut)" : "px-2";
  const itemWidth = `calc((100% - ${(columns - 1) * gap}px) / ${columns})`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={`flex flex-col gap-2 pt-4 ${inset}`}>
        <div className="flex items-center justify-between gap-2 pl-1.5">
          <p aria-hidden="true" className="font-mono text-caption text-muted tabular-nums">
            {query
                ? `${results.length.toLocaleString("en")} found`
                : plural(total, "icon")}
          </p>
          <Segmented
            label="View"
            size="icon"
            options={VIEW_OPTIONS}
            value={view}
            onChange={(value) => {
              hideTip();
              setView(value);
            }}
          />
        </div>
        <label className="relative block">
          <span className="sr-only">Search icons</span>
          <InterfaceIcon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(-1);
              hideTip();
              if (viewportRef.current) viewportRef.current.scrollTop = 0;
            }}
            onKeyDown={onInputKeyDown}
            placeholder={`Search ${plural(total, "icon")}`}
            autoComplete="off"
            spellCheck={false}
            className="field pl-9 text-[0.8125rem] pointer-fine:h-9"
          />
        </label>
        <p aria-live="polite" className="sr-only">
          {query ? `${plural(results.length, "icon")} found` : ""}
        </p>
      </div>
      <div
        ref={viewportRef}
        data-icon-scroller=""
        onScroll={() => {
          if (tip) hideTip();
        }}
        onKeyDown={onListKeyDown}
        // No scrollbar: soft edges show there is more.
        className={`scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain py-2 ${inset} [mask-image:linear-gradient(to_bottom,transparent,#000_10px,#000_calc(100%-10px),transparent)]`}
      >
        {!loaded ? null : !results.length ? (
          <p className="px-2.5 py-2 text-sm text-muted [overflow-wrap:anywhere]">No icons match “{query.trim()}”.</p>
        ) : (
          <ul ref={containerRef} data-columns={columns || undefined} className="relative" style={{ height: totalHeight }}>
            {items.map((i) => {
              const { name, art } = results[i];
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
                    // Prefetched on intent, not as rows scroll by. A per-link
                    // prefetch (true), not router.prefetch: that fetches only
                    // the route's shared App Shell, cached after the first
                    // switch, so later switches would each make a full dynamic
                    // request (root layout and metadata, ~5 KB) instead of
                    // reading the page's static segment (~3 KB).
                    prefetch={name === intent}
                    onPointerEnter={(event) => {
                      setIntent(name);
                      if (isGrid) showTip(name, event.currentTarget);
                    }}
                    onPointerLeave={isGrid ? hideTip : undefined}
                    onFocus={(event) => {
                      setActive(i);
                      setIntent(name);
                      if (isGrid) showTip(name, event.currentTarget);
                    }}
                    onBlur={isGrid ? hideTip : undefined}
                    onClick={onChoose}
                    // The current icon: set in weight on a raised ground, its
                    // glyph in ember (editor.css); a grid cell adds an ember wash.
                    className={`flex h-full items-center text-ink-2 transition-[color,background-color,box-shadow] duration-120 ease-out-quint hover:bg-surface-2 hover:text-ink hover:duration-200 focus-visible:-outline-offset-2 aria-[current=page]:bg-surface-2 aria-[current=page]:font-medium aria-[current=page]:text-ink ${
                      isGrid
                        ? "justify-center rounded-md aria-[current=page]:bg-accent-soft aria-[current=page]:shadow-[inset_0_0_0_1px_var(--accent-line)] [&[aria-current=page]_svg]:text-accent"
                        : "editor-row gap-2.5 rounded-sm px-2.5 text-[0.8125rem] tracking-[-0.003em]"
                    }`}
                  >
                    <Glyph art={art} size={glyphSize} />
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
export function IconListDialog({
  icons,
  total,
  current,
}: {
  icons: readonly IconSummary[] | null;
  total: number;
  current: string;
}) {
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
        className="btn btn-secondary gap-1.5 px-3 text-[0.8125rem]"
      >
        <InterfaceIcon name="search" className="size-4 text-muted" />
        Icons
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Icons"
        onClose={() => setOpen(false)}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-bg p-0 text-ink backdrop:bg-black/50 open:flex open:flex-col"
      >
        <div className="flex h-(--header-h) shrink-0 items-center justify-between border-b border-line pr-2 pl-(--gut)">
          <h2 className="text-[0.9375rem] font-semibold tracking-[-0.01em]">Icons</h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="btn btn-quiet px-3"
          >
            Close
          </button>
        </div>
        {open && (
          <IconList icons={icons} total={total} current={current} density="touch" autoFocus onChoose={() => dialogRef.current?.close()} />
        )}
      </dialog>
    </>
  );
}
