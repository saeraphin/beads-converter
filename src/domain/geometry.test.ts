import { describe, expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import {
  beadCenter,
  beadsInRow,
  countSlots,
  isSeamBead,
  listSlots,
  neighbors,
  nextSlot,
  sizeMm,
  slotAt,
  slotsBetween,
  type Direction,
} from "./geometry";

const distance = (a: [number, number], b: [number, number]) => {
  const p = beadCenter(board, ...a);
  const q = beadCenter(board, ...b);
  return Math.hypot(p.x - q.x, p.y - q.y);
};

const countSeams = (boardsX: number) =>
  listSlots(board, boardsX).filter((slot) => slot.isSeam).length;

describe("reference board", () => {
  it("alternates rows of 22 and 21 beads, 559 in total", () => {
    const rows = Array.from({ length: board.rows }, (_, row) => beadsInRow(board, row));
    expect(rows).toEqual(Array.from({ length: 13 }, () => [22, 21]).flat());
    expect(countSlots(board)).toBe(559);
    expect(countSeams(1)).toBe(0);
  });

  it("has the expected physical size", () => {
    expect(beadCenter(board, 25, 0).y).toBeCloseTo(108.25, 2);
    expect(sizeMm(board).width).toBe(110);
    expect(sizeMm(board).height).toBeCloseTo(113.25, 2);
  });

  it("keeps all six neighbors one bead diameter away", () => {
    // [row, col] pairs around a bead on a long row, then on a short row
    const aroundLong: [number, number][] = [
      [2, 4],
      [2, 6],
      [1, 4],
      [1, 5],
      [3, 4],
      [3, 5],
    ];
    const aroundShort: [number, number][] = [
      [3, 4],
      [3, 6],
      [2, 5],
      [2, 6],
      [4, 5],
      [4, 6],
    ];
    for (const neighbor of aroundLong) expect(distance([2, 5], neighbor)).toBeCloseTo(5, 10);
    for (const neighbor of aroundShort) expect(distance([3, 5], neighbor)).toBeCloseTo(5, 10);
  });
});

describe("several boards", () => {
  it("counts one seam bead per short row and junction", () => {
    expect(countSlots(board, 2)).toBe(1131);
    expect(countSeams(2)).toBe(13);
    expect(countSeams(3)).toBe(26);
    expect(isSeamBead(board, 1, 21, 2)).toBe(true);
    expect(isSeamBead(board, 0, 21, 2)).toBe(false);
  });

  it("stacks vertically without extra beads", () => {
    expect(countSlots(board, 1, 2)).toBe(2 * 559);
  });
});

const isOnBoard = (boardsX: number, boardsY: number) => (slot: { row: number; col: number }) =>
  slot.row >= 0 &&
  slot.row < board.rows * boardsY &&
  slot.col >= 0 &&
  slot.col < beadsInRow(board, slot.row, boardsX);

describe("finding slots", () => {
  it.each([1, 2])("finds every slot from its center on %i × as many boards", (count) => {
    const boards = { boardsX: count, boardsY: count };
    for (const { row, col, x, y } of listSlots(board, count, count)) {
      expect(slotAt(board, { x, y }, boards)).toEqual({ row, col });
      expect(slotAt(board, { x: x + 1.5, y: y - 1.5 }, boards)).toEqual({ row, col });
    }
  });

  it("finds nothing away from the board", () => {
    const boards = { boardsX: 1, boardsY: 1 };
    const { width, height } = sizeMm(board);
    for (const point of [
      { x: -20, y: 0 },
      { x: width + 5, y: 0 },
      { x: 0, y: height + 5 },
      { x: 50, y: -20 },
    ]) {
      expect(slotAt(board, point, boards)).toBeNull();
    }
  });

  it("gives the slots that touch, both ways", () => {
    const slots = listSlots(board, 2, 1);
    for (const slot of slots) {
      const touching = slots.filter((other) => {
        const gap = distance([slot.row, slot.col], [other.row, other.col]);
        return gap > 0 && gap < board.pitchXMm * 1.1;
      });
      const found = neighbors(slot).filter(isOnBoard(2, 1));
      expect(found).toHaveLength(touching.length);
      for (const { row, col } of touching) expect(found).toContainEqual({ row, col });
    }
  });

  it("leaves no gap in a fast stroke", () => {
    const boards = { boardsX: 1, boardsY: 1 };
    const { width, height } = sizeMm(board);
    const slots = slotsBetween(board, { x: 0, y: 0 }, { x: width * 0.8, y: height * 0.9 }, boards);
    expect(slots[0]).toEqual({ row: 0, col: 0 });
    const gaps = slots.slice(1).map((slot, index) => {
      const previous = slots[index]!;
      return distance([slot.row, slot.col], [previous.row, previous.col]);
    });
    expect(Math.max(...gaps)).toBeLessThan(board.pitchXMm * 1.1);
    expect(slotsBetween(board, { x: 0, y: 0 }, { x: 0, y: 0 }, boards)).not.toHaveLength(0);
  });
});

it("moves from slot to slot and stops at the edges", () => {
  const boards = { boardsX: 1, boardsY: 1 };
  const go = (row: number, col: number, direction: Direction) =>
    Object.values(nextSlot(board, { row, col }, direction, boards));
  expect(go(0, 5, "right")).toEqual([0, 6]);
  expect(go(0, 5, "down")).toEqual([1, 5]);
  expect(go(1, 5, "up")).toEqual([0, 5]);
  expect(go(0, 21, "down")).toEqual([1, 20]);
  expect(go(0, 0, "left")).toEqual([0, 0]);
  expect(go(1, 20, "right")).toEqual([1, 20]);
  expect(go(0, 3, "up")).toEqual([0, 3]);
  expect(go(25, 3, "down")).toEqual([25, 3]);
});
