import { create } from "zustand";
import { referenceBoard } from "../data/boards";
import {
  extractDrawing,
  placeDrawing,
  suggestSettings,
  type Conversion,
  type PixelArtSettings,
} from "../domain/conversion";
import { alignGrid } from "../domain/gridDetection";
import { createBlankPattern } from "../domain/pattern";
import type { PixelImage } from "../domain/pixelImage";
import { PLACEMENT_MODES, type PlacementMode } from "../domain/placement";
import type { Board, Pattern } from "../domain/types";
import { decodeImage, type ImageError } from "../platform/imageDecoding";

/** Imported image with its settings. The pattern always derives from both. */
export interface ImageSource {
  image: PixelImage;
  /** False when the detected grid is only a guess. */
  gridReliable: boolean;
  settings: PixelArtSettings;
  /** Result of each placement mode, for comparison. */
  conversions: Record<PlacementMode, Conversion>;
}

interface PatternState {
  /** The pattern being worked on, or null before one is started. */
  pattern: Pattern | null;
  /** null for a pattern started from a blank board. */
  source: ImageSource | null;
  importing: boolean;
  importError: ImageError | null;
  /** Resolves to true when the image has become the current pattern. */
  importImage: (file: Blob) => Promise<boolean>;
  updateSettings: (changes: Partial<PixelArtSettings>) => void;
  /** Changes the cell size and realigns the grid on the image. */
  setCellSize: (cellSize: number) => void;
  /** Locks a bead for a color; null = no bead. */
  chooseBead: (colorId: string, beadId: string | null) => void;
  /** Goes back to the suggested bead. */
  unlockColor: (colorId: string) => void;
  startBlank: (board?: Board) => void;
  clear: () => void;
}

function convert(image: PixelImage, settings: PixelArtSettings, board: Board) {
  const drawing = extractDrawing(image, settings);
  const conversions = Object.fromEntries(
    PLACEMENT_MODES.map((mode) => [mode, placeDrawing(drawing, { ...settings, mode }, board)]),
  ) as Record<PlacementMode, Conversion>;
  return { conversions, pattern: conversions[settings.mode].pattern };
}

const NO_IMPORT = { importing: false, importError: null };

/** Identifies the latest import, so that a slower, older one is ignored. */
let latestImport = 0;

export const usePatternStore = create<PatternState>()((set, get) => ({
  pattern: null,
  source: null,
  ...NO_IMPORT,

  importImage: async (file) => {
    const currentImport = ++latestImport;
    set({ importing: true, importError: null });
    const decoded = await decodeImage(file);
    if (currentImport !== latestImport) return false;
    if (decoded.error) {
      set({ importing: false, importError: decoded.error });
      return false;
    }

    const { image, lossy } = decoded;
    const { settings, gridReliable } = suggestSettings(image, referenceBoard, lossy);
    const { pattern, conversions } = convert(image, settings, referenceBoard);
    set({ pattern, source: { image, gridReliable, settings, conversions }, ...NO_IMPORT });
    return true;
  },

  updateSettings: (changes) => {
    const { source, pattern: previous } = get();
    if (!source || !previous) return;
    const settings = { ...source.settings, ...changes };
    const { pattern, conversions } = convert(source.image, settings, referenceBoard);
    const { colorMapping } = previous;
    set({ pattern: { ...pattern, colorMapping }, source: { ...source, settings, conversions } });
  },

  setCellSize: (cellSize) => {
    const { source, updateSettings } = get();
    if (source) updateSettings({ grid: alignGrid(source.image, cellSize) });
  },

  chooseBead: (colorId, beadId) => {
    const { pattern } = get();
    if (!pattern) return;
    set({ pattern: { ...pattern, colorMapping: { ...pattern.colorMapping, [colorId]: beadId } } });
  },

  unlockColor: (colorId) => {
    const { pattern } = get();
    if (!pattern) return;
    const { [colorId]: _unlocked, ...colorMapping } = pattern.colorMapping;
    set({ pattern: { ...pattern, colorMapping } });
  },

  startBlank: (board = referenceBoard) => {
    latestImport++;
    set({ pattern: createBlankPattern(board), source: null, ...NO_IMPORT });
  },

  clear: () => {
    latestImport++;
    set({ pattern: null, source: null, ...NO_IMPORT });
  },
}));
