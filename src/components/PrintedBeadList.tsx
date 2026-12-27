import { useTranslation } from "react-i18next";
import { BEAD_GAP_MM, SYMBOL_SIZE_MM } from "../data/beadDrawing";
import { pageLayout } from "../data/paper";
import type { BeadCount } from "../domain/beadCounts";
import { readableTextTone } from "../domain/color";
import { listColumns, type Size } from "../domain/printLayout";
import { beadName } from "../i18n";
import dots from "./BeadDots.module.css";

const SWATCH_RADIUS_MM = (pageLayout.listRowMm - 2 * BEAD_GAP_MM) / 2;
const TEXT_GAP_MM = 2;

interface PrintedBeadListProps {
  area: Size;
  total: string;
  entries: BeadCount[];
}

/** Beads to prepare, on paper. */
export function PrintedBeadList({ area, total, entries }: PrintedBeadListProps) {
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
          <circle
            className={dots.slot}
            fill={bead.hex}
            cx={middle}
            cy={middle}
            r={SWATCH_RADIUS_MM}
          />
          <text
            className={dots.symbol}
            fontSize={SYMBOL_SIZE_MM}
            fill={readableTextTone(bead.hex)}
            x={middle}
            y={middle}
          >
            {bead.symbol}
          </text>
          <text x={listRowMm + TEXT_GAP_MM} y={middle} dominantBaseline="central">
            {t("print.entry", { count, bead: beadName(t, bead) })}
          </text>
        </svg>
      ))}
    </>
  );
}
