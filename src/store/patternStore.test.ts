import { expect, it, vi } from "vitest";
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

  state().unlockColor(second);
  expect(state().pattern!.colorMapping).toEqual({ [first]: "blue" });
  await state().importImage(new Blob());
  expect(state().pattern!.colorMapping).toEqual({});
});
