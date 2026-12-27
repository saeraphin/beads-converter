import { Box, Button, Loader, Stack, Text, Title } from "@mantine/core";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { paths } from "../app/paths";
import { EditedNotice } from "../components/EditedNotice";
import { ImageKindSwitch } from "../components/ImageKindSwitch";
import { kindOf } from "../domain/creation";
import { NoPattern } from "./NoPattern";
import { PhotoAdjustment } from "./PhotoAdjustment";
import { PixelArtAdjustment } from "./PixelArtAdjustment";
import { usePatternStore } from "../store/patternStore";

const LOCKED_OPACITY = 0.5;

export function AdjustScreen() {
  const { t } = useTranslation();
  const source = usePatternStore((state) => state.source);
  const hasPattern = usePatternStore((state) => state.pattern !== null);
  const openedImage = usePatternStore((state) => state.openedImage);
  const imageMissing = usePatternStore((state) => state.imageMissing);
  const openImage = usePatternStore((state) => state.openImage);
  const changeKind = usePatternStore((state) => state.changeKind);
  const removeEdits = usePatternStore((state) => state.removeEdits);

  useEffect(() => {
    if (source && !openedImage) void openImage();
  }, [source, openedImage, openImage]);

  if (!hasPattern) return <NoPattern />;
  if (!source || imageMissing) {
    return (
      <Stack align="flex-start">
        <Title>{t("adjust.title")}</Title>
        <Text>{t(imageMissing ? "adjust.imageMissing" : "adjust.noImage")}</Text>
        <Button component={Link} to={paths.home}>
          {t("noPattern.action")}
        </Button>
      </Stack>
    );
  }

  if (!openedImage) return <Loader aria-label={t("common.loading")} />;

  const { edited = false } = source;

  return (
    <Stack gap="xl">
      <Title>{t("adjust.title")}</Title>

      {edited && <EditedNotice onRemove={removeEdits} />}

      <Box inert={edited} opacity={edited ? LOCKED_OPACITY : undefined}>
        <Stack gap="xl">
          <ImageKindSwitch kind={kindOf(source)} onChange={(kind) => void changeKind(kind)} />
          {source.kind === "photo" ? <PhotoAdjustment /> : <PixelArtAdjustment />}
        </Stack>
      </Box>
    </Stack>
  );
}
