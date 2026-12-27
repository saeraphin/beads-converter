import { describe, expect, it } from "vitest";
import { referenceBoard } from "../data/boards";
import { trimEmptyBorders, type CellGrid } from "./cellGrid";
import { clearCheckerboard } from "./checkerboard";
import { extractDrawing, suggestSettings } from "./conversion";
import { BYTES_PER_PIXEL, type PixelImage } from "./pixelImage";
import { cellsFromText, degrade, fillEmpty, renderCells, sprite } from "./testing/images";

const CELL = 37;

/** Fills transparent pixels with the checkerboard shown by image editors. */
function paintCheckerboard(image: PixelImage, tile: number, shift = 0): PixelImage {
  const data = image.data.slice();
  for (let index = 0; index < image.width * image.height; index++) {
    const alpha = (index + 1) * BYTES_PER_PIXEL - 1;
    if (data[alpha] !== 0) continue;
    const column = Math.floor(((index % image.width) + shift) / tile);
    const row = Math.floor((Math.floor(index / image.width) + shift) / tile);
    const level = (column + row) % 2 === 0 ? 255 : 238;
    data.set([level, level, level, 255], index * BYTES_PER_PIXEL);
  }
  return { ...image, data };
}

const render = (cells: CellGrid) =>
  renderCells(cells, { cellSize: CELL, paddingX: 25, paddingY: 18 });

function convert(image: PixelImage) {
  const { settings } = suggestSettings(image, referenceBoard, false);
  return extractDrawing(image, settings).cells;
}

const alphas = (pixels: PixelImage) =>
  pixels.data.filter((_byte, index) => index % BYTES_PER_PIXEL === BYTES_PER_PIXEL - 1);
const isEmpty = (color: string | null) => color === null;
const trimmedSprite = trimEmptyBorders(sprite).cells;

describe("painted transparency", () => {
  it.each([
    [8, 0],
    [16, 5],
    [20, 0],
  ])("is removed exactly, with tiles of %i pixels shifted by %i", (tile, shift) => {
    const image = render(sprite);
    const cleared = clearCheckerboard(paintCheckerboard(image, tile, shift));
    expect(alphas(cleared)).toEqual(alphas(image));
  });

  it("gives the same drawing as real transparency", () => {
    expect(convert(paintCheckerboard(render(sprite), 20))).toEqual(trimmedSprite);
  });

  it("is removed from closed holes, but white areas of the drawing stay", () => {
    const ring = cellsFromText(["kkkkkkkk", "kwwkk..k", "kwwkk..k", "kwwkk..k", "kkkkkkkk"], {
      k: "#000000",
      w: "#ffffff",
    });
    expect(convert(paintCheckerboard(render(ring), 10))).toEqual(ring);
  });

  it("is removed from blurry images", () => {
    const image = degrade(paintCheckerboard(render(sprite), 20), 1, 2);
    const cells = convert(image);
    expect([cells.columns, cells.rows]).toEqual([trimmedSprite.columns, trimmedSprite.rows]);
    expect(cells.colors.map(isEmpty)).toEqual(trimmedSprite.colors.map(isEmpty));
  });

  it("stays when the user keeps the background", () => {
    const image = paintCheckerboard(render(sprite), 20);
    const { settings } = suggestSettings(image, referenceBoard, false);
    const { cells } = extractDrawing(image, { ...settings, removeBackground: false });
    expect(cells.colors).not.toContain(null);
  });
});

it.each([
  ["a plain background", render(fillEmpty(sprite, "#ffffff"))],
  ["real transparency", render(sprite)],
  [
    "a drawing that is a checkerboard",
    paintCheckerboard(renderCells(cellsFromText(["...."], {}), { cellSize: 40 }), 10),
  ],
])("leaves %s as is", (_name, image) => {
  expect(clearCheckerboard(image)).toBe(image);
});
