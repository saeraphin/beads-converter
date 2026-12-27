import { expect, it } from "vitest";
import { scrollToCenter, viewCenter } from "./zoom";

it("keeps the same point in the middle when the size changes", () => {
  const center = viewCenter({ scroll: 100, visible: 300, total: 600 });
  const scroll = scrollToCenter(center, { visible: 300, total: 1200 });
  expect(viewCenter({ scroll, visible: 300, total: 1200 })).toBeCloseTo(center);
  expect(scrollToCenter(center, { visible: 300, total: 300 })).toBe(0);
  expect(viewCenter({ scroll: 0, visible: 0, total: 0 })).toBe(0.5);
});
