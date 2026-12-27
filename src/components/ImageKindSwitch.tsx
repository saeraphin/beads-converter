import { Button, Group, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { ImageKind } from "../domain/creation";

interface ImageKindSwitchProps {
  kind: ImageKind;
  onChange: (kind: ImageKind) => void;
}

/** Converts the same file the other way, without importing it again. */
export function ImageKindSwitch({ kind, onChange }: ImageKindSwitchProps) {
  const { t } = useTranslation();
  return (
    <Group gap="sm">
      <Text size="sm">{t(`adjust.kind.${kind}`)}</Text>
      <Button
        size="compact-sm"
        variant="default"
        onClick={() => onChange(kind === "photo" ? "pixelArt" : "photo")}
      >
        {t(`adjust.switchKind.${kind}`)}
      </Button>
    </Group>
  );
}
