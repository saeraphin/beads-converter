import { BYTES_PER_PIXEL, type PixelImage } from "./pixelImage";

/*
 * Many images found online are saved with the gray and white checkerboard that
 * image editors show behind transparent areas. It hides the grid of the drawing
 * and would become beads, so it is turned back into real transparency.
 */

/** Tiles along one axis, in pixels. */
interface TileAxis {
  size: number;
  offset: number;
}

interface Checkerboard {
  x: TileAxis;
  y: TileAxis;
  /** Gray levels of the tiles whose column and row add up to an even or odd number. */
  levels: [even: number, odd: number];
  /** Pixels ignored on each side of a tile, where compression blurs its edges. */
  margin: number;
}

/** Largest difference between the channels of a gray. Allows for compression. */
const MAX_GRAY_SPREAD = 12;
/** Editors use light tiles: #ffffff with #eeeeee, #cccccc or close. */
const MIN_TILE_LEVEL = 180;
/** Below this difference, two levels are the same color with noise. */
const MIN_LEVEL_DIFFERENCE = 6;
const MIN_TILE_SIZE = 3;
/** A shorter alternation could belong to the drawing. */
const MIN_TILE_EDGES = 4;
/** Tiles are square. Allows for uneven resizing. */
const MAX_SIZE_RATIO = 1.1;
/** The drawing may touch the border, but the checkerboard must fill most of it. */
const MIN_BORDER_SHARE = 0.6;
const BLURRED_MARGIN = 1;
const NOT_GRAY = -1;

type Position = [x: number, y: number];

/** Gray level of a pixel, or `NOT_GRAY` if it cannot be part of a tile. */
type LevelReader = (x: number, y: number) => number;

function createLevelReader({ data, width }: PixelImage): LevelReader {
  return (x, y) => {
    const start = (y * width + x) * BYTES_PER_PIXEL;
    const [red, green, blue] = [data[start]!, data[start + 1]!, data[start + 2]!];
    const lowest = Math.min(red, green, blue);
    const isGray = Math.max(red, green, blue) - lowest <= MAX_GRAY_SPREAD;
    const isVisible = data[start + BYTES_PER_PIXEL - 1]! > 0;
    return isVisible && isGray && lowest >= MIN_TILE_LEVEL ? green : NOT_GRAY;
  };
}

/** The two most frequent levels that are clearly different. */
function findTileLevels(levels: number[]): [number, number] | null {
  const counts = new Map<number, number>();
  for (const level of levels) {
    if (level !== NOT_GRAY) counts.set(level, (counts.get(level) ?? 0) + 1);
  }
  const frequent = [...counts].toSorted(([, a], [, b]) => b - a).map(([level]) => level);
  const [first] = frequent;
  const second = frequent.find((level) => Math.abs(level - first!) >= MIN_LEVEL_DIFFERENCE);
  return first === undefined || second === undefined ? null : [first, second];
}

/** Measures tiles from the places where a line changes from one level to the other. */
function measureTiles(line: number[], [first, second]: [number, number]): TileAxis | null {
  const isFirst = line.map((level) => Math.abs(level - first) < Math.abs(level - second));
  const edges = [...line.keys()].filter(
    (index) =>
      index > 0 &&
      line[index] !== NOT_GRAY &&
      line[index - 1] !== NOT_GRAY &&
      isFirst[index] !== isFirst[index - 1],
  );
  if (edges.length < MIN_TILE_EDGES) return null;
  const gaps = edges.slice(1).map((edge, index) => edge - edges[index]!);
  const typical = gaps.toSorted((a, b) => a - b)[Math.floor(gaps.length / 2)]!;
  if (typical < MIN_TILE_SIZE) return null;
  // The distance between the outer edges is more precise than a single tile
  const length = edges.at(-1)! - edges[0]!;
  const size = length / Math.round(length / typical);
  return { size, offset: edges[0]! % size };
}

/** Column or row of the tile that holds a pixel. */
function tileAt({ size, offset }: TileAxis, position: number): number {
  return Math.floor((position - offset) / size);
}

/** Closest position that is not on the blurred edge of its tile. */
function insideTile(axis: TileAxis, position: number, margin: number, length: number): number {
  if (margin === 0) return position;
  const start = axis.offset + tileAt(axis, position) * axis.size;
  const inside = Math.max(
    Math.ceil(start) + margin,
    Math.min(Math.ceil(start + axis.size) - 1 - margin, position),
  );
  return Math.max(0, Math.min(length - 1, inside));
}

/** Whether each column or row of pixels is in an odd tile: 0 or 1. */
function tileParities(axis: TileAxis, length: number): Uint8Array {
  return Uint8Array.from({ length }, (_pixel, position) => Math.abs(tileAt(axis, position)) % 2);
}

/** Tells whether a pixel has the color expected at its place in the checkerboard. */
function createMatcher(board: Checkerboard, levelAt: LevelReader, width: number, height: number) {
  const { x: columns, y: rows, levels: tileLevels, margin } = board;
  const tolerance = Math.abs(tileLevels[0] - tileLevels[1]) / 2;
  const lowest = Math.min(...tileLevels) - tolerance;
  const highest = Math.max(...tileLevels) + tolerance;
  const insideX = Int32Array.from({ length: width }, (_x, x) =>
    insideTile(columns, x, margin, width),
  );
  const insideY = Int32Array.from({ length: height }, (_y, y) =>
    insideTile(rows, y, margin, height),
  );
  const [oddX, oddY] = [tileParities(columns, width), tileParities(rows, height)];

  return (x: number, y: number): boolean => {
    const own = levelAt(x, y);
    if (own < lowest || own > highest) return false;
    const expected = oddX[x] === oddY[y] ? tileLevels[0] : tileLevels[1];
    return Math.abs(levelAt(insideX[x]!, insideY[y]!) - expected) < tolerance;
  };
}

function findCheckerboard(
  levelAt: LevelReader,
  width: number,
  height: number,
): Checkerboard | null {
  const horizontal = (y: number) => Array.from({ length: width }, (_x, x): Position => [x, y]);
  const vertical = (x: number) => Array.from({ length: height }, (_y, y): Position => [x, y]);
  const read = (line: Position[]) => line.map(([x, y]) => levelAt(x, y));
  const sides = {
    x: [horizontal(0), horizontal(height - 1)],
    y: [vertical(0), vertical(width - 1)],
  };
  const border = [...sides.x, ...sides.y].flat();
  const pair = findTileLevels(read(border));
  if (!pair) return null;

  const measure = (lines: Position[][]) =>
    lines.map((line) => measureTiles(read(line), pair)).find((axis) => axis !== null);
  const [x, y] = [measure(sides.x), measure(sides.y)];
  if (!x || !y || Math.max(x.size / y.size, y.size / x.size) > MAX_SIZE_RATIO) return null;

  const countMatches = (matches: ReturnType<typeof createMatcher>) =>
    border.filter((position) => matches(...position)).length;
  const matchShare = (board: Checkerboard) =>
    countMatches(createMatcher(board, levelAt, width, height)) / border.length;
  const boards = [pair, pair.toReversed() as [number, number]].map((tileLevels) => {
    const sharp = { x, y, levels: tileLevels, margin: 0 };
    const blurred = { ...sharp, margin: BLURRED_MARGIN };
    // A margin that brings nothing would only blur the edges of the drawing
    return matchShare(blurred) > matchShare(sharp) ? blurred : sharp;
  });
  return boards.find((board) => matchShare(board) >= MIN_BORDER_SHARE) ?? null;
}

/**
 * Finds the checkerboard, including inside closed shapes. Plain areas of the drawing
 * only match every other tile: they never hold both levels side by side.
 */
function selectCheckerboard(
  board: Checkerboard,
  levelAt: LevelReader,
  width: number,
  height: number,
): number[] {
  const matches = createMatcher(board, levelAt, width, height);
  const [oddX, oddY] = [tileParities(board.x, width), tileParities(board.y, height)];
  const visited = new Uint8Array(width * height);
  const selected: number[] = [];
  const tileArea = board.x.size * board.y.size;

  for (let start = 0; start < visited.length; start++) {
    if (visited[start]) continue;
    const area: number[] = [];
    const visit = (x: number, y: number) => {
      const index = y * width + x;
      if (x < 0 || y < 0 || x >= width || y >= height || visited[index]) return;
      visited[index] = 1;
      if (matches(x, y)) area.push(index);
    };
    visit(start % width, Math.floor(start / width));
    let evenCount = 0;
    // The area grows while it is read
    for (const index of area) {
      const [x, y] = [index % width, Math.floor(index / width)];
      if (oddX[x] === oddY[y]) evenCount++;
      visit(x - 1, y);
      visit(x + 1, y);
      visit(x, y - 1);
      visit(x, y + 1);
    }
    if (Math.min(evenCount, area.length - evenCount) >= tileArea / 2) {
      for (const index of area) selected.push(index);
    }
  }
  return selected;
}

const knownResults = new WeakMap<PixelImage, PixelImage>();

/** Makes a painted transparency checkerboard transparent. Other images are returned as is. */
export function clearCheckerboard(image: PixelImage): PixelImage {
  const known = knownResults.get(image);
  if (known) return known;

  const { width, height } = image;
  const levelAt = createLevelReader(image);
  const board = findCheckerboard(levelAt, width, height);
  const selected = board ? selectCheckerboard(board, levelAt, width, height) : [];
  let result = image;
  // An image that is only a checkerboard is the drawing itself
  if (selected.length > 0 && selected.length < width * height) {
    const data = image.data.slice();
    for (const index of selected) data[(index + 1) * BYTES_PER_PIXEL - 1] = 0;
    result = { width, height, data };
  }
  knownResults.set(image, result);
  return result;
}
