<!-- nativeApp\src\i18n\CLAUDE.md -->

# i18n rules
- No hardcoded user-facing text anywhere.
- Add the key to `en` first (it types `t()` via resources.ts), then `ur` and `ur-Latn` with identical key order.
- New namespace: add it to `resources.ts` in all three languages.
- Plural keys need `_one` and `_other` in every language.
- Run `npm run check:i18n` after any locale edit.