export interface Board {
  id: string;
  name: string;
  rows: number;
  /** Beads on rows 1, 3, 5… */
  longRowBeads: number;
  /** Beads on rows 2, 4, 6… */
  shortRowBeads: number;
  /** Shift of short rows to the right, in horizontal pitches. */
  shortRowOffset: number;
  pitchXMm: number;
  pitchYMm: number;
  beadDiameterMm: number;
  /** True while some values are not confirmed by measurement or the maker. */
  provisional: boolean;
}

/** In display order, like the finishes. */
export const BEAD_SHAPES = ["round", "jewel", "polygon", "star"] as const;
export type BeadShape = (typeof BEAD_SHAPES)[number];

export const BEAD_FINISHES = ["opaque", "neon", "shiny", "watercolor", "transparent"] as const;
export type BeadFinish = (typeof BEAD_FINISHES)[number];

export interface BeadColor {
  /** The maker's reference, or a random id for beads added by the user. */
  id: string;
  /** Translated name. Only for the beads of the maker. */
  nameKey?: string;
  /** Typed by the user. Wins over the translated name. */
  name?: string;
  hex: string;
  shape: BeadShape;
  finish: BeadFinish;
}

export interface SourceColor {
  id: string;
  hex: string;
}

export interface Pattern {
  version: 1;
  /** Pure colors (step 1). */
  sourceColors: SourceColor[];
  /**
   * Beads chosen by hand (step 2), keyed by source color id; null = no bead.
   * Suggestions are never stored here, see `matchColors`. Choices for colors
   * that are currently absent are kept, in case the colors come back.
   */
  colorMapping: Record<string, string | null>;
  /** Ids of the colors whose bead the user has approved. Only a chosen bead can be. */
  checkedColors: string[];
  boardId: string;
  boardsX: number;
  boardsY: number;
  /** One entry per row, of varying length. Source color id, null = empty slot. */
  rows: (string | null)[][];
  /** Bead ids set by hand, which win over the mapping. Key: "row,col"; null = bead removed. */
  overrides: Record<string, string | null>;
}
