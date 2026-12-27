import type { CellGrid } from "./cellGrid";
import { toHex } from "./color";
import type { Grid } from "./gridDetection";
import { pixelAt, type Pixel, type PixelImage } from "./pixelImage";

/** Part of the cell ignored on each side: blurry edges and JPEG artifacts. */
const CELL_INSET = 0.25;
/** Pixels read per cell and per axis. More would not change the result. */
const MAX_SAMPLES_PER_AXIS = 12;
/** Cells cut by the image border count if at least this part is visible. */
const MIN_VISIBLE_PART = 0.5;

/** Start of each cell along one axis, in pixels. */
export function cellStarts(length: number, cellSize: number, offset: number): number[] {
  const hidden = cellSize * MIN_VISIBLE_PART;
  const first = offset >= hidden ? offset - cellSize : offset;
  const count = Math.max(0, Math.floor((length - first - hidden) / cellSize) + 1);
  return Array.from({ length: count }, (_start, index) => first + index * cellSize);
}

/** Pixel positions to read inside a cell, along one axis. */
function samplePositions(start: number, cellSize: number, length: number): number[] {
  const from = Math.max(0, start + cellSize * CELL_INSET);
  const to = Math.min(length, start + cellSize * (1 - CELL_INSET));
  const count = Math.min(MAX_SAMPLES_PER_AXIS, Math.max(1, Math.floor(to - from)));
  return Array.from({ length: count }, (_sample, index) =>
    Math.min(length - 1, Math.floor(from + ((index + 1 / 2) * (to - from)) / count)),
  );
}

function median(values: number[]): number {
  return values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
}

/** Most frequent color, or the median when compression left no dominant one. */
function dominantColor(pixels: Pixel[]): string | null {
  const opaque = pixels.filter((pixel) => pixel.opaque);
  if (opaque.length * 2 < pixels.length || opaque.length === 0) return null;

  const counts = new Map<string, number>();
  for (const pixel of opaque) {
    const hex = toHex(pixel);
    const count = (counts.get(hex) ?? 0) + 1;
    if (count * 2 > opaque.length) return hex;
    counts.set(hex, count);
  }
  return toHex({
    red: median(opaque.map(({ red }) => red)),
    green: median(opaque.map(({ green }) => green)),
    blue: median(opaque.map(({ blue }) => blue)),
  });
}

/** Reads one color per grid cell, from the center of the cell. */
export function sampleCells(image: PixelImage, grid: Grid): CellGrid {
  const columns = cellStarts(image.width, grid.cellSize, grid.offsetX).map((start) =>
    samplePositions(start, grid.cellSize, image.width),
  );
  const rows = cellStarts(image.height, grid.cellSize, grid.offsetY).map((start) =>
    samplePositions(start, grid.cellSize, image.height),
  );
  return {
    columns: columns.length,
    rows: rows.length,
    colors: rows.flatMap((ys) =>
      columns.map((xs) => dominantColor(ys.flatMap((y) => xs.map((x) => pixelAt(image, x, y))))),
    ),
  };
}
