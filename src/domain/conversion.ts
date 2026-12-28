import { removeBackground, trimEmptyBorders, type CellGrid, type CellPosition } from "./cellGrid";
import { clearCheckerboard } from "./checkerboard";
import { sampleCells } from "./cellSampling";
import { mergeSimilarColors } from "./colorMerging";
import { detectGrid, type Grid } from "./gridDetection";
import { createPattern } from "./pattern";
import type { PixelImage } from "./pixelImage";
import { boardsNeeded, placeCells, type BoardCount, type PlacementMode } from "./placement";
import type { Board, Pattern } from "./types";

export interface PixelArtSettings {
  grid: Grid;
  removeBackground: boolean;
  /** Perceived distance under which colors are merged; 0 = keep all. */
  mergeThreshold: number;
  mode: PlacementMode;
  /** null = as many as needed. */
  boards: BoardCount | null;
  shiftColumns: number;
  shiftRows: number;
}

export interface Conversion {
  pattern: Pattern;
  /** Size of the drawing in cells, without its empty borders. */
  columns: number;
  rows: number;
  /** Cells without a bead, in grid coordinates. */
  lostCells: CellPosition[];
  /** Repeated cells left out on purpose, see `Placement`. */
  skippedCells: number;
}

/** Hides JPEG artifacts without mixing distinct colors. */
const LOSSY_MERGE_THRESHOLD = 0.03;

export function suggestSettings(
  image: PixelImage,
  board: Board,
  lossy: boolean,
): { settings: PixelArtSettings; gridReliable: boolean } {
  const { grid, reliable } = detectGrid(clearCheckerboard(image), board.longRowBeads);
  return {
    gridReliable: reliable,
    settings: {
      grid,
      removeBackground: true,
      mergeThreshold: lossy ? LOSSY_MERGE_THRESHOLD : 0,
      mode: "merge",
      boards: null,
      shiftColumns: 0,
      shiftRows: 0,
    },
  };
}

/** The drawing as cells, before it is placed on a board. */
export interface Drawing {
  cells: CellGrid;
  /** Position of its first cell in the image grid. */
  origin: CellPosition;
}

export function extractDrawing(image: PixelImage, settings: PixelArtSettings): Drawing {
  const cleaned = settings.removeBackground
    ? removeBackground(sampleCells(clearCheckerboard(image), settings.grid))
    : sampleCells(image, settings.grid);
  return trimEmptyBorders(mergeSimilarColors(cleaned, settings.mergeThreshold));
}

/** Whether two settings read the same drawing in an image. Reading a large one is slow. */
export const isSameDrawing = (first: PixelArtSettings, second: PixelArtSettings): boolean =>
  first.grid === second.grid &&
  first.removeBackground === second.removeBackground &&
  first.mergeThreshold === second.mergeThreshold;

/** Places a drawing on the board, in pure colors. */
export function placeDrawing(
  { cells, origin }: Drawing,
  settings: PixelArtSettings,
  board: Board,
): Conversion {
  const boards = settings.boards ?? boardsNeeded(cells, board);
  const placement = placeCells(cells, board, { ...settings, ...boards });
  return {
    pattern: createPattern(board, boards, placement.rows),
    columns: cells.columns,
    rows: cells.rows,
    skippedCells: placement.skippedCells,
    lostCells: placement.lostCells.map(({ row, column }) => ({
      row: row + origin.row,
      column: column + origin.column,
    })),
  };
}
