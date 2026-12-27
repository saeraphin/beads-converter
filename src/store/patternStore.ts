import { create } from "zustand";
import { referenceBoard } from "../data/boards";
import {
  extractDrawing,
  placeDrawing,
  suggestSettings,
  type Conversion,
  type PixelArtSettings,
} from "../domain/conversion";
import { EMPTY_HISTORY, redo, remember, undo, type History } from "../domain/history";
import { alignGrid } from "../domain/gridDetection";
import type { Creation, ImageSource } from "../domain/creation";
import type { Drawing } from "../domain/drawing";
import {
  checkColor,
  chooseBead,
  createBlankPattern,
  reusableChoices,
  uncheckColor,
  unlockColor,
  withChoices,
  withDrawing,
} from "../domain/pattern";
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

/** What a change of the drawing replaces. */
type DrawingStep = Pick<PatternState, "pattern" | "source">;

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
  /** Does nothing on a drawing changed by hand: call `removeEdits` first. */
  updateSettings: (changes: Partial<PixelArtSettings>) => void;
  /** Changes the cell size and realigns the grid on the image. */
  setCellSize: (cellSize: number) => void;
  /** Changes of the drawing that can be undone or redone, until another pattern is opened. */
  history: History<DrawingStep>;
  /** Replaces the drawing by an edited one, in a single step to undo. */
  draw: (drawing: Drawing) => void;
  undoDrawing: () => void;
  redoDrawing: () => void;
  /** Goes back to the drawing converted from the image. Needs `openImage`. */
  removeEdits: () => void;
  /** Locks a bead for a color; null = no bead. */
  chooseBead: (colorId: string, beadId: string | null) => void;
  /** Goes back to the suggested bead. */
  unlockColor: (colorId: string) => void;
  /** Approves the bead shown for a color, which locks it. */
  checkColor: (colorId: string, beadId: string | null) => void;
  uncheckColor: (colorId: string) => void;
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
  history: EMPTY_HISTORY,
  id: null,
  pattern: null,
  source: null,
  openedImage: null,
  imageMissing: false,
  importedFile: null,
  importing: false,
  importError: null,
};

/** Moves through the history. Bead choices are not part of it, so they stay. */
function travel(state: PatternState, move: typeof undo | typeof redo): Partial<PatternState> {
  const { pattern, source, history } = state;
  const moved = move<DrawingStep>(history, { pattern, source });
  if (!pattern || !moved?.present.pattern) return {};
  return {
    pattern: withChoices(moved.present.pattern, pattern),
    source: moved.present.source,
    history: moved.history,
  };
}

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
    if (!source || source.edited || !openedImage || !previous) return;
    const { image } = openedImage;
    const settings = { ...source.settings, ...changes };
    const { pattern, conversions } = convert(image, settings, referenceBoard);
    set({
      pattern: withChoices(pattern, previous),
      source: { ...source, settings },
      openedImage: { image, conversions },
      history: EMPTY_HISTORY,
    });
  },

  setCellSize: (cellSize) => {
    const { openedImage, updateSettings } = get();
    if (openedImage) updateSettings({ grid: alignGrid(openedImage.image, cellSize) });
  },

  draw: (drawing) => {
    const { pattern, source, history } = get();
    if (!pattern || drawing === pattern.rows) return;
    set({
      pattern: withDrawing(pattern, drawing),
      source: source && { ...source, edited: true },
      history: remember(history, { pattern, source }),
    });
  },

  undoDrawing: () => set((state) => travel(state, undo)),

  redoDrawing: () => set((state) => travel(state, redo)),

  removeEdits: () => {
    const { pattern, source, openedImage, history } = get();
    if (!pattern || !source?.edited || !openedImage) return;
    const { edited: _edited, ...converted } = source;
    set({
      pattern: withChoices(openedImage.conversions[source.settings.mode].pattern, pattern),
      source: converted,
      history: remember(history, { pattern, source }),
    });
  },

  chooseBead: (colorId, beadId) => {
    const { pattern } = get();
    if (pattern) set({ pattern: chooseBead(pattern, colorId, beadId) });
  },

  unlockColor: (colorId) => {
    const { pattern } = get();
    if (pattern) set({ pattern: unlockColor(pattern, colorId) });
  },

  checkColor: (colorId, beadId) => {
    const { pattern } = get();
    if (pattern) set({ pattern: checkColor(pattern, colorId, beadId) });
  },

  uncheckColor: (colorId) => {
    const { pattern } = get();
    if (pattern) set({ pattern: uncheckColor(pattern, colorId) });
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
