# Beads Converter

Turn images and pixel art into water bead patterns, on a staggered board.
Free, open source, and private: everything runs in your browser.

**[Open the app](https://saeraphin.github.io/beads-converter/)**

> Unofficial tool, not affiliated with the maker of Aquabeads.

**Status:** you can import pixel art, photos or logos, or draw on a blank
board, retouch the drawing, match its colors with your beads, save patterns on
your device, print them at real size, share them as images and back them up to
a file. See [BRIEF.md](BRIEF.md) for the roadmap.

## Development

Requires Node.js 22.12 or later.

```bash
npm install
npm run dev      # local server
npm test         # unit tests
npm run lint     # oxlint
npm run format   # oxfmt
npm run build    # type check and production build
```

Pushes to `main` are tested, then deployed to GitHub Pages.

## Where things live

| Path                                       | Contents                                 |
| ------------------------------------------ | ---------------------------------------- |
| `src/domain`                               | Pure functions and types, no UI imports  |
| `src/data/boards.ts`                       | Board dimensions                         |
| `src/data/palette.ts`                      | Beads: references, colors, shapes        |
| `src/platform`                             | Browser services, such as image decoding |
| `src/store`                                | Current pattern (Zustand)                |
| `src/i18n/locales`                         | Interface texts and color names          |
| `src/theme`                                | Design tokens and Mantine defaults       |
| `src/screens`, `src/components`, `src/app` | Interface (React, Mantine)               |

Board dimensions marked `provisional: true` are approximate, and bead colors are
estimates: the maker does not publish them. Corrections are welcome.

To add a language, copy `src/i18n/locales/en.json`, translate it, and register
it in `src/i18n/index.ts`.

Code conventions are in [CLAUDE.md](CLAUDE.md).

## License

[MIT](LICENSE). Third-party credits are in [NOTICES.md](NOTICES.md).
