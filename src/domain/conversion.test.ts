import { describe, expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { cellAt, removeBackground, trimEmptyBorders, type CellGrid } from "./cellGrid";
import { colorDistance, toHex } from "./color";
import { mergeSimilarColors } from "./colorMerging";
import {
  extractDrawing,
  placeDrawing,
  suggestSettings,
  type Conversion,
  type PixelArtSettings,
} from "./conversion";
import { beadCenter, isSeamBead } from "./geometry";
import { pureColors } from "./pattern";
import { PLACEMENT_MODES, type PlacementMode } from "./placement";
import { createRandom, cellsFromText, fillEmpty, renderCells, sprite } from "./testing/images";

const RED = "#d91e2a";
const solid = (columns: number, rows: number): CellGrid => ({
  columns,
  rows,
  colors: Array<string>(columns * rows).fill(RED),
});

function convert(cells: CellGrid, changes: Partial<PixelArtSettings> = {}) {
  const image = renderCells(cells, { cellSize: 20 });
  const settings = {
    ...suggestSettings(image, board, false).settings,
    grid: { cellSize: 20, offsetX: 0, offsetY: 0 },
    removeBackground: false,
    ...changes,
  };
  return placeDrawing(extractDrawing(image, settings), settings, board);
}

const countBeads = (rows: (string | null)[][]) => rows.flat().filter(Boolean).length;

const countLost = (columns: number, mode: PlacementMode) =>
  convert(solid(columns, 26), { mode }).lostCells.length;

describe.each(PLACEMENT_MODES)("style %s", (mode) => {
  it("keeps the size, long rows and exact colors of a 16 × 16 sprite", () => {
    const image = renderCells(sprite, { cellSize: 20 });
    const settings = { ...suggestSettings(image, board, false).settings, mode };
    const { pattern, columns, rows, lostCells } = placeDrawing(
      extractDrawing(image, settings),
      settings,
      board,
    );

    expect([columns, rows]).toEqual([14, 16]); // empty side columns are trimmed
    expect(lostCells).toEqual([]);
    const [firstRow, firstColumn] = [5, 4 - 1];
    for (let row = 1; row < 16; row += 2) {
      const beads = pattern.rows[firstRow + row]!.slice(firstColumn, firstColumn + 16);
      expect(beads).toEqual(sprite.colors.slice(row * 16, (row + 1) * 16));
    }
    const exactColors = new Set(sprite.colors.filter(Boolean));
    expect(new Set(pattern.sourceColors.map(({ hex }) => hex))).toEqual(exactColors);
    expect(new Set(pureColors(pattern).flat().filter(Boolean))).toEqual(exactColors);
  });

  it("offers several boards and fills the seams", () => {
    const { pattern, lostCells } = convert(solid(32, 32), { mode });
    expect([pattern.boardsX, pattern.boardsY]).toEqual([2, 2]);
    expect(lostCells).toEqual([]);
    const seams = pattern.rows.flatMap((row, r) =>
      row.filter((color, c) => color && isSeamBead(board, r, c, 2)),
    );
    expect(seams).toHaveLength(16);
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

  it("skips nothing when nothing repeats", () => {
    const checkerboard = cellsFromText(
      Array.from({ length: 20 }, (_row, row) => (row % 2 ? "rk" : "kr").repeat(10)),
      { r: RED, k: "#1c1c1e" },
    );
    const { pattern, skippedCells } = convert(checkerboard, { mode });
    expect(skippedCells).toBe(0);
    expect(countBeads(pattern.rows)).toBe(20 * 20);
  });
});

describe("merge and spread", () => {
  // Different on each side, and different middle cells on some rows
  const drawing = cellsFromText(
    ["..kkkk..", ".kwyyyk.", "kywyyyyk", "kyykryyk", "kyyyyrrk", "kkkkkkkk"],
    { k: "#1c1c1e", w: "#fafaf7", y: "#ffd21f", r: RED },
  );

  it("spreads: one more bead on every short row, nothing lost", () => {
    const { pattern, lostCells, skippedCells } = convert(drawing, { mode: "spread" });
    expect([lostCells, skippedCells]).toEqual([[], 0]);
    expect(countBeads(pattern.rows)).toBe(drawing.colors.filter(Boolean).length + 3);
  });

  it("merges: one less bead on every short row, counted as skipped", () => {
    const { pattern, lostCells, skippedCells } = convert(drawing, { mode: "merge" });
    expect([lostCells, skippedCells]).toEqual([[], 3]);
    expect(countBeads(pattern.rows)).toBe(drawing.colors.filter(Boolean).length - 3);
  });

  it("keeps the outline centered on every row", () => {
    for (const mode of ["spread", "merge"] as const) {
      const { rows } = convert(drawing, { mode }).pattern;
      for (const row of rows) {
        const shape = row.map(Boolean);
        expect(shape).toEqual(shape.toReversed());
      }
    }
  });

  it("merges by default", () => {
    const image = renderCells(sprite, { cellSize: 20 });
    expect(suggestSettings(image, board, false).settings.mode).toBe("merge");
  });

  it("fits 20 columns when spreading, 22 when merging", () => {
    expect(countLost(20, "spread")).toBe(0);
    expect(countLost(21, "spread")).toBe(13);
    expect(countLost(22, "spread")).toBe(2 * 13);
    expect(countLost(22, "merge")).toBe(0);
  });
});

const firstRowOf = ({ pattern }: Conversion) =>
  pattern.rows.findIndex((row) => row.some((color) => color !== null));

describe("rows without identical neighbors", () => {
  const colors = { a: "#d91e2a", b: "#ffffff" };
  // On a short row, the middle row would stick out on the right
  const bumpy = cellsFromText(["aaaaaaaa", "abababab", "aaaaaaaa"], colors);
  const centered = Math.floor((board.rows - bumpy.rows) / 2);

  it.each(["merge", "balanced"] as const)("land on a long row in style %s", (mode) => {
    const { pattern, lostCells } = convert(bumpy, { mode });
    const widths = pattern.rows.map((row) => countBeads([row])).filter(Boolean);
    expect(widths).toEqual([7, 8, 7]);
    expect(lostCells).toEqual([]);
  });

  it("do not move a drawing that is as tall as the board", () => {
    const tall = { ...bumpy, rows: 27, colors: Array(9).fill(bumpy.colors).flat() };
    const { rows } = board;
    const full = { ...tall, rows, colors: tall.colors.slice(0, rows * tall.columns) };
    expect(convert(full).lostCells).toEqual([]);
    expect(firstRowOf(convert(full))).toBe(0);
  });

  it("leave other drawings centered", () => {
    expect(firstRowOf(convert(solid(8, 3)))).toBe(centered);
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
    const empty = cellsFromText(["....", "...."], {});
    const { pattern, lostCells } = convert(empty, {});
    expect(pattern.sourceColors).toEqual([]);
    expect(lostCells).toEqual([]);
  });

  it.each([
    ["a transparent border", ["kkkk", "kwwk", "kkk."]],
    ["no color that fills most of the border", ["kkgg", "kwwg", "rrbb"]],
    ["a single color", ["kkkk", "kkkk"]],
  ])("keeps a drawing with %s", (_name, lines) => {
    const colors = { k: "#000000", w: "#ffffff", g: "#00aa00", r: "#d91e2a", b: "#2f6fe0" };
    const cells = cellsFromText(lines, colors);
    expect(removeBackground(cells)).toEqual(cells);
  });

  it("merges compressed blacks into the most frequent one by default", () => {
    const { mergeThreshold } = suggestSettings(
      renderCells(sprite, { cellSize: 20 }),
      board,
      true,
    ).settings;
    const cells = { columns: 4, rows: 1, colors: ["#000001", "#000000", "#000000", "#020001"] };
    expect(new Set(mergeSimilarColors(cells, mergeThreshold).colors)).toEqual(new Set(["#000000"]));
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
