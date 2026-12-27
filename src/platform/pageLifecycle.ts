/** Runs when the page goes to the background: on phones, the last chance before it is closed. */
export function onPageHidden(callback: () => void): void {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") callback();
  });
  window.addEventListener("pagehide", callback);
}
