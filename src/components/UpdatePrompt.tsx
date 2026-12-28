import { Button, Container, Group, Paper, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useRegisterSW } from "virtual:pwa-register/react";

interface UpdatePromptProps {
  /** Finishes pending saves. Resolves to false when some failed. */
  beforeReload: () => Promise<boolean>;
  /** Called once the service worker is in place. */
  onRegistered: (registration: ServiceWorkerRegistration) => void;
  /** True when reloading would lose changes. */
  unsaved: boolean;
}

export function UpdatePrompt({ beforeReload, onRegistered, unsaved }: UpdatePromptProps) {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registration) => {
      if (registration) onRegistered(registration);
    },
  });

  const saveAndReload = async () => {
    const isSaved = await beforeReload();
    // The warning was not on the screen yet: a second tap confirms
    if (!isSaved && !unsaved) return;
    await updateServiceWorker(true);
  };

  if (!needRefresh) return null;

  return (
    <Container size="xs" p="xs">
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
  );
}
