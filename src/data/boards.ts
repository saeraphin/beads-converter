import type { Board } from "../domain/types";

const PITCH_X_MM = 5;

/*
 * Beads touch and form equilateral triangles, hence the √3 / 2 ratio.
 * If a printed test does not line up, replace the formula with the measured pitch.
 * Check: 108.3 mm between the centers of the first and last rows.
 */
const PITCH_Y_MM = (PITCH_X_MM * Math.sqrt(3)) / 2;

/*
 * Rows, long rows: confirmed on a real board.
 * Short rows, horizontal pitch: Chris Juby's A4 template
 * (https://chrisjuby.com/projects/design-your-own-aquabeads-template/).
 * Bead diameter: usual value for water beads, not published by the maker.
 */
export const referenceBoard: Board = {
  id: "reference-26x22",
  name: "26 × 22",
  rows: 26,
  longRowBeads: 22,
  shortRowBeads: 21,
  shortRowOffset: 0.5,
  pitchXMm: PITCH_X_MM,
  pitchYMm: PITCH_Y_MM,
  beadDiameterMm: 5,
  provisional: true,
};

export const boards: readonly Board[] = [referenceBoard];

export function findBoard(id: string): Board | undefined {
  return boards.find((board) => board.id === id);
}
