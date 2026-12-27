import { useTranslation } from "react-i18next";
import { BEAD_GAP_MM } from "../data/beadDrawing";
import { pageLayout } from "../data/paper";
import type { BeadCount, BeadSymbols } from "../domain/beadCounts";
import { listColumns, type Size } from "../domain/printLayout";
import { beadNameAndFinish } from "../i18n";
import { BeadMark } from "./BeadMark";

const SWATCH_RADIUS_MM = (pageLayout.listRowMm - 2 * BEAD_GAP_MM) / 2;
const TEXT_GAP_MM = 2;

interface PrintedBeadListProps {
  area: Size;
  total: string;
  entries: BeadCount[];
  symbols: BeadSymbols;
}

/** Beads to prepare, on paper. */
export function PrintedBeadList({ area, total, entries, symbols }: PrintedBeadListProps) {
  const { t } = useTranslation();
  const columns = listColumns(area, pageLayout);
  const columnWidth = area.width / columns;
  const { listTitleMm, listRowMm } = pageLayout;
  const middle = listRowMm / 2;
  return (
    <>
      <text y={listTitleMm / 2} fontWeight="bold">
        {t("materials.title")}: {total}
      </text>
      {entries.map(({ bead, count }, index) => (
        // Nested drawing: cuts off long names
        <svg
          key={bead.id}
          x={(index % columns) * columnWidth}
          y={listTitleMm + Math.floor(index / columns) * listRowMm}
          width={columnWidth}
          height={listRowMm}
        >
          <BeadMark
            hex={bead.hex}
            shape={bead.shape}
            symbol={symbols.get(bead.id)}
            x={middle}
            y={middle}
            radius={SWATCH_RADIUS_MM}
          />
          <text x={listRowMm + TEXT_GAP_MM} y={middle} dominantBaseline="central">
            {t("print.entry", { count, bead: beadNameAndFinish(t, bead) })}
          </text>
        </svg>
      ))}
    </>
  );
}
