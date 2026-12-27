/** Shorter runs are details, such as an outline or an eye: they stay as they are. */
const MIN_RUN_TO_SHORTEN = 3;

/** Neighboring cells of the same color, from `start` up to `end`, excluded. */
interface Run {
  color: string | null;
  start: number;
  end: number;
}

const lengthOf = ({ start, end }: Run) => end - start;
const centerOf = ({ start, end }: Run) => (start + end) / 2;

function listRuns(colors: (string | null)[]): Run[] {
  const runs: Run[] = [];
  for (const [index, color] of colors.entries()) {
    const last = runs.at(-1);
    if (last && last.color === color) last.end = index + 1;
    else runs.push({ color, start: index, end: index + 1 });
  }
  return runs;
}

/** Runs grouped into shapes: an empty cell separates two shapes. */
function listShapes(colors: (string | null)[]): Run[][] {
  const shapes: Run[][] = [[]];
  for (const run of listRuns(colors)) {
    if (run.color) shapes.at(-1)!.push(run);
    else shapes.push([]);
  }
  return shapes.filter((runs) => runs.length > 0);
}

/** Longest run, or the closest to the center of the shape if several are equal. */
function runToShorten(shape: Run[]): Run | undefined {
  const center = (shape[0]!.start + shape.at(-1)!.end) / 2;
  const distance = (run: Run) => Math.abs(centerOf(run) - center);
  return shape
    .filter((run) => lengthOf(run) >= MIN_RUN_TO_SHORTEN)
    .toSorted((a, b) => lengthOf(b) - lengthOf(a) || distance(a) - distance(b))[0];
}

/**
 * Fits a row of cells on a short row, whose beads sit between two cells.
 * Each shape loses one cell of its longest plain run, which centers it.
 *
 * Entry i is the cell shown by the bead between cells i and i + 1, null if empty.
 */
export function balanceRow(colors: (string | null)[]): (number | null)[] {
  const sources = colors.map((color, index) => (color ? index : null));
  for (const shape of listShapes(colors)) {
    const run = runToShorten(shape);
    if (!run) continue;
    const { end } = shape.at(-1)!;
    // From the skipped cell on, beads take the cell on their right
    for (let bead = Math.floor(centerOf(run)); bead < end; bead++) {
      sources[bead] = bead + 1 < end ? bead + 1 : null;
    }
  }
  return sources;
}
