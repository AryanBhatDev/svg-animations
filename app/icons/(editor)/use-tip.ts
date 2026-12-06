import { useCallback, useEffect, useRef, useState } from "react";

/** How long a resting pointer waits for the first tip: a sweep across the grid shows none. */
export const TIP_DELAY = 400;
/** After a tip closes, the next one a pointer asks for within this window opens at once. */
export const TIP_GRACE = 300;

export type ShownTip<T> = { value: T; instant: boolean };

/**
 * Tooltip timing. A pointer's first tip waits TIP_DELAY and animates in; once
 * one is open (or just closed), moving to the next tile shows its tip at once
 * with no animation, so reading along a row feels immediate. Keyboard focus
 * never waits or animates (a keyboard action is repeated too often to animate).
 */
export function useTip<T>() {
  const [tip, setTip] = useState<ShownTip<T> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const open = useRef(false);
  const closedAt = useRef(-Infinity);

  const show = useCallback((value: T, via: "pointer" | "focus") => {
    clearTimeout(timer.current);
    if (via === "focus" || open.current || performance.now() - closedAt.current < TIP_GRACE) {
      open.current = true;
      setTip({ value, instant: true });
      return;
    }
    timer.current = setTimeout(() => {
      open.current = true;
      setTip({ value, instant: false });
    }, TIP_DELAY);
  }, []);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    if (open.current) closedAt.current = performance.now();
    open.current = false;
    setTip(null);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { tip, show, hide };
}
