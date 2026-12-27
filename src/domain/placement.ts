import { cellAt, listCells, type CellGrid, type CellPosition } from "./cellGrid";
import { isShortRow, listSlots } from "./geometry";
import { balanceRow } from "./rowBalancing";
import { mergeRow, spreadRow } from "./rowCentering";
import type { Board } from "./types";

/**
 * How square cells land on staggered rows. One cell row is always one bead row,
 * so drawings get about 13% shorter. The styles differ on short rows:
 * - "balanced": skips a repeated cell, chosen in each row, to stay centered;
 * - "centered": adjusts the middle of the drawing, see `MiddlePixels`;
 * - "pixels": 1 cell = 1 bead, shifted half a bead to the right.
 */
export const PLACEMENT_MODES = ["balanced", "centered", "pixels"] as const;
export type PlacementMode = (typeof PLACEMENT_MODES)[number];

/** Middle of short rows in "centered" mode: one more bead, or one less. */
export const MIDDLE_PIXELS = ["spread", "merge"] as const;
export type MiddlePixels = (typeof MIDDLE_PIXELS)[number];

export interface BoardCount {
  boardsX: number;
  boardsY: number;
}

export interface PlacementOptions extends BoardCount {
  mode: PlacementMode;
  middlePixels: MiddlePixels;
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

function limitBoards(count: number): number {
  return Math.min(MAX_BOARDS_PER_SIDE, Math.max(MIN_BOARDS_PER_SIDE, Math.ceil(count)));
}

/** Smallest number of boards for the drawing, up to `MAX_BOARDS_PER_SIDE`. */
export function boardsNeeded(cells: CellGrid, board: Board): BoardCount {
  return {
    boardsX: limitBoards(cells.columns / board.longRowBeads),
    boardsY: limitBoards(cells.rows / board.rows),
  };
}

/** Cell shown by the bead just before each cell, plus one after the last cell. */
function fitShortRow(
  colors: (string | null)[],
  { mode, middlePixels }: PlacementOptions,
): (number | null)[] {
  if (mode === "balanced") return [null, ...balanceRow(colors)];
  if (mode === "centered") return middlePixels === "spread" ? spreadRow(colors) : mergeRow(colors);
  return [null, ...colors.keys()];
}

export function placeCells(cells: CellGrid, board: Board, options: PlacementOptions): Placement {
  const { boardsX, boardsY, shiftColumns, shiftRows } = options;
  const firstColumn = Math.floor((board.longRowBeads * boardsX - cells.columns) / 2) + shiftColumns;
  const firstRow = Math.floor((board.rows * boardsY - cells.rows) / 2) + shiftRows;
  const indexOf = ({ row, column }: CellPosition) => row * cells.columns + column;

  const rows: (string | null)[][] = Array.from({ length: board.rows * boardsY }, () => []);
  const shortRows = new Map(
    Array.from(rows.keys())
      .filter(isShortRow)
      .map((row) => [row, fitShortRow(rowColors(cells, row - firstRow), options)]),
  );
  const used = new Set<number>();
  for (const { row, col } of listSlots(board, boardsX, boardsY)) {
    const left = col - firstColumn;
    const shortRow = shortRows.get(row);
    // Beads of short rows sit between two columns, here `left` and `left + 1`
    const cell = { row: row - firstRow, column: shortRow ? (shortRow[left + 1] ?? -1) : left };
    const color = cellAt(cells, cell.row, cell.column);
    rows[row]!.push(color);
    if (color) used.add(indexOf(cell));
  }

  const unused = listCells(cells).filter((cell) => cell.color && !used.has(indexOf(cell)));
  // Left out to fit the row, unlike cells whose slot is outside the boards
  const leftOut = new Set(
    Array.from(shortRows).flatMap(([row, sources]) => {
      const shown = new Set(sources);
      return Array.from({ length: cells.columns }, (_cell, column) => column)
        .filter((column) => !shown.has(column))
        .map((column) => indexOf({ row: row - firstRow, column }));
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
