import { readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { defaultPalette } from "../data/palette";
import { beadImages, beadListMarkdown, overviewImage } from "./beadList";

const ROOT = "../..";

it("matches BEADS.md (if not: npm run docs)", async () => {
  await expect(beadListMarkdown()).toMatchFileSnapshot(`${ROOT}/BEADS.md`);
});

it("matches the images (if not: npm run docs)", async () => {
  await expect(overviewImage()).toMatchFileSnapshot(`${ROOT}/docs/beads.svg`);
  for (const [path, svg] of beadImages()) {
    await expect(svg).toMatchFileSnapshot(`${ROOT}/${path}`);
  }
});

it("has no image left from a removed bead", () => {
  const expected = defaultPalette.map(({ id }) => `${id}.svg`);
  expect(readdirSync("docs/beads").toSorted()).toEqual(expected.toSorted());
});

it("draws every finish in the images, with the styles of the app", () => {
  const svg = overviewImage();
  for (const part of ['class="outline', "glowing", "#bead-gradient-metal", "#bead-clip-round"]) {
    expect(svg).toContain(part);
  }
});
