import i18next, { type TFunction } from "i18next";
import { initReactI18next } from "react-i18next";
import type { ColorName } from "../domain/colorNaming";
import type { BeadColor } from "../domain/types";
import en from "./locales/en.json";

/** To add a language, copy locales/en.json, translate it and register it here. */
const resources = { en: { translation: en } };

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

/** Custom colors carry their own name; built-in ones are translated. */
export function beadName(t: TFunction, color: BeadColor): string {
  return color.name ?? t(`beads.${color.id as keyof typeof en.beads}`);
}

/** Everyday name of any color. */
export function colorName(t: TFunction, { family, shade }: ColorName): string {
  return t(`colorNames.${family}.${shade}`);
}

export default i18next;
