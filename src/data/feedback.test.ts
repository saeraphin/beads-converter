import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { beadCorrectionUrl } from "./feedback";
import { defaultPalette } from "./palette";

const fieldsOf = (url: string) => Object.fromEntries(new URL(url).searchParams);
const bead = defaultPalette[0]!;

test("fills in the reference, and the color only when the user changed it", () => {
  const unchanged = { template: "bead-color.yml", title: `Bead: ${bead.id}`, reference: bead.id };
  expect(fieldsOf(beadCorrectionUrl(bead.id, bead.hex.toLowerCase()))).toEqual(unchanged);
  expect(fieldsOf(beadCorrectionUrl(bead.id, "#12"))).toEqual(unchanged);
  expect(fieldsOf(beadCorrectionUrl(bead.id, "#abcdef"))).toEqual({ ...unchanged, hex: "#ABCDEF" });
});

test("uses fields that exist in the form", () => {
  const { template, title, ...fields } = fieldsOf(beadCorrectionUrl(bead.id, "#abcdef"));
  const form = readFileSync(`.github/ISSUE_TEMPLATE/${template}`, "utf8");
  expect(form).toContain(`title: "${title!.replace(bead.id, "")}"`);
  for (const id of Object.keys(fields)) expect(form).toContain(`id: ${id}\n`);
});
