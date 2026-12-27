import "fake-indexeddb/auto";
import { createStore, entries, setMany } from "idb-keyval";
import { IDBFactory } from "fake-indexeddb";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
  const { useBackupStore } = await import("./backupStore");
  const { usePaletteStore } = await import("./paletteStore");
  return {
    creations: useCreationsStore.getState,
    pattern: usePatternStore.getState,
    backup: useBackupStore.getState,
    palette: usePaletteStore.getState,
  };
}

async function startWithCactus() {
  const app = await start();
  await app.pattern().importImage(cactus());
  await app.creations().flush();
  return app;
}

const rawEntries = async () =>
  new Map(await entries<string, unknown>(createStore("beads-converter", "creations")));

/** What clearing the data of the browser does. */
function clearStorage() {
  vi.stubGlobal("indexedDB", new IDBFactory());
  for (const name of ["sessionStorage", "localStorage"]) {
    const content = new Map<string, string>();
    vi.stubGlobal(name, {
      getItem: (key: string) => content.get(key) ?? null,
      setItem: (key: string, value: string) => content.set(key, value),
      removeItem: (key: string) => content.delete(key),
    });
  }
}

beforeEach(() => {
  vi.restoreAllMocks();
  clearStorage();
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
  expect(saved.source).toMatchObject({ settings: { shiftRows: 2 } });
});

it("keeps the last of several quick changes", async () => {
  const app = await startWithCactus();
  for (const shiftRows of [1, 2, 3]) {
    app.pattern().updateSettings({ shiftRows });
    void app.creations().flush();
  }
  await app.creations().flush();
  const reloaded = await start();
  expect(reloaded.pattern().source).toMatchObject({ settings: { shiftRows: 3 } });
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
  expect(saved(copy.id)!.source).toMatchObject({ settings: { shiftRows: 5 } });
  expect(saved(original)!.source).toMatchObject({ settings: { shiftRows: 0 } });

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

describe("backup file", () => {
  const mint = { name: "Mint", hex: "#AAF0D1", shape: "round", finish: "opaque" } as const;

  /** Two creations with a custom bead, then their backup. */
  async function startWithBackup() {
    const app = await startWithCactus();
    app.palette().addBead(mint);
    app.palette().tickBeads(["1-1"], false);
    const [color] = app.pattern().pattern!.sourceColors;
    app.pattern().chooseBead(color!.id, app.palette().palette.at(-1)!.id);
    await app.pattern().importImage(cactus());
    app.pattern().updateSettings({ shiftRows: 2 });
    await app.backup().exportAll("backup");
    const { file, count } = app.backup().exported!;
    expect([file.name, count]).toEqual(["backup.json", 2]);
    return { app, file };
  }

  it("restores everything on an empty device, and changes nothing the second time", async () => {
    const { app, file } = await startWithBackup();
    const { creations } = app.creations();
    const { changes } = app.palette();
    const stored = await rawEntries();

    clearStorage();
    const other = await start();
    await other.backup().importFile(file);
    expect(other.backup()).toMatchObject({
      error: null,
      report: { added: 2, copies: 0, ignored: 0, beadsAdded: 1, beadsKept: [] },
    });
    expect(other.creations().creations).toEqual(creations);
    expect(other.palette().changes).toEqual(changes);
    expect(await rawEntries()).toEqual(stored);

    await other.backup().importFile(file);
    expect(other.backup().report).toMatchObject({ added: 0, copies: 0, ignored: 2, beadsAdded: 0 });
    expect(await rawEntries()).toEqual(stored);
  });

  it("exports the last changes of one creation, and imports them next to the current one", async () => {
    const app = await startWithCactus();
    app.pattern().updateSettings({ shiftRows: 3 });
    await app.backup().exportOne(app.pattern().id!, "cactus");
    const { file } = app.backup().exported!;
    app.pattern().updateSettings({ shiftRows: 0 });
    await app.backup().importFile(file);
    expect(app.backup().report).toMatchObject({ added: 0, copies: 1 });
    const shifts = app
      .creations()
      .creations.map(({ name, source }) => [
        name,
        source && "shiftRows" in source.settings && source.settings.shiftRows,
      ]);
    expect(new Map(shifts as [string, number][])).toEqual(
      new Map([
        ["cactus", 0],
        ["cactus (2)", 3],
      ]),
    );
  });

  it("changes nothing when the file is damaged or the storage is full", async () => {
    const { file } = await startWithBackup();
    const text = await file.text();
    clearStorage();
    const app = await start();
    const damaged = text.replace(/"beads":"[^"]{9}/, '"beads":"AAAAAAAAA');
    for (const [content, error] of [
      [text.slice(0, -9), "damaged"],
      [damaged, "damaged"],
      ["hello", "damaged"],
      [text.replace('"version":2', '"version":3'), "unknownVersion"],
    ] as const) {
      await app.backup().importFile(new File([content], "backup.json"));
      expect(app.backup()).toMatchObject({ error, report: null, busy: null });
    }
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await app.backup().importFile(file);
    expect(app.backup()).toMatchObject({ error: "notSaved", report: null });
    expect(app.creations().creations).toEqual([]);
    expect(app.palette().changes.beads).toEqual([]);
    expect((await rawEntries()).size).toBe(0);
  });
});
