import { expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { defaultPalette } from "../data/palette";
import { buildPalette, NO_PALETTE_CHANGES } from "./beadPalette";
import { createBlankPattern, createPattern } from "./pattern";
import type { BeadColor } from "./types";
import { beadCells, colorCells, layoutPicture, previewCells } from "./picture";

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

it("previews the beads, or the pure colors when no bead is ticked", () => {
  const palette = buildPalette(defaultPalette, NO_PALETTE_CHANGES);
  const none = palette.map((bead) => ({ ...bead, ticked: false }));
  const star = palette.find(({ shape }) => shape === "star")!;
  const hexOf = (id: string) => palette.find((bead) => bead.id === id)!.hex;
  const { rows } = createBlankPattern(board);
  rows[0] = rows[0]!.map((_slot, col) => ["#fe0000", "#010101", "#0000fe", "#fe0000"][col] ?? null);
  const pattern = createPattern(board, { boardsX: 1, boardsY: 1 }, rows);
  const idOf = (hex: string) => pattern.sourceColors.find((color) => color.hex === hex)!.id;
  pattern.colorMapping = { [idOf("#010101")]: star.id, [idOf("#0000fe")]: null };
  pattern.overrides = { "0,3": null };

  const [beads] = previewCells(pattern, palette);
  expect(beads!.slice(0, 5)).toMatchObject([
    { hex: hexOf("1-1"), shape: "round" },
    { hex: star.hex, shape: "star" },
    null,
    null,
    null,
  ]);
  const [colors] = previewCells(pattern, none);
  expect(colors!.map((cell) => cell?.hex).slice(0, 5)).toEqual([
    "#fe0000",
    "#010101",
    undefined,
    undefined,
    undefined,
  ]);
});
