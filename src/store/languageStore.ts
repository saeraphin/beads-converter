import { create } from "zustand";
import { pickLanguage, type Language } from "../domain/languages";
import { browserLanguages, loadLanguage, saveLanguage } from "../platform/languageStorage";

interface LanguageState {
  /** Chosen by the user, or else the language of the browser. */
  language: Language;
  setLanguage: (language: Language) => void;
}

export const useLanguageStore = create<LanguageState>()((set) => ({
  language: loadLanguage() ?? pickLanguage(browserLanguages()),
  setLanguage: (language) => {
    saveLanguage(language);
    set({ language });
  },
}));
