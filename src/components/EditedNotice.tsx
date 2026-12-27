import { Alert, Button, Stack } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "./ConfirmDialog";

/** Says why the image settings are locked, and how to unlock them. */
export function EditedNotice({ onRemove }: { onRemove: () => void }) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  return (
    <Alert title={t("adjust.edited")}>
      <Stack align="flex-start">
        {t("adjust.editedHelp")}
        <Button onClick={() => setConfirming(true)}>{t("adjust.removeEdits")}</Button>
      </Stack>
      <ConfirmDialog
        opened={confirming}
        title={t("adjust.removeEditsTitle")}
        text={t("adjust.removeEditsText")}
        confirmLabel={t("adjust.removeEditsConfirm")}
        onConfirm={onRemove}
        onClose={() => setConfirming(false)}
      />
    </Alert>
  );
}
