import { BACKGROUND_TOLERANCE } from "./cellGrid";
import { colorDistance, toHex } from "./color";
import { reduceColors } from "./colorReduction";
import { dominantColor } from "./dominantColor";
import { connectedSlots, paintSlots, type Drawing } from "./drawing";
import { limitFrame, placeImage, type Frame, type FramedImage } from "./framing";
import { listSlots, sizeMm } from "./geometry";
import { averageArea, createLevels, type ImageLevels } from "./imageLevels";
import { mergeIsolatedBeads } from "./isolatedBeads";
import { adjustLight, NEUTRAL_LIGHT, type LightSettings } from "./light";
import { createPattern } from "./pattern";
import { pixelAt, type PixelImage } from "./pixelImage";
import type { BoardCount } from "./placement";
import type { Board, Pattern } from "./types";

/** How an image that is not pixel art becomes a drawing. */
export interface PhotoSettings {
  frame: Frame;
  boards: BoardCount;
  maxColors: number;
  removeBackground: boolean;
  /*
   * The next settings are missing in the first creations made from images,
   * which must keep the same result: no change of light, average colors, isolated beads kept.
   */
  light?: LightSettings;
  /** Each bead takes the main color of its area, instead of the average. */
  sharpOutlines?: boolean;
  mergeIsolated?: boolean;
}

/** An image prepared once, for quick conversions. */
export interface Photo {
  levels: ImageLevels;
  /** Usual color of its border, or null when it is transparent. */
  background: string | null;
  /** True when nearly all the border has this color, as around a logo. */
  hasPlainBackground: boolean;
}

export const MIN_PHOTO_COLORS = 2;
export const MAX_PHOTO_COLORS = 30;
const DEFAULT_MAX_COLORS = 12;

/** Pixels per bead and per axis, at least. Reading more would not change the average. */
const MIN_PIXELS_PER_BEAD = 8;
/** A bead is empty when less than this part of its area shows the image. */
const MIN_COVERAGE = 0.5;
/** Share of the border that a plain background fills. The drawing may touch the edge. */
const PLAIN_BORDER_SHARE = 0.9;

export function preparePhoto(image: PixelImage): Photo {
  const levels = createLevels(image);
  return { levels, ...findBackground(levels.at(-1)!) };
}

const median = (values: number[]) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]!;

function findBackground(image: PixelImage): Pick<Photo, "background" | "hasPlainBackground"> {
  const { width, height } = image;
  const border = [
    ...Array.from({ length: width }, (_pixel, x) => [
      pixelAt(image, x, 0),
      pixelAt(image, x, height - 1),
    ]),
    ...Array.from({ length: height }, (_pixel, y) => [
      pixelAt(image, 0, y),
      pixelAt(image, width - 1, y),
    ]),
  ].flat();
  const opaque = border.filter((pixel) => pixel.opaque);
  if (opaque.length * 2 < border.length) return { background: null, hasPlainBackground: false };

  const background = toHex({
    red: median(opaque.map(({ red }) => red)),
    green: median(opaque.map(({ green }) => green)),
    blue: median(opaque.map(({ blue }) => blue)),
  });
  const similar = opaque.filter(
    (pixel) => colorDistance(toHex(pixel), background) <= BACKGROUND_TOLERANCE,
  );
  return {
    background,
    hasPlainBackground: similar.length >= border.length * PLAIN_BORDER_SHARE,
  };
}

/** The image fills one board. */
export function suggestPhotoSettings(photo: Photo): PhotoSettings {
  return {
    frame: { centerX: 1 / 2, centerY: 1 / 2, zoom: 1 },
    boards: { boardsX: 1, boardsY: 1 },
    maxColors: DEFAULT_MAX_COLORS,
    removeBackground: photo.hasPlainBackground,
    light: NEUTRAL_LIGHT,
    sharpOutlines: true,
    mergeIsolated: false,
  };
}

export function frameImage(
  { width, height }: PixelImage,
  board: Board,
  { boardsX, boardsY }: BoardCount,
): FramedImage {
  return { image: { width, height }, area: sizeMm(board, boardsX, boardsY) };
}

/** The frame stays valid when the boards get another shape. */
export function changePhotoSettings(
  image: PixelImage,
  board: Board,
  settings: PhotoSettings,
  changes: Partial<PhotoSettings>,
): PhotoSettings {
  const next = { ...settings, ...changes };
  return { ...next, frame: limitFrame(frameImage(image, board, next.boards), next.frame) };
}

export function convertPhoto(photo: Photo, settings: PhotoSettings, board: Board): Pattern {
  const sampled = sampleBeads(photo.levels, settings, board);
  const drawing =
    settings.removeBackground && photo.background
      ? clearBackground(sampled, photo.background)
      : sampled;
  const { light = NEUTRAL_LIGHT, maxColors, mergeIsolated } = settings;
  const lit = drawing.map((row) => row.map((color) => color && adjustLight(color, light)));
  const reduced = reduceColors(lit, maxColors);
  return createPattern(
    board,
    settings.boards,
    mergeIsolated ? mergeIsolatedBeads(reduced) : reduced,
  );
}

/**
 * Each bead takes the color around its own center, short rows included:
 * proportions stay right, unlike with pixel art.
 */
function sampleBeads(
  levels: ImageLevels,
  { frame, boards, sharpOutlines }: PhotoSettings,
  board: Board,
): Drawing {
  const readColor = sharpOutlines ? dominantColor : averageArea;
  const { left, top, mmPerPixel } = placeImage(frameImage(levels[0]!, board, boards), frame);
  const pixelsPerBead = Math.min(board.pitchXMm, board.pitchYMm) / mmPerPixel;
  const wantedLevel = Math.floor(Math.log2(pixelsPerBead / MIN_PIXELS_PER_BEAD));
  const level = Math.min(Math.max(wantedLevel, 0), levels.length - 1);
  const mmPerLevelPixel = mmPerPixel * 2 ** level;
  const image = levels[level]!;

  const radius = board.beadDiameterMm / 2;
  const toX = (mm: number) => (mm - left) / mmPerLevelPixel;
  const toY = (mm: number) => (mm - top) / mmPerLevelPixel;
  const { boardsX, boardsY } = boards;
  const drawing: Drawing = Array.from({ length: board.rows * boardsY }, () => []);
  for (const { row, x, y } of listSlots(board, boardsX, boardsY)) {
    const [centerX, centerY] = [x + radius, y + radius];
    const { coverage, ...color } = readColor(image, {
      left: toX(centerX - board.pitchXMm / 2),
      right: toX(centerX + board.pitchXMm / 2),
      top: toY(centerY - board.pitchYMm / 2),
      bottom: toY(centerY + board.pitchYMm / 2),
    });
    drawing[row]!.push(coverage >= MIN_COVERAGE ? toHex(color) : null);
  }
  return drawing;
}

/** Empties the background connected to the edges. A drawing is never emptied completely. */
function clearBackground(drawing: Drawing, background: string): Drawing {
  const isOutside = new Map<string | null, boolean>([[null, true]]);
  const mask = drawing.map((row) =>
    row.map((color) => {
      if (!isOutside.has(color)) {
        isOutside.set(color, colorDistance(color!, background) <= BACKGROUND_TOLERANCE);
      }
      return isOutside.get(color) ? background : null;
    }),
  );
  let cleared = drawing;
  let pending = mask;
  mask.forEach((slots, row) => {
    slots.forEach((_slot, col) => {
      const isEdge = row === 0 || col === 0 || row === mask.length - 1 || col === slots.length - 1;
      if (!isEdge || !pending[row]![col]) return;
      const connected = connectedSlots(pending, { row, col });
      cleared = paintSlots(cleared, connected, null);
      pending = paintSlots(pending, connected, null);
    });
  });
  return cleared.flat().some(Boolean) ? cleared : drawing;
}
