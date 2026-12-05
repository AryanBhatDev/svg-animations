"use client";
import { usePathname } from "next/navigation";
import { createContext, use, useEffect, useSyncExternalStore } from "react";
import type { IconSummary } from "@/lib/icon-search";
import { IconList, IconListDialog } from "./icon-list";
import { createSummaryStore, SUMMARIES_PATH } from "./summaries";

// The editor shell's client side: the icon summaries (fetched once, from a
// static file: ./summaries.ts), and the sidebar list, which reads the open
// icon from the pathname.

const store = createSummaryStore(async () => {
  const response = await fetch(SUMMARIES_PATH);
  if (!response.ok) throw new Error(`${SUMMARIES_PATH}: ${response.status}`);
  return response.json();
});

/** Every icon's summary once loaded (null before, and on the server), and how many there are. */
export type Summaries = { icons: readonly IconSummary[] | null; total: number };

export const IconSummaries = createContext<Summaries>({ icons: null, total: 0 });

export function IconSummariesProvider({ total, children }: { total: number; children: React.ReactNode }) {
  const icons = useSyncExternalStore(store.subscribe, store.get, () => null);
  useEffect(() => {
    // A failed load leaves the list empty; the next editor visit tries again.
    store.load().catch(() => {});
  }, []);
  return <IconSummaries value={{ icons, total }}>{children}</IconSummaries>;
}

/** The icon whose editor is open: `/icons/<name>`. */
export function useCurrentIcon() {
  const pathname = usePathname();
  return decodeURIComponent(pathname.split("/").filter(Boolean)[1] ?? "");
}

/** The desktop sidebar: every icon, with the open one marked current. */
export function EditorSidebar() {
  return <IconList {...use(IconSummaries)} current={useCurrentIcon()} />;
}

/** The phone's "Icons" button and dialog, over the same summaries. */
export function EditorIconDialog() {
  return <IconListDialog {...use(IconSummaries)} current={useCurrentIcon()} />;
}
