import { expect, it } from "vitest";
import { pickLanguage } from "./languages";

it.each([
  [["fr-FR", "en"], "fr"],
  [["FR-ca"], "fr"],
  [["ja", "fr", "en"], "fr"],
  [["en-US", "fr"], "en"],
  [["ja-JP"], "en"],
  [["fry"], "en"],
  [["pt-BR"], "pt"],
  [["zh-CN", "de-AT"], "de"],
  [[], "en"],
])("picks a language for %j: %s", (preferred, language) => {
  expect(pickLanguage(preferred)).toBe(language);
});
