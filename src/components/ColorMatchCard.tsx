import {
  Alert,
  Box,
  Button,
  Center,
  Checkbox,
  ColorSwatch,
  Group,
  Paper,
  Stack,
  Text,
} from "@mantine/core";
import { IconAlertTriangle, IconArrowRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { matchQuality, type ColorMatch } from "../domain/colorMatching";
import { beadDescription } from "../i18n";
import { sizes } from "../theme/tokens";
import classes from "./ColorMatchCard.module.css";
import { BeadSelect } from "./BeadSelect";
import { BeadIcon } from "./BeadIcon";
import { BeadLabel } from "./BeadLabel";
import { ColorSummary } from "./ColorSummary";
import { useColorName } from "./useColorName";

const QUALITY_COLORS = { close: "green", similar: "orange", far: "red" };

interface ColorMatchCardProps {
  match: ColorMatch;
  /** Character of the bead on the pattern. */
  symbol?: string;
  /** Slots with this color. */
  count: number;
  onChoose: (beadId: string | null) => void;
  onUnlock: () => void;
  onCheck: (checked: boolean) => void;
}

/** A pure color, its bead, and what to watch out for. Only one line once it is checked. */
export function ColorMatchCard({
  match,
  symbol,
  count,
  onChoose,
  onUnlock,
  onCheck,
}: ColorMatchCardProps) {
  const { t } = useTranslation();
  const { color, bead, distance, status, unavailableBead, shared, alternative, ranking } = match;
  const { checked, suggestion } = match;
  const name = useColorName()(color.hex);
  const chosenName = bead ? beadDescription(t, bead) : t("colors.noBead");
  const quality = distance === null ? null : matchQuality(distance);
  const isSuggestion = bead?.id === suggestion?.id;

  const beadSummary = (
    <ColorSummary
      swatch={bead && <BeadIcon bead={bead} symbol={symbol} size="sm" />}
      name={bead ? <BeadLabel bead={bead} /> : chosenName}
      details={
        checked
          ? undefined
          : {
              hex: bead?.hex ?? null,
              note: quality && (
                <Text size="xs" c={QUALITY_COLORS[quality]}>
                  {t(`colors.quality.${quality}`)}
                </Text>
              ),
            }
      }
    />
  );

  return (
    <Paper
      component="li"
      p="xs"
      shadow="none"
      className={classes.card}
      data-checked={checked || undefined}
    >
      <Stack gap="xs">
        <Group gap="xs" wrap="nowrap" align={checked ? "center" : "start"}>
          <Box className={classes.sides} __vars={{ "--match-side": sizes.matchSide }}>
            <div className={classes.color}>
              <ColorSummary
                swatch={<ColorSwatch color={color.hex} size={sizes.beadIcon.sm} />}
                name={name}
                details={
                  checked
                    ? undefined
                    : {
                        hex: color.hex,
                        note: (
                          <Text size="xs" c="dimmed">
                            {t("edit.slots", { count })}
                          </Text>
                        ),
                      }
                }
              />
            </div>
            <div className={classes.arrow}>
              <Center h={sizes.beadIcon.sm}>
                <IconArrowRight size={sizes.inlineIcon} aria-hidden />
              </Center>
            </div>
            <div className={classes.bead}>
              {checked ? (
                <Group justify="space-between" wrap="nowrap" gap="xs">
                  {beadSummary}
                  {shared && (
                    <Text span c="orange" lh={0}>
                      <IconAlertTriangle
                        size={sizes.inlineIcon}
                        role="img"
                        aria-label={t("colors.shared")}
                      />
                    </Text>
                  )}
                </Group>
              ) : (
                <BeadSelect
                  label={t("colors.beadFor", { name, hex: color.hex, bead: chosenName })}
                  beads={ranking.map((ranked) => ranked.bead)}
                  value={bead}
                  onChange={onChoose}
                >
                  {beadSummary}
                </BeadSelect>
              )}
            </div>
          </Box>
          <Checkbox
            size="md"
            checked={checked}
            aria-label={t("colors.check", { name, hex: color.hex })}
            onChange={(event) => onCheck(event.currentTarget.checked)}
          />
        </Group>

        {!checked && status === "chosen" && !isSuggestion && (
          <Group justify="space-between">
            <Text size="xs">{t("colors.locked")}</Text>
            <Button size="compact-xs" variant="subtle" onClick={onUnlock}>
              {t("colors.unlock")}
            </Button>
          </Group>
        )}
        {status === "unavailable" && (
          <Alert color="orange" p="xs">
            <Text size="xs">
              {unavailableBead
                ? t("colors.unticked", { bead: beadDescription(t, unavailableBead) })
                : t("colors.deleted")}
            </Text>
            {bead && (
              <Button mt="xs" size="compact-xs" variant="light" onClick={() => onChoose(bead.id)}>
                {t("colors.keep", { bead: beadDescription(t, bead) })}
              </Button>
            )}
          </Alert>
        )}
        {!checked && shared && (
          <Alert color="yellow" p="xs">
            <Text size="xs">{t("colors.shared")}</Text>
            {alternative && (
              <Button
                mt="xs"
                size="compact-xs"
                variant="light"
                onClick={() => onChoose(alternative.id)}
              >
                {t("colors.use", { bead: beadDescription(t, alternative) })}
              </Button>
            )}
          </Alert>
        )}
      </Stack>
    </Paper>
  );
}
