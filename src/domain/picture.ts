import type { BeadSymbols } from "./beadCounts";
import type { PaletteBead } from "./beadPalette";
import { beadsOnBoard, matchColors } from "./colorMatching";
import { beadCenter } from "./geometry";
import { pureColors } from "./pattern";
import type { BeadColor, BeadFinish, BeadShape, Board, Pattern } from "./types";

interface Cell {
  hex: string;
  shape: BeadShape;
  finish: BeadFinish;
  symbol: string | null;
}

export interface PictureBead extends Cell {
  /** Center, in pixels. */
  x: number;
  y: number;
}

/** What to draw for a pattern in beads. */
export function beadCells(
  beads: (BeadColor | null)[][],
  symbols: BeadSymbols | null,
): (Cell | null)[][] {
  return beads.map((row) =>
    row.map(
      (bead) =>
        bead && {
          hex: bead.hex,
          shape: bead.shape,
          finish: bead.finish,
          symbol: symbols?.get(bead.id) ?? null,
        },
    ),
  );
}

/** What to draw for a pattern in pure colors. */
export function colorCells(colors: (string | null)[][]): (Cell | null)[][] {
  return colors.map((row) =>
    row.map((hex) => (hex ? { hex, shape: "round", finish: "opaque", symbol: null } : null)),
  );
}

/** Beads of a pattern. A color without any ticked bead to suggest stays pure. */
export function previewCells(pattern: Pattern, palette: readonly PaletteBead[]): (Cell | null)[][] {
  const matches = matchColors(pattern, palette);
  const beads = beadCells(beadsOnBoard(pattern, matches, palette), null);
  const colors = colorCells(pureColors(pattern));
  /** Left empty on purpose. */
  const isRemoved = (row: number, col: number) => {
    const colorId = pattern.rows[row]![col];
    return (
      pattern.overrides[`${row},${col}`] === null ||
      (typeof colorId === "string" && pattern.colorMapping[colorId] === null)
    );
  };
  return beads.map((slots, row) =>
    slots.map((cell, col) => cell ?? (isRemoved(row, col) ? null : colors[row]![col]!)),
  );
}

/** Image of a pattern, cropped to its beads. Lengths are in pixels. */
export interface Picture {
  width: number;
  height: number;
  beadRadius: number;
  symbolSize: number;
  beads: PictureBead[];
}

export interface PictureOptions {
  pixelsPerMm: number;
  /** The scale is reduced for patterns that would exceed it. */
  maxPixels: number;
  marginMm: number;
  beadGapMm: number;
  symbolSizeMm: number;
}

/** null when the pattern has no bead. */
export function layoutPicture(
  board: Board,
  cells: (Cell | null)[][],
  { pixelsPerMm, maxPixels, marginMm, beadGapMm, symbolSizeMm }: PictureOptions,
): Picture | null {
  const beads = cells.flatMap((slots, row) =>
    slots.flatMap((cell, col) => (cell ? [{ ...beadCenter(board, row, col), ...cell }] : [])),
  );
  if (beads.length === 0) return null;

  const { left, right, top, bottom } = beads.reduce(
    (box, { x, y }) => ({
      left: Math.min(box.left, x),
      right: Math.max(box.right, x),
      top: Math.min(box.top, y),
      bottom: Math.max(box.bottom, y),
    }),
    { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity },
  );
  const border = board.beadDiameterMm / 2 + marginMm;
  const widthMm = right - left + 2 * border;
  const heightMm = bottom - top + 2 * border;
  const scale = Math.min(pixelsPerMm, Math.sqrt(maxPixels / (widthMm * heightMm)));
  return {
    width: Math.floor(widthMm * scale),
    height: Math.floor(heightMm * scale),
    beadRadius: ((board.beadDiameterMm - beadGapMm) / 2) * scale,
    symbolSize: symbolSizeMm * scale,
    beads: beads.map((bead) => ({
      ...bead,
      x: (bead.x - left + border) * scale,
      y: (bead.y - top + border) * scale,
    })),
  };
}
