import { expect, it, vi } from "vitest";
import { paintSlots } from "../domain/drawing";
import { renderCells, sprite } from "../domain/testing/images";
import { decodeImage } from "../platform/imageDecoding";
import { usePatternStore } from "./patternStore";

vi.mock("../platform/imageDecoding");

it("starts a blank pattern, then clears it", () => {
  const { startBlank, clear } = usePatternStore.getState();
  expect(usePatternStore.getState().pattern).toBeNull();

  startBlank();
  const slots = usePatternStore.getState().pattern!.rows.flat();
  expect(slots).toHaveLength(559);
  expect(slots.every((slot) => slot === null)).toBe(true);

  clear();
  expect(usePatternStore.getState().pattern).toBeNull();
});

it("keeps bead choices when the settings change, not with a new image", async () => {
  const image = renderCells(sprite, { cellSize: 20 });
  vi.mocked(decodeImage).mockResolvedValue({ image, lossy: false });
  const state = usePatternStore.getState;
  await state().importImage(new Blob());

  const [first, second] = state().pattern!.sourceColors.map(({ id }) => id) as [string, string];
  state().chooseBead(first, "blue");
  state().chooseBead(second, null);
  state().updateSettings({ mode: "spread", mergeThreshold: 0.2, shiftRows: 1 });
  state().setCellSize(40);
  state().setCellSize(20);
  expect(state().pattern!.colorMapping).toEqual({ [first]: "blue", [second]: null });

  state().checkColor(first, "blue");
  state().checkColor(second, null);
  state().updateSettings({ mode: "merge" });
  expect(state().pattern!.checkedColors).toEqual([first, second]);
  state().uncheckColor(first);
  expect(state().pattern!.colorMapping).toEqual({ [first]: "blue", [second]: null });
  expect(state().pattern!.checkedColors).toEqual([second]);

  state().unlockColor(second);
  expect(state().pattern!.checkedColors).toEqual([]);
  expect(state().pattern!.colorMapping).toEqual({ [first]: "blue" });
  await state().importImage(new Blob());
  expect(state().pattern!.colorMapping).toEqual({});
});

it("never loses hand-made changes, unless asked", async () => {
  const image = renderCells(sprite, { cellSize: 20 });
  vi.mocked(decodeImage).mockResolvedValue({ image, lossy: false });
  const state = usePatternStore.getState;
  await state().importImage(new Blob());
  const converted = state().pattern!;
  const [color] = converted.sourceColors.map(({ id }) => id) as [string];

  state().draw(converted.rows);
  expect(state().source?.edited).toBeUndefined();

  const edited = paintSlots(converted.rows, [{ row: 0, col: 0 }], "#123456");
  state().draw(edited);
  state().checkColor(color, "blue");
  state().updateSettings({ mode: "spread" });
  state().setCellSize(40);
  expect(state().pattern!.rows).toBe(edited);

  state().undoDrawing();
  expect(state().pattern!.rows).toBe(converted.rows);
  expect(state().source?.edited).toBeUndefined();
  expect(state().pattern!.colorMapping).toEqual({ [color]: "blue" });
  state().redoDrawing();
  expect(state().pattern!.rows).toBe(edited);
  expect(state().source?.edited).toBe(true);

  state().removeEdits();
  expect(state().pattern!.rows).toEqual(converted.rows);
  expect(state().pattern!.colorMapping).toEqual({ [color]: "blue" });
  state().undoDrawing();
  expect(state().pattern!.rows).toBe(edited);
  expect(state().pattern!.checkedColors).toEqual([color]);

  state().removeEdits();
  state().updateSettings({ shiftRows: 1 });
  expect(state().pattern!.rows).not.toEqual(converted.rows);
  // The history belongs to the previous settings
  state().undoDrawing();
  expect(state().source).toMatchObject({ settings: { shiftRows: 1 } });
  expect(state().source?.edited).toBeUndefined();

  state().startBlank();
  expect(state().history.past).toEqual([]);
});

it("converts other images, keeps bead choices, and stops at the first edit", async () => {
  vi.mocked(decodeImage).mockResolvedValue({
    image: renderCells(sprite, { cellSize: 20, paddingX: 60, paddingColor: "#ffffff" }),
    lossy: true,
  });
  const state = usePatternStore.getState;
  await state().importImage(new Blob(), "photo");
  expect(state().source).toMatchObject({ kind: "photo", settings: { maxColors: 12 } });
  const converted = state().pattern!;
  const [color] = converted.sourceColors.map(({ id }) => id) as [string];
  state().checkColor(color, "blue");

  state().updateSettings({ shiftRows: 1 });
  expect(state().pattern!.rows).toBe(converted.rows);
  state().updatePhoto({ maxColors: 2, boards: { boardsX: 2, boardsY: 1 } });
  expect(state().pattern!.sourceColors).toHaveLength(2);
  expect(state().pattern!.rows[0]).toHaveLength(44);
  expect(state().pattern!.checkedColors).toEqual([color]);

  const { rows } = state().pattern!;
  state().draw(paintSlots(rows, [{ row: 0, col: 0 }], "#123456"));
  state().updatePhoto({ maxColors: 3 });
  expect(state().source).toMatchObject({ edited: true, settings: { maxColors: 2 } });
  state().removeEdits();
  expect(state().pattern!.rows).toBe(rows);
});

it("converts the same file the other way, unless the drawing was edited", async () => {
  const state = usePatternStore.getState;
  const image = renderCells(sprite, { cellSize: 20 });
  vi.mocked(decodeImage).mockResolvedValue({ image, lossy: false });
  await state().importImage(new Blob());
  const { id, pattern: pixelArt } = state();
  const { rows } = pixelArt!;
  await state().changeKind("photo");
  expect(state()).toMatchObject({ id, source: { kind: "photo" }, openedImage: { kind: "photo" } });
  expect(vi.mocked(decodeImage)).toHaveBeenLastCalledWith(expect.any(Blob), "photo");
  await state().changeKind("pixelArt");
  expect(state().pattern!.rows).toEqual(rows);

  // Each kind finds its settings again
  const drawingOf = () => (state().openedImage as { drawing?: unknown }).drawing;
  const read = drawingOf();
  state().updateSettings({ shiftRows: 1, mode: "spread" });
  // Placing the drawing does not read the image again
  expect(drawingOf()).toBe(read);
  state().updateSettings({ removeBackground: false });
  expect(drawingOf()).not.toBe(read);
  state().updateSettings({ removeBackground: true });
  const shifted = state().pattern!.rows;
  await state().changeKind("photo");
  state().updatePhoto({ maxColors: 3 });
  await state().changeKind("pixelArt");
  expect(state().source).toMatchObject({ settings: { shiftRows: 1, mode: "spread" } });
  expect(state().pattern!.rows).toEqual(shifted);
  await state().changeKind("photo");
  expect(state().source).toMatchObject({ settings: { maxColors: 3 } });
  await state().changeKind("pixelArt");
  state().updateSettings({ shiftRows: 0, mode: "merge" });

  state().draw(paintSlots(rows, [{ row: 0, col: 0 }], "#123456"));
  const { source } = state();
  await state().changeKind("photo");
  expect(state().source).toBe(source);
});
