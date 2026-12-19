// nativeApp\nativewind-env.d.ts

/// <reference types="nativewind/types" />
// Expo's global types (they declare `*.css`, so `import "../../global.css"` type checks). expo-env.d.ts also
// references them, but `expo start` generates that file and .gitignore skips it, so a fresh clone, CI or a
// scratch worktree had no CSS declaration and tsc failed. This committed reference works everywhere.
/// <reference types="expo/types" />
