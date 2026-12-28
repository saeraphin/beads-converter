import { Box, Button, Group, Stack, Switch, Text, Title } from "@mantine/core";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { EmptySlotsNotice } from "../components/EmptySlotsNotice";
import { PictureExport } from "../components/PictureExport";
import { PrintDocument } from "../components/PrintDocument";
import { ScaleCorrection } from "../components/ScaleCorrection";
import { Section } from "../components/Section";
import { findBoard } from "../data/boards";
import { countBeads, countEmptySlots } from "../domain/pattern";
import { useCreationsStore } from "../store/creationsStore";
import { usePatternStore } from "../store/patternStore";
import { usePrintStore } from "../store/printStore";
import print from "../theme/print.module.css";
import { NoPattern } from "./NoPattern";
import { useBeads } from "./useBeads";

export function PrintScreen() {
  const { t } = useTranslation();
  const pattern = usePatternStore((state) => state.pattern);
  const id = usePatternStore((state) => state.id);
  const savedName = useCreationsStore(
    (state) => state.creations.find((creation) => creation.id === id)?.name,
  );
  const { beads, symbols } = useBeads(pattern);
  const { settings, picture, pictureError, drawPattern, clearPicture, ...actions } =
    usePrintStore();
  const { pictureView, pictureSymbols, printSymbols, mirrored, correction } = settings;
  const name = savedName || t("creations.untitled");

  // Drawn ahead: phones only open the share menu right after a tap
  useEffect(() => {
    if (pattern) void drawPattern(pattern, beads, symbols, { pictureView, pictureSymbols, name });
    return clearPicture;
  }, [pattern, beads, symbols, name, pictureView, pictureSymbols, drawPattern, clearPicture]);

  const board = pattern && findBoard(pattern.boardId);
  if (!pattern || !board) return <NoPattern />;

  const emptySlots = countEmptySlots(pattern, beads);
  const notice = emptySlots > 0 && <EmptySlotsNotice count={emptySlots} />;

  if (countBeads(beads) === 0) {
    return (
      <Stack>
        <Title>{t("print.title")}</Title>
        <Text>{t("print.empty")}</Text>
        {notice}
      </Stack>
    );
  }

  return (
    <Stack gap="xl" className={print.plain}>
      <Title className={print.hidden}>{t("print.title")}</Title>
      {notice && <Box className={print.hidden}>{notice}</Box>}
      <Box className={print.hidden}>
        <PictureExport
          settings={settings}
          picture={picture}
          error={pictureError}
          onChange={actions.change}
          onShare={() => void actions.sharePicture()}
        />
      </Box>
      <Box className={print.hidden}>
        <Section title={t("print.realSize")}>
          <Text>{t("print.realSizeHelp")}</Text>
          <Switch
            label={t("print.symbols")}
            checked={printSymbols}
            onChange={(event) => actions.change({ printSymbols: event.currentTarget.checked })}
          />
          <Switch
            label={t("print.mirror")}
            checked={mirrored}
            onChange={(event) => actions.change({ mirrored: event.currentTarget.checked })}
          />
          <Group>
            <Button onClick={actions.print}>{t("print.print")}</Button>
          </Group>
          <ScaleCorrection
            correction={correction}
            onMeasure={(measuredMm) => actions.correct(measuredMm, board)}
            onReset={actions.resetCorrection}
          />
        </Section>
      </Box>
      <PrintDocument
        board={board}
        boards={pattern}
        beads={beads}
        symbols={symbols}
        name={name}
        settings={settings}
      />
    </Stack>
  );
}
