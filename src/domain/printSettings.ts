/** Choices of the Print screen, shared by all patterns. */
export interface PrintSettings {
  version: 1;
  /** Which colors the saved image shows. */
  pictureView: "beads" | "pure";
  pictureSymbols: boolean;
  printSymbols: boolean;
  mirrored: boolean;
  /** Makes up for a browser or printer that changes the size. 1 = none. */
  correction: number;
}

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  version: 1,
  pictureView: "beads",
  pictureSymbols: false,
  printSymbols: true,
  mirrored: false,
  correction: 1,
};

/** Checks data read from storage. */
export function isPrintSettings(value: unknown): value is PrintSettings {
  if (typeof value !== "object" || value === null) return false;
  const settings = value as Partial<Record<keyof PrintSettings, unknown>>;
  return (
    settings.version === DEFAULT_PRINT_SETTINGS.version &&
    (settings.pictureView === "beads" || settings.pictureView === "pure") &&
    [settings.pictureSymbols, settings.printSymbols, settings.mirrored].every(
      (choice) => typeof choice === "boolean",
    ) &&
    typeof settings.correction === "number" &&
    Number.isFinite(settings.correction) &&
    settings.correction > 0
  );
}
