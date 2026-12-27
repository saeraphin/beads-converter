import type { PixelArtSettings } from "./conversion";
import { PLACEMENT_MODES, type BoardCount } from "./placement";
import type { Pattern } from "./types";

/** How the original image was converted. The image itself is stored apart. */
export interface ImageSource {
  settings: PixelArtSettings;
  /** False when the detected grid was only a guess. */
  gridReliable: boolean;
  /** True once the drawing was changed by hand: new settings would lose these changes. */
  edited?: boolean;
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
  [value.boardsX, value.boardsY].every((count) => Number.isInteger(count) && Number(count) > 0);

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
  typeof value.gridReliable === "boolean" &&
  (value.edited === undefined || typeof value.edited === "boolean") &&
  isSettings(value.settings);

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
