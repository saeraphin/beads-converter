import { isLanguage, type Language } from "../domain/languages";

const STORAGE_KEY = "beads-converter.language";

/** null until the user chooses a language. */
export function loadLanguage(): Language | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isLanguage(saved) ? saved : null;
  } catch {
    // Storage is blocked
    return null;
  }
}

export function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // The choice lasts until the page is closed
  }
}

/** Languages set in the browser, preferred first. */
export function browserLanguages(): readonly string[] {
  return navigator.languages;
}
