import { create } from "zustand";
import { customBeadsOf, type Backup, type BackupError } from "../domain/backup";
import type { BeadColor } from "../domain/types";
import { createBackupFile, readBackupFile } from "../platform/backupFile";
import { prepareFile, releaseFile, shareFile, type SavedFile } from "../platform/sharing";
import { useCreationsStore, type CreationImportSummary } from "./creationsStore";
import { usePaletteStore } from "./paletteStore";

interface ImportSummary extends CreationImportSummary {
  beadsAdded: number;
  /** The user's own beads, different in the file. */
  beadsKept: BeadColor[];
  /** Beads not owned according to the file, when the user's own list differs and was kept. */
  otherUntickedIds: string[] | null;
}

interface ExportSelection extends Pick<Backup, "beads" | "untickedIds"> {
  ids: string[];
}

interface BackupState {
  busy: "exporting" | "importing" | null;
  /** File ready to be saved, with its number of creations. */
  exported: (SavedFile & { count: number }) | null;
  /** Result of the last import. */
  report: ImportSummary | null;
  /** "notSaved": the storage refused an import. */
  error: BackupError | "exportFailed" | "sharing" | "notSaved" | null;
  exportOne: (id: string, fileName: string) => Promise<void>;
  exportAll: (fileName: string) => Promise<void>;
  shareExport: () => Promise<void>;
  closeExport: () => void;
  importFile: (file: File) => Promise<void>;
  /** Replaces the user's list of beads by the one of the file. */
  useFileTicks: () => void;
  closeReport: () => void;
}

export const useBackupStore = create<BackupState>()((set, get) => {
  /** `select` runs once pending changes are saved, so that the file includes them. */
  const exportFile = async (fileName: string, select: () => ExportSelection) => {
    if (get().busy) return;
    get().closeExport();
    set({ busy: "exporting", report: null });
    try {
      await useCreationsStore.getState().flush();
      await useCreationsStore.getState().refresh();
      const { ids, ...beads } = select();
      const creations = await useCreationsStore.getState().readForExport(ids);
      const saved = prepareFile(createBackupFile(fileName, creations, beads));
      set({ exported: { ...saved, count: ids.length } });
    } catch {
      set({ error: "exportFailed" });
    } finally {
      set({ busy: null });
    }
  };

  return {
    busy: null,
    exported: null,
    report: null,
    error: null,

    exportOne: (id, fileName) =>
      exportFile(fileName, () => {
        const creation = useCreationsStore.getState().creations.find((other) => other.id === id);
        const { palette } = usePaletteStore.getState();
        const beads = creation ? customBeadsOf(creation.pattern, palette) : [];
        return { ids: [id], beads, untickedIds: null };
      }),

    exportAll: (fileName) =>
      exportFile(fileName, () => {
        const { creations } = useCreationsStore.getState();
        const { beads, untickedIds } = usePaletteStore.getState().changes;
        return { ids: creations.map(({ id }) => id), beads, untickedIds };
      }),

    shareExport: async () => {
      const { exported } = get();
      if (!exported) return;
      const shared = await shareFile(exported.file);
      if (get().exported === exported) set({ error: shared ? null : "sharing" });
    },

    closeExport: () => {
      const { exported } = get();
      if (exported) releaseFile(exported);
      set({ exported: null, error: null });
    },

    importFile: async (file) => {
      if (get().busy) return;
      set({ busy: "importing", report: null, error: null });
      const content = await readBackupFile(file);
      if (typeof content === "string") {
        set({ busy: null, error: content });
        return;
      }
      try {
        const summary = await useCreationsStore.getState().addImported(content.creations);
        const { added, kept, otherUntickedIds } = usePaletteStore.getState().importBeads(content);
        const report = { ...summary, beadsAdded: added, beadsKept: kept, otherUntickedIds };
        set({ busy: null, report });
      } catch {
        set({ busy: null, error: "notSaved" });
      }
    },

    useFileTicks: () => {
      const { report } = get();
      if (!report?.otherUntickedIds) return;
      usePaletteStore.getState().replaceUnticked(report.otherUntickedIds);
      set({ report: { ...report, otherUntickedIds: null } });
    },

    closeReport: () => set({ report: null }),
  };
});
