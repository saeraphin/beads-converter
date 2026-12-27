import { Input, SegmentedControl } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { MIDDLE_PIXELS, type MiddlePixels } from "../domain/placement";

interface MiddlePixelsControlProps {
  value: MiddlePixels;
  onChange: (value: MiddlePixels) => void;
}

/** How the centered style adjusts every other row. */
export function MiddlePixelsControl({ value, onChange }: MiddlePixelsControlProps) {
  const { t } = useTranslation();
  return (
    <Input.Wrapper
      label={t("adjust.middle")}
      labelElement="div"
      description={t("adjust.middleHelp")}
      inputWrapperOrder={["label", "input", "description"]}
    >
      <SegmentedControl
        fullWidth
        aria-label={t("adjust.middle")}
        value={value}
        onChange={onChange}
        data={MIDDLE_PIXELS.map((option) => ({
          value: option,
          label: t(`adjust.middleOptions.${option}`),
        }))}
      />
    </Input.Wrapper>
  );
}
