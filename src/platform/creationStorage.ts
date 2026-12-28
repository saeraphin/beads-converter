import { createStore, delMany, get, getMany, keys } from "idb-keyval";
import { findBoard } from "../data/boards";
import {
  CREATION_VERSION,
  isCreationRecord,
  type Creation,
  type CreationRecord,
  type ImageKind,
} from "../domain/creation";
import { createPattern } from "../domain/pattern";
import { imageToRows, patternToImage } from "../domain/patternImage";
import type { PixelImage } from "../domain/pixelImage";
import { decodeImage, type DecodedImage } from "./imageDecoding";
import { compressLossless, encodePng } from "./imageEncoding";

const database = createStore("beads-converter", "creations");
const CREATION_PREFIX = "creation:";
const creationKey = (id: string) => `${CREATION_PREFIX}${id}`;
/** Original images are stored apart, so that listing creations stays fast. */
const originalKey = (id: string) => `image:${id}`;
const OPEN_CREATION_KEY = "beads-converter.open-creation";

/** Files are stored as bytes: older versions of Safari lose blobs. */
export interface StoredFile {
  type: string;
  bytes: ArrayBuffer;
}

export interface OriginalImage {
  file: Blob;
  image: PixelImage;
}

/** A creation with its original image, as stored. */
export interface StoredCreation {
  record: CreationRecord;
  original: StoredFile | null;
}

type Entry = [key: string, value: CreationRecord | StoredFile];

/**
 * Writes all entries or none. Unlike `setMany` from idb-keyval, it commits at once:
 * otherwise, browsers drop the last change when the page is reloaded or left.
 */
function writeAll(entries: Entry[]): Promise<void> {
  return database("readwrite", (store) => {
    const { transaction } = store;
    try {
      for (const [key, value] of entries) store.put(value, key);
    } catch (error) {
      transaction.abort();
      throw error;
    }
    transaction.commit();
    return new Promise((resolve, reject) => {
      transaction.addEventListener("complete", () => resolve());
      transaction.addEventListener("abort", () => reject(transaction.error));
    });
  });
}

function toRecord({ pattern, ...details }: Creation): CreationRecord {
  const board = findBoard(pattern.boardId);
  if (!board) throw new Error(`Unknown board: ${pattern.boardId}`);
  const { boardId, boardsX, boardsY, colorMapping, checkedColors, overrides } = pattern;
  return {
    ...details,
    version: CREATION_VERSION,
    boardId,
    boardsX,
    boardsY,
    colorMapping,
    checkedColors,
    overrides,
    beads: encodePng(patternToImage(pattern, board)),
  };
}

/** null when the record is damaged, or made for an unknown board. */
export async function readRecord(record: unknown): Promise<Creation | null> {
  if (!isCreationRecord(record)) return null;
  const board = findBoard(record.boardId);
  const { image } = await decodeImage(new Blob([record.beads], { type: "image/png" }));
  const rows = board && image && imageToRows(image, board, record);
  if (!rows) return null;
  const { id, name, createdAt, updatedAt, source, overrides } = record;
  const { colorMapping, checkedColors = [] } = record;
  const pattern = { ...createPattern(board, record, rows), colorMapping, checkedColors, overrides };
  return { id, name, createdAt, updatedAt, source, pattern };
}

/**
 * Rejects when the browser blocks storage. Unreadable creations are counted and left as is.
 * Creations of `known` that did not change are returned as they are, without decoding them.
 */
export async function loadCreations(
  known: readonly Creation[] = [],
): Promise<{ creations: Creation[]; unreadable: number }> {
  const knownById = new Map(known.map((creation) => [creation.id, creation]));
  const creationKeys = (await keys<string>(database)).filter((key) =>
    key.startsWith(CREATION_PREFIX),
  );
  const records = await getMany<CreationRecord | undefined>(creationKeys, database);
  const loaded = await Promise.all(
    records.map((record) => {
      const same = record && knownById.get(record.id);
      const isUnchanged = same?.updatedAt === record?.updatedAt && same?.name === record?.name;
      return same && isUnchanged ? same : readRecord(record);
    }),
  );
  const creations = loaded.filter((creation) => creation !== null);
  return { creations, unreadable: loaded.length - creations.length };
}

/** The form in which a creation is stored. */
export async function toStored(
  creation: Creation,
  original?: OriginalImage,
): Promise<StoredCreation> {
  const record = toRecord(creation);
  if (!original) return { record, original: null };
  const file = await compressLossless(original.file, original.image);
  return { record, original: { type: file.type, bytes: await file.arrayBuffer() } };
}

/** Rejects when the browser refuses to write. `original` is only needed the first time. */
export async function writeCreation(creation: Creation, original?: OriginalImage): Promise<void> {
  const stored = await toStored(creation, original);
  const entries: Entry[] = [[creationKey(creation.id), stored.record]];
  if (stored.original) entries.push([originalKey(creation.id), stored.original]);
  await writeAll(entries);
}

/** Writes a creation with the same original image as another one. */
export async function writeCopy(creation: Creation, originalId: string): Promise<void> {
  const original = await get<StoredFile>(originalKey(originalId), database);
  const entries: Entry[] = [[creationKey(creation.id), toRecord(creation)]];
  if (original) entries.push([originalKey(creation.id), original]);
  await writeAll(entries);
}

/** Exact content of the storage. Rejects if a creation is missing. */
export async function readStored(ids: readonly string[]): Promise<StoredCreation[]> {
  const records = await getMany<CreationRecord>(ids.map(creationKey), database);
  const originals = await getMany<StoredFile | undefined>(ids.map(originalKey), database);
  return records.map((record, index) => {
    if (!record) throw new Error(`Missing creation: ${ids[index]}`);
    return { record, original: originals[index] ?? null };
  });
}

/** Ids in use, including those of unreadable creations. */
export async function listStoredIds(): Promise<string[]> {
  return (await keys<string>(database)).flatMap((key) =>
    key.startsWith(CREATION_PREFIX) ? [key.slice(CREATION_PREFIX.length)] : [],
  );
}

/** Writes all creations or none. */
export async function writeImported(
  items: readonly { creation: Creation; original: StoredFile | null }[],
): Promise<void> {
  await writeAll(
    items.flatMap(({ creation, original }) => {
      const entries: Entry[] = [[creationKey(creation.id), toRecord(creation)]];
      if (original) entries.push([originalKey(creation.id), original]);
      return entries;
    }),
  );
}

export async function deleteCreation(id: string): Promise<void> {
  await delMany([creationKey(id), originalKey(id)], database);
}

type OriginalPixels = Pick<Extract<DecodedImage, { image: PixelImage }>, "image" | "lossy">;

/** null when the image is missing or cannot be read. */
export async function loadOriginal(id: string, kind: ImageKind): Promise<OriginalPixels | null> {
  try {
    const stored = await get<StoredFile>(originalKey(id), database);
    if (!stored) return null;
    const decoded = await decodeImage(new Blob([stored.bytes], { type: stored.type }), kind);
    return decoded.image ? decoded : null;
  } catch {
    return null;
  }
}

/** Asks the browser not to clear the data when space runs low. It may refuse. */
export function requestPersistence(): void {
  void navigator.storage?.persist?.().catch(() => false);
}

/** Remembers the open creation until the tab is closed, to find it after a reload. */
export function rememberOpenCreation(id: string | null): void {
  try {
    if (id === null) sessionStorage.removeItem(OPEN_CREATION_KEY);
    else sessionStorage.setItem(OPEN_CREATION_KEY, id);
  } catch {
    // Storage is blocked: the creation will not reopen by itself
  }
}

export function lastOpenCreation(): string | null {
  try {
    return sessionStorage.getItem(OPEN_CREATION_KEY);
  } catch {
    return null;
  }
}
