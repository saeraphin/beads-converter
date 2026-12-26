import { create } from 'zustand';
import { referenceBoard } from '../data/boards';
import { createBlankPattern } from '../domain/pattern';
import type { Board, Pattern } from '../domain/types';

interface PatternState {
  /** The pattern being worked on, or null before one is started. */
  pattern: Pattern | null;
  startBlank: (board?: Board) => void;
  clear: () => void;
}

export const usePatternStore = create<PatternState>()((set) => ({
  pattern: null,
  startBlank: (board = referenceBoard) => set({ pattern: createBlankPattern(board) }),
  clear: () => set({ pattern: null }),
}));
