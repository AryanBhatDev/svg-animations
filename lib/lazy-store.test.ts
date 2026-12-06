import { describe, expect, it, vi } from "vitest";
import { createLazyStore } from "./lazy-store";

describe("createLazyStore", () => {
  it("holds nothing until loaded, then the fetched value, and tells its listeners", async () => {
    const store = createLazyStore(async () => ({ bell: 1 }));
    const listener = vi.fn();
    store.subscribe(listener);
    expect(store.get()).toBeNull();
    await store.load();
    expect(store.get()).toEqual({ bell: 1 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("fetches once however many callers ask", async () => {
    const fetchAll = vi.fn(async () => ["bell"]);
    const store = createLazyStore(fetchAll);
    await Promise.all([store.load(), store.load(), store.load()]);
    await store.load();
    expect(fetchAll).toHaveBeenCalledTimes(1);
  });

  it("tries again after a failure", async () => {
    const fetchAll = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(["bell"]);
    const store = createLazyStore<string[]>(fetchAll);
    await expect(store.load()).rejects.toThrow("offline");
    expect(store.get()).toBeNull();
    await store.load();
    expect(store.get()).toEqual(["bell"]);
    expect(fetchAll).toHaveBeenCalledTimes(2);
  });

  it("stops telling a listener once it unsubscribes", async () => {
    const store = createLazyStore(async () => 1);
    const listener = vi.fn();
    store.subscribe(listener)();
    await store.load();
    expect(listener).not.toHaveBeenCalled();
  });
});
