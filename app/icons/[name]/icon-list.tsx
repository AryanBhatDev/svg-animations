"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createIconSearch, type SearchableIcon } from "@/lib/icon-search";
import { editorHref } from "@/lib/url-state";
import { useVirtualGrid } from "@/lib/virtual/use-virtual-grid";

// The editor's compact, virtualized, searchable list of every icon. Every
// editor page is its own route, so the list remounts on each switch; the
// query and scroll position live at module level to survive that.
let savedQuery = "";
let savedScrollTop: number | null = null;

let indexPromise: Promise<SearchableIcon[]> | null = null;
function loadIconIndex() {
  indexPromise ??= import("./icon-index").then((module) => module.iconIndex);
  return indexPromise;
}

function useIconIndex() {
  const [icons, setIcons] = useState<SearchableIcon[] | null>(null);
  useEffect(() => {
    let live = true;
    loadIconIndex().then((index) => {
      if (live) setIcons(index);
    });
    return () => {
      live = false;
    };
  }, []);
  return icons;
}

/** Rows rendered above and below the visible window. */
const OVERSCAN = 8;
/** Wider than any container, so the virtual grid is a single-column list. */
const ONE_COLUMN = 10_000;

export function IconList({
  current,
  rowHeight = 36,
  autoFocus = false,
}: {
  /** The icon whose editor is open. */
  current: string;
  /** Row height in px; every row is the same height so the list can be virtualized. */
  rowHeight?: number;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const icons = useIconIndex();
  const [query, setQuery] = useState(() => savedQuery);
  const search = useMemo(() => (icons ? createIconSearch(icons) : null), [icons]);
  const results = useMemo(() => (search ? search({ query }) : []), [search, query]);

  const inputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  /** The row reached by Tab (roving tabindex); -1 means "the current icon". */
  const [active, setActive] = useState(-1);
  const pendingFocus = useRef<number | null>(null);

  const currentIndex = results.findIndex((icon) => icon.name === current);
  const tabRow = active >= 0 && active < results.length ? active : Math.max(currentIndex, 0);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const { containerRef, start, end } = useVirtualGrid({
    count: results.length,
    rowHeight,
    minItemWidth: ONE_COLUMN,
    overscan: OVERSCAN,
    scrollRef: viewportRef,
  });

  // Once the index arrives: restore the last scroll position if the current
  // icon is still in view there, otherwise centre the current icon.
  const restored = useRef(false);
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !results.length || restored.current) return;
    restored.current = true;
    const height = viewport.clientHeight;
    const rowTop = currentIndex * rowHeight;
    const keep =
      savedScrollTop !== null &&
      (currentIndex < 0 || (rowTop >= savedScrollTop && rowTop + rowHeight <= savedScrollTop + height));
    viewport.scrollTop = keep
      ? (savedScrollTop ?? 0)
      : Math.max(0, rowTop - height / 2 + rowHeight / 2);
  }, [results.length, currentIndex, rowHeight]);

  useEffect(() => {
    const index = pendingFocus.current;
    if (index === null) return;
    pendingFocus.current = null;
    viewportRef.current
      ?.querySelector<HTMLAnchorElement>(`[data-index="${index}"]`)
      ?.focus({ preventScroll: true });
  });

  function focusRow(index: number) {
    const viewport = viewportRef.current;
    if (!viewport || !results.length) return;
    const i = Math.min(Math.max(index, 0), results.length - 1);
    const top = i * rowHeight;
    if (top < viewport.scrollTop) viewport.scrollTop = top;
    else if (top + rowHeight > viewport.scrollTop + viewport.clientHeight) {
      viewport.scrollTop = top + rowHeight - viewport.clientHeight;
    }
    pendingFocus.current = i;
    setActive(i);
  }

  /** Opens an icon's editor, carrying the current settings in the query string. */
  function open(name: string) {
    savedScrollTop = viewportRef.current?.scrollTop ?? null;
    router.push(editorHref(name, window.location.search), { scroll: false });
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusRow(query ? 0 : tabRow);
    } else if (event.key === "Enter" && results.length) {
      event.preventDefault();
      open(results[0].name);
    }
  }

  function onListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = Number((event.target as HTMLElement).dataset.index);
    if (Number.isNaN(index)) return;
    const viewportHeight = viewportRef.current?.clientHeight ?? 0;
    const page = Math.max(1, Math.floor(viewportHeight / rowHeight) - 1);
    const moves: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      PageDown: index + page,
      PageUp: index - page,
      Home: 0,
      End: results.length - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    if (event.key === "ArrowUp" && index === 0) inputRef.current?.focus();
    else focusRow(moves[event.key]);
  }

  // Before the first measurement, render the rows around the Tab stop.
  const first = end > start ? start : Math.max(0, tabRow - OVERSCAN);
  const last = end > start ? end : Math.min(results.length, tabRow + OVERSCAN);
  const rows: number[] = [];
  for (let i = first; i < last; i++) rows.push(i);
  // The Tab stop is always rendered, so keyboard focus can always land.
  if (results.length && (tabRow < first || tabRow >= last)) rows.push(tabRow);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="p-2">
        <label className="relative block">
          <span className="sr-only">Search icons</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              savedQuery = event.target.value;
              setQuery(event.target.value);
              setActive(-1);
              if (viewportRef.current) viewportRef.current.scrollTop = 0;
            }}
            onKeyDown={onInputKeyDown}
            placeholder={icons ? `Search ${icons.length.toLocaleString("en")} icons` : "Search icons"}
            autoComplete="off"
            spellCheck={false}
            className="h-11 w-full rounded-md border border-line bg-surface pr-2 pl-8 text-sm text-ink placeholder:text-muted hover:border-line-strong"
          />
        </label>
        <p aria-live="polite" className="sr-only">
          {icons && query ? `${results.length} icons found` : ""}
        </p>
      </div>
      <div
        ref={viewportRef}
        onScroll={(event) => {
          savedScrollTop = event.currentTarget.scrollTop;
        }}
        onKeyDown={onListKeyDown}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2"
      >
        {!icons ? (
          <p className="px-2.5 py-2 text-sm text-muted">Loading icons…</p>
        ) : !results.length ? (
          <p className="px-2.5 py-2 text-sm text-muted">No icons match “{query.trim()}”.</p>
        ) : (
          <ul ref={containerRef} className="relative" style={{ height: results.length * rowHeight }}>
            {rows.map((i) => {
              const { name } = results[i];
              return (
                <li
                  key={name}
                  aria-setsize={results.length}
                  aria-posinset={i + 1}
                  className="absolute inset-x-0 top-0"
                  style={{ height: rowHeight, transform: `translateY(${i * rowHeight}px)` }}
                >
                  <Link
                    href={editorHref(name)}
                    data-index={i}
                    tabIndex={i === tabRow ? 0 : -1}
                    aria-current={name === current ? "page" : undefined}
                    // Prefetched on intent, not as rows scroll by.
                    prefetch={false}
                    onPointerEnter={() => router.prefetch(editorHref(name))}
                    onFocus={() => {
                      setActive(i);
                      router.prefetch(editorHref(name));
                    }}
                    onNavigate={(event) => {
                      event.preventDefault();
                      open(name);
                    }}
                    className="flex h-full items-center truncate rounded-md px-2.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:-outline-offset-2 aria-[current=page]:bg-surface-2 aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_2px_0_0_var(--accent)]"
                  >
                    {name}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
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
        {open && <IconList current={current} rowHeight={44} autoFocus />}
      </dialog>
    </>
  );
}
