import { expect, it } from "vitest";
import { pinchOf, pinchZoom, scrollToShare, shareAt, stepZoom, wheelZoom } from "./zoom";

const finger = (clientX: number, clientY: number) => ({ clientX, clientY });

it("keeps the same point in place when the size changes", () => {
  const share = shareAt(100, 150, 600);
  const scroll = scrollToShare(share, 150, 1200);
  expect(shareAt(scroll, 150, 1200)).toBeCloseTo(share);
  expect(scrollToShare(share, 150, 300)).toBe(0);
  expect(shareAt(0, 0, 0)).toBe(0.5);
});

it("goes to whole zooms with the buttons", () => {
  expect([1, 2.4, 3, 4].map((zoom) => stepZoom(zoom, 1))).toEqual([2, 3, 4, 4]);
  expect([1, 2.4, 3, 4].map((zoom) => stepZoom(zoom, -1))).toEqual([1, 2, 2, 3]);
});

it("follows the fingers, within the limits", () => {
  const start = pinchOf(finger(0, 0), finger(100, 0));
  expect(start).toEqual({ distance: 100, middle: { x: 50, y: 0 } });
  expect(pinchZoom(2, start, pinchOf(finger(0, 0), finger(0, 150)))).toBe(3);
  expect(pinchZoom(2, start, pinchOf(finger(0, 0), finger(10, 0)))).toBe(1);
  expect(pinchZoom(2, start, pinchOf(finger(0, 0), finger(900, 0)))).toBe(4);
  const same = pinchOf(finger(5, 5), finger(5, 5));
  expect(pinchZoom(2, same, same)).toBe(1);
});

it("zooms by small steps with a wheel, and comes back", () => {
  expect(wheelZoom(2, -100)).toBeCloseTo(2.57, 2);
  expect(wheelZoom(wheelZoom(2, -100), 100)).toBeCloseTo(2);
  expect(wheelZoom(2, -3)).toBeCloseTo(2.06, 2);
  expect(wheelZoom(1, 50)).toBe(1);
});
