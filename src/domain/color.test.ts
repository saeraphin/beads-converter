import { expect, it } from "vitest";
import { colorDistance, parseHex, readableTextTone, relativeLuminance } from "./color";

it("parses #RRGGBB and rejects anything else", () => {
  expect(parseHex("#0A64ff")).toEqual({ red: 10, green: 100, blue: 255 });
  expect(() => parseHex("#fff")).toThrow("Invalid color");
});

it("spans luminance from black to white", () => {
  expect(relativeLuminance("#000000")).toBe(0);
  expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 10);
});

it("picks the most contrasting text tone", () => {
  expect(readableTextTone("#FAFAF7")).toBe("black");
  expect(readableTextTone("#1C1C1E")).toBe("white");
});

it("does not exaggerate differences between dark colors", () => {
  expect(colorDistance("#000000", "#000000")).toBe(0);
  expect(colorDistance("#000000", "#010101")).toBeLessThan(colorDistance("#808080", "#858585"));
});
