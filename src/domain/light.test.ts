import { expect, it } from "vitest";
import { colorDistance, parseHex, relativeLuminance } from "./color";
import { adjustLight, NEUTRAL_LIGHT } from "./light";

const RED = "#b04040";

it("changes nothing by default", () => {
  expect(adjustLight(RED, NEUTRAL_LIGHT)).toBe(RED);
});

it("changes brightness without losing black and white", () => {
  for (const brightness of [-1, 1]) {
    const light = { ...NEUTRAL_LIGHT, brightness };
    expect(adjustLight("#000000", light)).toBe("#000000");
    expect(adjustLight("#ffffff", light)).toBe("#ffffff");
    const change = relativeLuminance(adjustLight(RED, light)) - relativeLuminance(RED);
    expect(Math.sign(change)).toBe(brightness);
  }
});

/** Between two grays, after a change of contrast. */
function distance(contrast: number) {
  const light = { ...NEUTRAL_LIGHT, contrast };
  return colorDistance(adjustLight("#606060", light), adjustLight("#a0a0a0", light));
}

it("spreads or flattens tones", () => {
  expect(distance(0.5)).toBeGreaterThan(distance(0));
  expect(distance(-1)).toBe(0);
});

it("turns colors gray, or stronger", () => {
  const { red, green, blue } = parseHex(adjustLight(RED, { ...NEUTRAL_LIGHT, saturation: -1 }));
  expect([green, blue]).toEqual([red, red]);
  const strong = parseHex(adjustLight(RED, { ...NEUTRAL_LIGHT, saturation: 1 }));
  expect(strong.red - strong.green).toBeGreaterThan(0xb0 - 0x40);
});
