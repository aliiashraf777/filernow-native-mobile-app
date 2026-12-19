<!-- nativeApp\AGENTS.md -->

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Project conventions (apply to every contributor and every AI tool)

- `src/app/` = thin routes: `export { default } from "@/features/<f>/screens/<x>-screen"`. No logic.
- `src/features/<f>/{screens,components,hooks,lib,api,store,data,types}`; shared code in `src/components/ui`, `src/lib`, `src/stores`.
- Alias `@/*` → `src/*`. Kebab-case files.
- Path comment: the first line of every file that allows comments is its path from the repo root, with backslashes, then a blank line. `.ts/.tsx/.js/.mjs`: `// nativeApp\src\...`; `.md`: `<!-- nativeApp\docs\... -->`; `.css`: `/* nativeApp\global.css */`. JSON files are exempt (no comments). Add it when you create a file and when you touch a file that lacks it.
- Styles: tokens from `src/theme/tokens.js` only (no raw hex/radii in new code). RTL: logical classes (ms-/me-/ps-/pe-), `flipInRTL` for directional icons. Colour roles: `primary` (Filernow red) for brand actions, `text-dark` for neutral, `tertiary` (gold) for premium and highlights only, `warning` (amber) for warnings only. Filled boxes (tiles, an open block, the account card) use the sign out sheet look: `bg-page-bg border-border-clr` with a white icon tile, never a red fill (`docs/color-system.md` section 7).
- Icons: lucide icons ignore text-* classes. Use <Icon icon={X} color="token" /> from components/ui/icon. Never className on an icon.
- Text: no hardcoded user-facing strings. Add the key to `en` first, then `ur` and `ur-Latn` with identical key order. Run `npm run check:i18n`.
- Khata data: read only via `useBusinessData()`. Domain types only in `features/khata/types/` (`types.ts` for Khata, Udhaar and Party; `business.ts` for Business Khata). Never redeclare them in a feature folder. HTTP only via `apiRequest`; server→app mapping in `khata/lib/server-mapping.ts`. Udhaar sign/cash rules only in `khata/lib/debt.ts`. If a persisted store shape changes, bump `version` + `migrate`.
- Settlements (a payment that also pays udhaar, P5): it settles at most what is owed in its direction (`settlementCap` in `khata/lib/debt.ts`); the rest stays income or expense. A settlement never flips a balance. Income/expense totals (stats, charts, export totals) use `ownAmounts`; cash and card balances keep the full payment. The UI disables the toggle when nothing is owed. Cashbook and bill payments in 4B follow the same rule.
- App frame: every screen's top starts with `TopBar` (white, one hairline and soft shadow, safe area inside). Two stacked bars show one edge: the upper passes `edge={false}`. Header buttons are `HeaderIconButton` with a brand icon, no shadow (`docs/app-frame.md`).
- Lists paginate (10/page, `PaginationBar`). Sheets use `BottomSheet`; chained modals use the existing `afterClose` / 350ms pattern.
- Deletes: prefer `ConfirmModal` over `Alert.alert` in new code.
- Backend is a separate repo: don't change endpoint shapes without agreement.
- Known debt: see `docs/TECH-DEBT.md`.
- Docs stay in sync with the code: every phase or fix updates `docs/khata-4b-business-kickoff.md` (sections 11 to 13), `docs/TECH-DEBT.md`, and any other doc in `docs/` whose subject it changes, in the same change. Every doc starts with its path comment (`<!-- nativeApp\docs\<file>.md -->`).
- Assets: never delete an image or other asset in a feature change, even when nothing uses it any more. Unused assets are removed in one cleanup pass before a client build (`docs/later-list.md`).

## React rules (enforced by lint; `npm run check` must exit 0)
- Never call setState in useEffect to reset or derive state. Derive during render, key the component, or use the previous-key pattern. Effects are for external systems only.
- Never read or write `ref.current` in render. Lazy-init with `const [x] = useState(() => new X())`.
- Never define components inside components.
- No impure calls in render (Date.now, Math.random).
- A store selector returns stored values only. Never `.map`, `.filter`, `{}` or `[]` inside `useXStore((s) => ...)`: select the slice, derive in render (`npm run check:selectors`).
- Don't add useMemo/useCallback by habit (React Compiler is on).
- Never copy a snippet between files: re-derive variable names from the target file.
- Done = `npm run check` exits 0. Paste its last lines. Per-file lint or partial checks do not count as done.

## Reuse rules
- Before writing UI or logic, search for an existing version: `src/components/ui`, `features/*/components`, `features/*/hooks`, `src/lib`.
- If a block over 10 lines appears a second time, extract it into a shared component or hook in the same change. Don't copy it.
- Shared pieces to use: BottomSheet, ConfirmModal, ChoiceRow, SectionBlock (one feature as one block), SegmentedTabs, PagedList (lists), useListControls, usePagedList, monthOverMonth/trendBetween (stat trends), useSheetSwap/afterSheetClose, localDate/lastMonthEnd, pkr, cn. Never re-implement them.
- Constants (delays, page sizes, colors) live in one place and are imported.
- The UI must follow the same capability rules as the store: don't show an action the store will reject.
- Every change ends with a note listing what was reused, what was extracted, and any duplicates found but left alone.

## When adding or changing stored data (checklist)
1. Type and EMPTY_ default updated in one place.
2. Persist `version` bumped and `migrate` handles old data.
3. Backup build, parse and restore include it (khata-backup.ts, restoreLocalData).
4. Delete paths clean it up (deleteParty, resets, logout). A store that keys data by business id registers a cleaner with `registerBusinessPurger` (`src/lib/business-data.ts`).
5. Exports and demo mode behave the same way.
6. The UI hides actions the store or API will reject, using the same rule in both places.
In the PR note, say which of the six you touched and why the rest do not apply.

## Mentorship breakdown (include with every code solution, design or bug fix)
Explain with the Feynman technique: plain words, simple analogies, define any technical term at once. Build mental models for system design, self debugging and production workflow decisions. Do not use dashes or hyphens as bullets or punctuation in explanations; use numbered lists or paragraphs.
Required sections:
1. Why we chose this approach: the problem in plain English, how the solution works under the hood, why it fits our stack and project stage.
2. Alternative approaches: one or two realistic alternatives, explained simply.
3. Tradeoffs: pros and cons of the chosen approach and of the alternatives (development speed, maintenance, performance, scalability), including hidden costs.
4. Final architectural decision: why we keep this approach now, or which alternative is better for production and why it was skipped, plus a rule of thumb for when to switch.