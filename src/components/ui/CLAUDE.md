<!-- nativeApp\src\components\ui\CLAUDE.md -->

# Shared UI rules
- Changes here affect every screen: keep props backwards compatible.
- Tokens only. No feature imports (ui must not depend on `features/`).
- Accessibility: keep `accessibilityRole` and labels, and use translated labels, not literals.
- Prefer a diff review before merging any change in this folder.