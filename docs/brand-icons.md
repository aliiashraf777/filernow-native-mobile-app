<!-- nativeApp\docs\brand-icons.md -->

# Filernow brand icons

🆕 18 Dec: four styles, More and Home sets, PRIMARY-FILLED-3D applied.

## The four styles (quote these names)

| Style | Look | Use |
| --- | --- | --- |
| LINE-2D | Ink outlines, red on the key part | Light, list or grid screens like the Easypaisa service grid |
| PRIMARY-FILLED-3D | Ink body with a soft gradient, gloss and shadow; red key part; white details | Default. Applied on More and Home |
| TERTIARY-FILLED-3D | Same as above, with tertiary gold on the key part | Premium modules only |
| PRIMARY-2D-FILLED | Flat ink body, flat red key part, white details | Small sizes, dense lists, places where 3D is too busy |

## Colour rules

1. Black (`text-dark`) is the main colour of every icon. Filernow red (`primary` ramp) marks only the key part: the plus, the key on a calculator, the badge on a delete. No icon is mostly red.
2. Gold (`tertiary` ramp) appears only in TERTIARY-FILLED-3D, and only as the key part, so it stays a small top up like the gold in Easypaisa's icons. It never means warning; warnings stay `warning` amber (`docs/color-system.md`).
3. White is for symbols drawn on top of a filled shape.
4. Bottom tab inactive icons are flat `text-secondary-muter` grey (`<name>-inactive`).

## Files

1. `assets/images/brand-icons/<style>/<set>/<name>.png` (256 px, transparent) and `.svg` beside it. Sets: `more` (23 icons) and `home` (19: Khata Services, Advanced Tools, crown, bell, apps grid, 4 tabs).
2. Wiring: More via `emIcons` (`src/constants/expense-manager-icons.ts`), Home tiles via `serviceIcons` (`src/constants/service-icons.ts`), tabs via `emIcons` nav entries. Switching a style is a path change in those two files.
3. The generator (`icons.js`, needs Playwright) lives in the project files folder `assets/brand-icons/`. It reads `src/theme/tokens.js`, so a token change rebuilds all four styles: `node icons.js <repo> <out>`.
4. Replaced pictures are not deleted; they wait for the one cleanup pass before the client APK (later list 22).

## Adding an icon

Draw it once in the generator with roles: `m` main shape, `a` key part, `s` and `as` strokes, `d` and `d2` details, `w` inner panel, `tm` and `ta` text. The four styles come out of the same shapes, so they always match.

## Dark mode

The PNGs are rendered from light tokens. When dark mode comes, either render a dark set or move to SVG components with token props (later list 28).
