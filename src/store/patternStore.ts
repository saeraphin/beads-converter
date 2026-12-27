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
import type { Creation, ImageSource } from "../domain/creation";
import { createBlankPattern, reusableChoices } from "../domain/pattern";
import type { PixelImage } from "../domain/pixelImage";
import { PLACEMENT_MODES, type PlacementMode } from "../domain/placement";
import type { Board, Pattern } from "../domain/types";
import { loadOriginal } from "../platform/creationStorage";
import { decodeImage, type ImageError } from "../platform/imageDecoding";

/** Decoded image, with the result of each placement mode for comparison. */
export interface OpenImage {
  image: PixelImage;
  conversions: Record<PlacementMode, Conversion>;
}

interface PatternState {
  /** Identifies the pattern in the creations. null before one is started. */
  id: string | null;
  /** The pattern being worked on, or null before one is started. */
  pattern: Pattern | null;
  /** Settings of the original image, or null for a pattern started from a blank board. */
  source: ImageSource | null;
  /** null until `openImage`, for a pattern reopened from the creations. */
  openedImage: OpenImage | null;
  /** True when the original image of a reopened pattern cannot be read. */
  imageMissing: boolean;
  /** File of a new import, to be saved with the pattern. */
  importedFile: Blob | null;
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
  /** Takes the choices of another pattern for the colors that have none. */
  reuseChoices: (other: Pattern) => void;
  openCreation: (creation: Creation) => void;
  /** Reads the original image of a reopened pattern, needed to change its settings. */
  openImage: () => Promise<void>;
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

const EMPTY = {
  id: null,
  pattern: null,
  source: null,
  openedImage: null,
  imageMissing: false,
  importedFile: null,
  importing: false,
  importError: null,
};

/** Identifies the latest import, so that a slower, older one is ignored. */
let latestImport = 0;

export const usePatternStore = create<PatternState>()((set, get) => ({
  ...EMPTY,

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
    set({
      ...EMPTY,
      id: crypto.randomUUID(),
      pattern,
      source: { settings, gridReliable },
      openedImage: { image, conversions },
      importedFile: file,
    });
    return true;
  },

  updateSettings: (changes) => {
    const { source, openedImage, pattern: previous } = get();
    if (!source || !openedImage || !previous) return;
    const { image } = openedImage;
    const settings = { ...source.settings, ...changes };
    const { pattern, conversions } = convert(image, settings, referenceBoard);
    const { colorMapping } = previous;
    set({
      pattern: { ...pattern, colorMapping },
      source: { ...source, settings },
      openedImage: { image, conversions },
    });
  },

  setCellSize: (cellSize) => {
    const { openedImage, updateSettings } = get();
    if (openedImage) updateSettings({ grid: alignGrid(openedImage.image, cellSize) });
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

  reuseChoices: (other) => {
    const { pattern } = get();
    if (!pattern) return;
    const colorMapping = { ...pattern.colorMapping, ...reusableChoices(pattern, other) };
    set({ pattern: { ...pattern, colorMapping } });
  },

  openCreation: ({ id, pattern, source }) => {
    latestImport++;
    set({ ...EMPTY, id, pattern, source });
  },

  openImage: async () => {
    const { id, source, openedImage } = get();
    if (!id || !source || openedImage) return;
    const image = await loadOriginal(id);
    // Another pattern may have been opened, or this one opened twice
    const current = get();
    if (current.id !== id || !current.source || current.openedImage) return;
    if (!image) {
      set({ imageMissing: true });
      return;
    }
    // The saved pattern stays as it is until a setting changes
    const { conversions } = convert(image, current.source.settings, referenceBoard);
    set({ openedImage: { image, conversions } });
  },

  startBlank: (board = referenceBoard) => {
    latestImport++;
    set({ ...EMPTY, id: crypto.randomUUID(), pattern: createBlankPattern(board) });
  },

  clear: () => {
    latestImport++;
    set(EMPTY);
  },
}));
