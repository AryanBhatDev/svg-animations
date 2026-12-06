"use client";
import { type RefObject, useEffect, useRef } from "react";

/**
 * Keyboard focus for a virtual list or grid whose items carry `data-index`:
 * the returned function focuses an item now if it is drawn, or as soon as the
 * virtual window draws it (after the scroll that brings it in). The caller
 * scrolls; this only focuses, without scrolling again.
 */
export function useRovingFocus(scope: RefObject<HTMLElement | null>) {
  const pending = useRef<number | null>(null);

  const itemAt = (index: number) => scope.current?.querySelector<HTMLElement>(`[data-index="${index}"]`) ?? null;

  // Runs after every render: the one that draws a deferred item focuses it.
  useEffect(() => {
    if (pending.current === null) return;
    const item = itemAt(pending.current);
    if (!item) return;
    pending.current = null;
    item.focus({ preventScroll: true });
  });

  return (index: number) => {
    const item = itemAt(index);
    pending.current = item ? null : index;
    item?.focus({ preventScroll: true });
  };
}
