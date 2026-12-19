<!-- nativeApp\docs\app-frame.md -->

# App frame: the top bar and the tab bar

> How the app shows where it starts and where it ends. Added in P4g (19 Dec 2026). Colours: `docs/color-system.md`.

## 1. The idea

The app sits in a frame. The tab bar closes the bottom: a white bar with one hairline and a very subtle dark shadow on its top edge to distinguish it behind the AI orb. The top bar closes the top with a white surface and one hairline only, without a shadow. Between the two is the page (`page-bg`, or white on a screen with filled boxes).

## 2. The pieces

| Piece | File | What it does |
|---|---|---|
| `TopBar` | `components/header/top-bar.tsx` | White bar. `safeTop` pads under the status bar and notch (only the first bar on a screen). `edge` draws the hairline (`border-clr`), with no shadow. |
| `AppHeader` | `components/header/app-header.tsx` | The tab screens' bar: one light capsule enclosing the business switcher, premium crown, notifications and More actions. |
| `HeaderIconButton` | `components/header/header-icon-button.tsx` | Brand icon action with a comfortable hit area inside the shared capsule; no individual tile or shadow. |
| `BusinessSwitcher` | `features/business/components/business-switcher.tsx` | Unboxed switcher inside the shared capsule, using the PRIMARY-FILLED-3D cash icon. |
| `StackHeader` | `components/ui/stack-header.tsx` | The title row of a stack inside a tab (Khata). It continues the app header as one white block and draws the block's only edge. |
| `AppTabBar` | `components/tab-bar/app-tab-bar.tsx` | The bottom of the frame. Its top edge has a very subtle `bar-shadow` to keep the fixed bar visible behind the AI orb. |

## 3. One top block, one edge

A tab that shows a stack header under the app header sets `stackHeader: true` in `TAB_DEFS` (`app-tab-bar.tsx`). The tabs layout then gives the app header `edge={false}`, and the stack header draws the edge. So the user sees one white block (business, actions, then the screen title) and one line under it, never two dividers.

The More page is outside the tabs, so it has its own `TopBar` with its title and back button.

## 4. Icons in the top bar

1. The crown is the one gold mark in the bar: TERTIARY-FULL-FILLED-3D (`emIcons.headerCrown`).
2. Bell and More are PRIMARY-FILLED-3D (`emIcons.headerBell`, `emIcons.headerMore`).
3. No red shadows or red fills on buttons. Red stays in the icons and the unread dot.

## 5. Status bar

The tab screens use dark status bar icons (`<StatusBar style="dark" />` in `app/(tabs)/_layout.tsx`), because the bar is white. Before P4g it said `light`, which drew white icons on a white bar.

## 6. Rules

1. Every screen's top starts with a `TopBar`. Never pad `insets.top` by hand in a new header.
2. A screen has one edge at the top. If two bars stack, the upper one passes `edge={false}`.
3. Header buttons use `HeaderIconButton` with a brand icon. No lucide icons and no shadows in the bar.
4. Test on a phone with a notch and one without, and in Urdu on a development build (the bar mirrors: switcher on the right).
