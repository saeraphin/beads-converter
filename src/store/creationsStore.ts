import { create } from "zustand";
import { planImport, type ImportPlan } from "../domain/backup";
import { copyName, nameFromFile, type Creation } from "../domain/creation";
import { countBeads } from "../domain/pattern";
import {
  deleteCreation,
  lastOpenCreation,
  listStoredIds,
  loadCreations,
  readStored,
  rememberOpenCreation,
  requestPersistence,
  toStored,
  writeCopy,
  writeCreation,
  writeImported,
  type OriginalImage,
  type StoredCreation,
  type StoredFile,
} from "../platform/creationStorage";
import { announceChange, onOtherTabChange } from "../platform/otherTabs";
import { onPageHidden, onPageShown } from "../platform/pageLifecycle";
import { usePatternStore } from "./patternStore";

/** Groups quick changes, such as a slider being moved, into one save. */
const SAVE_DELAY_MS = 500;

export interface ImportedCreation {
  creation: Creation;
  original: StoredFile | null;
  /** True when the file holds an original image that cannot be opened. */
  imageLost: boolean;
}

export type CreationImportSummary = Omit<ImportPlan<ImportedCreation>, "items"> & {
  /** Creations added without their original image, which is damaged. */
  imagesLost: number;
};

interface CreationsState {
  /** Creations, last modified first. Those that could not be saved are included. */
  creations: Creation[];
  /** Number of creations with changes that the browser refused to save. */
  unsaved: number;
  /** "unavailable": the browser blocks storage. */
  status: "loading" | "ready" | "unavailable";
  /** Saved creations that could not be read. They are left in storage. */
  unreadable: number;
  /** State of the open pattern. null when there is nothing to save. */
  saveStatus: "saving" | "saved" | "failed" | null;
  /** True when a rename, a copy or a deletion failed. */
  actionFailed: boolean;
  /** Reads the saved creations, then reopens the last one after a page reload. */
  load: () => Promise<void>;
  open: (id: string) => Promise<void>;
  rename: (id: string, name: string) => Promise<void>;
  duplicate: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  /** Reads creations as they are stored, once pending changes are saved. Rejects on failure. */
  readForExport: (ids: readonly string[]) => Promise<StoredCreation[]>;
  /** Takes the changes made in other tabs. */
  refresh: () => Promise<void>;
  /** Adds all creations of a file or none, and never replaces any. Rejects on failure. */
  addImported: (items: readonly ImportedCreation[]) => Promise<CreationImportSummary>;
  /** Saves pending changes now. Resolves to false when some could not be saved. */
  flush: () => Promise<boolean>;
}

type Snapshot = Pick<Creation, "id" | "pattern" | "source"> & {
  fileName: string;
  original?: OriginalImage;
};

const byLastChange = (a: Creation, b: Creation) =>
  b.updatedAt - a.updatedAt || b.createdAt - a.createdAt;

export const useCreationsStore = create<CreationsState>()((set, get) => {
  /** Latest change of each creation, until it is written. */
  const pending = new Map<string, Snapshot>();
  /** Creations of `pending` that the browser refused to save. */
  const failed = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Storage work runs one task at a time, so an older save never overwrites a newer one. */
  let queue: Promise<void> = Promise.resolve();

  const enqueue = (task: () => Promise<void>) => (queue = queue.then(task));
  const find = (id: string) => get().creations.find((creation) => creation.id === id);
  const put = (creation: Creation) =>
    set(({ creations }) => ({
      creations: [creation, ...creations.filter(({ id }) => id !== creation.id)].toSorted(
        byLastChange,
      ),
    }));

  const forget = (id: string) => {
    pending.delete(id);
    failed.delete(id);
    set({ unsaved: failed.size });
  };

  const save = async (id: string) => {
    const snapshot = pending.get(id);
    if (!snapshot) return;
    const { pattern, source, fileName, original } = snapshot;
    const saved = find(id);
    const now = Date.now();
    const creation: Creation = {
      id,
      pattern,
      source,
      name: saved?.name ?? nameFromFile(fileName),
      createdAt: saved?.createdAt ?? now,
      updatedAt: now,
    };
    const isOpen = () => usePatternStore.getState().id === id;
    try {
      await writeCreation(creation, original);
      put(creation);
      announceChange();
      if (!saved) requestPersistence();
      const newer = pending.get(id);
      if (newer === snapshot) {
        forget(id);
        if (isOpen()) set({ saveStatus: "saved" });
      } else if (newer) {
        // Its image is now saved
        pending.set(id, { ...newer, original: undefined });
      }
    } catch {
      // Still in `pending` for the next attempt, and listed so that it can be opened again
      put(creation);
      failed.add(id);
      set({ unsaved: failed.size });
      if (isOpen()) set({ saveStatus: "failed" });
    }
  };

  const flush = () => {
    clearTimeout(timer);
    for (const id of pending.keys()) void enqueue(() => save(id));
    return queue.then(() => failed.size === 0);
  };

  /** Changes of this tab that are not saved yet win over those of the others. */
  const refresh = () =>
    enqueue(async () => {
      if (get().status !== "ready") return;
      const { id: openId } = usePatternStore.getState();
      const before = openId === null ? undefined : find(openId);
      try {
        const { creations, unreadable } = await loadCreations(get().creations);
        const kept = get().creations.filter(({ id }) => pending.has(id));
        const others = creations.filter(({ id }) => !pending.has(id));
        set({ creations: [...kept, ...others].toSorted(byLastChange), unreadable });
      } catch {
        // Nothing changes: the next save will report a storage problem
        return;
      }
      if (!before || pending.has(before.id)) return;
      const { id, openCreation, clear } = usePatternStore.getState();
      if (id !== before.id) return;
      const after = find(id);
      if (!after) clear();
      else if (after !== before && after.updatedAt !== before.updatedAt) openCreation(after);
    });

  const act = (task: () => Promise<void>) => {
    void flush();
    return enqueue(async () => {
      try {
        await task();
        set({ actionFailed: false });
      } catch {
        set({ actionFailed: true });
      }
    });
  };

  /** Runs after pending saves. Unlike `act`, passes failures on to the caller. */
  const request = <Result>(task: () => Promise<Result>): Promise<Result> => {
    const result = flush().then(task);
    queue = result.then(
      () => {},
      () => {},
    );
    return result;
  };

  usePatternStore.subscribe((state, previous) => {
    const { id, pattern, source, openedImage, importedFile } = state;
    if (id !== previous.id) {
      void flush();
      rememberOpenCreation(id);
      set({ saveStatus: null });
    }
    if (!id || !pattern) return;
    if (id === previous.id && pattern === previous.pattern && source === previous.source) return;

    const saved = find(id);
    const waiting = pending.get(id);
    if (!waiting && saved?.pattern === pattern && saved.source === source) {
      set({ saveStatus: "saved" });
      return;
    }
    // A blank board is not worth keeping
    if (!saved && !source && countBeads(pattern.rows) === 0) return;

    const isNew = !saved || waiting?.original;
    pending.set(id, {
      id,
      pattern,
      source,
      fileName: importedFile instanceof File ? importedFile.name : "",
      original:
        isNew && importedFile && openedImage
          ? { file: importedFile, image: openedImage.image }
          : waiting?.original,
    });
    set({ saveStatus: "saving" });
    clearTimeout(timer);
    // The first save includes the image: too slow to wait until the page closes
    timer = setTimeout(() => void flush(), saved ? SAVE_DELAY_MS : 0);
  });

  onPageHidden(() => void flush());
  onPageShown(() => void refresh());
  onOtherTabChange(() => void refresh());

  return {
    creations: [],
    unsaved: 0,
    status: "loading",
    unreadable: 0,
    saveStatus: null,
    actionFailed: false,

    load: () =>
      enqueue(async () => {
        try {
          const { creations, unreadable } = await loadCreations();
          set({ creations: creations.toSorted(byLastChange), unreadable });
          const lastOpen = lastOpenCreation();
          const creation = lastOpen === null ? undefined : find(lastOpen);
          if (creation && !usePatternStore.getState().id) {
            usePatternStore.getState().openCreation(creation);
          }
          set({ status: "ready" });
        } catch {
          set({ status: "unavailable" });
        }
      }),

    open: async (id) => {
      if (usePatternStore.getState().id === id) return;
      await flush();
      const creation = find(id);
      if (creation)
        usePatternStore.getState().openCreation(creation, pending.get(id)?.original?.file);
    },

    rename: (id, name) =>
      act(async () => {
        const creation = find(id);
        if (!creation) return;
        const renamed = { ...creation, name };
        await writeCreation(renamed);
        put(renamed);
        announceChange();
      }),

    duplicate: (id) =>
      act(async () => {
        const creation = find(id);
        if (!creation) return;
        const { creations } = get();
        const now = Date.now();
        const copy = {
          ...creation,
          id: crypto.randomUUID(),
          name: copyName(
            creation.name,
            creations.map(({ name }) => name),
          ),
          createdAt: now,
          updatedAt: now,
        };
        await writeCopy(copy, id);
        put(copy);
        announceChange();
      }),

    remove: (id) =>
      act(async () => {
        await deleteCreation(id);
        forget(id);
        announceChange();
        set(({ creations }) => ({
          creations: creations.filter((creation) => creation.id !== id),
        }));
        if (usePatternStore.getState().id === id) usePatternStore.getState().clear();
      }),

    readForExport: (ids) =>
      request(async () => {
        const stored = await readStored(ids.filter((id) => !pending.has(id)));
        const unsaved = get().creations.filter(({ id }) => pending.has(id) && ids.includes(id));
        return [
          ...stored,
          ...(await Promise.all(
            unsaved.map((creation) => toStored(creation, pending.get(creation.id)?.original)),
          )),
        ];
      }),

    refresh,

    addImported: (incoming) =>
      request(async () => {
        const { items, ...summary } = planImport(
          incoming,
          get().creations,
          await listStoredIds(),
          () => crypto.randomUUID(),
        );
        await writeImported(items);
        for (const { creation } of items) put(creation);
        if (items.length > 0) {
          requestPersistence();
          announceChange();
        }
        return { ...summary, imagesLost: items.filter(({ imageLost }) => imageLost).length };
      }),

    flush,
  };
});
