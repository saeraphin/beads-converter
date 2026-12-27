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
import type { BeadColor } from "../domain/types";
import { loadPalette, savePalette } from "../platform/paletteStorage";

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
  importBeads: (file: Parameters<typeof importBeads>[2]) => { added: number; kept: BeadColor[] };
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
  const editBead = (id: string, draft: BeadDraft) =>
    update(putBead(get().changes, { ...draft, id, provisional: false }));

  return {
    changes,
    palette: buildPalette(defaultPalette, changes),
    storageError: loaded.status === "unreadable" ? "unreadable" : null,
    tickBeads: (ids, ticked) => update(setTicked(get().changes, ids, ticked)),
    // Random id: a deleted bead must never come back as another one in a saved pattern
    addBead: (draft) => editBead(crypto.randomUUID(), draft),
    editBead,
    resetBead: (id) => update(dropBead(get().changes, id)),
    importBeads: (file) => {
      const { changes: next, added, kept } = importBeads(defaultPalette, get().changes, file);
      if (next !== get().changes) update(next);
      return { added, kept };
    },
  };
});
