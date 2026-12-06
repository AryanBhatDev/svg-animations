"use client";
import { useRouter } from "next/navigation";
import { createContext, use, useLayoutEffect, useMemo, useState } from "react";
import type { IconEntry } from "@/lib/catalog";

// How a page hands its icon to the workbench its layout renders.
//
// The workbench (playground, controls, code) lives in the layout so its DOM
// survives switching icons, but a layout can't take a page's data, and the
// layout must not send every icon's full entry (site rule 3). So each page
// renders <EditorIcon icon>, which writes its entry into a per-provider cache
// while rendering. The layout renders the workbench after the page, so in
// tree order the entry is already there on the server (prerender) and on
// client navigations, and the workbench renders inline in the static HTML.
//
// Hydration is the exception: Next wraps the page in <Activity>, which
// hydrates after its siblings, so the workbench hydrates first. For that one
// render it reads the entry from the JSON script EditorIcon also renders (the
// server HTML is there to read). A Suspense boundary instead would make React
// stream the big workbench out of the shell and reveal it late (an empty
// first paint).

/** A page's icon and which visit of it this is. */
export type EditorVisit = {
  icon: IconEntry;
  /**
   * The page segment's `useRouter().bfcacheId`: new on a push or replace to
   * the icon, the same on Back/Forward. (The layout's own is fixed.)
   */
  visit: string;
};

type Waiter = { promise: Promise<void>; resolve: () => void };

class EditorStore {
  private entries = new Map<string, EditorVisit>();
  private waiters = new Map<string, Waiter>();
  /** The visit the workbench last rendered (see EditorIcon's effect). */
  shown: string | null = null;
  /** Re-renders the workbench (set by the provider). */
  refresh: () => void = () => {};

  /** A cache write: idempotent and safe during render. */
  put(entry: EditorVisit) {
    const name = entry.icon.name;
    const old = this.entries.get(name);
    if (old?.icon !== entry.icon || old.visit !== entry.visit) this.entries.set(name, entry);
    this.waiters.get(name)?.resolve();
    this.waiters.delete(name);
  }

  /** Whether a page has handed over the icon (or the server HTML carries it). */
  has(name: string): boolean {
    return name !== "" && (this.entries.has(name) || fromHtml(name) !== undefined);
  }

  /** The entry, or a promise of it for `use()` while the page hasn't rendered. */
  read(name: string): EditorVisit | Promise<void> {
    const entry = this.entries.get(name) ?? fromHtml(name);
    if (entry) return entry;
    let waiter = this.waiters.get(name);
    if (!waiter) {
      let resolve!: () => void;
      const promise = new Promise<void>((r) => (resolve = r));
      waiter = { promise, resolve };
      this.waiters.set(name, waiter);
    }
    return waiter.promise;
  }
}

const Store = createContext<EditorStore | null>(null);
const Tick = createContext(0);

export function EditorStoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState(() => new EditorStore());
  const [tick, setTick] = useState(0);
  // A stable setter; assigning it during render is idempotent.
  // eslint-disable-next-line react-hooks/immutability
  store.refresh = () => setTick((n) => n + 1);
  return (
    <Store value={store}>
      <Tick value={tick}>{children}</Tick>
    </Store>
  );
}

function useStore() {
  const store = use(Store);
  if (!store) throw new Error("EditorStoreProvider is missing");
  return store;
}

/** The entry the server rendered into the page, while hydrating (see above). */
function fromHtml(name: string): EditorVisit | undefined {
  if (typeof document === "undefined") return;
  const script = document.querySelector<HTMLScriptElement>(`script[data-editor-icon="${CSS.escape(name)}"]`);
  // (The visit is unknown here; EditorIcon's effect brings the real one.)
  return script ? { icon: JSON.parse(script.textContent!), visit: "" } : undefined;
}

/** A page's part of the editor: registers its icon; renders it only as data. */
export function EditorIcon({ icon }: { icon: IconEntry }) {
  const store = useStore();
  const { bfcacheId } = useRouter();
  store.put({ icon, visit: bfcacheId });
  const key = visitKey(icon.name, bfcacheId);
  // A push to the icon already open changes only the page's bfcacheId, which
  // the workbench doesn't subscribe to: have it render the new visit.
  useLayoutEffect(() => {
    if (store.shown !== key) store.refresh();
  }, [store, key]);
  // `<` escaped, so the JSON can never close the script.
  const json = useMemo(() => JSON.stringify(icon).replace(/</g, "\\u003c"), [icon]);
  return <script type="application/json" data-editor-icon={icon.name} dangerouslySetInnerHTML={{ __html: json }} />;
}

/**
 * Whether the icon's page has rendered: false for a hidden or not-found tree
 * (no page hands an icon over), and for a page not streamed in yet (its
 * EditorIcon then re-renders the workbench).
 */
export function useEditorHas(name: string): boolean {
  const store = useStore();
  use(Tick);
  return store.has(name);
}

/**
 * The open icon's entry. Suspends only if neither the page nor the HTML has
 * it yet (a streamed dev render; the shell then waits for the page).
 */
export function useEditorVisit(name: string): EditorVisit {
  const store = useStore();
  use(Tick);
  const entry = store.read(name);
  if (entry instanceof Promise) {
    use(entry);
    throw new Error("unreachable");
  }
  return entry;
}

/**
 * Tells EditorIcon which visit the workbench rendered. Written during render
 * (a cache write), because EditorIcon's effects run before the workbench's.
 */
export function useShownVisit(key: string) {
  const store = useStore();
  // eslint-disable-next-line react-hooks/immutability
  store.shown = key;
}

export const visitKey = (name: string, visit: string) => `${name}\u0000${visit}`;

/** Whether a visit key carries its real visit (not hydration's unknown one). */
export const knownVisit = (key: string) => !key.endsWith("\u0000");
