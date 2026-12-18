<!-- nativeApp\docs\brand-icons.md -->

# Filernow brand icons

The app's own icon set, replacing the multi coloured Expense Manager pictures one screen at a time. First batch: the 23 icons of the More screen family (`assets/images/brand-icons/more/`), wired through the existing `emIcons` names in `src/constants/expense-manager-icons.ts`, so no screen code changed.

## Look

1. Soft 3D: each shape has a top lit to bottom shaded gradient, a thin white highlight near the top, and one soft plum drop shadow (`primary-deep`, 28%).
2. Two brand colours only. Red ramp: `primary-glow` to `primary` to `primary-dark`. Ink ramp: a lifted black to `text-dark` to black. White is used for symbols on top (keyholes, ticks, letters).
3. Gold is reserved for premium: the `tertiary` ramp (`tertiary-light`, `tertiary`, `tertiary-dark`) once the P4e More guide adds it, `accent-gold` until then; rerun the generator after that change. Today only the crown uses it. It is never used for warnings; warnings stay `warning` amber.
4. Danger actions (delete business, delete account) use an ink subject with a small red badge, so red stays meaningful.
5. Third party logos (WhatsApp, Facebook, YouTube, Google Drive) keep their own colours, because their brand rules require it.
6. Glyphs fill most of the canvas (art box 224 of 256) so they still read at 18 px inside the P4e 36 px tile (`h-9 w-9`). In MoreRow they replace the lucide glyph through one image prop.

## Files

1. Shipped: `assets/images/brand-icons/more/<name>.png`, 256 by 256, transparent. Names are the kebab case of the `emIcons` key.
2. Sources: the SVG masters and the generator (`gen.js`) live in the project files folder `assets/brand-icons/`. The generator reads `src/theme/tokens.js`, so a token change rebuilds every icon in the same colours: `node gen.js <repo> <out>` (needs Playwright).
3. The old pictures in `assets/images/expense-manager/more/` stay until the owner approves the new set on a device, then the replaced ones are deleted (TECH-DEBT 39 item 5).

## Adding an icon

Draw it in the generator with the same parts (`url(#r)` red, `url(#k)` ink, `url(#g)` gold for premium only, `url(#hl)` highlight, white for symbols), render, add the PNG under `brand-icons/<screen>/`, and point the `emIcons` key at it.
