import { Button, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { paths } from "../app/paths";
import { useCreationsStore } from "../store/creationsStore";

/** Shown by the steps that need a pattern. Opening one brings the step back. */
export function NoPattern() {
  const { t } = useTranslation();
  const lastCreation = useCreationsStore((state) => state.creations[0]);
  const open = useCreationsStore((state) => state.open);

  return (
    <Stack align="center" py="xl" ta="center">
      <Title>{t("noPattern.title")}</Title>
      <Text>{t("noPattern.text")}</Text>
      {lastCreation && (
        <Button onClick={() => void open(lastCreation.id)}>
          {t("home.continue", { name: lastCreation.name || t("creations.untitled") })}
        </Button>
      )}
      <Button component={Link} to={paths.home} variant={lastCreation ? "default" : "filled"}>
        {t("noPattern.action")}
      </Button>
    </Stack>
  );
}
