import { expect, it } from "vitest";
import { isLosslessWebp } from "./webp";

const text = (content: string) => Array.from(new TextEncoder().encode(content));
const zeros = (count: number) => Array.from({ length: count }, () => 0);
const chunk = (name: string, size: number) =>
  [text(name), [size], zeros(3), zeros(size + (size % 2))].flat();
const webp = (...chunks: number[][]) =>
  new Uint8Array([text("RIFF"), zeros(4), text("WEBP"), ...chunks].flat());

it("tells files made without loss from the others", () => {
  expect(isLosslessWebp(webp(chunk("VP8L", 4)))).toBe(true);
  expect(isLosslessWebp(webp(chunk("VP8 ", 4)))).toBe(false);
  // Extended files put other chunks first, some of an odd size
  expect(isLosslessWebp(webp(chunk("VP8X", 10), chunk("ICCP", 3), chunk("VP8L", 4)))).toBe(true);
  expect(isLosslessWebp(webp(chunk("VP8X", 10), chunk("ALPH", 3), chunk("VP8 ", 4)))).toBe(false);
  expect(isLosslessWebp(webp(chunk("VP8X", 10), chunk("ANIM", 6)))).toBe(false);
  expect(isLosslessWebp(new Uint8Array(3))).toBe(false);
});
