import { Alert, Center, Image, Loader, SegmentedControl, Stack, Switch, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { PrintSettings } from "../domain/printSettings";
import { sizes } from "../theme/tokens";
import { FileActions, type ReadyFile } from "./FileActions";
import { Section } from "./Section";

const VIEWS = ["beads", "pure"] as const;

interface PictureExportProps {
  settings: Pick<PrintSettings, "pictureView" | "pictureSymbols">;
  /** null while the image is drawn. */
  picture: ReadyFile | null;
  error: "drawing" | "sharing" | null;
  onChange: (changes: Partial<PictureExportProps["settings"]>) => void;
  onShare: () => void;
}

/** Image of the pattern, to keep in the photos. */
export function PictureExport({ settings, picture, error, onChange, onShare }: PictureExportProps) {
  const { t } = useTranslation();
  const { pictureView, pictureSymbols } = settings;
  return (
    <Section title={t("print.picture")}>
      <SegmentedControl
        aria-label={t("view.label")}
        value={pictureView}
        onChange={(view) => onChange({ pictureView: view })}
        data={VIEWS.map((view) => ({ value: view, label: t(`view.${view}`) }))}
      />
      <Switch
        label={t("print.symbols")}
        checked={pictureSymbols && pictureView === "beads"}
        disabled={pictureView === "pure"}
        onChange={(event) => onChange({ pictureSymbols: event.currentTarget.checked })}
      />
      {error && <Alert color="red">{t(`print.error.${error}`)}</Alert>}
      <Center h={sizes.picture}>
        {picture && (
          <Image src={picture.url} alt={t("print.pictureLabel")} fit="contain" mah="100%" />
        )}
        {!picture && !error && <Loader aria-label={t("common.loading")} />}
      </Center>
      {picture && (
        <Stack gap="xs">
          <FileActions
            file={picture}
            shareLabel={t("print.share")}
            downloadLabel={t("print.download")}
            onShare={onShare}
          />
          {picture.canShare && (
            <Text size="sm" c="dimmed">
              {t("print.shareHelp")}
            </Text>
          )}
        </Stack>
      )}
    </Section>
  );
}
