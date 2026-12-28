import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  checkBackup,
  type Backup,
  type BackupCreation,
  type BackupError,
} from "../domain/backup";
import type { Creation } from "../domain/creation";
import { readRecord, type StoredCreation, type StoredFile } from "./creationStorage";
import { canDecode } from "./imageDecoding";

const FILE_TYPE = "application/json";
/** Bytes converted at once: browsers limit the number of arguments of a function. */
const CHUNK_SIZE = 8192;

function toBase64(bytes: Uint8Array): string {
  const chunks = Array.from({ length: Math.ceil(bytes.length / CHUNK_SIZE) }, (_chunk, index) =>
    String.fromCharCode(...bytes.subarray(index * CHUNK_SIZE, (index + 1) * CHUNK_SIZE)),
  );
  return btoa(chunks.join(""));
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function createBackupFile(
  fileName: string,
  creations: readonly StoredCreation[],
  { beads, untickedIds }: Pick<Backup, "beads" | "untickedIds">,
): File {
  const backup: Backup = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    creations: creations.map(({ record, original }) => ({
      record: { ...record, beads: toBase64(record.beads) },
      image: original && {
        type: original.type,
        data: toBase64(new Uint8Array(original.bytes)),
      },
    })),
    beads,
    untickedIds,
  };
  return new File([JSON.stringify(backup)], `${fileName}.json`, { type: FILE_TYPE });
}

export interface BackupContent extends Pick<Backup, "beads" | "untickedIds"> {
  /** `imageLost`: the original image is damaged, so it is left out. */
  creations: { creation: Creation; original: StoredFile | null; imageLost: boolean }[];
}

/** null when the image is missing or cannot be opened. */
async function readImage(image: BackupCreation["image"]): Promise<StoredFile | null> {
  if (!image) return null;
  try {
    const { buffer } = fromBase64(image.data);
    const isReadable = await canDecode(new Blob([buffer], { type: image.type }));
    return isReadable ? { type: image.type, bytes: buffer } : null;
  } catch {
    // Invalid base64
    return null;
  }
}

/** Reads and checks a whole file, so that a damaged one is refused before any change. */
export async function readBackupFile(file: File): Promise<BackupContent | BackupError> {
  try {
    const backup = checkBackup(JSON.parse(await file.text()));
    if (typeof backup === "string") return backup;
    const creations: BackupContent["creations"] = [];
    for (const { record, image } of backup.creations) {
      const creation = await readRecord({ ...record, beads: fromBase64(record.beads) });
      if (!creation) return "damaged";
      const original = await readImage(image);
      creations.push({ creation, original, imageLost: image !== null && !original });
    }
    return { creations, beads: backup.beads, untickedIds: backup.untickedIds };
  } catch {
    // Not a text file, not JSON, or invalid base64
    return "damaged";
  }
}
