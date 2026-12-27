import { Alert, Button, Loader, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { paths } from "../app/paths";
import { CreationCard } from "../components/CreationCard";
import { PlainList } from "../components/PlainList";
import { useCreationsStore } from "../store/creationsStore";

const COLUMNS = { base: 1, xs: 2, md: 3 };

export function CreationsScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { creations, status, unreadable, actionFailed, open, rename, duplicate, remove } =
    useCreationsStore();

  const openAndEdit = async (id: string) => {
    await open(id);
    await navigate(paths.edit);
  };

  return (
    <Stack>
      <Title>{t("creations.title")}</Title>
      {status === "loading" && <Loader aria-label={t("common.loading")} />}
      {status === "unavailable" && <Alert color="red">{t("creations.unavailable")}</Alert>}
      {actionFailed && <Alert color="red">{t("creations.actionFailed")}</Alert>}
      {unreadable > 0 && (
        <Alert color="orange">{t("creations.unreadable", { count: unreadable })}</Alert>
      )}
      {status === "ready" && creations.length === 0 && (
        <Stack align="flex-start">
          <Text>{t("creations.empty")}</Text>
          <Button component={Link} to={paths.home}>
            {t("noPattern.action")}
          </Button>
        </Stack>
      )}
      <PlainList cols={COLUMNS}>
        {creations.map((creation) => (
          <CreationCard
            key={creation.id}
            creation={creation}
            onOpen={() => void openAndEdit(creation.id)}
            onRename={(name) => void rename(creation.id, name)}
            onDuplicate={() => void duplicate(creation.id)}
            onDelete={() => void remove(creation.id)}
          />
        ))}
      </PlainList>
      <Text size="sm" c="dimmed">
        {t("creations.onDevice")}
      </Text>
    </Stack>
  );
}
