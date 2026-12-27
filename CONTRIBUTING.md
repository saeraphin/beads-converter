# Contributing

The forms below need a GitHub account, but no code.

## Correct a bead color

1. Put a few beads of the same color on a white sheet of paper, dry, near a window but out of direct sunlight.
2. Take a photo that shows both the beads and the paper. The paper tells us how the light changed the colors.
3. If you can, read the color in the middle of a bead with a color picker, away from reflections.
4. **[Send the color](https://github.com/saeraphin/beads-converter/issues/new?template=bead-color.yml)** with the reference of the bead. References are in [BEADS.md](BEADS.md).

In the app, "Suggest a correction" in the window of a bead opens the same form, with the reference filled in.

To change it yourself, edit the line of the bead in `src/data/palette.ts`, set its source to `checked`, then update the list:

```bash
npm run docs
```

## Add a missing bead

Some sets contain beads that are not sold in refills. Use the **[same form](https://github.com/saeraphin/beads-converter/issues/new?template=bead-color.yml)**, with the reference printed on the pack, the shape, the finish, and a link to the maker's page if there is one.

## Add or correct a board

**[Send the measures](https://github.com/saeraphin/beads-converter/issues/new?template=board.yml)** of your board:

- the number of rows;
- the number of beads in the first row and in the second one;
- the distance in millimetres between the centers of the first and last beads of the first row;
- the distance in millimetres between the centers of the first and last rows.

Measuring across the whole board makes the error on each bead very small. Boards are in `src/data/boards.ts`. A board marked `provisional: true` still needs to be confirmed.

## Translate the app

1. Copy `src/i18n/locales/en.json`, name it after your language, such as `nl.json`, and translate the texts.
2. Keep the texts short, above all in `nav`, `draw.tools` and `view`: they must fit on a small phone. Leave what is between `{{` and `}}` as it is.
3. Add the language to `src/domain/languages.ts` and `src/i18n/index.ts`.
4. Open a pull request. `npm test` finds missing texts.

The app follows the language of the browser, and the menu on the home page changes it.

The translations still need a review by native speakers. Corrections are welcome, even for one word.

## Report a problem

**[Describe what happened](https://github.com/saeraphin/beads-converter/issues/new?template=bug.yml)**, with the device and browser you use.

## Change the code

Read [CLAUDE.md](CLAUDE.md) first: it holds the architecture and the code conventions. For a new feature, open an issue before you start.

These commands must pass before a pull request:

```bash
npm run format
npm run lint
npm test
npm run build
```
