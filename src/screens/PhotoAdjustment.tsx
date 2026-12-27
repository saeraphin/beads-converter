import { SimpleGrid, Stack, Text } from "@mantine/core";
import { useDeferredValue, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BoardCountInputs } from "../components/BoardCountInputs";
import { FrameZoomControls } from "../components/FrameZoomControls";
import { PatternBoard } from "../components/PatternBoard";
import { PhotoColorControls } from "../components/PhotoColorControls";
import { PhotoFrame } from "../components/PhotoFrame";
import { Section } from "../components/Section";
import { referenceBoard } from "../data/boards";
import { frameImage } from "../domain/photo";
import { usePatternStore } from "../store/patternStore";

const COLUMNS = { base: 1, sm: 2 };

/** Settings of an image that is not pixel art. Shows nothing for pixel art. */
export function PhotoAdjustment() {
  const { t } = useTranslation();
  const { source, openedImage, updatePhoto } = usePatternStore();
  const settings = source?.kind === "photo" ? source.settings : null;
  const opened = openedImage?.kind === "photo" ? openedImage : null;
  // Drawing many beads is slow: the image under the finger comes first
  const result = useDeferredValue(opened?.pattern);
  const image = opened?.image;
  const boards = settings?.boards;
  const framed = useMemo(
    () => (image && boards ? frameImage(image, referenceBoard, boards) : null),
    [image, boards],
  );
  if (!settings || !opened || !result || !framed) return null;

  const { frame, maxColors, removeBackground } = settings;
  return (
    <>
      <SimpleGrid cols={COLUMNS}>
        <Section title={t("photo.framing")}>
          <PhotoFrame
            image={opened.image}
            framed={framed}
            frame={frame}
            boards={settings.boards}
            onChange={(next) => updatePhoto({ frame: next })}
          />
        </Section>
        <Section title={t("photo.result")}>
          <PatternBoard pattern={result} />
          <Text size="sm" c="dimmed">
            {t("adjust.colorCount", { count: result.sourceColors.length })}
          </Text>
        </Section>
      </SimpleGrid>
      <SimpleGrid cols={COLUMNS}>
        <Section title={t("photo.size")}>
          <Stack>
            <FrameZoomControls
              framed={framed}
              frame={frame}
              onChange={(next) => updatePhoto({ frame: next })}
            />
            <BoardCountInputs
              value={settings.boards}
              onChange={(next) => updatePhoto({ boards: next })}
            />
          </Stack>
        </Section>
        <Section title={t("adjust.cleanup")}>
          <PhotoColorControls
            maxColors={maxColors}
            removeBackground={removeBackground}
            hasBackground={opened.photo.background !== null}
            onChange={updatePhoto}
          />
        </Section>
      </SimpleGrid>
    </>
  );
}
