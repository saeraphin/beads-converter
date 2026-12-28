import { create } from "zustand";
import { defaultPalette } from "../data/palette";
import {
  buildPalette,
  dropBead,
  importBeads,
  NO_PALETTE_CHANGES,
  putBead,
  setTicked,
  type BeadDraft,
  type PaletteBead,
  type PaletteChanges,
} from "../domain/beadPalette";
import { loadPalette, onPaletteChange, savePalette } from "../platform/paletteStorage";

/** The user's beads, shared by all patterns and kept on the device. */
interface PaletteState {
  changes: PaletteChanges;
  /** Default palette with the changes applied. */
  palette: PaletteBead[];
  /** "unreadable": saved beads could not be read. "notSaved": the last change was not saved. */
  storageError: "unreadable" | "notSaved" | null;
  tickBeads: (ids: readonly string[], ticked: boolean) => void;
  addBead: (draft: BeadDraft) => void;
  editBead: (id: string, draft: BeadDraft) => void;
  /** Restores a default bead, or deletes an added one. */
  resetBead: (id: string) => void;
  /** Adds the beads of a file, see `importBeads`. */
  importBeads: (
    file: Parameters<typeof importBeads>[2],
  ) => Omit<ReturnType<typeof importBeads>, "changes">;
  /** Replaces the whole list of beads that the user does not own. */
  replaceUnticked: (ids: readonly string[]) => void;
}

export const usePaletteStore = create<PaletteState>()((set, get) => {
  const loaded = loadPalette();
  const changes = loaded.status === "loaded" ? loaded.changes : NO_PALETTE_CHANGES;

  const update = (next: PaletteChanges) =>
    set({
      changes: next,
      palette: buildPalette(defaultPalette, next),
      storageError: savePalette(next) ? null : "notSaved",
    });
  /** Beads as saved, which another tab may have changed. */
  const current = () => {
    const { changes: own, storageError } = get();
    // The changes of this tab could not be saved: only it knows them
    if (storageError === "notSaved") return own;
    const saved = loadPalette();
    if (saved.status !== "loaded") return own;
    return JSON.stringify(saved.changes) === JSON.stringify(own) ? own : saved.changes;
  };
  onPaletteChange(() => {
    const next = current();
    if (next === get().changes) return;
    set({ changes: next, palette: buildPalette(defaultPalette, next), storageError: null });
  });
  const editBead = (id: string, draft: BeadDraft) => update(putBead(current(), { ...draft, id }));

  return {
    changes,
    palette: buildPalette(defaultPalette, changes),
    storageError: loaded.status === "unreadable" ? "unreadable" : null,
    tickBeads: (ids, ticked) => update(setTicked(current(), ids, ticked)),
    // Random id: a deleted bead must never come back as another one in a saved pattern
    addBead: (draft) => editBead(crypto.randomUUID(), draft),
    editBead,
    resetBead: (id) => update(dropBead(current(), id)),
    importBeads: (file) => {
      const own = current();
      const { changes: next, ...summary } = importBeads(defaultPalette, own, file);
      if (next !== own) update(next);
      return summary;
    },
    replaceUnticked: (ids) => update({ ...current(), untickedIds: [...ids] }),
  };
});
