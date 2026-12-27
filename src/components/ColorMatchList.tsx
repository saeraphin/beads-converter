import { Alert, Button, Stack } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColorMatch } from "../domain/colorMatching";
import { ColorMatchCard } from "./ColorMatchCard";
import { PlainList } from "./PlainList";

const COLUMNS = { base: 1, sm: 2, md: 3 };
/** A photo can have thousands of colors: too many to match by hand, or to display at once. */
const PAGE_SIZE = 30;

interface ColorMatchListProps {
  /** Most used color first. */
  matches: readonly ColorMatch[];
  counts: ReadonlyMap<string | null, number>;
  onChoose: (colorId: string, beadId: string | null) => void;
  onUnlock: (colorId: string) => void;
}

export function ColorMatchList({ matches, counts, onChoose, onUnlock }: ColorMatchListProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(PAGE_SIZE);
  const hidden = Math.max(0, matches.length - visible);

  return (
    <Stack>
      {matches.length > PAGE_SIZE && (
        <Alert color="orange">{t("colors.many", { count: matches.length })}</Alert>
      )}
      <PlainList cols={COLUMNS}>
        {matches.slice(0, visible).map((match) => (
          <ColorMatchCard
            key={match.color.id}
            match={match}
            count={counts.get(match.color.id) ?? 0}
            onChoose={(beadId) => onChoose(match.color.id, beadId)}
            onUnlock={() => onUnlock(match.color.id)}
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
