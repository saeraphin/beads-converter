import {
  Alert,
  Button,
  Container,
  Image,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { paths } from "../app/paths";
import { ImageDropzone } from "../components/ImageDropzone";
import { MAX_IMAGE_MEGAPIXELS } from "../data/imageFormats";
import { usePatternStore } from "../store/patternStore";
import { sizes } from "../theme/tokens";

export function HomeScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const importing = usePatternStore((state) => state.importing);
  const importError = usePatternStore((state) => state.importError);
  const importImage = usePatternStore((state) => state.importImage);
  const startBlank = usePatternStore((state) => state.startBlank);

  const importAndAdjust = async (file: File) => {
    if (await importImage(file)) await navigate(paths.adjust);
  };

  return (
    <Container size="xs">
      <Stack ta="center" py="xl" gap="lg">
        <Image src="./icon.svg" alt="" w={sizes.logo} mx="auto" />
        <Title size="h1">{t("app.name")}</Title>
        <Text size="lg">{t("app.tagline")}</Text>

        <SegmentedControl
          fullWidth
          aria-label={t("home.mode")}
          data={[
            { value: "pixelArt", label: t("home.pixelArt") },
            { value: "photo", label: t("home.photo"), disabled: true },
          ]}
        />
        <ImageDropzone loading={importing} onFile={(file) => void importAndAdjust(file)} />
        {importError && (
          <Alert color="red" ta="start" title={t("importError.title")}>
            {t(`importError.${importError}`, { megapixels: MAX_IMAGE_MEGAPIXELS })}
          </Alert>
        )}

        <Button
          variant="default"
          onClick={() => {
            startBlank();
            void navigate(paths.edit);
          }}
        >
          {t("home.blank")}
        </Button>
        <Button component={Link} to={paths.colors} variant="subtle">
          {t("home.viewColors")}
        </Button>
        <Text size="sm" c="dimmed">
          {t("home.privacy")}
        </Text>
      </Stack>
    </Container>
  );
}
