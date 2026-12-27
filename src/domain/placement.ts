import { cellAt, listCells, type CellGrid, type CellPosition } from "./cellGrid";
import { isShortRow, listSlots } from "./geometry";
import { balanceRow } from "./rowBalancing";
import type { Board } from "./types";

/**
 * How square cells land on staggered rows:
 * - "balanced": short rows skip a repeated cell to stay centered, and the
 *   drawing gets about 13% shorter;
 * - "pixels": 1 cell = 1 bead, also about 13% shorter;
 * - "proportions": rows are resampled at the bead centers to keep the shape.
 */
export const PLACEMENT_MODES = ["balanced", "pixels", "proportions"] as const;
export type PlacementMode = (typeof PLACEMENT_MODES)[number];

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
  /** Repeated cells left out on purpose, next to a visible one of the same color. */
  skippedCells: number;
}

export const MIN_BOARDS_PER_SIDE = 1;
/** Limit that keeps the display smooth. */
export const MAX_BOARDS_PER_SIDE = 4;

/** Cell rows covered by one bead row. */
function cellsPerRow(board: Board, mode: PlacementMode): number {
  return mode === "proportions" ? board.pitchYMm / board.pitchXMm : 1;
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

  const cellRowOf = (row: number) => Math.round((row - firstRow) * ratio);
  const indexOf = ({ row, column }: CellPosition) => row * cells.columns + column;

  const rows: (string | null)[][] = Array.from({ length: board.rows * boardsY }, () => []);
  const balancedRows = new Map(
    mode === "balanced"
      ? Array.from(rows.keys())
          .filter(isShortRow)
          .map((row) => [row, balanceRow(rowColors(cells, cellRowOf(row)))])
      : [],
  );
  const used = new Set<number>();
  for (const { row, col } of listSlots(board, boardsX, boardsY)) {
    // Beads of short rows sit between two columns: they take the left one by default
    const left = col - firstColumn;
    const balanced = balancedRows.get(row);
    const cell = { row: cellRowOf(row), column: balanced ? (balanced[left] ?? -1) : left };
    const color = cellAt(cells, cell.row, cell.column);
    rows[row]!.push(color);
    if (color) used.add(indexOf(cell));
  }

  const unused = listCells(cells).filter((cell) => cell.color && !used.has(indexOf(cell)));
  // Left out by the balancing itself, unlike cells whose slot is outside the boards
  const leftOut = new Set(
    Array.from(balancedRows).flatMap(([row, sources]) => {
      const shown = new Set(sources);
      return sources
        .map((_source, column) => column)
        .filter((column) => !shown.has(column))
        .map((column) => indexOf({ row: cellRowOf(row), column }));
    }),
  );
  const skipped = new Set(
    unused.filter((cell) => {
      const isTwin = (column: number) =>
        cellAt(cells, cell.row, column) === cell.color && used.has(indexOf({ ...cell, column }));
      return leftOut.has(indexOf(cell)) && (isTwin(cell.column - 1) || isTwin(cell.column + 1));
    }),
  );
  return {
    rows,
    lostCells: unused
      .filter((cell) => !skipped.has(cell))
      .map(({ row, column }) => ({ row, column })),
    skippedCells: skipped.size,
  };
}

function rowColors(cells: CellGrid, row: number): (string | null)[] {
  return Array.from({ length: cells.columns }, (_cell, column) => cellAt(cells, row, column));
}
