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

/** Cells from `start` up to `end`, excluded. */
type Span = Omit<Run, "color">;

/** From the first to the last cell with a color. */
function contentOf(colors: (string | null)[]): Span {
  return {
    start: Math.max(0, colors.findIndex(Boolean)),
    end: colors.findLastIndex(Boolean) + 1,
  };
}

/**
 * In a symmetric span, one of its identical central cells. Skipping it keeps the
 * symmetry. A single central cell is a detail, which must stay.
 */
function centralTwin(colors: (string | null)[], { start, end }: Span): number | undefined {
  const cells = colors.slice(start, end);
  const isSymmetric = cells.every((color, index) => color === cells.at(-1 - index));
  const center = Math.floor((start + end) / 2);
  const hasTwin = center > start && colors[center - 1] === colors[center];
  return isSymmetric && hasTwin ? center : undefined;
}

/** Small shapes stay whole, unless they mark the axis of the drawing. */
function canMerge(colors: (string | null)[], { start, end }: Span): boolean {
  return end - start >= MIN_RUN_TO_SHORTEN || start + end === colors.length;
}

/** What to skip in a row: one cell for the whole row, or else one per shape. */
function listSkips(colors: (string | null)[]): (Span & { skipped: number })[] {
  const content = contentOf(colors);
  const center = canMerge(colors, content) ? centralTwin(colors, content) : undefined;
  if (center !== undefined) return [{ ...content, skipped: center }];

  return listShapes(colors).flatMap((shape) => {
    const span = { start: shape[0]!.start, end: shape.at(-1)!.end };
    const run = runToShorten(shape);
    const skipped =
      (canMerge(colors, span) ? centralTwin(colors, span) : undefined) ??
      (run && Math.floor(centerOf(run)));
    return skipped === undefined ? [] : [{ ...span, skipped }];
  });
}

/**
 * Fits a row of cells on a short row, whose beads sit between two cells.
 * A symmetric row merges its two central cells. Otherwise, each shape does the
 * same if it is symmetric, or loses one cell of its longest plain run.
 *
 * Entry i is the cell shown by the bead between cells i and i + 1, null if empty.
 */
export function balanceRow(colors: (string | null)[]): (number | null)[] {
  const sources = colors.map((color, index) => (color ? index : null));
  for (const { skipped, end } of listSkips(colors)) {
    // From the skipped cell on, beads take the cell on their right
    for (let bead = skipped; bead < end; bead++) {
      const right = bead + 1;
      sources[bead] = right < end && colors[right] ? right : null;
    }
  }
  return sources;
}
