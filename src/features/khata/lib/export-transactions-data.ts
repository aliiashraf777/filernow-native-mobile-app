// nativeApp\src\features\khata\lib\export-transactions-data.ts

import * as XLSX from "xlsx";

import { cashFlow, debtBalances, debtTotals, ownAmounts, pkr } from "@/features/khata/lib/debt";
import { escapeHtml as esc, toCsv } from "@/features/khata/lib/export-format";
import type { IExpenseEntry } from "@/features/khata/types/types";
import { entryTime } from "@/lib/date-format";
import { type DeliverMode, type Exporters, MIME, deliverFile, deliverPdf } from "./export-file";
import { colors } from "@/theme/tokens";

export type TransactionsExport = {
    title: string;
    entries: IExpenseEntry[];
    categoryLabel: (id: string) => string;
    partyName: (id?: string) => string;
    cardLabel: (id?: string) => string;
    /** settledByDaily of ALL entries, so a filtered export still counts only each payment's own part. */
    settled?: Map<string, number>;
};

type Row = {
    date: string;
    time: string;
    type: IExpenseEntry["kind"];
    subject: string;
    category: string;
    party: string;
    card: string;
    amount: number;
    note: string;
    /** true = adds to your cash (income, or a "You Got" udhaar type). */
    // credit: boolean;
    /** Cash effect: 1 money in, -1 money out, 0 none (forgiven udhaar). */
    flow: 1 | -1 | 0;
};

const HEAD = ["Date", "Time", "Type", "Subject", "Category", "Party", "Card", "Amount", "Note"];

const rowsOf = (i: TransactionsExport): Row[] =>
    i.entries.map((e) => ({
        date: e.date.slice(0, 10),
        time: entryTime(e),
        type: e.kind,
        subject: e.subject,
        category: i.categoryLabel(e.categoryId),
        party: i.partyName(e.partyId),
        card: e.kind === "debt" ? "" : i.cardLabel(e.cardId),
        amount: e.amount,
        note: e.description ?? "",
        // credit: e.kind === "income" || debtSign(e) < 0,
        flow: cashFlow(e)
    }));
const asArray = (r: Row) => [r.date, r.time, r.type, r.subject, r.category, r.party, r.card, r.amount, r.note];

// Udhaar-only exports (every row is debt) get Get/Give totals instead of Income/Expense.
const isUdhaar = (entries: IExpenseEntry[]) => entries.length > 0 && entries.every((e) => e.kind === "debt");

function totals(entries: IExpenseEntry[], settled?: Map<string, number>) {
    if (isUdhaar(entries)) {
        const { youWillGet, youWillGive } = debtTotals(debtBalances(entries));
        return { labels: ["You Will Get", "You Will Give", "Net (Get - Give)"], first: youWillGet, second: youWillGive, net: youWillGet - youWillGive };
    }
    // a settled share is udhaar, not income or expense (the rows still show the full payment)
    const own = ownAmounts(entries, settled);
    const sum = (k: IExpenseEntry["kind"]) => own.filter((e) => e.kind === k).reduce((s, e) => s + e.amount, 0);
    const income = sum("income");
    const expense = sum("expense");
    return { labels: ["Total Income", "Total Expense", "Net (Income - Expense)"], first: income, second: expense, net: income - expense };
}

const summaryRows = (entries: IExpenseEntry[], settled?: Map<string, number>) => {
    const t = totals(entries, settled);
    return [
        ["", "", "", t.labels[0], "", "", "", t.first, ""],
        ["", "", "", t.labels[1], "", "", "", t.second, ""],
        ["", "", "", t.labels[2], "", "", "", t.net, ""],
    ];
};

/* ------------------------------ CSV ------------------------------ */
function csvText(i: TransactionsExport) {
    return toCsv([HEAD, ...rowsOf(i).map(asArray), [], ...summaryRows(i.entries, i.settled)]);
}

/* ------------------------------ XLSX ------------------------------ */
function xlsxBytes(i: TransactionsExport) {
    const ws = XLSX.utils.aoa_to_sheet([
        [i.title],
        ["Exported", new Date().toLocaleDateString("en-GB")],
        [],
        HEAD,
        ...rowsOf(i).map(asArray),
        [],
        ...summaryRows(i.entries, i.settled),
    ]);
    ws["!cols"] = [{ wch: 12 }, { wch: 8 }, { wch: 10 }, { wch: 28 }, { wch: 20 }, { wch: 20 }, { wch: 16 }, { wch: 14 }, { wch: 30 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));
}

/* ------------------------------ PDF ------------------------------ */
function pdfHtml(i: TransactionsExport) {
    // const { income, expense, net } = totals(i.entries);
    const { labels, first, second, net } = totals(i.entries, i.settled);
    
    // Udhaar: "You will get" is money you GAVE out, so it is red; "You will give" is green. Daily keeps income green / expense red.
    const udhaar = isUdhaar(i.entries);
    const firstColor = udhaar ? colors.danger : colors.success;
    const secondColor = udhaar ? colors.success : colors.danger;

    const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

    const body = rowsOf(i)
        .map((r) => {
            const sign = r.flow > 0 ? "+" : r.flow < 0 ? "-" : "";
            const cls = r.flow > 0 ? "inc" : r.flow < 0 ? "exp" : "";
            return (
                `<tr><td>${esc(r.date)}</td><td>${esc(r.subject)}</td><td style="text-transform:capitalize">${r.type}</td>` +
                `<td>${esc(r.category)}</td><td class="r ${cls}">${sign}${pkr(r.amount)}</td></tr>`
            );
        })
        .join("");

    // Daily exports list udhaar rows but totals only cover income/expense: say so instead of leaving it implicit
    const note = !isUdhaar(i.entries) && i.entries.some((e) => e.kind === "debt") ? " • Udhaar entries are listed but not counted in the totals" : "";

    return `<html><head><meta charset="utf-8"/><style>
body{font-family:Helvetica,Arial,sans-serif;color:${colors["text-dark"]};margin:0;padding:0 28px 28px}
.band{background:${colors.primary};color:#fff;margin:0 -28px 20px;padding:20px 28px;display:flex;justify-content:space-between}
.band h1{margin:0 0 4px;font-size:20px}.band p{margin:0;font-size:11px;opacity:.9}.band .r{text-align:right}
.boxes{display:flex;gap:10px;margin-bottom:18px}
.box{flex:1;border:1px solid ${colors["border-clr"]};border-radius:8px;padding:10px 12px;background:#F9FAFB}
.box small{display:block;font-size:9px;color:#6B7280;letter-spacing:.5px;margin-bottom:6px}.box b{font-size:15px}
table{width:100%;border-collapse:collapse;font-size:11px}
th{background:#1F2937;color:#fff;text-align:left;padding:8px}td{padding:7px 8px;border-bottom:1px solid #EEE}
tr:nth-child(even) td{background:#F9FAFB}.r{text-align:right}th.r{text-align:right}
.inc{color:${colors.success};font-weight:bold}.exp{color:${colors.danger};font-weight:bold}
.foot{margin-top:18px;font-size:9px;color:#6B7280;text-align:center}
</style></head><body>
<div class="band"><div><h1>${esc(i.title)}</h1><p>${i.entries.length} transactions</p></div>
<div class="r"><p>FilerNow Digital Khata</p><p>${today}</p></div></div>
<div class="boxes">
<div class="box"><small>${labels[0].toUpperCase()}</small><b style="color:${firstColor}">${pkr(first)}</b></div>
<div class="box"><small>${labels[1].toUpperCase()}</small><b style="color:${secondColor}">${pkr(second)}</b></div>
<div class="box"><small>NET</small><b>${net < 0 ? "-" : ""}${pkr(Math.abs(net))}</b></div></div>
<table><thead><tr><th>Date</th><th>Subject</th><th>Type</th><th>Category</th><th class="r">Amount</th></tr></thead>
<tbody>${body}</tbody></table>
<div class="foot">Computer-generated statement • FilerNow Digital Khata${note}</div>
</body></html>`;
}

export const exportTransactionsCsv = (i: TransactionsExport, name: string, mode?: DeliverMode) =>
    deliverFile({ name, mime: MIME.csv, data: csvText(i) }, mode);
export const exportTransactionsXlsx = (i: TransactionsExport, name: string, mode?: DeliverMode) =>
    deliverFile({ name, mime: MIME.xlsx, data: xlsxBytes(i) }, mode);
export const exportTransactionsPdf = (i: TransactionsExport, name: string, mode?: DeliverMode) =>
    deliverPdf(pdfHtml(i), name, mode);

/** ExportFlow writers for a transactions list. `build` runs at export time. */
export const transactionExporters = (build: () => TransactionsExport): Exporters => ({
    pdf: (name: string, mode: DeliverMode) => exportTransactionsPdf(build(), name, mode),
    xlsx: (name: string, mode: DeliverMode) => exportTransactionsXlsx(build(), name, mode),
    csv: (name: string, mode: DeliverMode) => exportTransactionsCsv(build(), name, mode),
});
