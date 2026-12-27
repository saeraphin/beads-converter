# Beads Converter

Turn images, photos and pixel art into water bead patterns. Free, open source and private: everything runs in your browser.

**[Open the app](https://saeraphin.github.io/beads-converter/)**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/colors-desktop-dark.png"><img src="docs/screenshots/colors-desktop-light.png" alt="A hot air balloon in pure colors, next to the same pattern in beads" width="800"></picture>

> Unofficial tool, not affiliated with the maker of Aquabeads.

## How it works

| 1. Adjust                                                                                                                                                                                                                    | 2. Draw                                                                                                                                                                                                                             | 3. Colors                                                                                                                                                                                                                           | 4. Print                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/adjust-phone-dark.png"><img src="docs/screenshots/adjust-phone-light.png" alt="The grid placed on a pixel art balloon" width="200"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/draw-phone-dark.png"><img src="docs/screenshots/draw-phone-light.png" alt="The balloon in the editor, with its drawing tools" width="200"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/colors-phone-dark.png"><img src="docs/screenshots/colors-phone-light.png" alt="The colors of the balloon, each with its bead" width="200"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/print-phone-dark.png"><img src="docs/screenshots/print-phone-light.png" alt="The finished pattern, ready to print or download" width="200"></picture> |
| Place the grid on your pixel art, or crop a photo and choose how many colors to keep.                                                                                                                                        | Retouch the result, or start from a blank board.                                                                                                                                                                                    | Match each color with a bead you own.                                                                                                                                                                                               | Print the pattern at real size to slide under your board, or save it as an image.                                                                                                                                                    |

Patterns are saved on your device as you work. You can back them up to a file.

## Install it on your phone

- **iPhone:** open the app in Safari, tap Share, then "Add to Home Screen".
- **Android:** open the app in Chrome, open the menu, then "Add to Home screen".

Once installed, it works offline. Your images never leave your device.

## The 97 beads

The app knows the 97 beads sold in refills, in four shapes and five finishes.

[![The 97 beads, by shape](docs/beads.svg)](BEADS.md)

**[See the full list](BEADS.md)**, with names, references and colors.

## Help improve it

The maker does not publish its color values: ours are estimates. If you own these beads, you can help, even without writing code.

- [Correct a bead color](CONTRIBUTING.md#correct-a-bead-color)
- [Add a missing bead](CONTRIBUTING.md#add-a-missing-bead)
- [Measure a board](CONTRIBUTING.md#add-or-correct-a-board)
- [Translate the app](CONTRIBUTING.md#translate-the-app)

## Development

Requires Node.js 22.12 or later.

```bash
npm install
npm run dev
```

[CONTRIBUTING.md](CONTRIBUTING.md#change-the-code) has the other commands, [CLAUDE.md](CLAUDE.md) the architecture and code conventions, and [BRIEF.md](BRIEF.md) the specification.

Pushes to `main` are tested, then deployed to GitHub Pages.

## License

[MIT](LICENSE). Third-party credits are in [NOTICES.md](NOTICES.md).
