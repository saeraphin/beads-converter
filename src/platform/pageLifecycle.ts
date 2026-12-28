/** Runs when the page goes to the background: on phones, the last chance before it is closed. */
export function onPageHidden(callback: () => void): void {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") callback();
  });
  window.addEventListener("pagehide", callback);
}

/** Runs when the page comes back: it may have missed changes made in other tabs. */
export function onPageShown(callback: () => void): void {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") callback();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) callback();
  });
}
