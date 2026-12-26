import { Box, Stack, Text, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { BoardSvg } from '../components/BoardSvg';
import { NoPattern } from '../components/NoPattern';
import { findBoard } from '../data/boards';
import { countSlots, sizeMm } from '../domain/geometry';
import { usePatternStore } from '../store/patternStore';

export function EditScreen() {
  const { t, i18n } = useTranslation();
  const pattern = usePatternStore((state) => state.pattern);
  const board = pattern && findBoard(pattern.boardId);
  if (!pattern || !board) return <NoPattern />;

  const { boardsX, boardsY } = pattern;
  const { width, height } = sizeMm(board, boardsX, boardsY);
  const formatMm = (value: number) =>
    value.toLocaleString(i18n.language, { maximumFractionDigits: 1 });

  return (
    <Stack>
      <Title order={1} size="h2">
        {t('edit.title')}
      </Title>
      <Text>
        {t('edit.slots', { count: countSlots(board, boardsX, boardsY) })} ·{' '}
        {t('edit.size', { width: formatMm(width), height: formatMm(height) })}
      </Text>
      <Box w="100%" maw={620} mx="auto">
        <BoardSvg
          board={board}
          boardsX={boardsX}
          boardsY={boardsY}
          label={t('edit.boardLabel', { rows: board.rows * boardsY })}
        />
      </Box>
    </Stack>
  );
}
