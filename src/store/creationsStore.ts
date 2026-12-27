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
  writeCopy,
  writeCreation,
  writeImported,
  type OriginalImage,
  type StoredCreation,
  type StoredFile,
} from "../platform/creationStorage";
import { onPageHidden } from "../platform/pageLifecycle";
import { usePatternStore } from "./patternStore";

/** Groups quick changes, such as a slider being moved, into one save. */
const SAVE_DELAY_MS = 500;

export interface ImportedCreation {
  creation: Creation;
  original: StoredFile | null;
}

interface CreationsState {
  /** Saved creations, last modified first. */
  creations: Creation[];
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
  /** Adds all creations of a file or none, and never replaces any. Rejects on failure. */
  addImported: (
    items: readonly ImportedCreation[],
  ) => Promise<Omit<ImportPlan<ImportedCreation>, "items">>;
  /** Saves pending changes now. Resolves when everything is written. */
  flush: () => Promise<void>;
}

type Snapshot = Pick<Creation, "id" | "pattern" | "source"> & {
  fileName: string;
  original?: OriginalImage;
};

const byLastChange = (a: Creation, b: Creation) => b.updatedAt - a.updatedAt;

export const useCreationsStore = create<CreationsState>()((set, get) => {
  /** Latest change that is not being written yet. */
  let pending: Snapshot | null = null;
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

  const save = async (snapshot: Snapshot) => {
    const { id, pattern, source, fileName, original } = snapshot;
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
      await writeCreation(creation, saved ? undefined : original);
      put(creation);
      if (!saved) requestPersistence();
      if (isOpen() && !pending) set({ saveStatus: "saved" });
    } catch {
      // Kept for the next attempt, unless a newer change replaces it
      pending ??= snapshot;
      if (isOpen()) set({ saveStatus: "failed" });
    }
  };

  const flush = () => {
    clearTimeout(timer);
    if (pending) {
      const snapshot = pending;
      pending = null;
      enqueue(() => save(snapshot));
    }
    return queue;
  };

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
    if (saved?.pattern === pattern && saved.source === source) {
      set({ saveStatus: "saved" });
      return;
    }
    // A blank board is not worth keeping
    if (!saved && !source && countBeads(pattern.rows) === 0) return;

    pending = {
      id,
      pattern,
      source,
      fileName: importedFile instanceof File ? importedFile.name : "",
      original:
        importedFile && openedImage ? { file: importedFile, image: openedImage.image } : undefined,
    };
    set({ saveStatus: "saving" });
    clearTimeout(timer);
    // The first save includes the image: too slow to wait until the page closes
    timer = setTimeout(() => void flush(), saved ? SAVE_DELAY_MS : 0);
  });

  onPageHidden(() => void flush());

  return {
    creations: [],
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
      if (creation) usePatternStore.getState().openCreation(creation);
    },

    rename: (id, name) =>
      act(async () => {
        const creation = find(id);
        if (!creation) return;
        const renamed = { ...creation, name };
        await writeCreation(renamed);
        put(renamed);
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
      }),

    remove: (id) =>
      act(async () => {
        await deleteCreation(id);
        if (pending?.id === id) pending = null;
        set(({ creations }) => ({
          creations: creations.filter((creation) => creation.id !== id),
        }));
        if (usePatternStore.getState().id === id) usePatternStore.getState().clear();
      }),

    readForExport: (ids) => request(() => readStored(ids)),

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
        if (items.length > 0) requestPersistence();
        return summary;
      }),

    flush,
  };
});
