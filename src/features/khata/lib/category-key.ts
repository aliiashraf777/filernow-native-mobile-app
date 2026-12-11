// nativeApp\src\features\khata\lib\category-key.ts

import type { EntryKind } from "@/features/khata/types/types";

/** Identity of a category: kind plus trimmed lowercase name. The same name in income and expense stays distinct. */
export const categoryKey = (c: { kind: EntryKind; label: string }) => `${c.kind}:${c.label.trim().toLowerCase()}`;
/** Same key when you only have a kind and a plain name (queued entries store just the name). */
export const categoryKeyOf = (kind: EntryKind, name: string) => categoryKey({ kind, label: name });
