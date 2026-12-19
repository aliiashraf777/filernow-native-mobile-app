<!-- nativeApp\docs\color-system.md -->

# Colour system: roles, contrast and the vision

> The one place that explains why each colour exists and how to check it. Values live in `src/theme/tokens.js`; this file explains them. Added in P4e (18 Dec 2026).

## 1. The vision

Filernow is **red, white and black, with a touch of gold**. The model is the way Easypaisa keeps to green and white and adds only a little gold. Gold never becomes a second main colour.

1. **White and the page background** carry most of each screen. Plain blocks are white with a `border-clr` border; filled boxes are `page-bg` with a white icon tile (section 7).
2. **Black** (`text-dark`) carries text and neutral icons.
3. **Filernow red** (`primary`) marks the brand and the main action: one main button, icon accents, the active tab.
4. **Gold** (`tertiary`) is rare. It is for premium (the crown, premium cards) and small "Soon" highlights. If a screen shows gold in more than two or three places, it is overused.
5. **Status colours** mean status only: `warning` (amber), `danger` (red), `success` (green), `info` (blue). Never use them for decoration.

A rough share for a screen: about 60 % white and page background, 25 % black text, 12 % red, 3 % gold.

## 2. Roles

| Role | Tokens | Use | Never |
|---|---|---|---|
| Brand | `primary`, `primary-dark`, `primary-light`, `primary-tint`, `primary-lighter` | Main actions, brand icon accents, the active state, tinted icon tiles | Errors (use `danger`) |
| Neutral | `text-dark`, `text-secondary`, `text-secondary-muted`, `text-secondary-muter`, `border-clr`, `page-bg`, `surface` | Text, borders, backgrounds | |
| Premium | `tertiary`, `tertiary-dark`, `tertiary-light`, `tertiary-tint` | Crown, premium cards, small "Soon" chips | Warnings, money amounts, large fills |
| Status | `warning`, `danger`, `success`, `info` with their `-bg` | Messages and states | Decoration |
| Money | `success` (in), `danger` (out), as in `transaction-row.tsx` | Amounts in Khata | |

## 3. How contrast is checked (the technique)

Contrast ratio says how much a colour stands out from its background, from 1:1 (invisible) to 21:1 (black on white). We use the WCAG 2 formula, the web accessibility standard:

1. Turn each colour channel (R, G, B, from 0 to 255) into a 0 to 1 value `c`, then make it linear: `c / 12.92` if `c <= 0.03928`, otherwise `((c + 0.055) / 1.055) ^ 2.4`.
2. Relative luminance (how bright it looks): `L = 0.2126 R + 0.7152 G + 0.0722 B`. Green counts most because our eyes are most sensitive to it.
3. Ratio = `(L of the lighter + 0.05) / (L of the darker + 0.05)`.

The targets:

1. **4.5:1** for normal text. "Large" text, which only needs 3:1, is 18 pt (about 24 px) or 14 pt bold (about 18.7 px).
2. **3:1** for large text, icons, borders that carry meaning, and focus rings.

Any calculator that uses this formula works. The numbers below came from a short script that implements it.

## 4. The numbers (on white / on `page-bg`)

| Token | Hex | White | Page | Allowed for |
|---|---|:-:|:-:|---|
| `text-dark` | #161315 | 18.5 | 17.9 | all text |
| `text-secondary` | #463C40 | 10.6 | 10.3 | all text |
| `primary` | #C8102E | 5.9 | 5.7 | all text, icons; white text on it is 5.9 |
| `text-secondary-muted` | #6B7280 | 4.8 | 4.7 | small text |
| `danger` | #DC2626 | 4.8 | 4.7 | small text |
| `tertiary-dark` | #8C6414 | 5.3 | 5.2 | small text; 4.9 on `tertiary-tint` |
| `success` | #16A34A | 3.3 | 3.2 | icons and large text (24 px, or 18.7 px bold) only; the Khata "in" amounts (14 px bold) fall short, later list |
| `tertiary` | #B8862B | 3.2 | 3.1 | icons, borders, large text only |
| `secondary` | #34B08D | 2.7 | 2.6 | fills and icons with a label; not text |
| `text-secondary-muter` | #9CA3AF | 2.5 | 2.5 | placeholders and disabled only |
| `warning` | #F59E0B | 2.1 | 2.1 | fills and icons with a label; not text |

The last four rows are below 4.5:1, so they must not carry small text alone. Where they do today, it goes in `docs/later-list.md`.

## 5. Why gold, and why this gold

1. The old `accent-gold` (#E9A21B) sat next to `warning` (#F59E0B), so a premium crown looked like a warning.
2. The antique gold (#B8862B) is darker and less orange. Next to red and black it reads as premium, not as caution.
3. It's a family of four: `tertiary` for the mark, `tertiary-dark` for text, `tertiary-light` for a gradient top, and `tertiary-tint` as the background.

## 6. Rules

1. Tokens only, no raw hex in new code (AGENTS.md).
2. One colour, one meaning. A new need gets a new token, never a borrowed one.
3. Check contrast with the formula above before adding a token, and add its row to section 4.
4. Icons are generated from these tokens (`docs/brand-icons.md`, icons thread). When dark mode comes (TECH-DEBT 19), every token needs a dark value and the PNG icons need a second render, or a move to SVG components with token props.

## 7. Filled boxes (the standard, P4f)

A filled box is a block that should feel premium or "on": a shortcut tile, an open folding block, the account card. It uses the look of the sign out sheet blocks (Back up first, Keep, Erase):

1. Block: `bg-page-bg` with `border border-border-clr`, radius `rounded-brand-12` or `rounded-brand-16`.
2. Icon tile or avatar inside: `bg-white`.
3. No red fill. Red stays on the icon, the initials or the one main action.

A plain block is the mirror image: `bg-white` with `border-border-clr` and a `page-bg` icon tile. `SectionBlock` gives both: `tone="sheet"` and `highlighted` are filled, `tone="screen"` is plain. A screen that shows filled boxes uses a white page (`bg-white`), because a `page-bg` box on a `page-bg` page shows only its border. The More screen is the first one.

Where it is used now: `MoreTile`, `AccountCard`, `SectionBlock` (sheet tone and `highlighted`), the sign out sheet, and (P4g) the header buttons and the business switcher pill. The white top bar and the tab bar share the `bar-shadow` edge (`docs/app-frame.md`).

## 8. The palette image

![Filernow palette](img/color-palette.png)

`docs/img/color-palette.png` shows each token as a swatch with its hex and its contrast on white. It was made for the P4e guide and is kept here so the colours can be shared with other developers. When a token changes, regenerate the image in the same change.
