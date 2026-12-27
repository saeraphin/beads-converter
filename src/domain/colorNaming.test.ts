import { expect, it } from "vitest";
import { colorSurvey } from "../data/colorSurvey";
import { createColorNamer } from "./colorNaming";

const nameColor = createColorNamer(colorSurvey);
const describeColor = (hex: string) => {
  const { family, shade } = nameColor(hex);
  return shade === "plain" ? family : `${shade} ${family}`;
};

it.each([
  ["#ffffff", "white"],
  ["#000000", "black"],
  ["#000001", "black"],
  ["#1c1c1e", "black"],
  ["#808080", "gray"],
  ["#c0c0c0", "light gray"],
  ["#fafaf7", "white"],
  ["#ff0000", "red"],
  ["#000077", "dark blue"],
  ["#bb7799", "dark pink"],
  ["#8800aa", "purple"],
])("names %s %s", (hex, name) => {
  expect(describeColor(hex)).toBe(name);
});

it("finds the names given in the survey", () => {
  for (const [family, { shades }] of Object.entries(colorSurvey)) {
    for (const [shade, hex] of Object.entries(shades)) {
      expect(nameColor(hex)).toEqual({ family, shade });
    }
  }
});
