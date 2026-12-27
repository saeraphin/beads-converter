import { describe, expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { colorDistance, parseHex } from "./color";
import { dominantColor } from "./dominantColor";
import { reduceColors } from "./colorReduction";
import { beadCenter, sizeMm } from "./geometry";
import { averageArea, createLevels } from "./imageLevels";
import {
  changePhotoSettings,
  convertPhoto,
  preparePhoto,
  suggestPhotoSettings,
  type PhotoSettings,
} from "./photo";
import { BYTES_PER_PIXEL, type PixelImage } from "./pixelImage";
import { createRandom } from "./testing/images";

const [WHITE, RED, BLUE] = ["#ffffff", "#d02530", "#2f6fe0"];

function paint(
  width: number,
  height: number,
  colorAt: (x: number, y: number) => string | null,
): PixelImage {
  const data = new Uint8ClampedArray(width * height * BYTES_PER_PIXEL);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = colorAt(x, y);
      if (!color) continue;
      const { red, green, blue } = parseHex(color);
      data.set([red, green, blue, 255], (y * width + x) * BYTES_PER_PIXEL);
    }
  }
  return { width, height, data };
}

const disc = (background: string | null) =>
  paint(600, 600, (x, y) => (Math.hypot(x - 300, y - 300) < 200 ? RED : background));

function convert(image: PixelImage, changes: Partial<PhotoSettings> = {}) {
  const photo = preparePhoto(image);
  const suggested = suggestPhotoSettings(photo);
  const settings = changePhotoSettings(image, board, suggested, changes);
  return { photo, settings, pattern: convertPhoto(photo, settings, board) };
}

const extent = (values: number[]) => Math.max(...values) - Math.min(...values);

describe("converting an image", () => {
  it("keeps proportions on paper, and removes a plain background", () => {
    for (const background of [WHITE, null]) {
      const { pattern, settings } = convert(disc(background), { maxColors: 2 });
      expect(settings.removeBackground).toBe(background !== null);
      const beads = pattern.rows.flatMap((colors, row) =>
        colors.flatMap((color, col) => (color === RED ? [beadCenter(board, row, col)] : [])),
      );
      const radius = (200 / 600) * sizeMm(board).height;
      const width = extent(beads.map(({ x }) => x)) + board.pitchXMm;
      const height = extent(beads.map(({ y }) => y)) + board.pitchYMm;
      // Each edge is right to one bead, and the whole area to 10%
      expect(Math.abs(width / 2 - radius)).toBeLessThan(board.pitchXMm);
      expect(Math.abs(height / 2 - radius)).toBeLessThan(board.pitchYMm);
      const area = beads.length * board.pitchXMm * board.pitchYMm;
      expect(Math.abs(area / (Math.PI * radius ** 2) - 1)).toBeLessThan(0.1);
    }
  });

  it("keeps the background of a scene, and enclosed areas of the background color", () => {
    const scene = paint(300, 300, (_x, y) => (y < 150 ? BLUE : RED));
    const { settings, pattern } = convert(scene);
    expect(settings.removeBackground).toBe(false);
    expect(pattern.rows.flat()).not.toContain(null);

    const ring = paint(600, 600, (x, y) => {
      const distance = Math.hypot(x - 300, y - 300);
      return distance > 120 && distance < 240 ? RED : WHITE;
    });
    const { rows } = convert(ring).pattern;
    expect(rows[13]![10]).toBe(WHITE);
    expect(rows[0]![0]).toBeNull();
  });

  it("never empties the whole drawing", () => {
    const { pattern } = convert(paint(80, 80, () => WHITE));
    expect(new Set(pattern.rows.flat())).toEqual(new Set([WHITE]));
  });

  it("leaves slots empty around an image smaller than the boards", () => {
    const wide = paint(400, 100, () => BLUE);
    const frame = { centerX: 0.5, centerY: 0.5, zoom: 0 };
    const { pattern } = convert(wide, { frame, removeBackground: false });
    const filled = pattern.rows.flat().filter(Boolean).length;
    expect(filled).toBeGreaterThan(20);
    expect(filled).toBeLessThan(60);
    expect(pattern.rows[0]!.every((color) => color === null)).toBe(true);
  });

  it("covers several boards, junctions included", () => {
    const boards = { boardsX: 2, boardsY: 2 };
    const { pattern } = convert(
      paint(50, 50, () => BLUE),
      { boards, removeBackground: false },
    );
    expect(pattern.rows.map((row) => row.length).slice(0, 2)).toEqual([44, 43]);
    expect(pattern.rows).toHaveLength(52);
    expect(pattern.rows.flat().every((color) => color === BLUE)).toBe(true);
  });
});

describe("sharp outlines", () => {
  it("creates no color between two plain areas", () => {
    const { pattern } = convert(disc(WHITE!), { removeBackground: false });
    expect(new Set(pattern.rows.flat())).toEqual(new Set([WHITE, RED]));
  });

  it("can be replaced by the average, as in the first creations", () => {
    const sharpOutlines = false;
    const { pattern } = convert(disc(WHITE!), { removeBackground: false, sharpOutlines });
    expect(pattern.sourceColors.length).toBeGreaterThan(2);
    const { photo, settings } = convert(disc(WHITE!), { removeBackground: false });
    const { light: _light, sharpOutlines: _sharp, mergeIsolated: _merge, ...older } = settings;
    expect(convertPhoto(photo, older, board).rows).toEqual(pattern.rows);
  });

  it("reads the main color, transparent pixels aside", () => {
    const area = { left: 0, top: 0, right: 8, bottom: 8 };
    const parts = paint(8, 8, (x) => (x < 2 ? null : x < 5 ? BLUE! : x < 7 ? RED! : WHITE!));
    expect(dominantColor(parts, area)).toEqual({ ...parseHex(BLUE!), coverage: 0.75 });
    expect(
      dominantColor(
        paint(8, 8, () => null),
        area,
      ).coverage,
    ).toBe(0);
  });
});

it("applies light and isolated beads settings", () => {
  const speckled = paint(440, 440, (x, y) => (Math.hypot(x - 200, y - 200) < 12 ? RED! : BLUE!));
  const kept = { removeBackground: false };
  expect(convert(speckled, kept).pattern.sourceColors).toHaveLength(2);
  const merged = convert(speckled, { ...kept, mergeIsolated: true }).pattern;
  expect(new Set(merged.rows.flat())).toEqual(new Set([BLUE]));
  const light = { brightness: 0, contrast: 0, saturation: -1 };
  const gray = parseHex(convert(speckled, { ...kept, light }).pattern.rows[0]![0]!);
  expect(gray.red).toBe(gray.blue);
});

describe("averaging", () => {
  const checks = paint(256, 256, (x, y) => ((x + y) % 2 ? "#ffffff" : "#000000"));

  it("works in linear light, at every level", () => {
    const levels = createLevels(checks);
    expect(levels.map(({ width }) => width)).toEqual([256, 128, 64]);
    for (const level of levels) {
      const area = { left: 0, top: 0, right: 8, bottom: 8 };
      expect(averageArea(level, area)).toMatchObject({ red: 188, green: 188, coverage: 1 });
    }
  });

  it("ignores transparent pixels and counts partial ones", () => {
    const half = paint(4, 4, (x) => (x < 2 ? RED : null));
    const area = { left: 1.5, top: 0, right: 3.5, bottom: 1 };
    expect(averageArea(half, area)).toEqual({ ...parseHex(RED!), coverage: 0.25 });
  });
});

describe("reducing colors", () => {
  const random = createRandom(4);
  const channel = () =>
    Math.floor(random() * 256)
      .toString(16)
      .padStart(2, "0");
  const noise = Array.from({ length: 26 }, () =>
    Array.from({ length: 22 }, () => `#${channel()}${channel()}${channel()}`),
  );

  it("never keeps more colors than asked, and always the same ones", () => {
    for (const count of [2, 12, 30]) {
      const reduced = reduceColors(noise, count);
      const colors = new Set(reduced.flat());
      expect(colors.size).toBe(count);
      expect([...colors].every((color) => noise.flat().includes(color!))).toBe(true);
      expect(reduceColors(noise, count)).toEqual(reduced);
    }
  });

  it("keeps few colors as they are, and merges those that look the same", () => {
    const drawing = [[RED!, BLUE!, null, "#d02531"]];
    expect(reduceColors(drawing, 12)).toEqual([[RED, BLUE, null, RED]]);
    expect(reduceColors([[null]], 12)).toEqual([[null]]);
  });

  it("replaces colors with close ones", () => {
    const shades = [
      Array.from({ length: 100 }, (_shade, index) => `#${(index + 100).toString(16).repeat(3)}`),
    ];
    const [reduced] = reduceColors(shades, 6);
    const errors = shades[0]!.map((color, index) => colorDistance(color, reduced![index]!));
    expect(Math.max(...errors)).toBeLessThan(0.06);
  });
});
