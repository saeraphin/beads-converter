import { isHexColor } from "../domain/color";
import { defaultPalette } from "./palette";

const NEW_ISSUE_URL = "https://github.com/saeraphin/beads-converter/issues/new";
/** In `.github/ISSUE_TEMPLATE`. The parameters below are the ids of its fields. */
const BEAD_COLOR_FORM = "bead-color.yml";

/** Page to correct a bead of the maker, with its reference and the user's color filled in. */
export function beadCorrectionUrl(id: string, hex: string): string {
  const current = defaultPalette.find((bead) => bead.id === id)?.hex;
  const isCorrected = isHexColor(hex) && hex.toLowerCase() !== current?.toLowerCase();
  const fields = new URLSearchParams({
    template: BEAD_COLOR_FORM,
    title: `Bead: ${id}`,
    reference: id,
    ...(isCorrected && { hex: hex.toUpperCase() }),
  });
  return `${NEW_ISSUE_URL}?${fields}`;
}
