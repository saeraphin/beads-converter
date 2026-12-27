import { describe, expect, it } from "vitest";
import { LANGUAGES } from "../domain/languages";
import i18next from "./index";

type Texts = { [key: string]: string | Texts };

/** Every text by its full key. */
function flatten(texts: Texts, prefix = ""): [key: string, text: string][] {
  return Object.entries(texts).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[prefix + key, value] as [string, string]]
      : flatten(value, `${prefix}${key}.`),
  );
}

const textsOf = (language: string) =>
  new Map(flatten(i18next.getResourceBundle(language, "translation") as Texts));
/** Values and their formats: "{{count, number}}". */
const placeholders = (text: string) => (text.match(/\{\{.*?\}\}/g) ?? []).toSorted();

describe.each(LANGUAGES)("texts in %s", (language) => {
  const english = textsOf("en");
  const texts = textsOf(language);

  it("has the same keys as in English", () => {
    expect([...texts.keys()]).toEqual([...english.keys()]);
  });

  it("has no empty text, and the same values to fill in", () => {
    const wrong = [...texts].filter(
      ([key, text]) =>
        text.trim() === "" || `${placeholders(text)}` !== `${placeholders(english.get(key)!)}`,
    );
    expect(wrong).toEqual([]);
  });
});
