import { create } from "zustand";
import {
  BEAD_GAP_MM,
  PICTURE_MARGIN_MM,
  PICTURE_PIXELS_PER_MM,
  SYMBOL_SIZE_MM,
} from "../data/beadDrawing";
import { findBoard } from "../data/boards";
import { MAX_IMAGE_PIXELS } from "../data/imageFormats";
import { a4, pageLayout, RULER_LENGTH_MM } from "../data/paper";
import { beadColors, beadSymbols } from "../domain/beadCounts";
import { pureColors } from "../domain/pattern";
import { layoutPicture } from "../domain/picture";
import { correctScale } from "../domain/printLayout";
import type { PrintSettings } from "../domain/printSettings";
import type { BeadColor, Board, Pattern } from "../domain/types";
import { drawPicture } from "../platform/pictureDrawing";
import { printPage } from "../platform/printing";
import { loadPrintSettings, savePrintSettings } from "../platform/printSettingsStorage";
import { canShareFile, createFileUrl, releaseFileUrl, shareFile } from "../platform/sharing";

interface SavedPicture {
  file: File;
  url: string;
  canShare: boolean;
}

interface PrintState {
  settings: PrintSettings;
  /** Image ready to be saved. null while it is drawn, or without beads. */
  picture: SavedPicture | null;
  pictureError: "drawing" | "sharing" | null;
  change: (changes: Partial<Omit<PrintSettings, "version" | "correction">>) => void;
  /** Takes the ruler of the last print into account. False when the length is not plausible. */
  correct: (measuredMm: number, board: Board) => boolean;
  resetCorrection: () => void;
  drawPattern: (
    pattern: Pattern,
    beads: (BeadColor | null)[][],
    options: Pick<PrintSettings, "pictureView" | "pictureSymbols"> & { name: string },
  ) => Promise<void>;
  clearPicture: () => void;
  sharePicture: () => Promise<void>;
  print: () => void;
}

export const usePrintStore = create<PrintState>()((set, get) => {
  /** Ignores images that finish after a newer request. */
  let latestDrawing = 0;

  const update = (changes: Partial<PrintSettings>) => {
    const settings = { ...get().settings, ...changes };
    savePrintSettings(settings);
    set({ settings });
  };

  const clearPicture = () => {
    latestDrawing++;
    const { picture } = get();
    if (picture) releaseFileUrl(picture.url);
    set({ picture: null, pictureError: null });
  };

  return {
    settings: loadPrintSettings(),
    picture: null,
    pictureError: null,
    change: update,

    correct: (measuredMm, board) => {
      const ruler = { expectedMm: RULER_LENGTH_MM, measuredMm };
      const page = { paper: a4, layout: pageLayout, board };
      const correction = correctScale(get().settings.correction, ruler, page);
      if (correction === null) return false;
      update({ correction });
      return true;
    },

    resetCorrection: () => update({ correction: 1 }),

    drawPattern: async (pattern, beads, { pictureView, pictureSymbols, name }) => {
      clearPicture();
      const drawing = latestDrawing;
      const showsBeads = pictureView === "beads";
      const board = findBoard(pattern.boardId);
      const layout =
        board &&
        layoutPicture(
          board,
          showsBeads ? beadColors(beads) : pureColors(pattern),
          showsBeads && pictureSymbols ? beadSymbols(beads) : null,
          {
            pixelsPerMm: PICTURE_PIXELS_PER_MM,
            maxPixels: MAX_IMAGE_PIXELS,
            marginMm: PICTURE_MARGIN_MM,
            beadGapMm: BEAD_GAP_MM,
            symbolSizeMm: SYMBOL_SIZE_MM,
          },
        );
      if (!layout) return;
      try {
        const blob = await drawPicture(layout);
        if (drawing !== latestDrawing) return;
        const file = new File([blob], `${name}.png`, { type: blob.type });
        set({ picture: { file, url: createFileUrl(file), canShare: canShareFile(file) } });
      } catch {
        if (drawing === latestDrawing) set({ pictureError: "drawing" });
      }
    },

    clearPicture,

    sharePicture: async () => {
      const { picture } = get();
      if (!picture) return;
      const shared = await shareFile(picture.file);
      if (get().picture === picture) set({ pictureError: shared ? null : "sharing" });
    },

    print: printPage,
  };
});
