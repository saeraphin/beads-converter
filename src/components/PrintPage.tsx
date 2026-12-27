import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { pageLayout } from "../data/paper";
import type { Size } from "../domain/printLayout";
import { ControlRuler } from "./ControlRuler";
import classes from "./PrintPage.module.css";

const TITLE_SIZE_MM = 5;
const TEXT_SIZE_MM = 3.5;
/** Share of the width for the name; the rest is for the page title. */
const NAME_SHARE = 0.55;

interface PrintPageProps {
  area: Size;
  name: string;
  title: string;
  children: ReactNode;
}

/** One printed page. It is a single drawing in millimetres, so its scale cannot vary. */
export function PrintPage({ area, name, title, children }: PrintPageProps) {
  const { t } = useTranslation();
  const { width, height } = area;
  return (
    <svg
      role="img"
      aria-label={title}
      viewBox={`0 0 ${width} ${height}`}
      className={classes.page}
      fontSize={TEXT_SIZE_MM}
    >
      {/* Nested drawing: cuts off long names */}
      <svg width={width * NAME_SHARE} height={pageLayout.headerMm}>
        <text y={TITLE_SIZE_MM} fontSize={TITLE_SIZE_MM} fontWeight="bold">
          {name}
        </text>
      </svg>
      <text x={width} y={TITLE_SIZE_MM} textAnchor="end">
        {title}
      </text>
      <g transform={`translate(0 ${pageLayout.headerMm})`}>{children}</g>
      <g transform={`translate(0 ${height - pageLayout.footerMm})`}>
        <ControlRuler help={t("print.scaleHelp")} />
      </g>
    </svg>
  );
}
