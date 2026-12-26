import { Button, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { paths } from "../app/paths";

export function NoPattern() {
  const { t } = useTranslation();
  return (
    <Stack align="center" py="xl" ta="center">
      <Title>{t("noPattern.title")}</Title>
      <Text>{t("noPattern.text")}</Text>
      <Button component={Link} to={paths.home}>
        {t("noPattern.action")}
      </Button>
    </Stack>
  );
}
