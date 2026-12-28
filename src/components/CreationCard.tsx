import { Button, Modal, Paper, SimpleGrid, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PaletteBead } from "../domain/beadPalette";
import type { Creation } from "../domain/creation";
import { sizes } from "../theme/tokens";
import { ConfirmDialog } from "./ConfirmDialog";
import { PatternThumbnail } from "./PatternThumbnail";
import { RenameForm } from "./RenameForm";

const ACTION_COLUMNS = 2;

interface CreationCardProps {
  creation: Creation;
  /** Beads of the user, for the preview. */
  palette: readonly PaletteBead[];
  onOpen: () => void;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onExport: () => void;
  onDelete: () => void;
}

/** A saved pattern with its actions. */
export function CreationCard({
  creation,
  palette,
  onOpen,
  onRename,
  onDuplicate,
  onExport,
  onDelete,
}: CreationCardProps) {
  const { t } = useTranslation();
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const close = () => setDialog(null);
  const name = creation.name || t("creations.untitled");

  return (
    <Paper component="li" shadow="none">
      <Stack gap="sm">
        <PatternThumbnail pattern={creation.pattern} palette={palette} />
        <div>
          <Text fw="bold" truncate>
            {name}
          </Text>
          <Text size="sm" c="dimmed">
            {t("creations.updated", { date: new Date(creation.updatedAt) })}
          </Text>
        </div>
        <Button aria-label={t("creations.openNamed", { name })} onClick={onOpen}>
          {t("creations.open")}
        </Button>
        <SimpleGrid cols={ACTION_COLUMNS} spacing="xs" verticalSpacing="xs">
          <Button
            size="compact-sm"
            mih={sizes.touchTarget}
            variant="subtle"
            aria-label={t("creations.renameNamed", { name })}
            onClick={() => setDialog("rename")}
          >
            {t("creations.rename")}
          </Button>
          <Button
            size="compact-sm"
            mih={sizes.touchTarget}
            variant="subtle"
            aria-label={t("creations.duplicateNamed", { name })}
            onClick={onDuplicate}
          >
            {t("creations.duplicate")}
          </Button>
          <Button
            size="compact-sm"
            mih={sizes.touchTarget}
            variant="subtle"
            aria-label={t("creations.exportNamed", { name })}
            onClick={onExport}
          >
            {t("creations.export")}
          </Button>
          <Button
            size="compact-sm"
            mih={sizes.touchTarget}
            variant="subtle"
            color="red"
            c="red"
            aria-label={t("creations.deleteNamed", { name })}
            onClick={() => setDialog("delete")}
          >
            {t("creations.delete")}
          </Button>
        </SimpleGrid>
      </Stack>

      <Modal
        opened={dialog === "rename"}
        onClose={close}
        title={t("creations.renameTitle")}
        closeButtonProps={{ "aria-label": t("common.close") }}
      >
        <RenameForm
          name={creation.name}
          onSave={(newName) => {
            onRename(newName);
            close();
          }}
        />
      </Modal>
      <ConfirmDialog
        opened={dialog === "delete"}
        title={t("creations.deleteTitle")}
        text={t("creations.deleteText", { name })}
        confirmLabel={t("creations.delete")}
        onConfirm={() => {
          onDelete();
          close();
        }}
        onClose={close}
      />
    </Paper>
  );
}
