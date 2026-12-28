import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NO_PALETTE_CHANGES, type BeadDraft } from "../domain/beadPalette";

const mint: BeadDraft = { name: "Mint", hex: "#AAF0D1", shape: "star", finish: "neon" };
let saved: Map<string, string>;
type Listener = (event: { key: string | null }) => void;
const listeners: Listener[] = [];
vi.mock("../platform/pageLifecycle", () => ({ onPageShown: () => {} }));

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
  listeners.length = 0;
  vi.stubGlobal("window", {
    addEventListener: (_type: string, listener: Listener) => listeners.push(listener),
  });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

it("finds the beads again after a reload", async () => {
  const state = await reload();
  state().tickBeads(["1-1"], false);
  state().addBead(mint);
  state().editBead("1-6", { hex: "#0000FF", shape: "round", finish: "opaque" });
  const { palette } = state();
  expect(palette.at(-1)).toMatchObject(mint);

  const reloaded = await reload();
  expect(reloaded().palette).toEqual(palette);
  expect(reloaded().storageError).toBeNull();

  reloaded().resetBead(palette.at(-1)!.id);
  reloaded().resetBead("1-6");
  reloaded().tickBeads(["1-1"], true);
  expect((await reload())().changes).toEqual(NO_PALETTE_CHANGES);
});

it("falls back to the default beads when saved data is unreadable", async () => {
  (await reload())().tickBeads(["1-1"], false);
  const [key] = [...saved.keys()];
  for (const content of ["{", '{"version":99}']) {
    saved.set(key!, content);
    const state = (await reload())();
    expect(state.storageError).toBe("unreadable");
    expect(state.palette.every(({ ticked }) => ticked)).toBe(true);
    expect(saved.get(key!)).toBe(content);
  }
});

it("keeps the changes of all tabs", async () => {
  const a = await reload();
  const b = await reload();
  a().tickBeads(["1-1", "1-2"], false);
  a().addBead(mint);
  b().tickBeads(["1-3"], false);
  expect(b().changes.untickedIds).toEqual(["1-1", "1-2", "1-3"]);
  expect(b().changes.beads).toHaveLength(1);

  expect(a().changes.untickedIds).toHaveLength(2);
  const [key] = [...saved.keys()];
  for (const listener of listeners) listener({ key: key! });
  expect(a().palette).toEqual(b().palette);
});

it("keeps a copy of an unreadable list before replacing it", async () => {
  (await reload())().tickBeads(["1-1"], false);
  const [key] = [...saved.keys()];
  saved.set(key!, '{"version":99}');
  const state = await reload();
  state().tickBeads(["1-2"], false);
  state().tickBeads(["1-3"], false);
  expect(state().changes.untickedIds).toEqual(["1-2", "1-3"]);
  expect([...saved.values()]).toContain('{"version":99}');
});

it("reports a change that could not be saved, but applies it", async () => {
  vi.stubGlobal("localStorage", { getItem: refuse, setItem: refuse });
  const state = await reload();
  expect(state().storageError).toBeNull();
  state().tickBeads(["1-1"], false);
  expect(state().storageError).toBe("notSaved");
  expect(state().palette.find(({ id }) => id === "1-1")!.ticked).toBe(false);
});
