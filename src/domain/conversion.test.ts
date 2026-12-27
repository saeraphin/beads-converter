import { describe, expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { cellAt, removeBackground, trimEmptyBorders, type CellGrid } from "./cellGrid";
import { colorDistance, toHex } from "./color";
import { mergeSimilarColors } from "./colorMerging";
import { extractDrawing, placeDrawing, suggestSettings, type PixelArtSettings } from "./conversion";
import { beadCenter, isSeamBead } from "./geometry";
import { pureColors } from "./pattern";
import type { PlacementMode } from "./placement";
import { createRandom, cellsFromText, fillEmpty, renderCells, sprite } from "./testing/images";

const RED = "#d91e2a";
const solid = (columns: number, rows: number): CellGrid => ({
  columns,
  rows,
  colors: Array<string>(columns * rows).fill(RED),
});

const span = (values: number[]) => Math.max(...values) - Math.min(...values);

/** Converts "true to pixels" unless told otherwise. */
function convert(cells: CellGrid, changes: Partial<PixelArtSettings> = {}) {
  const image = renderCells(cells, { cellSize: 20 });
  const settings = {
    ...suggestSettings(image, board, false).settings,
    grid: { cellSize: 20, offsetX: 0, offsetY: 0 },
    mode: "pixels" as const,
    ...changes,
  };
  return placeDrawing(extractDrawing(image, settings), settings, board);
}

describe("true to pixels", () => {
  it("places a 16 × 16 sprite bead for bead, with its exact colors", () => {
    const image = renderCells(sprite, { cellSize: 20 });
    const settings = { ...suggestSettings(image, board, false).settings, mode: "pixels" as const };
    const { pattern, lostCells, ...size } = placeDrawing(
      extractDrawing(image, settings),
      settings,
      board,
    );

    // Empty side columns are trimmed
    expect(size).toEqual({ columns: 14, rows: 16, skippedCells: 0 });
    expect(lostCells).toEqual([]);
    const [firstRow, firstColumn] = [5, 4 - 1];
    const placed = sprite.colors.map(
      (_color, index) =>
        pattern.rows[firstRow + Math.floor(index / 16)]![firstColumn + (index % 16)],
    );
    expect(placed).toEqual(sprite.colors);
    expect(new Set(pattern.sourceColors.map(({ hex }) => hex))).toEqual(
      new Set(sprite.colors.filter(Boolean)),
    );
    expect(pureColors(pattern).flat().filter(Boolean)).toHaveLength(
      sprite.colors.filter(Boolean).length,
    );
  });

  it("fits 21 columns and reports the pixels lost at 22", () => {
    expect(convert(solid(21, 26)).lostCells).toEqual([]);
    const { pattern, lostCells } = convert(solid(22, 26));
    expect(pattern.boardsX).toBe(1);
    expect(lostCells).toEqual(
      Array.from({ length: 13 }, (_cell, index) => ({ row: 2 * index + 1, column: 21 })),
    );
  });

  it("offers several boards and fills the seams", () => {
    const { pattern, lostCells } = convert(solid(32, 32));
    expect([pattern.boardsX, pattern.boardsY]).toEqual([2, 2]);
    expect(lostCells).toEqual([]);
    expect(pattern.rows.flat().filter(Boolean)).toHaveLength(32 * 32);
    const seams = pattern.rows.flatMap((row, r) =>
      row.filter((color, c) => color && isSeamBead(board, r, c, 2)),
    );
    expect(seams).toHaveLength(16);
  });

  it("reports what a smaller board or a shift cuts off", () => {
    const cropped = convert(solid(32, 26), { boards: { boardsX: 1, boardsY: 1 } });
    expect(cropped.lostCells).toHaveLength(32 * 26 - 559);
    expect(convert(solid(21, 26), { shiftRows: 1 }).lostCells).toHaveLength(21);
  });
});

describe("balanced", () => {
  const mode = "balanced";

  it("fits a plain drawing of 22 columns on one board without losing anything", () => {
    const { pattern, lostCells, skippedCells } = convert(solid(22, 26), { mode });
    expect(pattern.boardsX).toBe(1);
    expect(lostCells).toEqual([]);
    expect(skippedCells).toBe(13);
    expect(pattern.rows.flat().every(Boolean)).toBe(true);
  });

  it("centers every row of a symmetric drawing", () => {
    const { rows } = convert(solid(20, 26), { mode }).pattern;
    const middles = rows.map((row, r) => {
      const centers = row.flatMap((color, c) => (color ? [beadCenter(board, r, c).x] : []));
      return (Math.min(...centers) + Math.max(...centers)) / 2;
    });
    expect(new Set(middles).size).toBe(1);
  });

  it("keeps a symmetric drawing symmetric on every row", () => {
    const face = cellsFromText(
      ["...kk...", "..kwwk..", ".kwwwwk.", "kwkwwkwk", "kkkwwkkk", ".kk..kk."],
      { k: "#1c1c1e", w: "#fafaf7" },
    );
    for (const shiftRows of [0, 1]) {
      const { pattern, lostCells } = convert(face, { mode, shiftRows });
      expect(lostCells).toEqual([]);
      for (const row of pattern.rows) expect(row).toEqual(row.toReversed());
    }
  });

  it("fills the seams between boards", () => {
    const { pattern, lostCells, skippedCells } = convert(solid(44, 26), { mode });
    expect(pattern.boardsX).toBe(2);
    expect(lostCells).toEqual([]);
    expect(skippedCells).toBe(13);
    expect(pattern.rows.flat().every(Boolean)).toBe(true);
  });

  it("still reports what a crop or a shift cuts off", () => {
    const cropped = convert(solid(32, 26), { mode, boards: { boardsX: 1, boardsY: 1 } });
    expect(cropped.lostCells.length + cropped.skippedCells).toBe(32 * 26 - 559);
    expect(cropped.skippedCells).toBe(13);
    expect(convert(solid(22, 26), { mode, shiftRows: 1 }).lostCells).toHaveLength(22);
  });

  it("is the default style", () => {
    const image = renderCells(sprite, { cellSize: 20 });
    expect(suggestSettings(image, board, false).settings.mode).toBe(mode);
  });

  it("matches true to pixels when nothing repeats", () => {
    const checkerboard = cellsFromText(
      Array.from({ length: 20 }, (_row, row) => (row % 2 ? "rk" : "kr").repeat(10)),
      { r: RED, k: "#1c1c1e" },
    );
    expect(convert(checkerboard, { mode }).pattern).toEqual(convert(checkerboard).pattern);
  });
});

describe("true to proportions", () => {
  const diameter = 20;
  const circle: CellGrid = {
    columns: diameter,
    rows: diameter,
    colors: Array.from({ length: diameter ** 2 }, (_cell, index) => {
      const x = (index % diameter) + 0.5 - diameter / 2;
      const y = Math.floor(index / diameter) + 0.5 - diameter / 2;
      return Math.hypot(x, y) <= diameter / 2 ? RED : null;
    }),
  };

  const sizeOnBoard = (mode: PlacementMode) => {
    const { rows } = convert(circle, { mode }).pattern;
    const centers = rows.flatMap((row, r) =>
      row.flatMap((color, c) => (color ? [beadCenter(board, r, c)] : [])),
    );
    return { width: span(centers.map(({ x }) => x)), height: span(centers.map(({ y }) => y)) };
  };

  it("keeps a circle round, within one bead", () => {
    const { width, height } = sizeOnBoard("proportions");
    expect(Math.abs(width - height)).toBeLessThanOrEqual(board.beadDiameterMm);
  });

  it("is what makes the difference: the other mode flattens it", () => {
    const { width, height } = sizeOnBoard("pixels");
    expect(width - height).toBeGreaterThan(board.beadDiameterMm);
  });

  it("uses every cell row", () => {
    expect(convert(solid(21, 20), { mode: "proportions" }).lostCells).toEqual([]);
  });
});

describe("cleaning", () => {
  it("removes the background around the drawing, not inside", () => {
    const cells = cellsFromText(["wwwww", "wkkkw", "wkwkw", "wkkkw", "wwwww"], {
      w: "#ffffff",
      k: "#000000",
    });
    const { cells: trimmed, origin } = trimEmptyBorders(removeBackground(cells));
    expect(origin).toEqual({ row: 1, column: 1 });
    expect([trimmed.columns, trimmed.rows]).toEqual([3, 3]);
    expect(cellAt(trimmed, 1, 1)).toBe("#ffffff");
  });

  it("handles a fully empty drawing", () => {
    const { pattern, lostCells } = convert(solid(5, 5), { removeBackground: true });
    expect(pattern.sourceColors).toEqual([]);
    expect(lostCells).toEqual([]);
  });

  it("merges near-identical colors only above the threshold", () => {
    const cells = cellsFromText(["aaab", "accc"], { a: RED, b: "#da1f2b", c: "#1c1c1e" });
    expect(mergeSimilarColors(cells, 0)).toBe(cells);
    expect(new Set(mergeSimilarColors(cells, 0.03).colors)).toEqual(new Set([RED, "#1c1c1e"]));
  });

  it("gives the same result as comparing every pair", () => {
    const random = createRandom(3);
    const channel = () => Math.floor(random() * 256);
    const colors = Array.from({ length: 400 }, () =>
      toHex({ red: channel(), green: channel(), blue: channel() }),
    );
    for (const threshold of [0.03, 0.1, 0.2]) {
      const kept: string[] = [];
      const expected = colors.map((color) => {
        const similar = kept.find((other) => colorDistance(other, color) <= threshold);
        if (!similar) kept.push(color);
        return similar ?? color;
      });
      const merged = mergeSimilarColors({ columns: 20, rows: 20, colors }, threshold);
      expect(merged.colors).toEqual(expected);
    }
  });

  it("measures color distances", () => {
    expect(colorDistance(RED, RED)).toBe(0);
    expect(colorDistance("#000000", "#ffffff")).toBeCloseTo(1, 3);
  });
});

it("converts a photo-sized grid of single pixels without failing", () => {
  const big = fillEmpty(solid(120, 120), RED);
  const { pattern, lostCells } = convert(big);
  expect([pattern.boardsX, pattern.boardsY]).toEqual([4, 4]);
  expect(lostCells.length).toBeGreaterThan(0);
});
