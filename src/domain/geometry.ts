import type { BoardCount } from "./placement";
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

/** Rows with their slots, in the order of `slots`. */
export function slotsByRow(slots: readonly Slot[]): [row: number, slots: Slot[]][] {
  const rows = new Map<number, Slot[]>();
  for (const slot of slots) {
    const others = rows.get(slot.row);
    if (others) others.push(slot);
    else rows.set(slot.row, [slot]);
  }
  return [...rows];
}

/** Area covered by the beads, outer edge to outer edge. */
export function sizeMm(board: Board, boardsX = 1, boardsY = 1): { width: number; height: number } {
  return {
    width: (board.longRowBeads * boardsX - 1) * board.pitchXMm + board.beadDiameterMm,
    height: (board.rows * boardsY - 1) * board.pitchYMm + board.beadDiameterMm,
  };
}

export interface SlotPosition {
  row: number;
  col: number;
}

/** The 6 slots that touch a slot. Some may be outside the board. */
export function neighbors({ row, col }: SlotPosition): SlotPosition[] {
  // Short rows are shifted to the right, so their neighbors are too
  const right = isShortRow(row) ? col + 1 : col;
  return [
    { row, col: col - 1 },
    { row, col: col + 1 },
    ...[row - 1, row + 1].flatMap((other) => [
      { row: other, col: right - 1 },
      { row: other, col: right },
    ]),
  ];
}

/** Point in mm, relative to the center of the top-left bead. */
export interface PointMm {
  x: number;
  y: number;
}

/** Closest slot to a point, or null when the point is more than a bead away from all of them. */
export function slotAt(board: Board, point: PointMm, boards: BoardCount): SlotPosition | null {
  let closest: SlotPosition | null = null;
  let shortestMm = board.beadDiameterMm;
  // Rows are staggered: the closest bead can be in the row above or below
  const rowAbove = Math.floor(point.y / board.pitchYMm);
  for (const row of [rowAbove, rowAbove + 1]) {
    if (row < 0 || row >= board.rows * boards.boardsY) continue;
    const start = beadCenter(board, row, 0);
    const col = Math.min(
      Math.max(Math.round((point.x - start.x) / board.pitchXMm), 0),
      beadsInRow(board, row, boards.boardsX) - 1,
    );
    const center = beadCenter(board, row, col);
    const distanceMm = Math.hypot(point.x - center.x, point.y - center.y);
    if (distanceMm > shortestMm) continue;
    shortestMm = distanceMm;
    closest = { row, col };
  }
  return closest;
}

/** Slots under a straight line, so that a fast stroke leaves no gap. */
export function slotsBetween(
  board: Board,
  from: PointMm,
  to: PointMm,
  boards: BoardCount,
): SlotPosition[] {
  const lengthMm = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(lengthMm / (board.beadDiameterMm / 2)));
  return Array.from({ length: steps + 1 }, (_point, step) => {
    const progress = step / steps;
    return slotAt(
      board,
      { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress },
      boards,
    );
  }).filter((slot) => slot !== null);
}

export type Direction = "left" | "right" | "up" | "down";

/** Next slot in a direction, or the same one at the edge of the board. */
export function nextSlot(
  board: Board,
  { row, col }: SlotPosition,
  direction: Direction,
  { boardsX, boardsY }: BoardCount,
): SlotPosition {
  const rowStep = { up: -1, down: 1, left: 0, right: 0 }[direction];
  const colStep = { up: 0, down: 0, left: -1, right: 1 }[direction];
  const nextRow = Math.min(Math.max(row + rowStep, 0), board.rows * boardsY - 1);
  const lastCol = beadsInRow(board, nextRow, boardsX) - 1;
  return { row: nextRow, col: Math.min(Math.max(col + colStep, 0), lastCol) };
}
