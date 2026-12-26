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

export interface BeadColor {
  id: string;
  /** Only for custom colors; built-in names come from the translations. */
  name?: string;
  hex: string;
  /** Single character that identifies the bead without its color. */
  symbol: string;
  provisional: boolean;
}

export interface SourceColor {
  id: string;
  hex: string;
}

export interface ColorMappingEntry {
  /** null = no bead for this source color. */
  beadId: string | null;
  /** Locked entries are never overwritten by automatic matching. */
  locked: boolean;
}

export interface Pattern {
  version: 1;
  /** Pure colors (step 1). */
  sourceColors: SourceColor[];
  /** Matching beads (step 2), keyed by source color id. */
  colorMapping: Record<string, ColorMappingEntry>;
  boardId: string;
  boardsX: number;
  boardsY: number;
  /** One entry per row, of varying length. Source color id, null = empty slot. */
  rows: (string | null)[][];
  /** Per-bead edits, which win over the mapping. Key: "row,col"; null = bead removed. */
  overrides: Record<string, string | null>;
}
