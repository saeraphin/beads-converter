import { describe, expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { a4, pageLayout as layout, RULER_LENGTH_MM } from "../data/paper";
import { listSlots, sizeMm } from "./geometry";
import { createBlankPattern } from "./pattern";
import {
  correctScale,
  drawingArea,
  layoutPages,
  mirrorRows,
  sectionSlots,
  splitBoards,
} from "./printLayout";

/** Slots of two boards side by side, two down, each with its own name. */
const BOARDS = { boardsX: 2, boardsY: 2 };
const slots = listSlots(board, BOARDS.boardsX, BOARDS.boardsY);
const rows = Array.from({ length: board.rows * BOARDS.boardsY }, (_row, row) =>
  slots.filter((slot) => slot.row === row).map(({ col }) => `${row},${col}`),
);
const page = { paper: a4, layout, board };
const measure = (measuredMm: number) => ({ expectedMm: RULER_LENGTH_MM, measuredMm });

describe("splitBoards", () => {
  const sections = splitBoards(rows, board, BOARDS);

  it("prints every slot exactly once", () => {
    const printed = sections.flatMap((section) => section.rows.flat());
    expect(printed.toSorted()).toEqual(rows.flat().toSorted());
  });

  it("puts seam beads on the right of the left board", () => {
    const seams = sections.map(
      (section) => sectionSlots(board, section.rows).filter(({ isSeam }) => isSeam).length,
    );
    expect(seams).toEqual([13, 0, 13, 0]);
  });

  it("leaves out empty seams", () => {
    const empty = createBlankPattern(board, 2).rows;
    const [first] = splitBoards(empty, board, { boardsX: 2, boardsY: 1 });
    expect(sectionSlots(board, first!.rows)).toHaveLength(559);
  });

  it("keeps each bead in line with the holes of its board", () => {
    const [, second] = sections;
    expect(second?.rows[1]?.[0]).toBe("1,22");
    expect(sectionSlots(board, second!.rows).find(({ row }) => row === 1)?.x).toBe(2.5);
  });
});

it("mirrors rows without changing their length", () => {
  expect(
    mirrorRows([
      [1, 2, 3],
      [4, 5],
    ]),
  ).toEqual([
    [3, 2, 1],
    [5, 4],
  ]);
});

describe("correctScale", () => {
  it("enlarges the next print when the ruler is too short", () => {
    expect(correctScale(1, measure(48), page)).toBeCloseTo(50 / 48);
  });

  it("adds up with the previous correction", () => {
    const first = correctScale(1, measure(48), page)!;
    expect(correctScale(first, measure(50), page)).toBeCloseTo(first);
    expect(correctScale(first, measure(49), page)).toBeCloseTo(first * (50 / 49));
  });

  it("refuses lengths that no longer fit the page", () => {
    for (const length of [0, -5, Number.NaN, 5, 25, 90]) {
      expect(correctScale(1, measure(length), page)).toBeNull();
    }
  });
});

/** Every board uses the same number of beads. */
const sectionsWith = (sectionCount: number, entryCount: number) =>
  Array.from({ length: sectionCount }, () => ({
    entries: Array.from({ length: entryCount }, () => "bead"),
  }));

const kinds = (sectionCount: number, entryCount: number, correction = 1) =>
  layoutPages(sectionsWith(sectionCount, entryCount), Array(entryCount).fill("bead"), {
    area: drawingArea(a4, correction),
    layout,
    board,
  }).map(({ kind }) => kind);

describe("layoutPages", () => {
  it("puts the bead list under a single board", () => {
    expect(kinds(1, 30)).toEqual(["board"]);
  });

  it("moves a long list to its own pages", () => {
    expect(kinds(1, 60)).toEqual(["board", "list"]);
    expect(kinds(1, 130)).toEqual(["board", "list", "list"]);
  });

  it("starts with the assembly plan for several boards", () => {
    expect(kinds(4, 5)).toEqual(["plan", "board", "board", "board", "board", "list"]);
  });

  it("puts under each board its own beads, when they fit", () => {
    const sections = [{ entries: ["a"] }, { entries: ["a", "b"] }, sectionsWith(1, 60)[0]!];
    const pages = layoutPages(sections, ["a", "b"], { area: drawingArea(a4, 1), layout, board });
    expect(pages.map((printed) => (printed.kind === "plan" ? 0 : printed.entries.length))).toEqual([
      0, 1, 2, 0, 2,
    ]);
  });

  it("keeps every bead of the list", () => {
    const entries = Array.from({ length: 200 }, (_entry, index) => index);
    const pages = layoutPages([{ entries }], entries, { area: drawingArea(a4, 1), layout, board });
    expect(pages.flatMap((printed) => (printed.kind === "plan" ? [] : printed.entries))).toEqual(
      entries,
    );
  });

  it("leaves room for the board with the largest correction", () => {
    const largest = 1.4;
    expect(correctScale(largest, measure(50), page)).toBe(largest);
    expect(sizeMm(board).width).toBeLessThan(drawingArea(a4, largest).width);
  });
});
