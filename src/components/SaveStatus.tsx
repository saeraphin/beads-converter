import { Alert, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";

/** Keeps the height of the line before the first save, so that the page does not jump. */
const NO_STATUS = "\u00a0";

interface SaveStatusProps {
  /** null when there is nothing to save yet. */
  status: "saving" | "saved" | "failed" | null;
}

/** Tells whether the open pattern is safe on the device. */
export function SaveStatus({ status }: SaveStatusProps) {
  const { t } = useTranslation();
  return (
    <div role="status">
      {status === "failed" ? (
        <Alert color="red" mb="md" title={t("save.failed")}>
          {t("save.failedHelp")}
        </Alert>
      ) : (
        <Text size="sm" c="dimmed" ta="end">
          {status ? t(`save.${status}`) : NO_STATUS}
        </Text>
      )}
    </div>
  );
}
