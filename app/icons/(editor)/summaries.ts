// The editor's icon list data: every icon's summary (name, search terms,
// still art), in one static JSON file prerendered at build
// (./summaries.json/route.ts), fetched once per page load.
//
// It used to come down in the editor layout's RSC payload. A switch between
// icons can need the whole route's payload rather than only the page segment
// (once the route's App Shell is cached, Next serves a later switch with a
// navigation request, and a fully static route answers it with the full
// prerendered payload), so 300 icons' art rode along on every switch: 31 KB
// gzip each. Out of the payload, a switch carries only the open icon.
import type { IconSummary } from "@/lib/icon-search";

export const SUMMARIES_PATH = "/icons/summaries.json";

/** Holds the summaries: null until `load()` has fetched them (once; again only after a failure). */
export function createSummaryStore(fetchAll: () => Promise<readonly IconSummary[]>) {
  let summaries: readonly IconSummary[] | null = null;
  let pending: Promise<readonly IconSummary[]> | undefined;
  const listeners = new Set<() => void>();

  return {
    get: (): readonly IconSummary[] | null => summaries,
    load(): Promise<readonly IconSummary[]> {
      pending ??= fetchAll().then(
        (loaded) => {
          summaries = loaded;
          listeners.forEach((listener) => listener());
          return loaded;
        },
        (error: unknown) => {
          pending = undefined;
          throw error;
        },
      );
      return pending;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
