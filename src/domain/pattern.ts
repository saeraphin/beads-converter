import { countColors } from "./cellGrid";
import { beadsInRow, isSeamBead } from "./geometry";
import type { BoardCount } from "./placement";
import type { BeadColor, Board, Pattern, SourceColor } from "./types";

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
    checkedColors: [],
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

/** Same drawing with the bead choices of another version of the pattern. */
export function withChoices(
  pattern: Pattern,
  { colorMapping, checkedColors }: Pick<Pattern, "colorMapping" | "checkedColors">,
): Pattern {
  return { ...pattern, colorMapping, checkedColors };
}

const withoutColor = (pattern: Pattern, colorId: string): string[] =>
  pattern.checkedColors.filter((id) => id !== colorId);

/** Locks a bead for a color; null = no bead. The color has to be checked again. */
export function chooseBead(pattern: Pattern, colorId: string, beadId: string | null): Pattern {
  return {
    ...pattern,
    colorMapping: { ...pattern.colorMapping, [colorId]: beadId },
    checkedColors: withoutColor(pattern, colorId),
  };
}

/** Goes back to the suggested bead. */
export function unlockColor(pattern: Pattern, colorId: string): Pattern {
  const { [colorId]: _unlocked, ...colorMapping } = pattern.colorMapping;
  return { ...pattern, colorMapping, checkedColors: withoutColor(pattern, colorId) };
}

/** Approves the bead of a color, which locks it. */
export function checkColor(pattern: Pattern, colorId: string, beadId: string | null): Pattern {
  const chosen = chooseBead(pattern, colorId, beadId);
  return { ...chosen, checkedColors: [...chosen.checkedColors, colorId] };
}

/** The bead stays locked. */
export function uncheckColor(pattern: Pattern, colorId: string): Pattern {
  return { ...pattern, checkedColors: withoutColor(pattern, colorId) };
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

/** Colored slots left empty, by choice or because no bead is available. */
export function countEmptySlots(pattern: Pattern, beads: (BeadColor | null)[][]): number {
  return countBeads(
    pattern.rows.map((slots, row) => slots.filter((_slot, col) => !beads[row]?.[col])),
  );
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
