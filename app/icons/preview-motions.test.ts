import { describe, expect, it, vi } from "vitest";
import { getIconPreviews } from "@/lib/catalog";
import { createMotionStore, previewMotionsFor } from "./preview-motions";

const bell = getIconPreviews().find((icon) => icon.name === "bell")!;
const table = previewMotionsFor(getIconPreviews());

describe("previewMotionsFor", () => {
  it("keys every icon's motion and own defaults by name, and nothing else", () => {
    expect(Object.keys(table)).toHaveLength(getIconPreviews().length);
    expect(table.bell).toEqual({ motion: bell.motion, defaults: bell.defaults });
  });
});

describe("createMotionStore", () => {
  it("knows no motion until it has loaded, then every icon's", async () => {
    const store = createMotionStore(async () => table);
    expect(store.get("bell")).toBeUndefined();
    await store.load();
    expect(store.get("bell")).toEqual(table.bell);
    expect(store.get("not-an-icon")).toBeUndefined();
  });

  it("fetches once however many tiles ask, and tells its subscribers when it lands", async () => {
    const fetchAll = vi.fn(async () => table);
    const store = createMotionStore(fetchAll);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    await Promise.all([store.load(), store.load(), store.load()]);
    await store.load();
    expect(fetchAll).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("tries again after a failed fetch", async () => {
    const fetchAll = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(table);
    const store = createMotionStore(fetchAll);
    await expect(store.load()).rejects.toThrow("offline");
    expect(store.get("bell")).toBeUndefined();
    await store.load();
    expect(store.get("bell")).toEqual(table.bell);
    expect(fetchAll).toHaveBeenCalledTimes(2);
  });
});
