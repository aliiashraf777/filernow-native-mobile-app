<!-- nativeApp\CLAUDE.md -->

@AGENTS.md

# FilerNow Khata (native app)

Expo SDK 57 · expo-router (src/app) · React 19 + React Compiler · TypeScript strict · NativeWind v4 (Tailwind 3) · Zustand persist (AsyncStorage) · i18next (en, ur RTL, ur-Latn) · reanimated 4.
Alias: `@/*` → `src/*`, `@/assets/*` → `assets/*`.
Backend (FastAPI) is a separate repo: never edit it or change endpoint shapes without an explicit request.

## Structure
- `src/app/` thin routes only: `export { default } from "@/features/<f>/screens/<x>-screen"`. No logic.
- `src/features/<f>/{screens,components,hooks,lib,api,store,data,types}`: code lives with its feature.
- `src/components/ui/` shared primitives. `src/lib/` shared utils (api client, cn, toast, date-format, id). `src/stores/` app-level stores.
- `src/theme/tokens.js` is the single source of colors/fonts/radii/spacing (feeds tailwind.config.js).
- File names are kebab-case. First line of every file is a path comment, e.g. `// nativeApp\src\lib\cn.ts`.

## Rules
- Smallest change that fixes the root cause. No unrelated refactors.
- Colors/radii/spacing: tokens only in new code. Never edit `ios/` or `android/`.
- Dependencies only via `npx expo install`.
- Hooks: no conditional hooks. React Compiler is on, so don't add manual memo unless profiled.
- Every list screen paginates (10 per page, `PaginationBar`).
- Sheets use `BottomSheet`. Two native Modals can't swap in one frame on iOS: reuse the existing `afterClose` / `paused` + 350ms pattern.
- Toasts: `toast` from `@/lib/toast`; inside sheets use `useToast()`.
- RTL: Urdu is RTL. Use logical classes (ms-/me-/ps-/pe-), `flipInRTL` for directional icons, keep phone/PIN pads `direction: "ltr"`.
- Deletes: prefer `ConfirmModal` over `Alert.alert` in new code.

## Done means
1. `npm run check` passes (tsc + lint + i18n parity).
2. One line appended to `docs/AI-LOG.md`.
3. Branch and commit stated when handing off for review.

Folder rules load from nested CLAUDE.md files (`src/features/khata`, `src/i18n`, `src/components/ui`).