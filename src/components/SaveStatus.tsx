import { Alert, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";

/** Tells whether the open pattern is safe on the device. */
export function SaveStatus({ status }: { status: "saving" | "saved" | "failed" }) {
  const { t } = useTranslation();
  return (
    <div role="status">
      {status === "failed" ? (
        <Alert color="red" mb="md" title={t("save.failed")}>
          {t("save.failedHelp")}
        </Alert>
      ) : (
        <Text size="sm" c="dimmed" ta="end">
          {t(`save.${status}`)}
        </Text>
      )}
    </div>
  );
}
