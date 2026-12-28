import type { PageLayout, Paper } from "../domain/printLayout";

/** ISO 216. */
export const a4: Paper = { widthMm: 210, heightMm: 297, marginMm: 10 };

/** Long enough to measure the scale within 1%. */
export const RULER_LENGTH_MM = 50;

/** Sizes of the parts of a printed page. */
export const pageLayout: PageLayout = {
  headerMm: 10,
  footerMm: 14,
  gapMm: 5,
  listTitleMm: 8,
  listRowMm: 7,
  /** The longest name in any language, with its count and finish, takes 80 mm. */
  listColumnMm: 82,
};
