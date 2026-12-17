/**
 * Day and night, across the whole site.
 *
 * The mode lives on <html data-mode="day|night">. A tiny script in the root
 * layout (MODE_SCRIPT) sets it before the first paint, so a page never
 * flashes the wrong palette: a remembered manual choice wins, otherwise the
 * visitor's own clock decides (day from 7am to 7pm).
 *
 * Pages read the mode through CSS ([data-mode="night"] ...) and canvases
 * listen for "recodd:mode" to repaint.
 */

export type Mode = "day" | "night";

export const MODE_KEY = "recodd:mode";
export const MODE_EVENT = "recodd:mode";

/** Runs inline in <head>. Kept small and dependency free on purpose. */
export const MODE_SCRIPT = `(function(){try{var m=localStorage.getItem("${MODE_KEY}");if(m!=="day"&&m!=="night"){var h=new Date().getHours();m=h>=7&&h<19?"day":"night"}document.documentElement.dataset.mode=m}catch(e){document.documentElement.dataset.mode="night"}})();`;

export function currentMode(): Mode {
  if (typeof document === "undefined") return "night";
  return document.documentElement.dataset.mode === "day" ? "day" : "night";
}

/** A manual choice: applied straight away, remembered, announced. */
export function setMode(mode: Mode) {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Colours ease across for a moment; with reduced motion they switch at once.
  if (!reduced) {
    root.classList.add("mode-fade");
    window.setTimeout(() => root.classList.remove("mode-fade"), 700);
  }
  root.dataset.mode = mode;
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* the choice lasts for this page only */
  }
  window.dispatchEvent(new CustomEvent(MODE_EVENT, { detail: mode }));
}

export function onModeChange(fn: (mode: Mode) => void): () => void {
  const local = (e: Event) => fn((e as CustomEvent).detail as Mode);
  const other = (e: StorageEvent) => {
    if (e.key !== MODE_KEY || (e.newValue !== "day" && e.newValue !== "night")) return;
    document.documentElement.dataset.mode = e.newValue;
    fn(e.newValue);
  };
  window.addEventListener(MODE_EVENT, local);
  window.addEventListener("storage", other);
  return () => {
    window.removeEventListener(MODE_EVENT, local);
    window.removeEventListener("storage", other);
  };
}
