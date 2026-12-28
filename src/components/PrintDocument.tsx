import { Paper, SimpleGrid } from "@mantine/core";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { a4, pageLayout } from "../data/paper";
import { countByBead, countListed, type BeadSymbols } from "../domain/beadCounts";
import { sizeMm } from "../domain/geometry";
import { countSeamBeads } from "../domain/pattern";
import type { BoardCount } from "../domain/placement";
import {
  drawingArea,
  layoutPages,
  mirrorRows,
  printedSize,
  sectionSlots,
  splitBoards,
} from "../domain/printLayout";
import type { PrintSettings } from "../domain/printSettings";
import type { BeadColor, Board } from "../domain/types";
import print from "../theme/print.module.css";
import { AssemblyPlan } from "./AssemblyPlan";
import { PrintedBeadList } from "./PrintedBeadList";
import { PrintedBoard } from "./PrintedBoard";
import classes from "./PrintDocument.module.css";
import { PrintPage } from "./PrintPage";
import page from "./PrintPage.module.css";

const { width: PRINTED_WIDTH, height: PRINTED_HEIGHT } = printedSize(a4);

/** Real sizes come from the paper data. The page itself would stay black in dark mode. */
const PAPER_CSS = `
@page { size: ${a4.widthMm}mm ${a4.heightMm}mm; margin: ${a4.marginMm}mm; }
@media print {
  .${page.page} { width: ${PRINTED_WIDTH}mm; height: ${PRINTED_HEIGHT}mm; }
  :root { color-scheme: light !important; }
  :root, body { background: var(--mantine-color-white) !important; }
}
`;

const COLUMNS = { base: 1, xs: 2 };

interface PrintDocumentProps {
  board: Board;
  boards: BoardCount;
  beads: (BeadColor | null)[][];
  symbols: BeadSymbols;
  name: string;
  settings: Pick<PrintSettings, "mirrored" | "printSymbols" | "correction">;
}

/** Every page to print, also shown on screen. */
export function PrintDocument({
  board,
  boards,
  beads,
  symbols,
  name,
  settings,
}: PrintDocumentProps) {
  const { t } = useTranslation();
  const { mirrored, printSymbols, correction } = settings;
  const { boardsX, boardsY } = boards;

  const { area, rows, pages, entries } = useMemo(() => {
    const printed = mirrored ? mirrorRows(beads) : beads;
    const drawing = drawingArea(a4, correction);
    const counts = countByBead(printed);
    const sections = splitBoards(printed, board, { boardsX, boardsY }).map(
      ({ number, rows: slots }) => ({
        number,
        rows: slots,
        slots: sectionSlots(board, slots),
        entries: countByBead(slots),
      }),
    );
    return {
      area: drawing,
      rows: printed,
      entries: counts,
      pages: layoutPages(sections, counts, { area: drawing, layout: pageLayout, board }),
    };
  }, [beads, board, boardsX, boardsY, correction, mirrored]);

  const seams = countSeamBeads(beads, board, boardsX);
  const boardCount = boardsX * boardsY;
  /** `all` gives the total: a long list takes several pages. */
  const list = (listed: typeof entries, all: typeof entries) => {
    const total = t("materials.total", {
      beads: t("edit.beads", { count: countListed(all) }),
      colors: t("adjust.colorCount", { count: all.length }),
    });
    return <PrintedBeadList area={area} total={total} entries={listed} symbols={symbols} />;
  };
  const titled = (title: string) => (mirrored ? t("print.mirroredTitle", { title }) : title);
  const planArea = {
    width: area.width,
    height: area.height - pageLayout.headerMm - pageLayout.footerMm - pageLayout.listTitleMm,
  };

  return (
    <>
      <style>{PAPER_CSS}</style>
      <SimpleGrid cols={COLUMNS} className={print.plain}>
        {pages.map((printed, index) => {
          const key = `${printed.kind}-${index}`;
          let title = t("materials.title");
          let content = null;
          if (printed.kind === "plan") {
            title = titled(t("print.plan"));
            content = (
              <>
                {seams > 0 && (
                  <text y={pageLayout.listTitleMm / 2}>{t("edit.seams", { count: seams })}</text>
                )}
                <g transform={`translate(0 ${pageLayout.listTitleMm})`}>
                  <AssemblyPlan
                    board={board}
                    boardsX={boardsX}
                    boardsY={boardsY}
                    beads={rows}
                    area={planArea}
                  />
                </g>
              </>
            );
          } else if (printed.kind === "board") {
            const { section } = printed;
            title = titled(t("print.board", { number: section.number, count: boardCount }));
            content = (
              <>
                <PrintedBoard
                  board={board}
                  area={area}
                  slots={section.slots}
                  beads={section.rows}
                  symbols={printSymbols ? symbols : undefined}
                />
                {printed.entries.length > 0 && (
                  <g transform={`translate(0 ${sizeMm(board).height + pageLayout.gapMm})`}>
                    {list(printed.entries, section.entries)}
                  </g>
                )}
              </>
            );
          } else {
            content = list(printed.entries, entries);
          }
          return (
            <Paper key={key} className={`${classes.sheet} ${print.plain}`}>
              <PrintPage area={area} name={name} title={title}>
                {content}
              </PrintPage>
            </Paper>
          );
        })}
      </SimpleGrid>
    </>
  );
}
