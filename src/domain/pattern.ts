import { countColors } from "./cellGrid";
import { beadsInRow, isSeamBead } from "./geometry";
import type { BoardCount } from "./placement";
import type { Board, Pattern, SourceColor } from "./types";

/** Most frequent first. The hex value is the id, so a mapping survives new grid settings. */
function listSourceColors(rows: Pattern["rows"]): SourceColor[] {
  return countColors(rows.flat()).flatMap(({ color }) =>
    color ? [{ id: color, hex: color }] : [],
  );
}

/** `rows` holds one #rrggbb color or null per slot. */
export function createPattern(
  board: Board,
  { boardsX, boardsY }: BoardCount,
  rows: (string | null)[][],
): Pattern {
  return {
    version: 1,
    sourceColors: listSourceColors(rows),
    colorMapping: {},
    boardId: board.id,
    boardsX,
    boardsY,
    rows,
    overrides: {},
  };
}

/** Same pattern with another drawing. Bead choices are kept, even for colors that are gone. */
export function withDrawing(pattern: Pattern, rows: Pattern["rows"]): Pattern {
  return { ...pattern, rows, sourceColors: listSourceColors(rows) };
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

/** Slots that hold a color or a bead, seams included. */
export function countBeads(rows: unknown[][]): number {
  return rows.flat().filter((slot) => slot !== null).length;
}

/** Filled slots between boards, to add by hand during assembly. */
export function countSeamBeads(rows: unknown[][], board: Board, boardsX: number): number {
  return countBeads(
    rows.map((slots, row) => slots.filter((_slot, col) => isSeamBead(board, row, col, boardsX))),
  );
}

/** Choices made by hand in `other` for colors of this pattern that have none yet. */
export function reusableChoices(pattern: Pattern, other: Pattern): Pattern["colorMapping"] {
  return Object.fromEntries(
    pattern.sourceColors.flatMap(({ id }) => {
      const choice = other.colorMapping[id];
      return choice === undefined || id in pattern.colorMapping ? [] : [[id, choice]];
    }),
  );
}
