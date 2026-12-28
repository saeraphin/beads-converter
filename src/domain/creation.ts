import type { PixelArtSettings } from "./conversion";
import { MAX_PHOTO_COLORS, MIN_PHOTO_COLORS, type PhotoSettings } from "./photo";
import { MAX_BOARDS_PER_SIDE, PLACEMENT_MODES, type BoardCount } from "./placement";
import type { Pattern } from "./types";

interface EditableSource {
  /** True once the drawing was changed by hand: new settings would lose these changes. */
  edited?: boolean;
  /** Settings used when the image was converted the other way, to find them again. */
  other?: ImageSource;
}

export interface PixelArtSource extends EditableSource {
  /** Missing in older creations, which are all pixel art. */
  kind?: "pixelArt";
  settings: PixelArtSettings;
  /** False when the detected grid was only a guess. */
  gridReliable: boolean;
}

export interface PhotoSource extends EditableSource {
  kind: "photo";
  settings: PhotoSettings;
}

/** How the original image was converted. The image itself is stored apart. */
export type ImageSource = PixelArtSource | PhotoSource;
/** "photo" stands for any image that is not pixel art. */
export type ImageKind = "pixelArt" | "photo";

export const kindOf = (source: ImageSource): ImageKind => source.kind ?? "pixelArt";

/** Replaces a source by one of the other kind, which remembers it. */
export function switchSource(
  { other: _other, ...current }: ImageSource,
  next: ImageSource,
): ImageSource {
  return { ...next, other: current };
}

/** A pattern saved on the device. Dates are in milliseconds since 1970. */
export interface Creation {
  id: string;
  /** Empty when the image had no name. */
  name: string;
  createdAt: number;
  updatedAt: number;
  pattern: Pattern;
  /** null for a pattern started from a blank board. */
  source: ImageSource | null;
}

export const CREATION_VERSION = 1;

/** A creation as stored. `beads` is a PNG file, see `patternToImage`. */
export interface CreationRecord
  extends
    Omit<Creation, "pattern">,
    Pick<Pattern, "boardId" | "boardsX" | "boardsY" | "colorMapping" | "overrides">,
    /** Missing in older creations. */
    Partial<Pick<Pattern, "checkedColors">> {
  version: typeof CREATION_VERSION;
  beads: Uint8Array<ArrayBuffer>;
}

/** File name without its extension. */
export function nameFromFile(fileName: string): string {
  return fileName.replace(/\.[^.]*$/, "").trim();
}

/** "Cactus" becomes "Cactus (2)", then "Cactus (3)". */
export function copyName(name: string, existingNames: readonly string[]): string {
  if (!name) return "";
  const base = name.replace(/ \(\d+\)$/, "");
  const taken = new Set(existingNames);
  let copy = 2;
  while (taken.has(`${base} (${copy})`)) copy++;
  return `${base} (${copy})`;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isBeadChoices = (value: unknown): boolean =>
  isRecord(value) && Object.values(value).every((id) => id === null || typeof id === "string");

const areTexts = (value: unknown): boolean =>
  Array.isArray(value) && value.every((text) => typeof text === "string");

const areNumbers = (values: unknown[]): boolean => values.every(Number.isFinite);

const isBoardCount = (value: unknown): value is BoardCount =>
  isRecord(value) &&
  [value.boardsX, value.boardsY].every(
    (count) => Number.isInteger(count) && Number(count) > 0 && Number(count) <= MAX_BOARDS_PER_SIDE,
  );

const isPhotoSettings = (value: unknown): value is PhotoSettings =>
  isRecord(value) &&
  isRecord(value.frame) &&
  areNumbers([value.frame.centerX, value.frame.centerY, value.frame.zoom]) &&
  Number(value.frame.zoom) > 0 &&
  isBoardCount(value.boards) &&
  Number.isInteger(value.maxColors) &&
  Number(value.maxColors) >= MIN_PHOTO_COLORS &&
  Number(value.maxColors) <= MAX_PHOTO_COLORS &&
  typeof value.removeBackground === "boolean" &&
  (value.light === undefined ||
    (isRecord(value.light) &&
      areNumbers([value.light.brightness, value.light.contrast, value.light.saturation]))) &&
  [value.sharpOutlines, value.mergeIsolated].every(
    (option) => option === undefined || typeof option === "boolean",
  );

function isSettings(value: unknown): value is PixelArtSettings {
  return (
    isRecord(value) &&
    isRecord(value.grid) &&
    areNumbers([value.grid.cellSize, value.grid.offsetX, value.grid.offsetY]) &&
    Number(value.grid.cellSize) > 0 &&
    typeof value.removeBackground === "boolean" &&
    areNumbers([value.mergeThreshold, value.shiftColumns, value.shiftRows]) &&
    PLACEMENT_MODES.some((mode) => mode === value.mode) &&
    (value.boards === null || isBoardCount(value.boards))
  );
}

const isSource = (value: unknown): value is ImageSource =>
  isRecord(value) &&
  (value.edited === undefined || typeof value.edited === "boolean") &&
  (value.other === undefined || (isSource(value.other) && value.other.other === undefined)) &&
  (value.kind === "photo"
    ? isPhotoSettings(value.settings)
    : (value.kind === undefined || value.kind === "pixelArt") &&
      typeof value.gridReliable === "boolean" &&
      isSettings(value.settings));

/** Checks data read from storage. */
export function isCreationRecord(value: unknown): value is CreationRecord {
  return (
    isRecord(value) &&
    value.version === CREATION_VERSION &&
    [value.id, value.name, value.boardId].every((text) => typeof text === "string") &&
    areNumbers([value.createdAt, value.updatedAt]) &&
    isBoardCount(value) &&
    isBeadChoices(value.colorMapping) &&
    isBeadChoices(value.overrides) &&
    (value.checkedColors === undefined || areTexts(value.checkedColors)) &&
    (value.source === null || isSource(value.source)) &&
    value.beads instanceof Uint8Array
  );
}
