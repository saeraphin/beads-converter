/*
 * Both functions fit a row of cells on a short row, starting from the middle
 * column of the drawing. The left half moves half a bead one way and the right
 * half the other way, so every row is adjusted in the same place.
 *
 * Entry i of the result is the cell shown by the bead just before cell i, that
 * is between cells i - 1 and i. There is one more entry than cells.
 */

/** Length of the run of identical cells around `index`. */
function runLength(colors: (string | null)[], index: number): number {
  let [start, end] = [index, index];
  while (start > 0 && colors[start - 1] === colors[index]) start--;
  while (end < colors.length - 1 && colors[end + 1] === colors[index]) end++;
  return end - start + 1;
}

/** Shows the middle cell twice: 2 identical cells become 3 beads, 1 becomes 2. */
export function spreadRow(colors: (string | null)[]): (number | null)[] {
  const cells = Array.from(colors.keys());
  if (cells.length === 0) return [null];
  const right = Math.floor(cells.length / 2);
  const left = cells.length - 1 - right;
  // Of two different middle cells, repeating the one in the longer run shows less
  const repeated = runLength(colors, right) > runLength(colors, left) ? right : left;
  return [...cells.slice(0, repeated + 1), ...cells.slice(repeated)];
}

/**
 * Shows two identical middle cells once: 2 cells become 1 bead.
 * If the middle cells differ, uses the closest identical pair, so that no detail
 * disappears. Without any pair, beads take the cell on their left.
 */
export function mergeRow(colors: (string | null)[]): (number | null)[] {
  const cells = Array.from(colors.keys());
  const middle = colors.length / 2;
  const skipped = cells
    .filter((index) => index > 0 && colors[index] === colors[index - 1])
    .toSorted((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
  if (skipped === undefined) return [null, ...cells];
  return [null, ...cells.filter((index) => index !== skipped), null];
}
