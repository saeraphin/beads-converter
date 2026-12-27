import { Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { BeadColor } from "../domain/types";
import { beadColorName, beadReference } from "../i18n";
import classes from "./BeadLabel.module.css";

interface BeadLabelProps {
  bead: BeadColor;
  /** For lists that already group beads by finish. */
  hideFinish?: boolean;
}

/** Name and reference of a bead, then its finish unless it is a plain one. */
export function BeadLabel({ bead, hideFinish }: BeadLabelProps) {
  const { t } = useTranslation();
  return (
    <>
      {beadColorName(t, bead)} <span className={classes.reference}>{beadReference(bead)}</span>
      {!hideFinish && bead.finish !== "opaque" && (
        <Text span size="xs" c="dimmed" fw="normal">
          {" "}
          {t(`beadFinishes.${bead.finish}`).toLowerCase()}
        </Text>
      )}
    </>
  );
}
