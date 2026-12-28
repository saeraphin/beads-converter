/** The app can be open in several tabs or windows, which share the same storage. */
const channel =
  typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("beads-converter");

/** Tells the other tabs that the saved creations changed. */
export function announceChange(): void {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a channel has no origin argument
  channel?.postMessage(null);
}

export function onOtherTabChange(callback: () => void): void {
  channel?.addEventListener("message", callback);
}
