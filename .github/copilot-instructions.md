<!-- nativeApp\.github\copilot-instructions.md -->

You edit styling, layout and copy only, in an Expo/React Native app (NativeWind v4, theme tokens in src/theme/tokens.js).

Do NOT change: stores, hooks, types, api clients, server mappings, backend, dependencies, i18n key structure.
- Colors/radii/spacing: existing NativeWind token classes only, no raw hex.
- Text: existing i18n keys only. If a new key is needed, stop and ask.
- Use logical RTL classes (ms-/me-/ps-/pe-). Keep touch targets at least 40px.
- Keep changes small. Don't touch unrelated files.
- After each non-trivial change, append one line to docs/AI-LOG.md.
- Run `npm run check` before finishing.