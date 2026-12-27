import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BeadMark } from "../components/BeadMark";
import { FinishDefs } from "../components/FinishDefs";
import { BEAD_GAP_MM } from "../data/beadDrawing";
import { referenceBoard } from "../data/boards";
import { COLOR_SOURCES, type ColorSource, colorSources, defaultPalette } from "../data/palette";
import { BEAD_SHAPES, type BeadColor, type BeadShape } from "../domain/types";
import i18next, { beadColorName, beadDescription } from "../i18n";

/*
 * BEADS.md and its images, written from the palette and drawn like in the app.
 * `npm run docs` updates the files; a test fails when they are out of date.
 */

const { t } = i18next;

const SLOT_MM = referenceBoard.beadDiameterMm;
const BEAD_RADIUS_MM = (SLOT_MM - BEAD_GAP_MM) / 2;
/** Display sizes. The images stay sharp at any size. */
const PIXELS_PER_MM = 6.4;
const SAMPLE_COLUMNS = 16;

// Vitest replaces imported stylesheets
const markStyles = readFileSync("src/components/BeadMark.module.css", "utf8");
/** The stylesheet of the app relies on variables that an image alone does not have. */
const IMAGE_STYLES = `:root{--mantine-color-dimmed:gray;--mantine-color-white:white}${markStyles}`
  .replaceAll(/\/\*.*?\*\//gs, "")
  .replaceAll(/\s+/g, " ");

function image(columns: number, rows: number, label: string, content: ReactNode): string {
  const [width, height] = [columns * SLOT_MM, rows * SLOT_MM];
  const markup = renderToStaticMarkup(
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      width={width * PIXELS_PER_MM}
      height={height * PIXELS_PER_MM}
      role="img"
      aria-label={label}
    >
      <style>{IMAGE_STYLES}</style>
      <FinishDefs />
      {content}
    </svg>,
  );
  return `${markup}\n`;
}

function sample({ hex, shape, finish, id }: BeadColor, column = 0, row = 0) {
  return (
    <BeadMark
      key={id}
      hex={hex}
      shape={shape}
      finish={finish}
      x={(column + 1 / 2) * SLOT_MM}
      y={(row + 1 / 2) * SLOT_MM}
      radius={BEAD_RADIUS_MM}
    />
  );
}

const beadsOf = (shape: BeadShape) => defaultPalette.filter((bead) => bead.shape === shape);
const imagePath = (id: string) => `docs/beads/${id}.svg`;

/** One image per bead, by path from the root of the repository. */
export function beadImages(): [path: string, svg: string][] {
  return defaultPalette.map((bead) => [
    imagePath(bead.id),
    image(1, 1, beadDescription(t, bead), sample(bead)),
  ]);
}

/** All beads in one image, for the README. Each shape starts a new row. */
export function overviewImage(): string {
  const rows = BEAD_SHAPES.flatMap((shape) => {
    const beads = beadsOf(shape);
    return Array.from({ length: Math.ceil(beads.length / SAMPLE_COLUMNS) }, (_row, index) =>
      beads.slice(index * SAMPLE_COLUMNS, (index + 1) * SAMPLE_COLUMNS),
    );
  });
  return image(
    SAMPLE_COLUMNS,
    rows.length,
    `The ${defaultPalette.length} beads`,
    rows.flatMap((beads, row) => beads.map((bead, column) => sample(bead, column, row))),
  );
}

/** Columns aligned like oxfmt does, or formatting the repository would change the file. */
function markdownTable(headers: string[], lines: string[][]): string {
  const widths = headers.map((header, column) =>
    Math.max(header.length, ...lines.map((cells) => cells[column]!.length)),
  );
  const rows = [headers, widths.map((width) => "-".repeat(width)), ...lines];
  return rows
    .map((cells) => `| ${cells.map((cell, i) => cell.padEnd(widths[i]!)).join(" | ")} |`)
    .join("\n");
}

function shapeSection(shape: BeadShape): string {
  const lines = beadsOf(shape).map((bead) => [
    `<img src="${imagePath(bead.id)}" alt="">`,
    beadColorName(t, bead),
    bead.id,
    t(`beadFinishes.${bead.finish}`),
    `\`${bead.hex}\``,
    colorSources.get(bead.id)!,
  ]);
  // The first title keeps the column as wide as the images on phones
  const headers = ["Bead", "Name", "Reference", "Finish", "Color", "Source"];
  return `## ${t(`beadShapes.${shape}`)} (${lines.length})\n\n${markdownTable(headers, lines)}`;
}

const SOURCE_TEXTS: Record<ColorSource, string> = {
  checked: "Compared with a real bead",
  adjusted: "Set by hand, purer than measured, to match what drawings use",
  legend: "Measured on the legend printed on the packs",
  photo: "Measured on a photo of the maker: the least reliable",
};

export function beadListMarkdown(): string {
  const checked = [...colorSources.values()].filter((source) => source === "checked").length;
  return `<!-- Written by \`npm run docs\` from src/data/palette.ts. Do not edit by hand. -->

# Bead list

The ${defaultPalette.length} beads sold in refills, with the maker's references. The names are ours.

The maker does not publish its color values, so these are estimates. **${checked} of ${defaultPalette.length} have been compared with a real bead: [help us check them](CONTRIBUTING.md#correct-a-bead-color).**

${markdownTable(
  ["Source", "Where the color comes from"],
  COLOR_SOURCES.map((source) => [source, SOURCE_TEXTS[source]]),
)}

Unofficial list, not affiliated with the maker of Aquabeads.

${BEAD_SHAPES.map(shapeSection).join("\n\n")}
`;
}
