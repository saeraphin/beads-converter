import { cellAt, listCells, type CellGrid, type CellPosition } from "./cellGrid";
import { listSlots } from "./geometry";
import type { Board } from "./types";

/**
 * How square cells land on staggered rows:
 * - "pixels": 1 cell = 1 bead, the drawing gets about 13% shorter;
 * - "proportions": rows are resampled at the bead centers to keep the shape.
 */
export type PlacementMode = "pixels" | "proportions";

export interface BoardCount {
  boardsX: number;
  boardsY: number;
}

export interface PlacementOptions extends BoardCount {
  mode: PlacementMode;
  /** Shift from the centered position, in beads. */
  shiftColumns: number;
  shiftRows: number;
}

export interface Placement {
  /** Color per slot, one entry per board row. */
  rows: (string | null)[][];
  /** Cells with a color but no bead. */
  lostCells: CellPosition[];
}

export const MIN_BOARDS_PER_SIDE = 1;
/** Limit that keeps the display smooth. */
export const MAX_BOARDS_PER_SIDE = 4;

/** Cell rows covered by one bead row. */
function cellsPerRow(board: Board, mode: PlacementMode): number {
  return mode === "pixels" ? 1 : board.pitchYMm / board.pitchXMm;
}

/** Bead rows needed for a number of cell rows. */
function beadRows(cells: CellGrid, board: Board, mode: PlacementMode): number {
  // The last bead row is the last one whose center falls in the last cell row
  return Math.max(0, Math.ceil((cells.rows - 1 / 2) / cellsPerRow(board, mode)));
}

function limitBoards(count: number): number {
  return Math.min(MAX_BOARDS_PER_SIDE, Math.max(MIN_BOARDS_PER_SIDE, Math.ceil(count)));
}

/** Smallest number of boards for the drawing, up to `MAX_BOARDS_PER_SIDE`. */
export function boardsNeeded(cells: CellGrid, board: Board, mode: PlacementMode): BoardCount {
  return {
    boardsX: limitBoards(cells.columns / board.longRowBeads),
    boardsY: limitBoards(beadRows(cells, board, mode) / board.rows),
  };
}

export function placeCells(cells: CellGrid, board: Board, options: PlacementOptions): Placement {
  const { mode, boardsX, boardsY, shiftColumns, shiftRows } = options;
  const ratio = cellsPerRow(board, mode);
  const firstColumn = Math.floor((board.longRowBeads * boardsX - cells.columns) / 2) + shiftColumns;
  const firstRow =
    Math.floor((board.rows * boardsY - beadRows(cells, board, mode)) / 2) + shiftRows;

  const rows: (string | null)[][] = Array.from({ length: board.rows * boardsY }, () => []);
  const used = new Set<number>();
  for (const { row, col } of listSlots(board, boardsX, boardsY)) {
    // Beads of short rows sit between two columns: they take the left one
    const column = col - firstColumn;
    const cellRow = Math.round((row - firstRow) * ratio);
    const color = cellAt(cells, cellRow, column);
    rows[row]!.push(color);
    if (color) used.add(cellRow * cells.columns + column);
  }

  const lostCells = listCells(cells)
    .filter(({ row, column, color }) => color && !used.has(row * cells.columns + column))
    .map(({ row, column }) => ({ row, column }));
  return { rows, lostCells };
}
