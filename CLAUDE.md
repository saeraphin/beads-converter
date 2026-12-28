# Beadxel Creator

The repository, its URL and the storage keys keep the first name, `beads-converter`:
changing them would break installed apps and lose saved creations.

Static PWA that turns images and pixel art into water bead patterns.
Requirements and roadmap: [BRIEF.md](BRIEF.md). Work on one step at a time and
stop for validation after each.

## Commands

```bash
npm run dev
npm run format  # oxfmt, default settings
npm run lint    # oxlint, warnings fail
npm test
npm run build   # type check + production build
npm run docs    # rewrites BEADS.md and its images, after a palette or drawing change
```

Run format, lint, test and build before every commit; CI does too. For interface changes,
also look at the result at phone and desktop widths, in light and dark mode.

## Releases

The version in `package.json` is shown on Home. For a release, change it in a pull request
(`npm version <version> --no-git-tag-version`), merge, then publish a GitHub release tagged
`v<version>` on `main`, with notes written for users.

## Language

Everything in the repository is in English: code, comments, docs,
commits.

The interface is translated: a text added to `en.json` goes into every other locale
file. Keep translations short, they must fit at 320 px.

## Architecture

| Folder           | Role                                                | May import                                     |
| ---------------- | --------------------------------------------------- | ---------------------------------------------- |
| `src/domain`     | Types and pure functions                            | `domain` only                                  |
| `src/data`       | Boards, bead palette                                | `domain`                                       |
| `src/platform`   | Browser services: image decoding, storage           | `domain`, `data`                               |
| `src/store`      | Zustand state; actions call `domain` and `platform` | `domain`, `data`, `platform`                   |
| `src/theme`      | Design tokens, Mantine defaults                     | Mantine                                        |
| `src/i18n`       | Texts and translation setup                         | `domain` types                                 |
| `src/components` | Reusable interface pieces                           | `domain`, `data`, `theme`, `i18n`, `app/paths` |
| `src/screens`    | One component per route                             | the above, `store`, `components`               |
| `src/app`        | Providers, routes, layout                           | everything                                     |
| `src/docs`       | Writes `BEADS.md` and `docs/`; never in the app     | `domain`, `data`, `i18n`, `components`         |

- `domain` and `data` never import React, Mantine, Zustand or browser globals.
- Browser services that a native app would replace (files, storage, printing) live in
  `src/platform` from their first use. Only the store calls them. Export plain
  functions; add an interface only with a second implementation.
- No conversion, geometry or color math in components or in the store. Write a
  tested function in `domain` and call it.
- Components receive data through props; screens connect them to the store.
- One exported component per file. Extract a component once it is reused or has
  its own responsibility.
- Routes come from `src/app/paths.ts`. No path strings elsewhere.
- Every user-visible text goes through `t()`, including `aria-label`s. Format
  numbers in the locale file (`{{value, number}}`).

## No magic values

This rule is strict. It applies from the first draft, not as later cleanup.

**Styling**

- Use Mantine tokens for spacing, font size, weight, radius, shadow, breakpoint
  and container width: `p="md"`, `fw="bold"`, `size="xs"`.
- No raw pixel, rem or hex value in a component. `0` and `100%` are fine.
- A default shared by all uses of a Mantine component goes in
  `src/theme/theme.ts`, not on each usage.
- A size Mantine does not cover becomes a named token in `src/theme/tokens.ts`,
  the only file with raw interface sizes.
- Interface colors are Mantine color names (`c="dimmed"`) or CSS variables
  (`var(--mantine-color-default-border)`). Never hex, `rgb()` or CSS color names.
  They must work in light and dark mode.
- Hex values are allowed only for bead colors in `src/data/palette.ts`, drawing
  palettes in `src/data/drawingPalettes.ts`, survey results in
  `src/data/colorSurvey.ts`, in tests, in the icon artwork in `public/`,
  and in the files written by `npm run docs`.
- Prefer, in this order: an existing Mantine component, its style props, a CSS
  module next to the component. No inline `style`, except for values computed at
  runtime.

**Logic**

- Name every constant that carries meaning, with its unit: `FRAME_PADDING_MM`.
  Add a comment with the source or reason when it is not obvious.
- Physical dimensions come from the `Board` object. Never write 22, 26 or 559
  outside `src/data` and tests.
- Drawing constants for the board are in millimetres: in the component when used
  in calculations, in its CSS module when purely visual.
- Plain `0`, `1`, `2` in obvious arithmetic (index, half, both sides) and
  published formulas with a link to their source do not need a name.
- Derive values instead of repeating them. A fact lives in one place.

Tooling stays on presets: oxfmt has no config file, and oxlint uses its built-in
`correctness` and `suspicious` categories. Add a single rule to `.oxlintrc.json` only
for a project convention that no category covers.

Lint enforces most of this: layer imports, unnamed numbers, raw colors and sizes
(`lint/no-raw-ui-values.js`, also run on CSS files by its test), inline styles.
Fix the cause instead of disabling a rule. A justified exception is limited to one
line, with the reason in the comment.

Before committing, reread the diff looking only for unnamed numbers, raw colors
and duplicated values.
