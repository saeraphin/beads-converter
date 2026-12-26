import type { Board } from "./types";

/*
 * Rows and columns are 0-based. Even indices are long rows.
 * Boards stacked vertically keep alternating as long as `board.rows` is even.
 */

export function isShortRow(row: number): boolean {
  return row % 2 === 1;
}

/** Slots in a row across `boardsX` boards, seam beads included. */
export function beadsInRow(board: Board, row: number, boardsX = 1): number {
  return isShortRow(row)
    ? board.shortRowBeads * boardsX + (boardsX - 1)
    : board.longRowBeads * boardsX;
}

/**
 * A seam bead sits between two side-by-side boards, where neither has a hole.
 * It has to be added by hand when the boards are assembled.
 */
export function isSeamBead(board: Board, row: number, col: number, boardsX = 1): boolean {
  return (
    isShortRow(row) &&
    col < beadsInRow(board, row, boardsX) &&
    col % (board.shortRowBeads + 1) === board.shortRowBeads
  );
}

/** Bead center in mm, relative to the center of the top-left bead. */
export function beadCenter(board: Board, row: number, col: number): { x: number; y: number } {
  const offset = isShortRow(row) ? board.shortRowOffset : 0;
  return { x: (col + offset) * board.pitchXMm, y: row * board.pitchYMm };
}

export function countSlots(board: Board, boardsX = 1, boardsY = 1): number {
  return listSlots(board, boardsX, boardsY).length;
}

export interface Slot {
  row: number;
  col: number;
  /** Bead center in mm, see `beadCenter`. */
  x: number;
  y: number;
  isSeam: boolean;
}

/** Every slot, row by row, seam beads included. */
export function listSlots(board: Board, boardsX = 1, boardsY = 1): Slot[] {
  return Array.from({ length: board.rows * boardsY }, (_row, row) =>
    Array.from({ length: beadsInRow(board, row, boardsX) }, (_col, col) => ({
      row,
      col,
      ...beadCenter(board, row, col),
      isSeam: isSeamBead(board, row, col, boardsX),
    })),
  ).flat();
}

/** Area covered by the beads, outer edge to outer edge. */
export function sizeMm(board: Board, boardsX = 1, boardsY = 1): { width: number; height: number } {
  return {
    width: (board.longRowBeads * boardsX - 1) * board.pitchXMm + board.beadDiameterMm,
    height: (board.rows * boardsY - 1) * board.pitchYMm + board.beadDiameterMm,
  };
}
