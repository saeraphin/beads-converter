import { onPageShown } from "./pageLifecycle";

/** One hour. */
const CHECK_INTERVAL_MS = 3_600_000;

/**
 * Looks for a new version when the app comes back to the front, at most once an hour. An
 * installed app can stay open for days, and browsers only look when it starts. Offline,
 * nothing happens: the app keeps running from its own copy, and the next return tries again.
 */
export function checkForUpdates(registration: Pick<ServiceWorkerRegistration, "update">): void {
  // The browser has just looked, to register the service worker
  let lastCheck = Date.now();
  onPageShown(() => {
    const start = Date.now();
    if (start - lastCheck < CHECK_INTERVAL_MS) return;
    registration.update().then(
      () => (lastCheck = start),
      () => {},
    );
  });
}
