import "fake-indexeddb/auto";
import { createStore, entries, setMany } from "idb-keyval";
import { IDBFactory } from "fake-indexeddb";
import { beforeEach, expect, it, vi } from "vitest";
import { renderCells, sprite } from "../domain/testing/images";
import type { PixelImage } from "../domain/pixelImage";

// Node has no canvas: files hold the pixels as JSON. Real files are checked in a browser.
const toText = ({ width, height, data }: PixelImage) =>
  JSON.stringify({ width, height, data: [...data] });
vi.mock("../platform/imageEncoding", () => ({
  encodePng: (image: PixelImage) => new TextEncoder().encode(toText(image)),
  compressLossless: (file: Blob) => Promise.resolve(file),
}));
vi.mock("../platform/imageDecoding", () => ({
  decodeImage: async (file: Blob) => {
    try {
      const { width, height, data } = JSON.parse(await file.text()) as PixelImage;
      return { image: { width, height, data: new Uint8ClampedArray(data) }, lossy: false };
    } catch {
      return { error: "unreadable" };
    }
  },
}));
const hidden = vi.hoisted(() => ({ notify: () => {} }));
vi.mock("../platform/pageLifecycle", () => ({
  onPageHidden: (callback: () => void) => {
    hidden.notify = callback;
  },
}));

const cactus = () =>
  new File([toText(renderCells(sprite, { cellSize: 20 }))], "cactus.png", { type: "image/png" });

/** Starts the app as a page reload would. */
async function start() {
  vi.resetModules();
  const { useCreationsStore } = await import("./creationsStore");
  const { usePatternStore } = await import("./patternStore");
  await useCreationsStore.getState().load();
  return { creations: useCreationsStore.getState, pattern: usePatternStore.getState };
}

async function startWithCactus() {
  const app = await start();
  await app.pattern().importImage(cactus());
  await app.creations().flush();
  return app;
}

const rawEntries = async () =>
  new Map(await entries<string, unknown>(createStore("beads-converter", "creations")));

beforeEach(() => {
  vi.restoreAllMocks();
  vi.stubGlobal("indexedDB", new IDBFactory());
  const session = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => session.get(key) ?? null,
    setItem: (key: string, value: string) => session.set(key, value),
    removeItem: (key: string) => session.delete(key),
  });
});

it("saves an import, then finds everything again after a reload", async () => {
  const app = await startWithCactus();
  const [color] = app.pattern().pattern!.sourceColors;
  app.pattern().chooseBead(color!.id, "blue");
  app.pattern().updateSettings({ mode: "spread", shiftRows: 1 });
  expect(app.creations().saveStatus).toBe("saving");
  hidden.notify();
  await app.creations().flush();
  expect(app.creations().saveStatus).toBe("saved");
  const { id, pattern, source } = app.pattern();

  const reloaded = await start();
  expect(reloaded.creations().creations).toHaveLength(1);
  expect(reloaded.creations().creations[0]).toMatchObject({ id, name: "cactus" });
  expect(reloaded.pattern()).toMatchObject({ id, pattern, source });
  expect(reloaded.creations().saveStatus).toBe("saved");

  // The grid can still change, and reading the image alone changes nothing
  const before = reloaded.pattern().pattern;
  await reloaded.pattern().openImage();
  expect(reloaded.pattern().pattern).toBe(before);
  reloaded.pattern().setCellSize(40);
  expect(reloaded.pattern().pattern).not.toEqual(pattern);
  expect(reloaded.pattern().pattern!.colorMapping).toEqual({ [color!.id]: "blue" });
});

it("does not save a blank board", async () => {
  const app = await start();
  app.pattern().startBlank();
  await app.creations().flush();
  expect(app.creations()).toMatchObject({ creations: [], saveStatus: null });
});

it("saves the last pattern before opening another one", async () => {
  const app = await startWithCactus();
  const first = app.pattern().id!;
  await app.pattern().importImage(cactus());
  app.pattern().updateSettings({ shiftRows: 2 });
  const second = app.pattern().id!;
  await app.creations().open(first);
  expect(app.pattern().id).toBe(first);
  const saved = app.creations().creations.find(({ id }) => id === second)!;
  expect(saved.source!.settings.shiftRows).toBe(2);
});

it("keeps the last of several quick changes", async () => {
  const app = await startWithCactus();
  for (const shiftRows of [1, 2, 3]) {
    app.pattern().updateSettings({ shiftRows });
    void app.creations().flush();
  }
  await app.creations().flush();
  const reloaded = await start();
  expect(reloaded.pattern().source!.settings.shiftRows).toBe(3);
});

it("never claims a refused save succeeded, then saves the next one with its image", async () => {
  const app = await start();
  const refused = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  await app.pattern().importImage(cactus());
  await app.creations().flush();
  expect(app.creations()).toMatchObject({ saveStatus: "failed", creations: [] });

  refused.mockRestore();
  app.pattern().updateSettings({ shiftRows: 1 });
  await app.creations().flush();
  expect(app.creations().saveStatus).toBe("saved");
  expect([...(await rawEntries()).keys()].map((key) => key.split(":")[0])).toEqual([
    "creation",
    "image",
  ]);
});

it("reports blocked storage", async () => {
  vi.stubGlobal("indexedDB", {
    open: () => {
      throw new Error("blocked");
    },
  });
  expect((await start()).creations().status).toBe("unavailable");
});

it("renames, copies and deletes without touching the others", async () => {
  const app = await startWithCactus();
  const original = app.pattern().id!;
  await app.creations().rename(original, "Desert");
  await app.creations().duplicate(original);
  const copy = app.creations().creations.find(({ id }) => id !== original)!;
  expect(copy.name).toBe("Desert (2)");

  await app.creations().open(copy.id);
  await app.pattern().openImage();
  app.pattern().updateSettings({ shiftRows: 5 });
  await app.creations().flush();
  const saved = (id: string) => app.creations().creations.find((creation) => creation.id === id);
  expect(saved(copy.id)!.source!.settings.shiftRows).toBe(5);
  expect(saved(original)!.source!.settings.shiftRows).toBe(0);

  await app.creations().remove(copy.id);
  expect(app.pattern().pattern).toBeNull();
  expect([...(await rawEntries()).keys()]).toEqual([`creation:${original}`, `image:${original}`]);
  expect((await start()).creations().creations.map(({ name }) => name)).toEqual(["Desert"]);
});

it("reports unreadable creations, keeps them and opens the others", async () => {
  await startWithCactus();
  const raw = await rawEntries();
  const [key, record] = [...raw].find(([name]) => name.startsWith("creation:"))!;
  const damaged: [string, unknown][] = [
    ["creation:future", { ...(record as object), version: 99 }],
    ["creation:broken", { ...(record as object), beads: new Uint8Array(3) }],
    [`image:${key.slice("creation:".length)}`, { type: "image/png", bytes: new ArrayBuffer(3) }],
  ];
  await setMany(damaged, createStore("beads-converter", "creations"));

  const app = await start();
  expect(app.creations()).toMatchObject({ status: "ready", unreadable: 2 });
  expect(app.pattern().pattern).not.toBeNull();
  await app.pattern().openImage();
  expect(app.pattern()).toMatchObject({ imageMissing: true, openedImage: null });
  expect((await rawEntries()).has("creation:future")).toBe(true);
});
