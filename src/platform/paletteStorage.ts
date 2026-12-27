import { isPaletteChanges, type PaletteChanges } from "../domain/beadPalette";

/** The first version, without the suffix, used beads that are not the maker's. */
const STORAGE_KEY = "beads-converter.palette.2";

export type LoadedPalette =
  | { status: "empty" }
  | { status: "unreadable" }
  | { status: "loaded"; changes: PaletteChanges };

export function loadPalette(): LoadedPalette {
  let saved: string | null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is blocked: nothing was ever saved, and saving will report it
    return { status: "empty" };
  }
  if (saved === null) return { status: "empty" };
  try {
    const changes: unknown = JSON.parse(saved);
    if (isPaletteChanges(changes)) return { status: "loaded", changes };
  } catch {
    // Not JSON: same outcome as unexpected content
  }
  return { status: "unreadable" };
}

/** False when the browser refuses to write: storage full or blocked. */
export function savePalette(changes: PaletteChanges): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(changes));
    return true;
  } catch {
    return false;
  }
}
