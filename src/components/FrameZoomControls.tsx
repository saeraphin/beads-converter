import { Button, Group, Stack } from "@mantine/core";
import { useTranslation } from "react-i18next";
import {
  wholeImageZoom,
  zoomFrame,
  zoomRange,
  type Frame,
  type FramedImage,
} from "../domain/framing";
import { LabeledSlider } from "./LabeledSlider";

/** In doublings: each part of the slider then changes the size as much. */
const ZOOM_STEP = 0.01;

interface FrameZoomControlsProps {
  framed: FramedImage;
  frame: Frame;
  onChange: (frame: Frame) => void;
}

/** Zoom of the image under its frame, around the middle. */
export function FrameZoomControls({ framed, frame, onChange }: FrameZoomControlsProps) {
  const { t } = useTranslation();
  const { min, max } = zoomRange(framed);
  const zoomTo = (zoom: number) => onChange(zoomFrame(framed, frame, zoom));
  return (
    <Stack gap="sm">
      <LabeledSlider
        label={t("photo.zoom")}
        value={Math.log2(frame.zoom)}
        valueText={t("adjust.percent", { value: frame.zoom })}
        min={Math.log2(min)}
        max={Math.log2(max)}
        step={ZOOM_STEP}
        onChange={(doublings) => zoomTo(2 ** doublings)}
      />
      <Group gap="xs">
        <Button size="compact-sm" variant="default" onClick={() => zoomTo(1)}>
          {t("photo.fill")}
        </Button>
        <Button size="compact-sm" variant="default" onClick={() => zoomTo(wholeImageZoom(framed))}>
          {t("photo.whole")}
        </Button>
      </Group>
    </Stack>
  );
}
