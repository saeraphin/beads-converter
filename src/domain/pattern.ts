import { countColors } from "./cellGrid";
import { beadsInRow, isSeamBead } from "./geometry";
import type { BoardCount } from "./placement";
import type { Board, Pattern } from "./types";

/** `rows` holds one #rrggbb color or null per slot. */
export function createPattern(
  board: Board,
  { boardsX, boardsY }: BoardCount,
  rows: (string | null)[][],
): Pattern {
  return {
    version: 1,
    // The hex value is the id, so a mapping survives new grid settings
    sourceColors: countColors(rows.flat()).flatMap(({ color }) =>
      color ? [{ id: color, hex: color }] : [],
    ),
    colorMapping: {},
    boardId: board.id,
    boardsX,
    boardsY,
    rows,
    overrides: {},
  };
}

export function createBlankPattern(board: Board, boardsX = 1, boardsY = 1): Pattern {
  const rows = Array.from({ length: board.rows * boardsY }, (_row, row) =>
    Array<string | null>(beadsInRow(board, row, boardsX)).fill(null),
  );
  return createPattern(board, { boardsX, boardsY }, rows);
}

/** Pure color of each slot, as #rrggbb. */
export function pureColors(pattern: Pattern): (string | null)[][] {
  const hexById = new Map(pattern.sourceColors.map(({ id, hex }) => [id, hex]));
  return pattern.rows.map((row) =>
    row.map((id) => (id === null ? null : (hexById.get(id) ?? null))),
  );
}

/** Slots that hold a color, seams included. */
export function countBeads(pattern: Pattern): number {
  return pattern.rows.flat().filter((id) => id !== null).length;
}

/** Colored slots between boards, to fill by hand during assembly. */
export function countSeamBeads(pattern: Pattern, board: Board): number {
  return pattern.rows
    .flatMap((ids, row) =>
      ids.map((id, col) => id !== null && isSeamBead(board, row, col, pattern.boardsX)),
    )
    .filter(Boolean).length;
}
