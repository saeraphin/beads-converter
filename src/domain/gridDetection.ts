import { BYTES_PER_PIXEL, type PixelImage } from "./pixelImage";

/** Square cells drawn over an image, in image pixels. */
export interface Grid {
  /** Can be fractional, for example in resized screenshots. */
  cellSize: number;
  /** Position of the first grid line, from 0 to `cellSize`. */
  offsetX: number;
  offsetY: number;
}

export interface GridDetection {
  grid: Grid;
  /** False when the grid is a guess that the user should check. */
  reliable: boolean;
}

/*
 * Edge profiles: entry i is the amount of color change between pixel lines
 * i - 1 and i. In enlarged pixel art, changes only happen on grid lines.
 */
interface EdgeProfiles {
  columns: Float64Array;
  rows: Float64Array;
}

/*
 * Compression noise and gradients add about the same change to every line.
 * This baseline, read from the calmest lines, is subtracted.
 */
const BASELINE_QUANTILE = 0.25;

/** Below this size, blurry cells cannot be told apart. */
const MIN_BLURRY_CELL = 4;
/** A blurry image shows at least this many cells on its short side. */
const MIN_CELLS_PER_SIDE = 7;
/** Accumulated drift, in pixels, allowed between two candidate sizes. */
const CANDIDATE_DRIFT = 0.5;
const REFINED_DRIFT = 0.05;
/** Share of the best regularity that a larger cell must reach to be preferred. */
const LARGER_CELL_RATIO = 0.85;
/** Search range around the chosen size, to find its most precise value. */
const REFINE_RANGE = 0.04;
/** Smoothly enlarged art scores about 0.3, photos and noise below 0.1. */
const RELIABLE_REGULARITY = 0.2;
/** Positions are rounded to half a pixel. */
const OFFSET_PRECISION = 0.5;
/** Keeps manual settings responsive, with margins around the largest set of boards. */
const MAX_CELLS_PER_SIDE = 256;
/** Images up to this size are taken as original, non-enlarged pixel art. */
const MAX_ORIGINAL_SIZE = 128;

const knownEdges = new WeakMap<PixelImage, EdgeProfiles>();

/** Reads every pixel, so the result is kept as long as the image is. */
function edgesOf(image: PixelImage): EdgeProfiles {
  const edges = knownEdges.get(image) ?? measureEdges(image);
  knownEdges.set(image, edges);
  return edges;
}

function measureEdges(image: PixelImage): EdgeProfiles {
  const { width, height, data } = image;
  const columns = new Float64Array(width);
  const rows = new Float64Array(height);
  const stride = width * BYTES_PER_PIXEL;

  const alphaIndex = BYTES_PER_PIXEL - 1;
  const difference = (a: number, b: number) => {
    const alphaA = data[a + alphaIndex]!;
    const alphaB = data[b + alphaIndex]!;
    // Colors hidden by transparency do not count
    if (alphaA === 0 && alphaB === 0) return 0;
    let sum = 0;
    for (let channel = 0; channel < BYTES_PER_PIXEL; channel++) {
      sum += Math.abs(data[a + channel]! - data[b + channel]!);
    }
    return sum;
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * stride + x * BYTES_PER_PIXEL;
      if (x > 0) columns[x]! += difference(index, index - BYTES_PER_PIXEL);
      if (y > 0) rows[y]! += difference(index, index - stride);
    }
  }
  return { columns, rows };
}

function greatestCommonDivisor(a: number, b: number): number {
  return b === 0 ? a : greatestCommonDivisor(b, a % b);
}

function edgePositions(profile: Float64Array): number[] {
  return Array.from(profile.keys()).filter((position) => profile[position]! > 0);
}

/** Grid of a sharp image: every single change must fall on a grid line. */
function detectSharpGrid(image: PixelImage): Grid | null {
  const profiles = edgesOf(image);
  const columns = edgePositions(profiles.columns);
  const rows = edgePositions(profiles.rows);
  const cellSize = [columns, rows]
    .flatMap((positions) => positions.map((position) => position - positions[0]!))
    .reduce(greatestCommonDivisor, 0);
  if (cellSize <= 1) return null;
  return {
    cellSize,
    offsetX: (columns[0] ?? 0) % cellSize,
    offsetY: (rows[0] ?? 0) % cellSize,
  };
}

function removeBaseline(profile: Float64Array): Float64Array {
  const baseline = profile.toSorted()[Math.floor(profile.length * BASELINE_QUANTILE)] ?? 0;
  return profile.map((edge) => Math.max(0, edge - baseline));
}

interface ScoredGrid extends Grid {
  /** How well edges repeat at this cell size: 0 = randomly, 1 = perfectly. */
  regularity: number;
}

/** Position and strength of a repeating pattern: one term of a Fourier transform. */
function measurePeriod(profile: Float64Array, period: number) {
  const turn = (2 * Math.PI) / period;
  let [cosine, sine] = [0, 0];
  for (const [position, edge] of profile.entries()) {
    cosine += edge * Math.cos(position * turn);
    sine += edge * Math.sin(position * turn);
  }
  const precision = Number.isInteger(period) ? 1 : OFFSET_PRECISION;
  const offset = Math.round(Math.atan2(sine, cosine) / turn / precision) * precision;
  return { offset: (offset + period) % period, strength: Math.hypot(cosine, sine) };
}

function createScorer(edges: EdgeProfiles): (cellSize: number) => ScoredGrid {
  const columns = removeBaseline(edges.columns);
  const rows = removeBaseline(edges.rows);
  const total = [...columns, ...rows].reduce((sum, edge) => sum + edge, 0);
  return (cellSize) => {
    const x = measurePeriod(columns, cellSize);
    const y = measurePeriod(rows, cellSize);
    return {
      cellSize,
      offsetX: x.offset,
      offsetY: y.offset,
      regularity: total === 0 ? 0 : (x.strength + y.strength) / total,
    };
  };
}

/** Sizes whose grids differ by `drift` pixels at the end of the image. */
function* cellSizes(from: number, to: number, imageSize: number, drift: number) {
  let size = from;
  while (size <= to) {
    yield size;
    size += (drift * size) / (imageSize / size);
  }
}

function mostRegular(grids: ScoredGrid[]): ScoredGrid | undefined {
  return grids.reduce<ScoredGrid | undefined>(
    (best, grid) => (!best || grid.regularity > best.regularity ? grid : best),
    undefined,
  );
}

/** Grid of a blurry, compressed or unevenly resized image. */
function detectBlurryGrid(image: PixelImage): ScoredGrid | undefined {
  const score = createScorer(edgesOf(image));
  const longSide = Math.max(image.width, image.height);
  const maxCell = Math.min(image.width, image.height) / MIN_CELLS_PER_SIDE;
  const candidates = Array.from(
    cellSizes(MIN_BLURRY_CELL, maxCell, longSide, CANDIDATE_DRIFT),
    score,
  );
  const best = mostRegular(candidates);
  if (!best || best.regularity === 0) return undefined;

  // Sharp edges also repeat at divisors of the real size, so prefer the largest size
  const largest = candidates.findLast(
    ({ regularity }) => regularity >= best.regularity * LARGER_CELL_RATIO,
  )!;
  const from = largest.cellSize * (1 - REFINE_RANGE);
  const to = largest.cellSize * (1 + REFINE_RANGE);
  const nearby = Array.from(cellSizes(from, to, longSide, REFINED_DRIFT), score);
  // Whole sizes come first: they win ties
  const wholeSizes = nearby.map(({ cellSize }) => score(Math.round(cellSize)));
  return mostRegular([...wholeSizes, ...nearby]);
}

/**
 * Finds the cells of enlarged pixel art.
 * `targetCells` sets the number of cells on the long side when no grid is found.
 */
export function detectGrid(image: PixelImage, targetCells: number): GridDetection {
  const sharp = detectSharpGrid(image);
  if (sharp) return { grid: sharp, reliable: true };

  const longSide = Math.max(image.width, image.height);
  if (longSide <= MAX_ORIGINAL_SIZE) {
    return { grid: { cellSize: 1, offsetX: 0, offsetY: 0 }, reliable: true };
  }

  const blurry = detectBlurryGrid(image);
  if (blurry && blurry.regularity >= RELIABLE_REGULARITY) {
    const { cellSize, offsetX, offsetY } = blurry;
    return { grid: { cellSize, offsetX, offsetY }, reliable: true };
  }

  return { grid: { cellSize: longSide / targetCells, offsetX: 0, offsetY: 0 }, reliable: false };
}

/** Keeps a grid read from a file within reason: tiny cells would freeze the app. */
export function limitGrid({ cellSize, offsetX, offsetY }: Grid): Grid {
  const size = Math.max(1, cellSize);
  const limit = (offset: number) => Math.min(size, Math.max(-size, offset));
  return { cellSize: size, offsetX: limit(offsetX), offsetY: limit(offsetY) };
}

/** Smallest cell that can be set by hand. */
export function minCellSize(image: PixelImage): number {
  return Math.max(1, Math.max(image.width, image.height) / MAX_CELLS_PER_SIDE);
}

/** Part of a cell that the last grid line may move by, for one step of the cell size. */
const MAX_STEP_DRIFT = 0.25;
const MIN_CELL_SIZE_STEP = 0.01;
const DECIMAL_BASE = 10;

/**
 * Smallest useful change of the cell size: 1, 0.1 or 0.01 pixel. A change adds up over
 * all cells, so images with many small cells need a finer one.
 */
export function cellSizeStep(image: PixelImage, cellSize: number): number {
  const cells = Math.max(image.width, image.height) / cellSize;
  const largest = (cellSize * MAX_STEP_DRIFT) / cells;
  const step = DECIMAL_BASE ** Math.floor(Math.log10(largest));
  return Math.min(1, Math.max(MIN_CELL_SIZE_STEP, step));
}

interface SizeRange {
  min: number;
  max: number;
}

/**
 * Place of a cell size on a slider, from 0 to 1. Equal moves multiply the size by the
 * same amount, because small sizes need more precision.
 */
export function cellSizeToPosition(cellSize: number, { min, max }: SizeRange): number {
  return Math.log(cellSize / min) / Math.log(max / min);
}

export function positionToCellSize(
  position: number,
  { min, max }: SizeRange,
  step: number,
): number {
  const steps = Math.round((min * (max / min) ** position) / step);
  return Math.min(max, Math.max(min, Number((steps * step).toFixed(2))));
}

/** Next multiple of `step` above or below a cell size. */
export function stepCellSize(cellSize: number, step: number, direction: 1 | -1): number {
  // Rounding hides the errors of decimal numbers, such as 0.1 + 0.2
  const steps = Number((cellSize / step).toFixed(2));
  const next = direction > 0 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1;
  return Number((next * step).toFixed(2));
}

/** Best grid position for a cell size chosen by the user. */
export function alignGrid(image: PixelImage, cellSize: number): Grid {
  if (cellSize <= 1) return { cellSize, offsetX: 0, offsetY: 0 };
  const { offsetX, offsetY } = createScorer(edgesOf(image))(cellSize);
  return { cellSize, offsetX, offsetY };
}
