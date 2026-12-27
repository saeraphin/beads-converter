import { expect, it } from "vitest";
import { referenceBoard } from "../data/boards";
import { defaultPalette } from "../data/palette";
import { buildPalette, NO_PALETTE_CHANGES } from "./beadPalette";
import { matchColors } from "./colorMatching";
import { connectedSlots, paintSlots, type Drawing } from "./drawing";
import { createBlankPattern, withDrawing } from "./pattern";

const RED = "#ff0000";
const BLUE = "#0000ff";
const blank = (boardsX = 1, boardsY = 1) => createBlankPattern(referenceBoard, boardsX, boardsY);
const count = (drawing: Drawing, color: string | null) =>
  drawing.flat().filter((slot) => slot === color).length;

it("paints and empties slots, and reuses what does not change", () => {
  const { rows } = blank();
  const painted = paintSlots(
    rows,
    [
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 21 },
      { row: -1, col: 0 },
      { row: 26, col: 0 },
    ],
    RED,
  );
  expect(count(painted, RED)).toBe(2);
  expect(count(rows, RED)).toBe(0);
  expect(painted[0]).toBe(rows[0]);
  expect(paintSlots(painted, [{ row: 1, col: 2 }], RED)).toBe(painted);
  expect(count(paintSlots(painted, [{ row: 1, col: 2 }], null), RED)).toBe(1);
});

it("finds the whole board when it is empty, seams included", () => {
  expect(connectedSlots(blank().rows, { row: 0, col: 0 })).toHaveLength(559);
  const { rows } = blank(2, 2);
  expect(connectedSlots(rows, { row: 51, col: 42 })).toHaveLength(rows.flat().length);
  expect(connectedSlots(rows, { row: 99, col: 0 })).toEqual([]);
});

it("stops at an outline, even a diagonal one", () => {
  // Smallest closed outline: the 6 neighbors of a slot
  const ring = [
    { row: 9, col: 9 },
    { row: 9, col: 10 },
    { row: 10, col: 9 },
    { row: 10, col: 11 },
    { row: 11, col: 9 },
    { row: 11, col: 10 },
  ];
  const outlined = paintSlots(blank().rows, ring, RED);
  expect(connectedSlots(outlined, { row: 10, col: 10 })).toEqual([{ row: 10, col: 10 }]);
  expect(connectedSlots(outlined, { row: 0, col: 0 })).toHaveLength(559 - 7);
  expect(connectedSlots(outlined, { row: 9, col: 9 })).toHaveLength(6);
});

it("keeps the bead choices when the drawing changes", () => {
  const start = blank();
  const red = withDrawing(start, paintSlots(start.rows, [{ row: 0, col: 0 }], RED));
  const chosen = { ...red, colorMapping: { [RED]: "1-6" } };
  const blue = withDrawing(chosen, paintSlots(chosen.rows, [{ row: 0, col: 0 }], BLUE));
  expect(blue.sourceColors).toEqual([{ id: BLUE, hex: BLUE }]);
  expect(blue.colorMapping).toEqual({ [RED]: "1-6" });
});

it("matches the color of every opaque round bead with this bead", () => {
  const palette = buildPalette(defaultPalette, NO_PALETTE_CHANGES);
  for (const bead of palette) {
    if (bead.shape !== "round" || bead.finish !== "opaque") continue;
    const start = blank();
    const rows = paintSlots(start.rows, [{ row: 0, col: 0 }], bead.hex.toLowerCase());
    expect(matchColors(withDrawing(start, rows), palette)[0]?.bead?.id).toBe(bead.id);
  }
});
