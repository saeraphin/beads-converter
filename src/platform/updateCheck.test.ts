import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { onPageShown } from "./pageLifecycle";
import { checkForUpdates } from "./updateCheck";

vi.mock("./pageLifecycle", () => ({ onPageShown: vi.fn<(callback: () => void) => void>() }));

const MINUTE_MS = 60_000;
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("looks for a new version once an hour, and again after a failure", async () => {
  const update = vi.fn<ServiceWorkerRegistration["update"]>();
  update.mockResolvedValue({} as ServiceWorkerRegistration);
  checkForUpdates({ update });
  const showPage = vi.mocked(onPageShown).mock.lastCall![0];
  const comeBackAfter = async (minutes: number) => {
    await vi.advanceTimersByTimeAsync(minutes * MINUTE_MS);
    showPage();
    await vi.advanceTimersByTimeAsync(0);
    return update.mock.calls.length;
  };

  expect(await comeBackAfter(59)).toBe(0);
  expect(await comeBackAfter(1)).toBe(1);
  expect(await comeBackAfter(30)).toBe(1);

  update.mockRejectedValueOnce(new TypeError("offline"));
  expect(await comeBackAfter(30)).toBe(2);
  expect(await comeBackAfter(1)).toBe(3);
  expect(await comeBackAfter(1)).toBe(3);
});
