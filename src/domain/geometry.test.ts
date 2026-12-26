import { describe, expect, it } from 'vitest';
import { referenceBoard as board } from '../data/boards';
import { beadCenter, beadsInRow, countSlots, isSeamBead, sizeMm } from './geometry';

const distance = (a: [number, number], b: [number, number]) => {
  const p = beadCenter(board, ...a);
  const q = beadCenter(board, ...b);
  return Math.hypot(p.x - q.x, p.y - q.y);
};

const countSeams = (boardsX: number) => {
  let seams = 0;
  for (let row = 0; row < board.rows; row++) {
    for (let col = 0; col < beadsInRow(board, row, boardsX); col++) {
      if (isSeamBead(board, row, col, boardsX)) seams++;
    }
  }
  return seams;
};

describe('reference board', () => {
  it('alternates rows of 22 and 21 beads, 559 in total', () => {
    const rows = Array.from({ length: board.rows }, (_, row) => beadsInRow(board, row));
    expect(rows).toEqual(Array.from({ length: 13 }, () => [22, 21]).flat());
    expect(countSlots(board)).toBe(559);
    expect(countSeams(1)).toBe(0);
  });

  it('has the expected physical size', () => {
    expect(beadCenter(board, 25, 0).y).toBeCloseTo(108.25, 2);
    expect(sizeMm(board).width).toBe(110);
    expect(sizeMm(board).height).toBeCloseTo(113.25, 2);
  });

  it('keeps all six neighbors one bead diameter away', () => {
    // [row, col] pairs around a bead on a long row, then on a short row
    const aroundLong: [number, number][] = [[2, 4], [2, 6], [1, 4], [1, 5], [3, 4], [3, 5]];
    const aroundShort: [number, number][] = [[3, 4], [3, 6], [2, 5], [2, 6], [4, 5], [4, 6]];
    for (const neighbor of aroundLong) expect(distance([2, 5], neighbor)).toBeCloseTo(5, 10);
    for (const neighbor of aroundShort) expect(distance([3, 5], neighbor)).toBeCloseTo(5, 10);
  });
});

describe('several boards', () => {
  it('counts one seam bead per short row and junction', () => {
    expect(countSlots(board, 2)).toBe(1131);
    expect(countSeams(2)).toBe(13);
    expect(countSeams(3)).toBe(26);
    expect(isSeamBead(board, 1, 21, 2)).toBe(true);
    expect(isSeamBead(board, 0, 21, 2)).toBe(false);
  });

  it('stacks vertically without extra beads', () => {
    expect(countSlots(board, 1, 2)).toBe(2 * 559);
  });
});
