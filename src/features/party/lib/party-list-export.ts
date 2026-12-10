// nativeApp\src\features\party\lib\party-list-export.ts

import * as XLSX from "xlsx";

import { partyTypeLabel, pkr } from "@/features/khata/lib/debt";
import { type DeliverMode, type Exporters, MIME, deliverFile, deliverPdf } from "@/features/khata/lib/export-file";
import { pdfTableHtml, toCsv } from "@/features/khata/lib/export-format";
import type { IParty } from "@/features/khata/types/types";
import { partyRoleLabel } from "@/features/party/lib/party";
import i18n from "@/i18n";
import { getAppLanguage, isAppLanguage } from "@/i18n/languages";
import { formatDateTime, localDate } from "@/lib/date-format";
import { colors } from "@/theme/tokens";

export type PartyListExport = { title: string; rows: { party: IParty; balance: number }[] };

// Written in the app language at the time of export.
const x = i18n.getFixedT(null, "party", "listExport");
const isRtl = () => isAppLanguage(i18n.language) && getAppLanguage(i18n.language).rtl;
const head = () => [x("name"), x("phone"), x("type"), x("role"), x("address"), x("balance"), x("status")];
const status = (b: number) => (b > 0 ? x("get") : b < 0 ? x("give") : x("settled"));
const cells = ({ party, balance }: PartyListExport["rows"][number]) => [
    party.name,
    party.phone ?? "",
    partyTypeLabel(party.type),
    partyRoleLabel(party.role),
    party.address ?? "",
    balance,
    status(balance),
];
const totals = (rows: PartyListExport["rows"]) => ({
    get: rows.reduce((s, r) => s + Math.max(r.balance, 0), 0),
    give: rows.reduce((s, r) => s + Math.max(-r.balance, 0), 0),
});

function csvText(i: PartyListExport) {
    return toCsv([head(), ...i.rows.map(cells)]);
}

function xlsxBytes(i: PartyListExport) {
    const ws = XLSX.utils.aoa_to_sheet([[i.title], [], head(), ...i.rows.map(cells)]);
    ws["!cols"] = [{ wch: 28 }, { wch: 16 }, { wch: 12 }, { wch: 16 }, { wch: 32 }, { wch: 14 }, { wch: 16 }];
    if (isRtl()) ws["!views"] = [{ RTL: true }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, x("sheet"));
    return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));
}

function pdfHtml(i: PartyListExport) {
    const { get, give } = totals(i.rows);
    return pdfTableHtml({
        title: i.title,
        subtitle: x("count", { count: i.rows.length }),
        brand: x("brand"),
        date: formatDateTime(localDate()),
        boxes: [
            { label: x("get"), value: pkr(get), color: colors.primary },
            { label: x("give"), value: pkr(give), color: colors.success },
        ],
        head: head(),
        endColumns: [5],
        rows: i.rows.map((r) => cells(r).map((c, idx) => (idx === 5 ? pkr(Number(c)) : String(c)))),
        footer: x("footer"),
        rtl: isRtl(),
    });
}

/** ExportFlow writers for the party directory. `build` runs at export time. */
export const partyListExporters = (build: () => PartyListExport): Exporters => ({
    pdf: (name: string, mode: DeliverMode) => deliverPdf(pdfHtml(build()), name, mode),
    xlsx: (name: string, mode: DeliverMode) => deliverFile({ name, mime: MIME.xlsx, data: xlsxBytes(build()) }, mode),
    csv: (name: string, mode: DeliverMode) => deliverFile({ name, mime: MIME.csv, data: csvText(build()) }, mode),
});
