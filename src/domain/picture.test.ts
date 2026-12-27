import { expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { createBlankPattern } from "./pattern";
import type { BeadColor } from "./types";
import { beadCells, colorCells, layoutPicture } from "./picture";

const options = {
  pixelsPerMm: 10,
  maxPixels: 1_000_000,
  marginMm: 5,
  beadGapMm: 0,
  symbolSizeMm: 3,
};

it("crops the image to the beads", () => {
  const { rows } = createBlankPattern(board);
  rows[4]![6] = "#ff0000";
  rows[4]![7] = "#00ff00";
  expect(layoutPicture(board, colorCells(rows), options)).toMatchObject({
    width: 200,
    height: 150,
    beadRadius: 25,
    beads: [
      { x: 75, y: 75, hex: "#ff0000", shape: "round", finish: "opaque", symbol: null },
      { x: 125, y: 75, hex: "#00ff00" },
    ],
  });
});

it("reduces the scale of large patterns", () => {
  const rows = createBlankPattern(board, 4, 4).rows.map((row) => row.map(() => "#ff0000"));
  const picture = layoutPicture(board, colorCells(rows), options)!;
  expect(picture.width * picture.height).toBeLessThanOrEqual(options.maxPixels);
  expect(picture.width / picture.height).toBeCloseTo(450 / 461, 2);
});

it("has no image without beads", () => {
  expect(layoutPicture(board, colorCells(createBlankPattern(board).rows), options)).toBeNull();
});

it("keeps the shape of beads, and their symbol on request", () => {
  const star: BeadColor = { id: "4-1", hex: "#E70012", shape: "star", finish: "opaque" };
  const cell = { hex: "#E70012", shape: "star", finish: "opaque" };
  const symbols = new Map([["4-1", "A"]]);
  expect(beadCells([[null, star]], symbols)).toEqual([[null, { ...cell, symbol: "A" }]]);
  expect(beadCells([[star]], null)).toEqual([[{ ...cell, symbol: null }]]);
});
