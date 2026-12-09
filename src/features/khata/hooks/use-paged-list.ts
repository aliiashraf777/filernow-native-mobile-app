// nativeApp\src\features\khata\hooks\use-paged-list.ts

import { useMemo, useState } from "react";

/** Rows per page for every paginated list (AGENTS.md: lists paginate 10 per page). */
export const PAGE_SIZE = 10;

/** Client-side pagination. Resets to page 1 when resetKey changes and clamps to the last page. */
export function usePagedList<T>(rows: T[], pageSize: number, resetKey: string) {
    const [page, setPage] = useState(1);
    const [seenKey, setSeenKey] = useState(resetKey);
    if (seenKey !== resetKey) {
        setSeenKey(resetKey);
        setPage(1);
    }

    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    const safePage = Math.min(page, pages);
    const pageRows = useMemo(
        () => rows.slice((safePage - 1) * pageSize, safePage * pageSize),
        [rows, safePage, pageSize],
    );
    return { page: safePage, setPage, pageRows };
}
