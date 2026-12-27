import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NO_PALETTE_CHANGES } from "../domain/beadPalette";

const mint = { name: "Mint", hex: "#AAF0D1", symbol: "8" };
let saved: Map<string, string>;

const refuse = () => {
  throw new Error("blocked");
};

/** Loads the store as a page reload would. */
async function reload() {
  vi.resetModules();
  const { usePaletteStore } = await import("./paletteStore");
  return usePaletteStore.getState;
}

beforeEach(() => {
  saved = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

it("finds the beads again after a reload", async () => {
  const state = await reload();
  state().tickBeads(["red"], false);
  state().addBead(mint);
  state().editBead("blue", { hex: "#0000FF", symbol: "R" });
  const { palette } = state();
  expect(palette.at(-1)).toMatchObject(mint);

  const reloaded = await reload();
  expect(reloaded().palette).toEqual(palette);
  expect(reloaded().storageError).toBeNull();

  reloaded().resetBead(palette.at(-1)!.id);
  reloaded().resetBead("blue");
  reloaded().tickBeads(["red"], true);
  expect((await reload())().changes).toEqual(NO_PALETTE_CHANGES);
});

it("falls back to the default beads when saved data is unreadable", async () => {
  (await reload())().tickBeads(["red"], false);
  const [key] = [...saved.keys()];
  for (const content of ["{", '{"version":99}']) {
    saved.set(key!, content);
    const state = (await reload())();
    expect(state.storageError).toBe("unreadable");
    expect(state.palette.every(({ ticked }) => ticked)).toBe(true);
    expect(saved.get(key!)).toBe(content);
  }
});

it("reports a change that could not be saved, but applies it", async () => {
  vi.stubGlobal("localStorage", { getItem: refuse, setItem: refuse });
  const state = await reload();
  expect(state().storageError).toBeNull();
  state().tickBeads(["red"], false);
  expect(state().storageError).toBe("notSaved");
  expect(state().palette.find(({ id }) => id === "red")!.ticked).toBe(false);
});
