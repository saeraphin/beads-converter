import { expect, it } from "vitest";
import { usePatternStore } from "./patternStore";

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
