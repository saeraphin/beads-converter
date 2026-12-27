import { beadCenter } from "./geometry";
import type { Board } from "./types";

export interface PictureBead {
  /** Center, in pixels. */
  x: number;
  y: number;
  color: string;
  symbol: string | null;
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
  colors: (string | null)[][],
  symbols: (string | null)[][] | null,
  { pixelsPerMm, maxPixels, marginMm, beadGapMm, symbolSizeMm }: PictureOptions,
): Picture | null {
  const beads = colors.flatMap((slots, row) =>
    slots.flatMap((color, col) =>
      color
        ? [{ ...beadCenter(board, row, col), color, symbol: symbols?.[row]?.[col] ?? null }]
        : [],
    ),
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
