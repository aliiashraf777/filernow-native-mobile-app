// nativeApp\src\features\khata\components\paged-list.tsx

import type { ReactElement } from "react";
import { FlatList, Text, View } from "react-native";

import { PaginationBar } from "@/features/khata/components/pagination-bar";
import { PAGE_SIZE, usePagedList } from "@/features/khata/hooks/use-paged-list";

type Props<T> = {
    /** Every row that matches the filters, not one page. The list slices it 10 per page. */
    rows: T[];
    /** Goes back to page 1 when this changes (filter, search, sort). */
    resetKey: string;
    keyOf: (row: T) => string;
    renderRow: (row: T) => ReactElement;
    /** Everything above the rows: stat cards, panels and the list header with filters, search and sort. */
    header: ReactElement;
    emptyText: string;
    /** Room under the list, e.g. for a sticky action bar. */
    bottomPadding?: number;
};

/**
 * The list card shared by Daily, Udhaar and the Business books: the header on top, 10 rows a page,
 * an empty message inside the card, and the pagination bar closing the card at the bottom.
 */
export function PagedList<T>({ rows, resetKey, keyOf, renderRow, header, emptyText, bottomPadding = 16 }: Props<T>) {
    const { page, setPage, pageRows } = usePagedList(rows, PAGE_SIZE, resetKey);

    return (
        <FlatList
            data={pageRows}
            keyExtractor={keyOf}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: bottomPadding }}
            ListHeaderComponent={header}
            ListEmptyComponent={
                <View className="mx-4 rounded-b-brand-16 border-x border-b border-border-clr bg-white px-4 py-8">
                    <Text className="text-center font-jakarta text-sm leading-5 text-text-secondary-muted">{emptyText}</Text>
                </View>
            }
            renderItem={({ item }) => renderRow(item)}
            // the empty message closes the card itself, so the footer only exists when there are rows;
            // -mt-px lays the cap over the last row's bottom line, so one page ends in a single clean edge
            ListFooterComponent={
                rows.length > 0 ? (
                    <View className="-mt-px mx-4 min-h-3 rounded-b-brand-16 border-x border-b border-border-clr bg-white">
                        <PaginationBar page={page} pageSize={PAGE_SIZE} total={rows.length} onChange={setPage} />
                    </View>
                ) : null
            }
        />
    );
}
