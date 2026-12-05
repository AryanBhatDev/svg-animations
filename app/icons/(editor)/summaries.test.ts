import { describe, expect, it, vi } from "vitest";
import type { IconSummary } from "@/lib/icon-search";
import { createSummaryStore } from "./summaries";

const bell: IconSummary = { name: "bell", title: "Bell", tags: [], aliases: [], categories: [], art: [] };

describe("createSummaryStore", () => {
  it("is empty until loaded, then holds every summary and tells its listeners", async () => {
    const store = createSummaryStore(async () => [bell]);
    const listener = vi.fn();
    store.subscribe(listener);
    expect(store.get()).toBeNull();
    await store.load();
    expect(store.get()).toEqual([bell]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("fetches once however many callers ask", async () => {
    const fetchAll = vi.fn(async () => [bell]);
    const store = createSummaryStore(fetchAll);
    await Promise.all([store.load(), store.load(), store.load()]);
    await store.load();
    expect(fetchAll).toHaveBeenCalledTimes(1);
  });

  it("tries again after a failure", async () => {
    const fetchAll = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce([bell]);
    const store = createSummaryStore(fetchAll);
    await expect(store.load()).rejects.toThrow("offline");
    expect(store.get()).toBeNull();
    await store.load();
    expect(store.get()).toEqual([bell]);
  });
});
