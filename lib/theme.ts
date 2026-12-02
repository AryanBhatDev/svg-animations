export type Theme = "dark" | "light";

/** What the server renders; the head script replaces it with the saved or system theme before paint. */
export const DEFAULT_THEME: Theme = "dark";
export const THEME_STORAGE_KEY = "quiver-theme";

/**
 * Runs in <head> before first paint and sets <html data-theme>: the visitor's
 * saved theme if there is one, otherwise the system's (`prefers-color-scheme`).
 * While nothing is saved it keeps following the system live, swapping in one
 * frame like setTheme. Kept tiny and dependency-free because it is inlined.
 */
export const themeScript = `(function(){var d=document.documentElement,m=window.matchMedia&&matchMedia("(prefers-color-scheme: light)");function s(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}return t==="light"||t==="dark"?t:null}function a(){d.setAttribute("data-theme",s()||(m&&m.matches?"light":"dark"))}a();if(m&&m.addEventListener)m.addEventListener("change",function(){if(s())return;d.classList.add("theme-swap");a();requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.remove("theme-swap")})})})})()`;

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
