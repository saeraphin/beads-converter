import { Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";

export function CreationsScreen() {
  const { t } = useTranslation();
  return (
    <Stack>
      <Title>{t("creations.title")}</Title>
      <Text>{t("creations.empty")}</Text>
      <Text c="dimmed">{t("creations.placeholder")}</Text>
    </Stack>
  );
}
