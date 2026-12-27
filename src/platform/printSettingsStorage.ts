import {
  DEFAULT_PRINT_SETTINGS,
  isPrintSettings,
  type PrintSettings,
} from "../domain/printSettings";

const STORAGE_KEY = "beads-converter.print";

/** Defaults when nothing usable was saved: these choices are quick to make again. */
export function loadPrintSettings(): PrintSettings {
  try {
    const settings: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (isPrintSettings(settings)) return settings;
  } catch {
    // Storage is blocked, or not JSON
  }
  return DEFAULT_PRINT_SETTINGS;
}

export function savePrintSettings(settings: PrintSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // The choices last until the page is closed
  }
}
