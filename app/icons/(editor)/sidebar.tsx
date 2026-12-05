"use client";
import { usePathname } from "next/navigation";
import { createContext, use } from "react";
import type { IconSummary } from "@/lib/icon-search";
import { IconList, IconListDialog } from "./icon-list";

// The editor shell's client side: the icon summaries the layout sends once,
// and the sidebar list, which reads the open icon from the pathname.

export const IconSummaries = createContext<readonly IconSummary[]>([]);

export function IconSummariesProvider({ icons, children }: { icons: readonly IconSummary[]; children: React.ReactNode }) {
  return <IconSummaries value={icons}>{children}</IconSummaries>;
}

/** The icon whose editor is open: `/icons/<name>`. */
export function useCurrentIcon() {
  const pathname = usePathname();
  return decodeURIComponent(pathname.split("/").filter(Boolean)[1] ?? "");
}

/** The desktop sidebar: every icon, with the open one marked current. */
export function EditorSidebar() {
  return <IconList icons={use(IconSummaries)} current={useCurrentIcon()} />;
}

/** The phone's "Icons" button and dialog, over the same summaries. */
export function EditorIconDialog() {
  return <IconListDialog icons={use(IconSummaries)} current={useCurrentIcon()} />;
}
