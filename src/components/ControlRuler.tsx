import { useTranslation } from "react-i18next";
import { RULER_LENGTH_MM } from "../data/paper";
import classes from "./PrintPage.module.css";

const TICK_STEP_MM = 5;
const LONG_TICK_STEP_MM = 10;
const TICK_MM = 2;
const LONG_TICK_MM = 4;
/** Distance between the top of the footer and the line of the ruler. */
const LINE_Y_MM = 7;
const TEXT_GAP_MM = 5;

const ticks = Array.from(
  { length: RULER_LENGTH_MM / TICK_STEP_MM + 1 },
  (_tick, index) => index * TICK_STEP_MM,
);

/** Ruler to measure on paper, with the instructions to print at the right scale. */
export function ControlRuler({ help }: { help: string }) {
  const { t } = useTranslation();
  const path = ticks
    .map((x) => `M${x} ${LINE_Y_MM}v${x % LONG_TICK_STEP_MM === 0 ? -LONG_TICK_MM : -TICK_MM}`)
    .join("");
  return (
    <>
      <path className={classes.line} d={`M0 ${LINE_Y_MM}h${RULER_LENGTH_MM}${path}`} />
      <text x={RULER_LENGTH_MM + TEXT_GAP_MM} y={LINE_Y_MM}>
        {t("print.ruler", { length: RULER_LENGTH_MM })} {help}
      </text>
    </>
  );
}
