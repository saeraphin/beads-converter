import { isPaletteChanges, type PaletteChanges } from "../domain/beadPalette";
import { onPageShown } from "./pageLifecycle";

/** The first version, without the suffix, used beads that are not the maker's. */
const STORAGE_KEY = "beads-converter.palette.2";
/** Copy of a list that could not be read, so that a later version may recover it. */
const UNREADABLE_KEY = `${STORAGE_KEY}.unreadable`;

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

/** Runs when another tab saves beads, or when this one comes back to the front. */
export function onPaletteChange(callback: () => void): void {
  window.addEventListener("storage", ({ key }) => {
    if (key === STORAGE_KEY) callback();
  });
  onPageShown(callback);
}

/** False when the browser refuses to write: storage full or blocked. */
export function savePalette(changes: PaletteChanges): boolean {
  try {
    if (loadPalette().status === "unreadable") {
      localStorage.setItem(UNREADABLE_KEY, localStorage.getItem(STORAGE_KEY) ?? "");
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(changes));
    return true;
  } catch {
    return false;
  }
}
