import { Alert, Badge, Button, ColorSwatch, Group, Paper, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { colorSurvey } from "../data/colorSurvey";
import { matchQuality, type ColorMatch } from "../domain/colorMatching";
import { createColorNamer } from "../domain/colorNaming";
import { beadName, colorName } from "../i18n";
import { BeadSelect } from "./BeadSelect";
import { HexCode } from "./HexCode";

const nameColor = createColorNamer(colorSurvey);

const QUALITY_COLORS = { close: "green", approximate: "yellow", far: "red" };

interface ColorMatchCardProps {
  match: ColorMatch;
  /** Slots with this color. */
  count: number;
  onChoose: (beadId: string | null) => void;
  onUnlock: () => void;
}

/** A pure color, its bead, and what to watch out for. */
export function ColorMatchCard({ match, count, onChoose, onUnlock }: ColorMatchCardProps) {
  const { t } = useTranslation();
  const { color, bead, distance, status, unavailableBead, shared, alternative, ranking } = match;
  const name = colorName(t, nameColor(color.hex));
  const quality = distance === null ? null : matchQuality(distance);

  return (
    <Paper component="li" shadow="none">
      <Stack gap="sm">
        <Group justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <ColorSwatch color={color.hex} />
            <div>
              <Text size="sm" fw="medium">
                {name}
              </Text>
              <HexCode hex={color.hex} />
              <Text size="sm" c="dimmed">
                {t("edit.slots", { count })}
              </Text>
            </div>
          </Group>
          {quality && (
            <Badge variant="light" color={QUALITY_COLORS[quality]}>
              {t(`colors.quality.${quality}`)}
            </Badge>
          )}
        </Group>

        <BeadSelect
          label={t("colors.beadFor", { name, hex: color.hex })}
          beads={ranking.map((ranked) => ranked.bead)}
          value={bead}
          onChange={onChoose}
        />

        {status === "chosen" && (
          <Group justify="space-between">
            <Text size="sm">{t("colors.locked")}</Text>
            <Button size="compact-sm" variant="subtle" onClick={onUnlock}>
              {t("colors.unlock")}
            </Button>
          </Group>
        )}
        {status === "unavailable" && (
          <Alert color="orange">
            <Text size="sm">
              {unavailableBead
                ? t("colors.unticked", { bead: beadName(t, unavailableBead) })
                : t("colors.deleted")}
            </Text>
            {bead && (
              <Button mt="xs" size="compact-sm" variant="light" onClick={() => onChoose(bead.id)}>
                {t("colors.keep", { bead: beadName(t, bead) })}
              </Button>
            )}
          </Alert>
        )}
        {shared && (
          <Alert color="yellow">
            <Text size="sm">{t("colors.shared")}</Text>
            {alternative && (
              <Button
                mt="xs"
                size="compact-sm"
                variant="light"
                onClick={() => onChoose(alternative.id)}
              >
                {t("colors.use", { bead: beadName(t, alternative) })}
              </Button>
            )}
          </Alert>
        )}
      </Stack>
    </Paper>
  );
}
