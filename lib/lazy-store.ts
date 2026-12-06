/**
 * A value fetched once, on first `load()`, and shared by everyone who reads
 * it: null until it lands, then the value (fetched again only after a
 * failure). Shaped for `useSyncExternalStore(store.subscribe, store.get)`.
 *
 * A fetch cache, not saved view state, so a module-level store of one is
 * fine under site rule 4: it holds static build output, never a query or
 * scroll position that should die with its page.
 */
export function createLazyStore<T>(fetchAll: () => Promise<T>) {
  let value: T | null = null;
  let pending: Promise<T> | undefined;
  const listeners = new Set<() => void>();

  return {
    get: (): T | null => value,
    load(): Promise<T> {
      pending ??= fetchAll().then(
        (loaded) => {
          value = loaded;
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

/** A store of a static JSON file on this site (`createLazyStore` over `fetch(path)`). */
export function createJsonStore<T>(path: string) {
  return createLazyStore<T>(async () => {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response.json();
  });
}
