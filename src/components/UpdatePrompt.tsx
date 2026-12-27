import { Affix, Button, Container, Group, Paper, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useRegisterSW } from "virtual:pwa-register/react";

interface UpdatePromptProps {
  /** Finishes pending saves. */
  beforeReload: () => Promise<void>;
  /** True when reloading would lose changes. */
  unsaved: boolean;
}

export function UpdatePrompt({ beforeReload, unsaved }: UpdatePromptProps) {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const saveAndReload = async () => {
    await beforeReload();
    await updateServiceWorker(true);
  };

  if (!needRefresh) return null;

  return (
    <Affix>
      <Container size="xs">
        <Paper role="status">
          <Text fw="bold">{t("update.title")}</Text>
          <Text size="sm">{t(unsaved ? "update.unsaved" : "update.text")}</Text>
          <Group mt="sm" justify="flex-end">
            <Button variant="subtle" onClick={() => setNeedRefresh(false)}>
              {t("update.later")}
            </Button>
            <Button onClick={() => void saveAndReload()}>{t("update.reload")}</Button>
          </Group>
        </Paper>
      </Container>
    </Affix>
  );
}
