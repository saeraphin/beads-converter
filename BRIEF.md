# Brief: water bead pattern generator

## 1. Goal

Build a free, open source web app that turns the following into an Aquabeads-compatible pattern:

1. **any image** (photo, drawing, logo);
2. **existing pixel art**, respecting its original grid.

The user gets an on-screen pattern, a 1:1 printable version and the list of beads needed.

Audience: parents, children with an adult, and craft hobbyists. The tool will be shared with the community through GitHub Pages.

## 2. Constraints

- 100% static site: no server, no account, no API key.
- Images are processed in the browser and never sent anywhere. No trackers.
- Usable on phone, tablet and computer.
- Interface in English, French, Spanish, German, Italian and Portuguese (Portugal), with all texts in locale files. It follows the language of the browser, until another one is chosen on the home page.
- Code, comments and documentation in English.
- Project name distinct from the brand, with no official logo or artwork. Visible notice: "Unofficial tool, not affiliated with the maker of Aquabeads".
- No licensed characters or artwork in the examples provided.

## 3. Stack

- TypeScript + Vite, React, Mantine components.
- React Router in hash mode, Zustand for state, i18next for texts.
- Installable, offline-capable web app (PWA). It looks for a new version when it starts, then at most once an hour when it comes back to the front, and lets the user choose when to reload. A native app may follow, using Capacitor.
- Canvas to read images, SVG to display and print the pattern.
- Vitest for tests.
- GitHub Actions for tests and deployment to GitHub Pages.
- MIT license.

The conversion logic is made of pure functions, separate from the interface and testable on their own.

## 4. Board and bead data

Reference board: 26 **staggered** rows, 22 beads on long rows.

| Data             | Value                                       | Reliability                                                                             |
| ---------------- | ------------------------------------------- | --------------------------------------------------------------------------------------- |
| Rows             | 26                                          | Confirmed by the user                                                                   |
| Rows 1, 3, 5…    | 22 beads                                    | Confirmed by the user and two sources                                                   |
| Rows 2, 4, 6…    | 21 beads, shifted half a pitch to the right | Two sources [1][2]                                                                      |
| Total            | 13 × 22 + 13 × 21 = **559 beads**           | Calculated, matches [2]                                                                 |
| Horizontal pitch | **5.0 mm**                                  | Measured on the template [1]                                                            |
| Vertical pitch   | **5 × √3 / 2 ≈ 4.33 mm**                    | Calculated: beads touch and form equilateral triangles. Matches the frame height in [1] |
| Bead diameter    | **5 mm**                                    | Usual value for water beads; not published by the maker in the sources consulted        |
| Area covered     | 110 × 113.3 mm                              | Calculated                                                                              |

Sources:

- [1] Chris Juby's A4 template, to be printed at 100%: https://chrisjuby.com/projects/design-your-own-aquabeads-template/
- [2] `janowak/aquabeads-skill` repository (MIT-licensed code): https://github.com/janowak/aquabeads-skill

In the code, calculate the vertical pitch (`pitchXMm * Math.sqrt(3) / 2`) instead of hard-coding it, and allow a correction of the print scale after measuring a printed ruler. [2] uses a ratio of 0.9 instead of 0.866: do not reuse it.

Check during the first print test: 108.3 mm between the centers of the first and last rows.

### Starting palette

The 97 beads sold in refills, with the maker's references: 44 round, 8 jewel (faceted), 13 polygon and 32 star beads, in up to five finishes (opaque, neon, shiny, watercolor, transparent). References start with the shape: 1-14 is round, 4-14 is a star. The same number can be another color in another shape.

The maker publishes no color values: they were measured on the printed legend, or on photos when there is none. White, black and the basic red, yellow and blue were then made purer by hand, closer to what drawings use. They are estimates, and every bead can be edited.

Only round beads are suggested. The other shapes are chosen by hand.

On screen and in saved images, each finish has its own look: a glow for neon, a reflection for shiny, swirls for watercolor, a lit center for transparent. On paper, beads are flat to save ink, and the list names the finish.

The list lives in `src/data/palette.ts`, and the names in `src/i18n/locales/en.json`.

### Data models

See `Board`, `BeadColor` and `Pattern` in `src/domain/types.ts`. Key points:

- `Pattern.rows` has one entry per row, of varying length (22 or 21 for one board). It holds source color ids; `null` means no bead.
- `Pattern.colorMapping` holds only the beads chosen by hand, or `null` for no bead. Suggestions are computed from the ticked beads, never stored, so they always follow the palette.
- A saved creation is the pattern as a small PNG (one pixel per slot, transparent for no bead, last pixel of short rows unused), plus its settings and bead choices, plus the original image. See `CreationRecord`; stored in IndexedDB.
- Ticked, edited and added beads are shared by all patterns and kept in `localStorage`, see `PaletteChanges`.
- `Pattern.overrides` can hold bead-by-bead choices, which win over the mapping. Its keys are `"row,column"`; `null` means the bead was removed. Nothing in the interface writes it: the editor changes the drawing itself, in `Pattern.rows`.

## 5. Features of the first version

### 5.0 Screens

Three tabs: Home (import), Edit and Creations (patterns saved locally in the browser). Edit has four steps: Adjust (crop, grid, size) → Draw (retouch, or draw from a blank board) → Colors (mapping to beads) → Print (image, real size print). A creation opens on Print, or on Draw while it is empty; "Continue" on Home opens Draw.

The tabs and steps stay visible: at the bottom on phones, at the top on wider screens.

### 5.1 Import

- File, drag and drop, or paste; PNG, JPEG, WebP and GIF (first frame).
- Mode choice: "Image" or "Pixel art".
- Drawings are centered, or one row lower when that avoids a bump in the outline.
- Cell size: a slider for the overall size, and buttons whose step depends on the image for the fine adjustment.
- Transparent areas = empty slots. A solid background, or a transparency checkerboard painted in the image, is removed by default; an option keeps it.

### 5.2 Image mode

- The boards are a fixed frame, and the image moves and zooms behind it. It fills the boards at first; it can also be smaller, with empty slots around it. 1 to 4 boards each way.
- Images over 2048 px are reduced when opened, and this reduced version is the one saved.
- Each slot takes the main color of its area ("Sharp outlines", on by default): outlines never mix two colors. An option uses the average instead, computed in linear RGB, in a single pass. Bilateral and Kuwahara filters were compared, and add almost nothing to the main color.
- Adjustable maximum number of colors, 12 by default.
- The background can be removed; on by default only when the border is almost entirely plain, as around a logo.
- The result is a drawing like any other: it is retouched in Draw, then matched with beads in Colors.
- Brightness, contrast and saturation settings, with an instant preview.
- A file can be converted the other way (image or pixel art) without importing it again.
- Dithering off by default: it produces isolated beads, hard to read at this size.
- Option to merge isolated beads into the color around them. Off by default: it removes small details, such as an eye.

### 5.3 Pixel art mode

- Automatic detection of cell size and grid offset.
- Detected grid shown over the image, adjustable by hand (cell size and X/Y offset).
- One color per cell: the dominant color of the central area, to ignore blurry edges and JPEG artifacts.
- **No resampling: 1 original pixel = 1 bead**, except in the middle of short rows, with the staggering adaptations of section 5.6.
- If the pattern exceeds the board, use several boards, or let the user move the drawing on fewer boards. Never shrink it without saying so.

### 5.4 Colors: two separate steps

**Step 1, pure colors.** The pattern is placed on the board with the image's colors, regardless of the beads.

- Pixel art mode: original colors kept as they are. Only near-identical variants (JPEG artifacts) are merged, with an adjustable threshold.
- Image mode: reduction to N colors by clustering in OKLab, N adjustable.
- This rendering can be displayed and exported to PNG as is.

**Step 2, matching with beads.** A table links each pure color to a bead color.

- Each pure color shows an everyday name (from the xkcd color survey, 13 families, light or dark) above its hex code; beads show their hex code under their name.
- Automatic suggestion: the closest bead in OKLab (with its dark tone correction, otherwise near-blacks look far apart), among the colors the user has ticked.
- Each line shows the pure color, the suggested bead, the difference and the number of beads. A large difference is flagged.
- Each line can be changed by hand, and can also be set to "no bead". A manual choice is locked: a new automatic calculation does not overwrite it.
- Each line can be checked, like a reviewed file on GitHub: it shrinks to one line and its bead is locked. Unchecking keeps the bead. A checked line opens again if its bead is no longer available.
- If a locked bead is later unticked, ask for a replacement.
- If two pure colors give the same bead, flag it: an outline or a shadow may disappear. Suggest the next available bead, without imposing it.
- Changing the palette only reruns step 2: geometry and pure colors do not move.
- A mapping can be saved and reused for a series of patterns.

**Display:** "Pure colors / Beads" toggle, with side-by-side comparison.

The legend and the 1:1 print use the beads. Custom bead colors can be added and edited.

### 5.5 Editor

- The editor changes the drawing, in pure colors. Matching with beads comes after, so a bead choice also applies to retouched slots. To give two beads to the same color, repaint one of the areas.
- Tools: move (default, except on a blank board), pencil, eraser, color picker, fill. Undo and redo, one step per stroke, up to 100.
- Palettes: colors of the drawing (default), the user's beads (default for a blank board), PICO-8 and Game Boy, plus any other color. On phones, they open from a floating button and close once a color is chosen.
- Zoom and pan: buttons, two fingers with any tool, Ctrl or ⌘ + scroll, Space + drag. A stroke is only kept when the finger is lifted, so a pinch never leaves a bead behind.
- Keyboard: arrows go from bead to bead, Enter uses the tool, and screen readers hear the position and the color.
- Once a drawing converted from an image is retouched, the Adjust settings are locked until the edits are removed.

### 5.6 From a square grid to a staggered one

This is the heart of the project: pixel art is square, the board is not.

- **Bead position** (row `r` and column `c`, from 0): `x = (c + 0.5 × (r mod 2)) × pitchX`; `y = r × pitchY`.
- **Image mode:** sample the color around the actual center of each bead, never on a square grid shifted afterwards. Proportions are then preserved.
- **Vocabulary:** a "beadxel" is a pixel turned into a bead. It gives the app its name, Beadxel Creator.
- **Pixel art mode, three options with a side-by-side preview:**
  - _Merge center_ (default): on short rows, the 2 middle pixels of the drawing become 1 bead. If they differ, the closest identical pair is merged instead, so no detail disappears.
  - _Spread center_: on short rows, the 2 middle pixels become 3 beads, or a single one becomes 2. No pixel is skipped, but one board only fits 20 pixels.
  - _Balanced_: short rows skip a repeated pixel where it shows least. A symmetric row merges its two central pixels; in other rows, each shape does the same if it is symmetric, or skips one pixel of its longest plain run (3 pixels or more).
- In all three, no color is invented, skipped pixels are counted, and the pattern is about 13% shorter. Two options were dropped: shifting short rows without adjusting them (wobbly outlines) and resampling rows to keep proportions (doubled rows).
- **Width:** a pixel at the edge of a short row may have no hole, from 21 pixels with _Spread center_: flag it and show the lost pixels. Allow shifting the pattern by one row or one column.
- **Several boards side by side:** each short row leaves a missing hole at the junction. Show these beads as "to add during assembly" and count them in the legend. Vertically, since 26 is even, the alternation continues unbroken.
- **Editor:** fill uses a bead's 6 neighbors, not 4.

### 5.7 Output

- 1:1 scale printing on A4, with a 50 mm control ruler and the instruction "Print at 100%, without fitting to page".
- Browsers and printers may still change the scale: entering the measured length of the ruler corrects the next print.
- Each printed page is a single SVG drawing in millimetres, so nothing on it can be scaled apart from the rest.
- Pattern on several boards: one board per page if it fits, otherwise split with marks, plus a numbered assembly plan.
- Mirror option.
- Legend with symbol, name and number of beads per color, plus the total. With several boards, each page lists its own beads when they fit, and the last page lists them all.
- Image (PNG) cropped to the beads, on a white background: share menu on phones, download elsewhere.
- One creation or all of them can be exported to a JSON file, with images, settings, bead choices and custom beads. Importing never replaces anything: an identical creation is ignored, another version is added as a copy, and the user's own beads win over those of the file.

## 6. Out of scope for the first version

Accounts, online gallery, sharing patterns between users, AI image generation, native app (planned later, see section 3).

## 7. Acceptance criteria

- [ ] A 16 × 16 pixel art enlarged 20 times, as PNG, is read as exactly 16 × 16 pixels with the right colors. Long rows match it bead for bead, and "Spread center" shows every pixel.
- [ ] The same, saved as JPEG, gives the same result, after manual grid correction if needed.
- [ ] The reference board has 559 slots, with alternating rows of 22 and 21.
- [ ] A circle converted in Image mode keeps its proportions on paper (± 1 bead).
- [ ] A 22-pixel-wide pattern in "Spread center" flags the lost pixels on short rows.
- [ ] An unticked color never appears in the "Beads" rendering.
- [ ] In Pixel art mode, the "Pure colors" rendering of a PNG contains exactly the original colors, with a merge threshold of 0.
- [ ] Changing the palette changes neither the pure colors nor the locked mappings still available.
- [ ] Two pure colors mapped to the same bead trigger a warning.
- [ ] The legend total equals the number of non-empty slots, seam beads included.
- [ ] On paper, the control ruler measures 50 mm (± 0.5 mm).
- [ ] Exporting then reopening a JSON file gives an identical pattern.
- [ ] No network request is made during import or conversion.
- [ ] The pattern stays readable in black and white thanks to the symbols.
- [ ] The site works from a GitHub Pages subfolder (`/repository-name/`).

## 8. Steps

Stop after each step for validation.

1. **Foundation**: project, board and color configuration, app shell and screens, tests, deployment.
2. **Pixel art**: import, grid detection, several boards, pure color rendering, then the bead mapping table. Local Creations.
3. **Output**: 1:1 printing, legend, exports. Real test with a board and beads.
4. **Editor**: edits, undo/redo, palettes, then gestures and keyboard. Moved before Image: every conversion needs a few retouches.
5. **Image**: framing and conversion, then main colors, light settings and isolated beads.
6. **Publication**: README with screenshots, bead list (`BEADS.md`, written from the palette), `CONTRIBUTING.md` and issue forms for colors and boards.
