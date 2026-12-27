import { isBeadColor, type PaletteBead } from "./beadPalette";
import { matchColors } from "./colorMatching";
import { copyName, isCreationRecord, type Creation, type CreationRecord } from "./creation";
import { MAX_BOARDS_PER_SIDE } from "./placement";
import type { BeadColor, Pattern } from "./types";

/** Recognizes the files of the app among other JSON files. */
export const BACKUP_FORMAT = "beads-converter-backup";
export const BACKUP_VERSION = 2;

/** A creation in a file: binary contents are written in base64. */
export interface BackupCreation {
  record: Omit<CreationRecord, "beads"> & { beads: string };
  /** Original image. null for a pattern started from a blank board. */
  image: { type: string; data: string } | null;
}

/** Content of an exported file: one creation or all of them. */
export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  creations: BackupCreation[];
  /** Beads that the user edited or added. */
  beads: BeadColor[];
  /** Beads the user does not own, in a full backup. null when only some creations are exported. */
  untickedIds: string[] | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isImage = (value: unknown): boolean =>
  isRecord(value) && typeof value.type === "string" && typeof value.data === "string";

function isBackupCreation(value: unknown): value is BackupCreation {
  if (!isRecord(value) || !isRecord(value.record)) return false;
  const { record, image } = value;
  // The binary content is checked once decoded
  const decoded = { ...record, beads: new Uint8Array() };
  return (
    typeof record.beads === "string" &&
    isCreationRecord(decoded) &&
    Math.max(decoded.boardsX, decoded.boardsY) <= MAX_BOARDS_PER_SIDE &&
    (image === null || isImage(image))
  );
}

export type BackupError = "damaged" | "unknownVersion";

/** Checks the content of a file, which can come from anywhere. */
export function checkBackup(value: unknown): Backup | BackupError {
  if (!isRecord(value) || value.format !== BACKUP_FORMAT) return "damaged";
  if (value.version !== BACKUP_VERSION) return "unknownVersion";
  const { creations, beads, untickedIds } = value;
  const isValid =
    Array.isArray(creations) &&
    creations.every(isBackupCreation) &&
    Array.isArray(beads) &&
    beads.every(isBeadColor) &&
    (untickedIds === null ||
      (Array.isArray(untickedIds) && untickedIds.every((id) => typeof id === "string")));
  return isValid ? (value as unknown as Backup) : "damaged";
}

/** Edited and added beads that a pattern shows, by choice or by suggestion. */
export function customBeadsOf(pattern: Pattern, palette: readonly PaletteBead[]): BeadColor[] {
  const usedIds = new Set([
    ...matchColors(pattern, palette).map(({ bead }) => bead?.id),
    ...Object.values(pattern.colorMapping),
    ...Object.values(pattern.overrides),
  ]);
  return palette
    .filter(({ id, origin }) => origin !== "default" && usedIds.has(id))
    .map(({ ticked: _ticked, origin: _origin, nameKey: _nameKey, ...bead }) => bead);
}

function isEqual(a: unknown, b: unknown): boolean {
  if (!isRecord(a) || !isRecord(b)) return a === b;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && isEqual(a[key], b[key]))
  );
}

/** Same work, even if it was renamed or if its id changed when it was imported. */
const isSameCreation = (a: Creation, b: Creation): boolean =>
  a.createdAt === b.createdAt && isEqual(a.source, b.source) && isEqual(a.pattern, b.pattern);

export interface ImportPlan<Item> {
  /** What to write, with ids and names that do not collide. */
  items: Item[];
  added: number;
  /** Other versions of a creation that is already here, added next to it. */
  copies: number;
  /** Already here, unchanged. */
  ignored: number;
}

/** Decides what to do with imported creations. Never replaces an existing one. */
export function planImport<Item extends { creation: Creation }>(
  incoming: readonly Item[],
  existing: readonly Creation[],
  /** Every id in storage, unreadable creations included. */
  storedIds: readonly string[],
  createId: () => string,
): ImportPlan<Item> {
  const plan: ImportPlan<Item> = { items: [], added: 0, copies: 0, ignored: 0 };
  const known = [...existing];
  const takenIds = new Set(storedIds);
  for (const item of incoming) {
    const { creation } = item;
    if (known.some((other) => isSameCreation(other, creation))) {
      plan.ignored++;
      continue;
    }
    const isCopy = known.some(({ id }) => id === creation.id);
    const accepted = {
      ...creation,
      id: takenIds.has(creation.id) ? createId() : creation.id,
      name: isCopy
        ? copyName(
            creation.name,
            known.map(({ name }) => name),
          )
        : creation.name,
    };
    if (isCopy) plan.copies++;
    else plan.added++;
    known.push(accepted);
    takenIds.add(accepted.id);
    plan.items.push({ ...item, creation: accepted });
  }
  return plan;
}
