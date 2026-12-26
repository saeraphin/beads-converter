import { beadsInRow } from './geometry';
import type { Board, Pattern } from './types';

export function createBlankPattern(board: Board, boardsX = 1, boardsY = 1): Pattern {
  return {
    version: 1,
    sourceColors: [],
    colorMapping: {},
    boardId: board.id,
    boardsX,
    boardsY,
    rows: Array.from({ length: board.rows * boardsY }, (_, row) =>
      Array<string | null>(beadsInRow(board, row, boardsX)).fill(null),
    ),
    overrides: {},
  };
}
