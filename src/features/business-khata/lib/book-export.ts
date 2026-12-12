// nativeApp\src\features\business-khata\lib\book-export.ts

import * as XLSX from "xlsx";

import type { BookRow } from "@/features/business-khata/lib/book-rows";
import { type DeliverMode, type Exporters, MIME, deliverFile, deliverPdf } from "@/features/khata/lib/export-file";
import { pdfTableHtml, toCsv } from "@/features/khata/lib/export-format";
import i18n from "@/i18n";
import { getAppLanguage, isAppLanguage } from "@/i18n/languages";
import { formatDateTime, localDate } from "@/lib/date-format";

export type BookExport = { title: string; rows: BookRow[] };

// Written in the app language at the time of export.
const x = i18n.getFixedT(null, "businessKhata", "export");
const isRtl = () => isAppLanguage(i18n.language) && getAppLanguage(i18n.language).rtl;
const head = () => [x("head.name"), x("head.details"), x("head.amount")];
const cells = (r: BookRow) => [r.title, r.subtitle, r.value];

function xlsxBytes(i: BookExport) {
    const ws = XLSX.utils.aoa_to_sheet([[i.title], [], head(), ...i.rows.map(cells)]);
    ws["!cols"] = [{ wch: 28 }, { wch: 44 }, { wch: 16 }];
    if (isRtl()) ws["!views"] = [{ RTL: true }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, x("sheet"));
    return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));
}

function pdfHtml(i: BookExport) {
    return pdfTableHtml({
        title: i.title,
        subtitle: x("count", { count: i.rows.length }),
        brand: x("brand"),
        date: formatDateTime(localDate()),
        boxes: [],
        head: head(),
        endColumns: [2],
        rows: i.rows.map(cells),
        footer: x("footer"),
        rtl: isRtl(),
    });
}

/** ExportFlow writers for one Business book. `build` runs at export time, so the file follows the current tab and search. */
export const bookExporters = (build: () => BookExport): Exporters => ({
    pdf: (name: string, mode: DeliverMode) => deliverPdf(pdfHtml(build()), name, mode),
    xlsx: (name: string, mode: DeliverMode) => deliverFile({ name, mime: MIME.xlsx, data: xlsxBytes(build()) }, mode),
    csv: (name: string, mode: DeliverMode) => deliverFile({ name, mime: MIME.csv, data: toCsv([head(), ...build().rows.map(cells)]) }, mode),
});
