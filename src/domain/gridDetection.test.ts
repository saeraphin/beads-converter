import { describe, expect, it } from "vitest";
import { sampleCells } from "./cellSampling";
import { colorDistance } from "./color";
import {
  alignGrid,
  limitGrid,
  cellSizeStep,
  cellSizeToPosition,
  positionToCellSize,
  detectGrid,
  stepCellSize,
} from "./gridDetection";
import type { PixelImage } from "./pixelImage";
import { createRandom, degrade, fillEmpty, renderCells, sprite } from "./testing/images";

const TARGET_CELLS = 22;
const detect = (image: PixelImage) => detectGrid(image, TARGET_CELLS);
const opaqueSprite = fillEmpty(sprite, "#7ec8f2");

function expectSameCells(image: PixelImage, tolerance: number) {
  const { grid } = detect(image);
  const cells = sampleCells(image, grid);
  expect([cells.columns, cells.rows]).toEqual([sprite.columns, sprite.rows]);
  const wrong = cells.colors.filter(
    (color, index) => !color || colorDistance(color, opaqueSprite.colors[index]!) > tolerance,
  );
  expect(wrong).toEqual([]);
}

describe("sharp images", () => {
  it("gives back a 16 × 16 sprite enlarged 20 times, transparency included", () => {
    const image = renderCells(sprite, { cellSize: 20 });
    expect(detect(image)).toEqual({
      grid: { cellSize: 20, offsetX: 0, offsetY: 0 },
      reliable: true,
    });
    expect(sampleCells(image, detect(image).grid)).toEqual(sprite);
  });

  it.each([2, 3, 7, 50])("finds cells of %i pixels", (cellSize) => {
    expect(detect(renderCells(opaqueSprite, { cellSize })).grid.cellSize).toBe(cellSize);
  });

  it("finds the offset caused by uneven borders", () => {
    const image = renderCells(opaqueSprite, {
      cellSize: 20,
      paddingX: 7,
      paddingY: 3,
      paddingColor: "#ffffff",
    });
    expect(detect(image).grid).toEqual({ cellSize: 20, offsetX: 7, offsetY: 3 });
    expect(sampleCells(image, detect(image).grid)).toEqual(opaqueSprite);
  });

  it("keeps original-size pixel art as is", () => {
    const image = renderCells(sprite, { cellSize: 1 });
    expect(detect(image)).toEqual({
      grid: { cellSize: 1, offsetX: 0, offsetY: 0 },
      reliable: true,
    });
    expect(sampleCells(image, detect(image).grid)).toEqual(sprite);
  });
});

describe("degraded images", () => {
  it.each([13.37, 20.5, 31.25])("handles fractional cells of %f pixels", (cellSize) => {
    const image = renderCells(opaqueSprite, { cellSize });
    expect(detect(image).reliable).toBe(true);
    expectSameCells(image, 0);
  });

  it.each([
    [12, 1, 10],
    [20, 1, 20],
    [20, 2, 15],
    [20, 5, 5],
    [30, 3, 20],
  ])("handles cells of %i pixels with blur %i and noise %i", (cellSize, blur, noise) => {
    const image = degrade(renderCells(opaqueSprite, { cellSize }), blur, noise);
    expect(detect(image).reliable).toBe(true);
    expectSameCells(image, 0.05);
  });

  it("reports images without a grid as unreliable", () => {
    const random = createRandom(7);
    const [width, height] = [300, 200];
    const noise = Uint8ClampedArray.from({ length: width * height * 4 }, (_byte, index) =>
      index % 4 === 3 ? 255 : random() * 255,
    );
    expect(detect({ width, height, data: noise }).reliable).toBe(false);
    const gradient = noise.map((_byte, index) =>
      index % 4 === 3 ? 255 : ((Math.floor(index / 4) % width) * 255) / width,
    );
    expect(detect({ width, height, data: gradient }).reliable).toBe(false);
    const plain = noise.map(() => 255);
    expect(detect({ width, height, data: plain }).reliable).toBe(false);
  });
});

it("aligns a cell size chosen by hand", () => {
  const image = renderCells(opaqueSprite, { cellSize: 20, paddingX: 7, paddingColor: "#ffffff" });
  expect(alignGrid(image, 20)).toEqual({ cellSize: 20, offsetX: 7, offsetY: 0 });
});

it.each([
  [1265, 74, 1],
  [320, 20, 0.1],
  [700, 8, 0.01],
  [4000, 8, 0.01],
  [100, 90, 1],
])("adjusts a %i pixel image with cells of %i by %f", (width, cellSize, step) => {
  const image = { width, height: 10, data: new Uint8ClampedArray() };
  expect(cellSizeStep(image, cellSize)).toBe(step);
});

it("steps to round cell sizes", () => {
  expect(stepCellSize(74.11, 1, -1)).toBe(74);
  expect(stepCellSize(74, 1, 1)).toBe(75);
  expect(stepCellSize(0.3, 0.1, 1)).toBe(0.4);
  expect(stepCellSize(20.07, 0.1, -1)).toBe(20);
});

it("places cell sizes on a slider", () => {
  const range = { min: 2, max: 800 };
  expect([0, 1].map((position) => positionToCellSize(position, range, 1))).toEqual([2, 800]);
  expect(cellSizeToPosition(40, range)).toBeCloseTo(0.5);
  expect(positionToCellSize(cellSizeToPosition(48.4, range), range, 0.1)).toBe(48.4);
});

it("limits a grid read from a file, and leaves usual ones as they are", () => {
  const usual = { cellSize: 20.3, offsetX: 7, offsetY: -3 };
  expect(limitGrid(usual)).toEqual(usual);
  expect(limitGrid({ cellSize: 1e-9, offsetX: -1e9, offsetY: 1e9 })).toEqual({
    cellSize: 1,
    offsetX: -1,
    offsetY: 1,
  });
});
