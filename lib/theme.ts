export type Theme = "dark" | "light";

export const DEFAULT_THEME: Theme = "dark";
export const THEME_STORAGE_KEY = "quiver-theme";

/**
 * Runs in <head> before first paint: restores the visitor's saved theme onto
 * <html data-theme>. Kept tiny and dependency-free because it is inlined.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export function getTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "light"
    ? "light"
    : "dark";
}

/** Swaps in flight; the last one to finish lets transitions run again. */
let swaps = 0;

/**
 * Switches the theme in one frame: `theme-swap` on <html> holds every
 * transition off (globals.css) until two frames after the colours change, so
 * elements with their own colour transitions don't ripple into the new theme.
 */
export function setTheme(theme: Theme) {
  const html = document.documentElement;
  html.classList.add("theme-swap");
  swaps++;
  html.setAttribute("data-theme", theme);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (--swaps === 0) html.classList.remove("theme-swap");
    }),
  );
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage blocked: the choice lasts for this page view only.
  }
}

/** Calls `onChange` whenever <html data-theme> changes (from any source). */
export function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}
