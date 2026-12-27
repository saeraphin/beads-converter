import i18next, { type TFunction } from "i18next";
import { initReactI18next } from "react-i18next";
import type { ColorName } from "../domain/colorNaming";
import type { Language } from "../domain/languages";
import type { BeadColor } from "../domain/types";
import de from "./locales/de.json";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import it from "./locales/it.json";
import pt from "./locales/pt.json";

/** To add a language, see CONTRIBUTING.md. */
const resources: Record<Language, { translation: typeof en }> = {
  en: { translation: en },
  fr: { translation: fr },
  es: { translation: es },
  de: { translation: de },
  it: { translation: it },
  pt: { translation: pt },
};

export const languageNames: Record<Language, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
};

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
  }
}

i18next.on("languageChanged", (language) => {
  if (typeof document !== "undefined") document.documentElement.lang = language;
});

void i18next.use(initReactI18next).init({
  resources,
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false }, // React already escapes
});

/** Beads named by the user carry their own name; the others are translated. */
export function beadColorName(t: TFunction, { name, nameKey, hex }: BeadColor): string {
  if (name) return name;
  return nameKey ? t(`beads.${nameKey as keyof typeof en.beads}`) : hex;
}

/** The maker's reference, for the beads that have one. */
export function beadReference({ nameKey, id }: BeadColor): string | null {
  return nameKey ? id : null;
}

/** Readable name, then the maker's reference: "Red 1-1". */
export function beadName(t: TFunction, bead: BeadColor): string {
  return [beadColorName(t, bead), beadReference(bead)].filter(Boolean).join(" ");
}

/** Next to the drawing of a bead, which shows its shape: "Red 4-29, shiny". */
export function beadNameAndFinish(t: TFunction, bead: BeadColor): string {
  const { finish } = bead;
  const name = beadName(t, bead);
  return finish === "opaque" ? name : `${name}, ${t(`beadFinishes.${finish}`).toLowerCase()}`;
}

/** For texts without a drawing: "Red 4-29, shiny, star". */
export function beadDescription(t: TFunction, bead: BeadColor): string {
  const { shape } = bead;
  const name = beadNameAndFinish(t, bead);
  return shape === "round" ? name : `${name}, ${t(`beadShapes.${shape}`).toLowerCase()}`;
}

/** Everyday name of any color. */
export function colorName(t: TFunction, { family, shade }: ColorName): string {
  return t(`colorNames.${family}.${shade}`);
}

export default i18next;
