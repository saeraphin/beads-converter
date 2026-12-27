import { expect, it } from "vitest";
import type { Drawing } from "./drawing";
import { neighbors } from "./geometry";
import { mergeIsolatedBeads } from "./isolatedBeads";
import { createRandom } from "./testing/images";

const [R, B, W] = ["#d02530", "#2f6fe0", "#ffffff"] as const;

it("gives an isolated bead the main color around it", () => {
  const drawing: Drawing = [
    [R, R, R],
    [R, B],
    [R, W, W],
  ];
  expect(mergeIsolatedBeads(drawing)).toEqual([
    [R, R, R],
    [R, R],
    [R, W, W],
  ]);
});

it("keeps pairs, empty slots, and beads alone on the board", () => {
  const drawing: Drawing = [
    [R, R, null, B],
    [R, null, null],
    [B, B, null, null],
  ];
  expect(mergeIsolatedBeads(drawing)).toEqual(drawing);
});

it("leaves no isolated bead, in a single pass", () => {
  const random = createRandom(7);
  const palette = [R, B, W, "#111111", "#4caf50"];
  const noise: Drawing = Array.from({ length: 26 }, (_row, row) =>
    Array.from({ length: 22 - (row % 2) }, () => palette[Math.floor(random() * palette.length)]!),
  );
  const merged = mergeIsolatedBeads(noise);
  const isolated = merged.flatMap((colors, row) =>
    colors.filter(
      (color, col) =>
        !neighbors({ row, col }).some((slot) => merged[slot.row]?.[slot.col] === color),
    ),
  );
  expect(isolated).toEqual([]);
});
