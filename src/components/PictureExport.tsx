import {
  Alert,
  Button,
  Center,
  Group,
  Image,
  Loader,
  SegmentedControl,
  Switch,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { PrintSettings } from "../domain/printSettings";
import { sizes } from "../theme/tokens";
import { Section } from "./Section";

const VIEWS = ["beads", "pure"] as const;

interface PictureExportProps {
  settings: Pick<PrintSettings, "pictureView" | "pictureSymbols">;
  /** null while the image is drawn. */
  picture: { url: string; file: File; canShare: boolean } | null;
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
        <Group>
          {picture.canShare && <Button onClick={onShare}>{t("print.share")}</Button>}
          <Button
            component="a"
            href={picture.url}
            download={picture.file.name}
            variant={picture.canShare ? "default" : "filled"}
          >
            {t("print.download")}
          </Button>
        </Group>
      )}
    </Section>
  );
}
