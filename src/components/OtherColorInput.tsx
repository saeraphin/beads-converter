import { ColorInput } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isHexColor } from "../domain/color";
import { useColorName } from "./useColorName";

interface OtherColorInputProps {
  color: string;
  onColor: (color: string) => void;
}

/** Any color. Shows the current one. */
export function OtherColorInput({ color, onColor }: OtherColorInputProps) {
  const { t } = useTranslation();
  const nameOf = useColorName();
  const [draft, setDraft] = useState(color);
  // Follows the color chosen elsewhere, without erasing a code being typed
  const [lastColor, setLastColor] = useState(color);
  if (color !== lastColor) {
    setLastColor(color);
    setDraft(color);
  }

  return (
    <ColorInput
      label={t("draw.otherColor")}
      description={t("draw.current", { name: nameOf(color) })}
      format="hex"
      value={draft}
      onChange={(value) => {
        setDraft(value);
        if (isHexColor(value)) onColor(value);
      }}
      popoverProps={{ withinPortal: false }}
    />
  );
}
