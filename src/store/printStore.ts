import { create } from "zustand";
import {
  BEAD_GAP_MM,
  FACET_OPACITY,
  PICTURE_MARGIN_MM,
  PICTURE_PIXELS_PER_MM,
  SYMBOL_SIZE_MM,
} from "../data/beadDrawing";
import { findBoard } from "../data/boards";
import { MAX_IMAGE_PIXELS } from "../data/imageFormats";
import { a4, pageLayout, RULER_LENGTH_MM } from "../data/paper";
import type { BeadSymbols } from "../domain/beadCounts";
import { pureColors } from "../domain/pattern";
import { beadCells, colorCells, layoutPicture } from "../domain/picture";
import { correctScale } from "../domain/printLayout";
import type { PrintSettings } from "../domain/printSettings";
import type { BeadColor, Board, Pattern } from "../domain/types";
import { drawPicture } from "../platform/pictureDrawing";
import { printPage } from "../platform/printing";
import { loadPrintSettings, savePrintSettings } from "../platform/printSettingsStorage";
import { prepareFile, releaseFile, shareFile, type SavedFile } from "../platform/sharing";

interface PrintState {
  settings: PrintSettings;
  /** Image ready to be saved. null while it is drawn, or without beads. */
  picture: SavedFile | null;
  pictureError: "drawing" | "sharing" | null;
  change: (changes: Partial<Omit<PrintSettings, "version" | "correction">>) => void;
  /** Takes the ruler of the last print into account. False when the length is not plausible. */
  correct: (measuredMm: number, board: Board) => boolean;
  resetCorrection: () => void;
  drawPattern: (
    pattern: Pattern,
    beads: (BeadColor | null)[][],
    symbols: BeadSymbols,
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
    if (picture) releaseFile(picture);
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

    drawPattern: async (pattern, beads, symbols, { pictureView, pictureSymbols, name }) => {
      clearPicture();
      const drawing = latestDrawing;
      const showsBeads = pictureView === "beads";
      const board = findBoard(pattern.boardId);
      const layout =
        board &&
        layoutPicture(
          board,
          showsBeads
            ? beadCells(beads, pictureSymbols ? symbols : null)
            : colorCells(pureColors(pattern)),
          {
            pixelsPerMm: PICTURE_PIXELS_PER_MM,
            maxPixels: MAX_IMAGE_PIXELS,
            marginMm: PICTURE_MARGIN_MM,
            beadGapMm: BEAD_GAP_MM,
            symbolSizeMm: SYMBOL_SIZE_MM,
            facetOpacity: FACET_OPACITY,
          },
        );
      if (!layout) return;
      try {
        const blob = await drawPicture(layout);
        if (drawing !== latestDrawing) return;
        const file = new File([blob], `${name}.png`, { type: blob.type });
        set({ picture: prepareFile(file) });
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
