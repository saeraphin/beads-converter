import { Alert, Button, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { paths } from "../app/paths";

/** Reminds that a part of the drawing has no bead, which is easy to forget before printing. */
export function EmptySlotsNotice({ count }: { count: number }) {
  const { t } = useTranslation();
  return (
    <Alert color="orange">
      <Stack gap="xs" align="flex-start">
        <Text size="sm">{t("print.emptySlots", { count })}</Text>
        <Button component={Link} to={paths.colors} variant="default" size="xs">
          {t("print.chooseBeads")}
        </Button>
      </Stack>
    </Alert>
  );
}
