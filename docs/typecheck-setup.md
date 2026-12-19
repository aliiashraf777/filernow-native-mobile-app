<!-- nativeApp\docs\typecheck-setup.md -->

# Type check setup: why `tsc` passes on every machine

> Added 19 Dec 2026, after `tsc` failed in a fresh checkout with `TS2882: Cannot find module or type declarations for side-effect import of '../../global.css'` (`src/app/_layout.tsx`).

## The cause

1. `src/app/_layout.tsx` imports `../../global.css` (NativeWind's styles). TypeScript needs a declaration that says a `.css` import is allowed.
2. That declaration is `declare module '*.css'` in `node_modules/expo/types/global.d.ts`.
3. The only file that pulled those types in was `expo-env.d.ts`. `npx expo start` generates it, and `.gitignore` skips it.
4. So any checkout where `expo start` had never run (a fresh clone, CI, a git worktree, another developer's first `npm run check`) had no CSS declaration, and `tsc` failed. On a machine that had run `expo start`, it passed, which is why the error looked random.

## The fix

`nativewind-env.d.ts` (committed, listed in `tsconfig.json` `include`) now also has `/// <reference types="expo/types" />`. The declaration no longer depends on a generated file. `expo-env.d.ts` still exists and references the same types; referencing them twice is harmless.

## How to verify

1. Delete or rename `expo-env.d.ts`.
2. Run `npx tsc --noEmit`. It should exit 0.
3. Put the file back (or run `npx expo start` once).

## Rule

A type that the build needs must come from a committed file, never only from a generated or ignored one.
