/** Codes of the translated languages, in display order. The first one is the default. */
export const LANGUAGES = ["en", "fr", "es", "de", "it", "pt"] as const;
export type Language = (typeof LANGUAGES)[number];

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

/**
 * The first language of the browser that is translated, whatever the country:
 * "fr-CA" gives French.
 */
export function pickLanguage(preferred: readonly string[]): Language {
  const codes = preferred.map((tag) => tag.toLowerCase().split("-")[0]);
  return codes.find(isLanguage) ?? LANGUAGES[0];
}
