import { Alert, Button, FileButton, Group, Loader, Stack, Text, Title } from "@mantine/core";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { paths } from "../app/paths";
import { CreationCard } from "../components/CreationCard";
import { ExportDialog } from "../components/ExportDialog";
import { ImportReport } from "../components/ImportReport";
import { PagedList } from "../components/PagedList";
import type { Creation } from "../domain/creation";
import { countBeads } from "../domain/pattern";
import { useBackupStore } from "../store/backupStore";
import { useCreationsStore } from "../store/creationsStore";
import { usePaletteStore } from "../store/paletteStore";

const COLUMNS = { base: 1, xs: 2, md: 3 };
/** Fills whole rows, whatever the number of columns. */
const PAGE_SIZE = 12;
/** Some phones do not recognize the type of JSON files, only their extension. */
const BACKUP_FILES = "application/json,.json";

export function CreationsScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { creations, status, unreadable, unsaved, actionFailed, ...actions } = useCreationsStore();
  const { open, rename, duplicate, remove, flush } = actions;

  const palette = usePaletteStore((state) => state.palette);
  const backup = useBackupStore();
  const { closeExport } = backup;
  const resetFile = useRef<() => void>(null);
  useEffect(() => closeExport, [closeExport]);

  /** Shows the finished image, or the drawing tools when there is nothing to print yet. */
  const openAndShow = async ({ id, pattern }: Creation) => {
    await open(id);
    await navigate(countBeads(pattern.rows) > 0 ? paths.print : paths.draw);
  };

  return (
    <Stack>
      <Title>{t("creations.title")}</Title>
      {status === "loading" && <Loader aria-label={t("common.loading")} />}
      {status === "unavailable" && <Alert color="red">{t("creations.unavailable")}</Alert>}
      {actionFailed && <Alert color="red">{t("creations.actionFailed")}</Alert>}
      {unreadable > 0 && (
        <Alert color="orange">{t("creations.unreadable", { count: unreadable })}</Alert>
      )}
      {backup.error && backup.error !== "sharing" && (
        <Alert color="red">{t(`backup.error.${backup.error}`)}</Alert>
      )}
      {unsaved > 0 && (
        <Alert color="red" title={t("creations.unsaved", { count: unsaved })}>
          <Stack gap="xs" align="flex-start">
            <Text size="sm">{t("creations.unsavedHelp")}</Text>
            <Button variant="default" size="xs" onClick={() => void flush()}>
              {t("creations.retry")}
            </Button>
          </Stack>
        </Alert>
      )}
      {backup.report && (
        <ImportReport
          report={backup.report}
          onUseFileTicks={backup.useFileTicks}
          onClose={backup.closeReport}
        />
      )}
      {status === "ready" && (
        <Group>
          <FileButton
            accept={BACKUP_FILES}
            resetRef={resetFile}
            onChange={(file) => {
              if (file) void backup.importFile(file);
              // Otherwise, choosing the same file again does nothing
              resetFile.current?.();
            }}
          >
            {(props) => (
              <Button
                {...props}
                variant="default"
                loading={backup.busy === "importing"}
                disabled={backup.busy === "exporting"}
              >
                {t("backup.import")}
              </Button>
            )}
          </FileButton>
          {creations.length > 0 && (
            <Button
              variant="default"
              loading={backup.busy === "exporting"}
              disabled={backup.busy === "importing"}
              onClick={() => void backup.exportAll(t("backup.fileName"))}
            >
              {t("backup.exportAll")}
            </Button>
          )}
        </Group>
      )}
      {status === "ready" && creations.length === 0 && (
        <Stack align="flex-start">
          <Text>{t("creations.empty")}</Text>
          <Button component={Link} to={paths.home}>
            {t("noPattern.action")}
          </Button>
        </Stack>
      )}
      <PagedList
        items={creations}
        pageSize={PAGE_SIZE}
        cols={COLUMNS}
        renderItem={(creation) => (
          <CreationCard
            key={creation.id}
            creation={creation}
            palette={palette}
            onOpen={() => void openAndShow(creation)}
            onRename={(name) => void rename(creation.id, name)}
            onDuplicate={() => void duplicate(creation.id)}
            onExport={() =>
              void backup.exportOne(creation.id, creation.name || t("creations.untitled"))
            }
            onDelete={() => void remove(creation.id)}
          />
        )}
      />
      <ExportDialog
        exported={backup.exported}
        sharingFailed={backup.error === "sharing"}
        onShare={() => void backup.shareExport()}
        onClose={closeExport}
      />
      <Text size="sm" c="dimmed">
        {t("creations.onDevice")}
      </Text>
    </Stack>
  );
}
