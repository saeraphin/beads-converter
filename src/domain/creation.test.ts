import { describe, expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { suggestSettings } from "./conversion";
import { copyName, isCreationRecord, nameFromFile } from "./creation";
import { createPattern, reusableChoices } from "./pattern";
import { imageToRows, patternToImage } from "./patternImage";
import { createRandom, renderCells, sprite } from "./testing/images";

describe("pattern as an image", () => {
  const random = createRandom(1);
  const colors = [null, "#000000", "#d91e2a", "#fafaf7", "#010203"];

  it.each([1, 4])("gives back the same pattern on %i × as many boards", (count) => {
    const boards = { boardsX: count, boardsY: count };
    const rows = Array.from({ length: 26 * count }, (_row, row) =>
      Array.from(
        { length: 22 * count - (row % 2) },
        () => colors[Math.floor(random() * colors.length)]!,
      ),
    );
    const pattern = createPattern(board, boards, rows);
    const image = patternToImage(pattern, board);
    expect([image.width, image.height]).toEqual([22 * count, 26 * count]);
    expect(createPattern(board, boards, imageToRows(image, board, boards)!)).toEqual(pattern);
  });

  it("ignores the last pixel of short rows only", () => {
    const boards = { boardsX: 1, boardsY: 1 };
    const full = { width: 22, height: 26, data: new Uint8ClampedArray(22 * 26 * 4).fill(255) };
    const rows = imageToRows(full, board, boards)!;
    expect(rows.map((row) => row.length).slice(0, 2)).toEqual([22, 21]);
    const { data } = patternToImage(createPattern(board, boards, rows), board);
    const alphaAt = (row: number, col: number) => data[(row * 22 + col) * 4 + 3];
    expect([alphaAt(0, 21), alphaAt(1, 20), alphaAt(1, 21)]).toEqual([255, 255, 0]);
  });

  it("refuses an image of another size", () => {
    const image = { width: 22, height: 25, data: new Uint8ClampedArray(22 * 25 * 4) };
    expect(imageToRows(image, board, { boardsX: 1, boardsY: 1 })).toBeNull();
  });
});

it("names creations after their file, and numbers copies", () => {
  expect(["my.cactus.png", "cactus", ".png", ""].map(nameFromFile)).toEqual([
    "my.cactus",
    "cactus",
    "",
    "",
  ]);
  expect(copyName("Cactus", ["Cactus"])).toBe("Cactus (2)");
  expect(copyName("Cactus (2)", ["Cactus", "Cactus (2)"])).toBe("Cactus (3)");
  expect(copyName("", [""])).toBe("");
});

it("reuses choices for the same colors only, without replacing any", () => {
  const boards = { boardsX: 1, boardsY: 1 };
  const base = createPattern(board, boards, [["#000001", "#000002", "#000003", "#000004"]]);
  const pattern = { ...base, colorMapping: { "#000001": "red" } };
  const other = {
    ...base,
    colorMapping: { "#000001": "blue", "#000002": "green", "#000003": null, "#000009": "white" },
  };
  expect(reusableChoices(pattern, other)).toEqual({ "#000002": "green", "#000003": null });
});

it("recognizes valid saved data only", () => {
  const source = suggestSettings(renderCells(sprite, { cellSize: 20 }), board, false);
  const record = {
    version: 1,
    id: "a",
    name: "",
    createdAt: 1,
    updatedAt: 2,
    boardId: board.id,
    boardsX: 1,
    boardsY: 1,
    colorMapping: { "#000000": null },
    overrides: { "0,0": "red" },
    source,
    beads: new Uint8Array(1),
  };
  expect(isCreationRecord(record)).toBe(true);
  expect(isCreationRecord({ ...record, source: null })).toBe(true);
  const photoSettings = {
    frame: { centerX: 0.5, centerY: 0.5, zoom: 1 },
    boards: { boardsX: 1, boardsY: 1 },
    maxColors: 12,
    removeBackground: false,
  };
  const photo = { kind: "photo", settings: photoSettings };
  expect(isCreationRecord({ ...record, source: photo })).toBe(true);
  const light = { brightness: 0.2, contrast: 0, saturation: 0 };
  const newer = { ...photo, settings: { ...photoSettings, light, sharpOutlines: true } };
  expect(isCreationRecord({ ...record, source: newer })).toBe(true);
  expect(isCreationRecord({ ...record, checkedColors: ["#000000"] })).toBe(true);
  expect(isCreationRecord({ ...record, source: { ...source, other: photo } })).toBe(true);
  const settings = { ...source.settings, mode: "pixels" };
  for (const changes of [
    { version: 2 },
    { boardsX: 0 },
    { boardsX: 5 },
    {
      source: { ...source, settings: { ...source.settings, boards: { boardsX: 60, boardsY: 60 } } },
    },
    { colorMapping: [] },
    { checkedColors: [3] },
    { overrides: { "0,0": 3 } },
    { source: { ...source, settings } },
    { source: {} },
    { source: { ...source, other: {} } },
    { source: { ...source, other: { ...photo, other: source } } },
    { source: { ...photo, settings: { ...photoSettings, maxColors: 0 } } },
    { source: { ...photo, settings: { ...photoSettings, light: { brightness: 1 } } } },
    { source: { ...photo, settings: { ...photoSettings, mergeIsolated: 1 } } },
    { source: { ...photo, kind: "film" } },
    { source: { ...source, kind: "photo" } },
    { beads: "png" },
  ]) {
    expect(isCreationRecord({ ...record, ...changes })).toBe(false);
  }
});
