import { expect, it } from "vitest";
import {
  followFingers,
  limitFrame,
  moveFrame,
  placeImage,
  wholeImageZoom,
  zoomFrame,
  zoomRange,
  type Frame,
} from "./framing";

const framed = { image: { width: 400, height: 200 }, area: { width: 100, height: 100 } };
const start: Frame = { centerX: 0.5, centerY: 0.5, zoom: 1 };

/** Pixel of the image seen at a position of the boards. */
function pixelAt(frame: Frame, x: number, y: number) {
  const { left, top, mmPerPixel } = placeImage(framed, frame);
  return [(x - left) / mmPerPixel, (y - top) / mmPerPixel];
}

it("fills the boards at zoom 1, and shows the whole image below", () => {
  expect(placeImage(framed, start)).toEqual({ left: -50, top: 0, mmPerPixel: 0.5 });
  expect(wholeImageZoom(framed)).toBe(0.5);
  const whole = placeImage(framed, { ...start, zoom: 0.5 });
  expect(whole).toEqual({ left: 0, top: 25, mmPerPixel: 0.25 });
});

it("moves with the finger, and stops at the edges of the image", () => {
  const moved = moveFrame(framed, start, { x: 20, y: 30 });
  expect(placeImage(framed, moved)).toMatchObject({ left: -30, top: 0 });
  expect(placeImage(framed, moveFrame(framed, start, { x: 999, y: 0 })).left).toBeCloseTo(0);
  // Smaller than the boards: stays inside
  const small = { ...start, zoom: 0.25 };
  expect(placeImage(framed, moveFrame(framed, small, { x: 999, y: -999 }))).toMatchObject({
    left: 50,
    top: 0,
  });
});

it("keeps the same point in place when zooming", () => {
  const zoomed = zoomFrame(framed, start, 3, { x: 30, y: 60 });
  expect(zoomed.zoom).toBe(3);
  const [x, y] = pixelAt(start, 30, 60);
  expect(pixelAt(zoomed, 30, 60)[0]).toBeCloseTo(x!);
  expect(pixelAt(zoomed, 30, 60)[1]).toBeCloseTo(y!);
});

it("follows two fingers", () => {
  const fingers = { distance: 20, middle: { x: 50, y: 50 } };
  const next = followFingers(
    framed,
    { frame: start, fingers },
    { distance: 40, middle: { x: 60, y: 45 } },
  );
  expect(next.zoom).toBe(2);
  expect(pixelAt(next, 60, 45)[0]).toBeCloseTo(200);
  expect(pixelAt(next, 60, 45)[1]).toBeCloseTo(100);
});

it("stays within the limits, even with another shape of boards", () => {
  const { min, max } = zoomRange(framed);
  expect(limitFrame(framed, { ...start, zoom: 0 }).zoom).toBe(min);
  expect(limitFrame(framed, { ...start, zoom: 99 }).zoom).toBe(max);
  const wide = { ...framed, area: { width: 400, height: 100 } };
  const { left, top } = placeImage(wide, limitFrame(wide, { ...start, centerY: 0 }));
  expect([left, top]).toEqual([0, 0]);
});
