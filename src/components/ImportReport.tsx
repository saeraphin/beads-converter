import { Alert, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { BeadColor } from "../domain/types";
import { beadName } from "../i18n";

const COUNTS = ["added", "copies", "ignored", "beadsAdded"] as const;

interface ImportReportProps {
  report: Record<(typeof COUNTS)[number], number> & {
    /** The user's own beads, different in the file. */
    beadsKept: readonly BeadColor[];
  };
  onClose: () => void;
}

/** What an import changed, and what it left as it was. */
export function ImportReport({ report, onClose }: ImportReportProps) {
  const { t } = useTranslation();
  const { added, copies, ignored, beadsKept } = report;
  return (
    <Alert
      color="green"
      role="status"
      title={t("backup.reportTitle")}
      withCloseButton
      closeButtonLabel={t("common.close")}
      onClose={onClose}
    >
      {added + copies + ignored === 0 && <Text size="sm">{t("backup.empty")}</Text>}
      {COUNTS.filter((key) => report[key] > 0).map((key) => (
        <Text key={key} size="sm">
          {t(`backup.${key}`, { count: report[key] })}
        </Text>
      ))}
      {beadsKept.length > 0 && (
        <Text size="sm">
          {t("backup.beadsKept", { names: beadsKept.map((bead) => beadName(t, bead)) })}
        </Text>
      )}
    </Alert>
  );
}
