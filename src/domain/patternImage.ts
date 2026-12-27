import { parseHex, toHex } from "./color";
import { beadsInRow } from "./geometry";
import { pureColors } from "./pattern";
import { BYTES_PER_PIXEL, pixelAt, type PixelImage } from "./pixelImage";
import type { BoardCount } from "./placement";
import type { Board, Pattern } from "./types";

const OPAQUE = 255;

function imageSize(board: Board, { boardsX, boardsY }: BoardCount) {
  return { width: board.longRowBeads * boardsX, height: board.rows * boardsY };
}

/**
 * Pattern in pure colors, one pixel per slot. Transparent = no bead.
 * Short rows have one slot less: their last pixel stays transparent.
 */
export function patternToImage(pattern: Pattern, board: Board): PixelImage {
  const { width, height } = imageSize(board, pattern);
  const data = new Uint8ClampedArray(width * height * BYTES_PER_PIXEL);
  for (const [row, colors] of pureColors(pattern).entries()) {
    for (const [col, color] of colors.entries()) {
      if (!color) continue;
      const { red, green, blue } = parseHex(color);
      data.set([red, green, blue, OPAQUE], (row * width + col) * BYTES_PER_PIXEL);
    }
  }
  return { width, height, data };
}

/** Rows of `patternToImage`, or null when the image does not fit the boards. */
export function imageToRows(
  image: PixelImage,
  board: Board,
  boards: BoardCount,
): (string | null)[][] | null {
  const { width, height } = imageSize(board, boards);
  if (image.width !== width || image.height !== height) return null;
  return Array.from({ length: height }, (_row, row) =>
    Array.from({ length: beadsInRow(board, row, boards.boardsX) }, (_col, col) => {
      const pixel = pixelAt(image, col, row);
      return pixel.opaque ? toHex(pixel) : null;
    }),
  );
}
