import { Alert, Button, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { BeadSymbols } from "../domain/beadCounts";
import type { ColorMatch } from "../domain/colorMatching";
import { ColorMatchCard } from "./ColorMatchCard";
import { PlainList } from "./PlainList";

const COLUMNS = { base: 1, sm: 2 };
/** A photo can have thousands of colors: too many to match by hand, or to display at once. */
const PAGE_SIZE = 30;

interface ColorMatchListProps {
  /** Most used color first. */
  matches: readonly ColorMatch[];
  counts: ReadonlyMap<string | null, number>;
  symbols: BeadSymbols;
  onChoose: (colorId: string, beadId: string | null) => void;
  onUnlock: (colorId: string) => void;
  /** Approves the bead shown for a color, or takes it back. */
  onCheck: (match: ColorMatch, checked: boolean) => void;
}

export function ColorMatchList({
  matches,
  counts,
  symbols,
  onChoose,
  onUnlock,
  onCheck,
}: ColorMatchListProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(PAGE_SIZE);
  const hidden = Math.max(0, matches.length - visible);

  return (
    <Stack>
      {matches.length > PAGE_SIZE && (
        <Alert color="orange">{t("colors.many", { count: matches.length })}</Alert>
      )}
      <Text size="sm" c="dimmed" aria-live="polite">
        {t("colors.checkedCount", {
          count: matches.filter(({ checked }) => checked).length,
          total: matches.length,
        })}
      </Text>
      <PlainList cols={COLUMNS}>
        {matches.slice(0, visible).map((match) => (
          <ColorMatchCard
            key={match.color.id}
            match={match}
            symbol={match.bead ? symbols.get(match.bead.id) : undefined}
            count={counts.get(match.color.id) ?? 0}
            onChoose={(beadId) => onChoose(match.color.id, beadId)}
            onUnlock={() => onUnlock(match.color.id)}
            onCheck={(checked) => onCheck(match, checked)}
          />
        ))}
      </PlainList>
      {hidden > 0 && (
        <Button variant="default" onClick={() => setVisible(visible + PAGE_SIZE)}>
          {t("colors.showMore", { count: hidden })}
        </Button>
      )}
    </Stack>
  );
}
