import { beadCenter, isShortRow, sizeMm, type Slot } from "./geometry";
import type { BoardCount } from "./placement";
import type { Board } from "./types";

export interface Paper {
  widthMm: number;
  heightMm: number;
  marginMm: number;
}

export interface PageLayout {
  headerMm: number;
  footerMm: number;
  /** Space between the board and the bead list. */
  gapMm: number;
  listTitleMm: number;
  listRowMm: number;
  /** Narrowest column of the bead list. */
  listColumnMm: number;
}

export interface Size {
  width: number;
  height: number;
}

/** One board of the pattern, with its own page. */
export interface BoardSection<Item> {
  /** From 1, left to right then top to bottom. */
  number: number;
  /** Short rows end with the seam bead when there is a board on the right. */
  rows: Item[][];
}

export type PrintedPage<Section, Entry> =
  | { kind: "plan" }
  | { kind: "board"; section: Section; entries: Entry[] }
  | { kind: "list"; entries: Entry[] };

/** Rounding must never push the end of a page onto a blank one. */
const ROUNDING_MARGIN_MM = 1;

/** Printers that enlarge more than this would cut the page. */
const MIN_CORRECTION = 0.9;

/** Part of the paper that is used. */
export function printedSize({ widthMm, heightMm, marginMm }: Paper): Size {
  return {
    width: widthMm - 2 * marginMm,
    height: heightMm - 2 * marginMm - ROUNDING_MARGIN_MM,
  };
}

/** Same area in the units of the drawing: a printer that shrinks needs a larger drawing. */
export function drawingArea(paper: Paper, correction: number): Size {
  const { width, height } = printedSize(paper);
  return { width: width / correction, height: height / correction };
}

/** Correction for the next print, or null when a board would no longer fit the page. */
export function correctScale(
  correction: number,
  ruler: { expectedMm: number; measuredMm: number },
  { paper, layout, board }: { paper: Paper; layout: PageLayout; board: Board },
): number | null {
  const next = correction * (ruler.expectedMm / ruler.measuredMm);
  if (!Number.isFinite(next) || next <= 0) return null;
  const area = drawingArea(paper, next);
  const { width, height } = sizeMm(board);
  const fits =
    width <= area.width &&
    height + layout.headerMm + layout.footerMm <= area.height &&
    next >= MIN_CORRECTION;
  return fits ? next : null;
}

/** The same pattern seen from behind. Rows are symmetric, so every bead still has a hole. */
export function mirrorRows<Item>(rows: Item[][]): Item[][] {
  return rows.map((row) => row.toReversed());
}

export function splitBoards<Item>(
  rows: Item[][],
  board: Board,
  { boardsX, boardsY }: BoardCount,
): BoardSection<Item>[] {
  return Array.from({ length: boardsX * boardsY }, (_section, index) => {
    const firstCol = (index % boardsX) * board.longRowBeads;
    const firstRow = Math.floor(index / boardsX) * board.rows;
    return {
      number: index + 1,
      rows: rows
        .slice(firstRow, firstRow + board.rows)
        .map((row) => row.slice(firstCol, firstCol + board.longRowBeads)),
    };
  });
}

/** Slots of one section, including the seam beads on its right. Empty seams are not holes. */
export function sectionSlots(board: Board, rows: unknown[][]): Slot[] {
  return rows.flatMap((slots, row) =>
    slots.flatMap((slot, col) => {
      const isSeam = isShortRow(row) && col === board.shortRowBeads;
      if (isSeam && slot === null) return [];
      return [{ row, col, ...beadCenter(board, row, col), isSeam }];
    }),
  );
}

export function listColumns(area: Size, layout: PageLayout): number {
  return Math.floor(area.width / layout.listColumnMm);
}

function listCapacity(area: Size, layout: PageLayout, takenMm: number): number {
  const free = area.height - layout.headerMm - layout.footerMm - layout.listTitleMm - takenMm;
  return Math.max(0, Math.floor(free / layout.listRowMm)) * listColumns(area, layout);
}

/**
 * Pages to print. The beads of each board go under it when they fit.
 * Several boards get an assembly plan first, and the list of all beads last.
 */
export function layoutPages<Section extends { entries: Entry[] }, Entry>(
  sections: Section[],
  entries: Entry[],
  { area, layout, board }: { area: Size; layout: PageLayout; board: Board },
): PrintedPage<Section, Entry>[] {
  const isSingle = sections.length === 1;
  const underBoard = listCapacity(area, layout, sizeMm(board).height + layout.gapMm);
  const isListInside = isSingle && entries.length <= underBoard;
  const perPage = listCapacity(area, layout, 0);
  const listPages = isListInside ? 0 : Math.ceil(entries.length / perPage);
  return [
    ...(isSingle ? [] : [{ kind: "plan" as const }]),
    ...sections.map((section) => ({
      kind: "board" as const,
      section,
      entries: section.entries.length <= underBoard ? section.entries : [],
    })),
    ...Array.from({ length: listPages }, (_page, index) => ({
      kind: "list" as const,
      entries: entries.slice(index * perPage, (index + 1) * perPage),
    })),
  ];
}
