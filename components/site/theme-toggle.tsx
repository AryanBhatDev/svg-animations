"use client";

import { type MouseEvent, useRef, useSyncExternalStore } from "react";
import { AnimatedIcon, type IconHandle } from "@/lib/engine";
import { SITE_ICONS } from "@/lib/site-icons";
import { DEFAULT_THEME, getTheme, setTheme, subscribeTheme } from "@/lib/theme";

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
  const next = theme === "dark" ? "light" : "dark";
  const sun = useRef<IconHandle>(null);
  const moon = useRef<IconHandle>(null);

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    // The page flips instantly, so the button flips with it: no colour
    // transition on the swap frame (it would leave the icon on its old tile).
    const button = event.currentTarget;
    button.style.transition = "none";
    setTheme(next);
    requestAnimationFrame(() => requestAnimationFrame(() => (button.style.transition = "")));
    // The icon you switched to makes its one move (the Engine skips it under reduced motion).
    (next === "dark" ? sun : moon).current?.play();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className="btn btn-quiet btn-icon"
    >
      {/* Icons follow the DOM attribute via CSS, so the first paint is right. */}
      <AnimatedIcon
        ref={sun}
        {...SITE_ICONS.sun}
        size={18}
        aria-hidden="true"
        className="hidden dark:block"
      />
      <AnimatedIcon
        ref={moon}
        {...SITE_ICONS.moon}
        size={18}
        aria-hidden="true"
        className="block dark:hidden"
      />
    </button>
  );
}
