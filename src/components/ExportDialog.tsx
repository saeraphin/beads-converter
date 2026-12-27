import { Alert, Modal, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { FileActions, type ReadyFile } from "./FileActions";

interface ExportDialogProps {
  /** null while there is nothing to save. */
  exported: (ReadyFile & { count: number }) | null;
  sharingFailed: boolean;
  onShare: () => void;
  onClose: () => void;
}

/** Hands over an exported file. The share menu only opens right after a click. */
export function ExportDialog({ exported, sharingFailed, onShare, onClose }: ExportDialogProps) {
  const { t } = useTranslation();
  return (
    <Modal
      opened={exported !== null}
      onClose={onClose}
      title={t("backup.exportTitle")}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      {exported && (
        <Stack>
          <Text>{t("backup.exportText", { count: exported.count })}</Text>
          <Text size="sm" c="dimmed">
            {t("backup.exportHelp")}
          </Text>
          {sharingFailed && <Alert color="red">{t("backup.error.sharing")}</Alert>}
          <FileActions
            file={exported}
            shareLabel={t("backup.share")}
            downloadLabel={t("backup.download")}
            onShare={onShare}
          />
        </Stack>
      )}
    </Modal>
  );
}
