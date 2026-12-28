import { create } from "zustand";
import { referenceBoard } from "../data/boards";
import {
  extractDrawing,
  isSameDrawing,
  placeDrawing,
  suggestSettings,
  type Conversion,
  type Drawing as ImageDrawing,
  type PixelArtSettings,
} from "../domain/conversion";
import { EMPTY_HISTORY, redo, remember, undo, type History } from "../domain/history";
import { alignGrid, limitGrid } from "../domain/gridDetection";
import {
  kindOf,
  switchSource,
  type Creation,
  type ImageKind,
  type ImageSource,
} from "../domain/creation";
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
import {
  changePhotoSettings,
  convertPhoto,
  preparePhoto,
  suggestPhotoSettings,
  type Photo,
  type PhotoSettings,
} from "../domain/photo";
import type { PixelImage } from "../domain/pixelImage";
import { PLACEMENT_MODES, type PlacementMode } from "../domain/placement";
import type { Board, Pattern } from "../domain/types";
import { loadOriginal } from "../platform/creationStorage";
import { decodeImage, type ImageError } from "../platform/imageDecoding";
import { encodePhoto } from "../platform/imageEncoding";

interface OpenPixelArt {
  kind: "pixelArt";
  image: PixelImage;
  /** Read in the image, before it is placed. */
  drawing: ImageDrawing;
  /** Result of the current settings, without any edit. */
  pattern: Pattern;
  /** Result of each placement mode, for comparison. */
  conversions: Record<PlacementMode, Conversion>;
}

interface OpenPhoto {
  kind: "photo";
  image: PixelImage;
  pattern: Pattern;
  photo: Photo;
}

/** Decoded image and its conversion. */
export type OpenImage = OpenPixelArt | OpenPhoto;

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
  importImage: (file: Blob, kind?: ImageKind) => Promise<boolean>;
  /** For pixel art. Does nothing on a drawing changed by hand: call `removeEdits` first. */
  updateSettings: (changes: Partial<PixelArtSettings>) => void;
  /** Same as `updateSettings`, for other images. */
  updatePhoto: (changes: Partial<PhotoSettings>) => void;
  /** Converts the same file the other way, with the settings it had if any. Does nothing on a drawing changed by hand. */
  changeKind: (kind: ImageKind) => Promise<void>;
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
  /** `file` is the original image, when it is not saved yet. */
  openCreation: (creation: Creation, file?: Blob) => void;
  /** Reads the original image of a reopened pattern, needed to change its settings. */
  openImage: () => Promise<void>;
  startBlank: (board?: Board) => void;
  clear: () => void;
}

function convertPixelArt(
  image: PixelImage,
  settings: PixelArtSettings,
  board: Board,
  drawing = extractDrawing(image, settings),
): OpenPixelArt {
  const conversions = Object.fromEntries(
    PLACEMENT_MODES.map((mode) => [mode, placeDrawing(drawing, { ...settings, mode }, board)]),
  ) as Record<PlacementMode, Conversion>;
  return {
    kind: "pixelArt",
    image,
    drawing,
    conversions,
    pattern: conversions[settings.mode].pattern,
  };
}

/** Reads an image for the first time, with suggested settings. */
function openNew(
  image: PixelImage,
  kind: ImageKind,
  lossy: boolean,
): { source: ImageSource; openedImage: OpenImage } {
  if (kind === "photo") {
    const photo = preparePhoto(image);
    const settings = suggestPhotoSettings(photo);
    const pattern = convertPhoto(photo, settings, referenceBoard);
    return { source: { kind, settings }, openedImage: { kind, image, photo, pattern } };
  }
  const { settings, gridReliable } = suggestSettings(image, referenceBoard, lossy);
  const openedImage = convertPixelArt(image, settings, referenceBoard);
  return { source: { settings, gridReliable }, openedImage };
}

/** Reads an image again, with the settings it had. */
function reopen(image: PixelImage, source: ImageSource): OpenImage {
  if (source.kind !== "photo") {
    const settings = { ...source.settings, grid: limitGrid(source.settings.grid) };
    return convertPixelArt(image, settings, referenceBoard);
  }
  const photo = preparePhoto(image);
  const pattern = convertPhoto(photo, source.settings, referenceBoard);
  return { kind: "photo", image, photo, pattern };
}

type Decoded = { image: PixelImage; lossy: boolean; file: Blob; error?: undefined };

/** Large photos are replaced by a reduced file, the one that will be saved and read again. */
async function decodeNew(file: Blob, kind: ImageKind): Promise<Decoded | { error: ImageError }> {
  const decoded = await decodeImage(file, kind);
  if (decoded.error) return decoded;
  if (!decoded.resized) return { ...decoded, file };
  const reduced = await encodePhoto(file, decoded.image);
  if (!reduced) return { error: "unreadable" };
  const reread = await decodeImage(reduced, kind);
  return reread.error ? reread : { ...reread, file: reduced };
}

/** Reads the file of a new import, or else the saved one. */
const readOriginal = (id: string, kind: ImageKind, importedFile: Blob | null) =>
  importedFile ? decodeImage(importedFile, kind) : loadOriginal(id, kind);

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

  importImage: async (file, kind = "pixelArt") => {
    const currentImport = ++latestImport;
    set({ importing: true, importError: null });
    const decoded = await decodeNew(file, kind);
    if (currentImport !== latestImport) return false;
    if (decoded.error) {
      set({ importing: false, importError: decoded.error });
      return false;
    }

    const { source, openedImage } = openNew(decoded.image, kind, decoded.lossy);
    set({
      ...EMPTY,
      id: crypto.randomUUID(),
      pattern: openedImage.pattern,
      source,
      openedImage,
      importedFile: decoded.file,
    });
    return true;
  },

  updateSettings: (changes) => {
    const { source, openedImage, pattern } = get();
    if (!source || source.kind === "photo" || source.edited || !pattern) return;
    if (openedImage?.kind !== "pixelArt") return;
    const settings = { ...source.settings, ...changes };
    const converted = convertPixelArt(
      openedImage.image,
      settings,
      referenceBoard,
      isSameDrawing(settings, source.settings) ? openedImage.drawing : undefined,
    );
    set({
      pattern: withChoices(converted.pattern, pattern),
      source: { ...source, settings },
      openedImage: converted,
      history: EMPTY_HISTORY,
    });
  },

  changeKind: async (kind) => {
    const { id, source, importedFile } = get();
    if (!id || !source || source.edited) return;
    // Both kinds do not read a file the same way
    const decoded = await readOriginal(id, kind, importedFile);
    // Another change may have come first
    const { source: currentSource, pattern } = get();
    if (!decoded?.image || currentSource !== source || !pattern) return;
    const { source: nextSource, openedImage } = source.other
      ? { source: source.other, openedImage: reopen(decoded.image, source.other) }
      : openNew(decoded.image, kind, decoded.lossy);
    set({
      pattern: withChoices(openedImage.pattern, pattern),
      source: switchSource(source, nextSource),
      openedImage,
      history: EMPTY_HISTORY,
    });
  },

  updatePhoto: (changes) => {
    const { source, openedImage, pattern } = get();
    if (source?.kind !== "photo" || source.edited || openedImage?.kind !== "photo" || !pattern) {
      return;
    }
    const { image, photo } = openedImage;
    const settings = changePhotoSettings(image, referenceBoard, source.settings, changes);
    const converted = convertPhoto(photo, settings, referenceBoard);
    set({
      pattern: withChoices(converted, pattern),
      source: { ...source, settings },
      openedImage: { ...openedImage, pattern: converted },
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
      pattern: withChoices(openedImage.pattern, pattern),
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

  openCreation: ({ id, pattern, source }, file) => {
    latestImport++;
    set({ ...EMPTY, id, pattern, source, importedFile: file ?? null });
  },

  openImage: async () => {
    const { id, source, openedImage, importedFile } = get();
    if (!id || !source || openedImage) return;
    const original = await readOriginal(id, kindOf(source), importedFile);
    // Another pattern may have been opened, or this one opened twice
    const current = get();
    if (current.id !== id || !current.source || current.openedImage) return;
    if (!original?.image) {
      set({ imageMissing: true });
      return;
    }
    // The saved pattern stays as it is until a setting changes
    set({ openedImage: reopen(original.image, current.source) });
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
