import { readFileSync, globSync } from "node:fs";
import { expect, it } from "vitest";
import { rawValueIn } from "./no-raw-ui-values.js";

it.each(["#fff", "#0b7285", "1px solid #12345678", "rgb(0 0 0)", "rgba(0, 0, 0, 1)"])(
  'rejects the color in "%s"',
  (text) => expect(rawValueIn(text)).toBe("color"),
);

it.each(["8px", "1.5rem", "0.5em", "calc(100% - 10px)", "-4px", "100vh"])(
  'rejects the size in "%s"',
  (text) => expect(rawValueIn(text)).toBe("size"),
);

it.each(["md", "100%", "0px", "0", "dimmed", "#/edit", "var(--mantine-spacing-md)", "row 2"])(
  'accepts "%s"',
  (text) => expect(rawValueIn(text)).toBeNull(),
);

// Oxlint does not read CSS, so stylesheets are checked here
it.each(globSync("src/**/*.css"))("%s has no raw color or size", (file) => {
  const lines = readFileSync(file, "utf8").split("\n");
  expect(lines.filter((line) => rawValueIn(line))).toEqual([]);
});
