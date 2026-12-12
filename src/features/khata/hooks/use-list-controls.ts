// nativeApp\src\features\khata\hooks\use-list-controls.ts

import { useState } from "react";

/**
 * Filter, search and sort state for one list (Daily, Udhaar, and each Business book).
 * `search` is the trimmed lower case query, `sorted` is true when the sort differs from the default
 * (the sort button shows it), and `resetKey` sends the list back to page 1 when any of them change.
 */
export function useListControls<F extends string, S extends string>(defaultFilter: F, defaultSort: S) {
    const [filter, setFilter] = useState<F>(defaultFilter);
    const [q, setQ] = useState("");
    const [sortKey, setSortKey] = useState<S>(defaultSort);
    const [sortOpen, setSortOpen] = useState(false);

    return {
        filter,
        setFilter,
        q,
        setQ,
        sortKey,
        setSortKey,
        sortOpen,
        setSortOpen,
        search: q.trim().toLowerCase(),
        sorted: sortKey !== defaultSort,
        resetKey: `${filter}|${q}|${sortKey}`,
    };
}
