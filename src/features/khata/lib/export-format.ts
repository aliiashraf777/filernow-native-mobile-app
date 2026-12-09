// nativeApp\src\features\khata\lib\export-format.ts

import { colors } from "@/theme/tokens";

/** One CSV cell. Text starting with = + - @ gets a leading ' so Excel never runs it as a formula. */
export const csvCell = (v: string | number) => {
    const s = String(v);
    const safe = typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
};

/** Rows to CSV text, with a BOM so Excel reads UTF-8 (Urdu names). */
export const toCsv = (rows: (string | number)[][]) => "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\n");

export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type PdfTable = {
    title: string;
    subtitle: string;
    brand: string;
    date: string;
    boxes: { label: string; value: string; color?: string }[];
    head: string[];
    /** Column indexes aligned to the end (amounts). */
    endColumns?: number[];
    rows: string[][];
    footer: string;
    rtl?: boolean;
};

/** A simple branded A4 table document for expo-print. Every cell is escaped here. */
export function pdfTableHtml({ title, subtitle, brand, date, boxes, head, endColumns = [], rows, footer, rtl }: PdfTable) {
    const cls = (i: number) => (endColumns.includes(i) ? ' class="r"' : "");
    const cells = (row: string[], tag: "th" | "td") => row.map((c, i) => `<${tag}${cls(i)}>${escapeHtml(c)}</${tag}>`).join("");
    return `<html dir="${rtl ? "rtl" : "ltr"}"><head><meta charset="utf-8"/><style>
body{font-family:Helvetica,Arial,sans-serif;color:${colors["text-dark"]};margin:0;padding:0 28px 28px}
.band{background:${colors.primary};color:${colors.surface};margin:0 -28px 20px;padding:20px 28px;display:flex;justify-content:space-between}
.band h1{margin:0 0 4px;font-size:20px}.band p{margin:0;font-size:11px;opacity:.9}
.boxes{display:flex;gap:10px;margin-bottom:18px}
.box{flex:1;border:1px solid ${colors["border-clr"]};border-radius:8px;padding:10px 12px;background:${colors["card-bg-clr"]}}
.box small{display:block;font-size:9px;color:${colors["text-secondary-muted"]};margin-bottom:6px}.box b{font-size:15px}
table{width:100%;border-collapse:collapse;font-size:11px}
th{background:${colors["text-dark"]};color:${colors.surface};text-align:start;padding:8px}td{padding:7px 8px;border-bottom:1px solid ${colors["border-clr"]}}
.r{text-align:end}
.foot{margin-top:18px;font-size:9px;color:${colors["text-secondary-muted"]};text-align:center}
</style></head><body>
<div class="band"><div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(subtitle)}</p></div><div><p>${escapeHtml(brand)}</p><p>${escapeHtml(date)}</p></div></div>
<div class="boxes">${boxes
        .map((b) => `<div class="box"><small>${escapeHtml(b.label)}</small><b${b.color ? ` style="color:${b.color}"` : ""}>${escapeHtml(b.value)}</b></div>`)
        .join("")}</div>
<table><thead><tr>${cells(head, "th")}</tr></thead><tbody>${rows.map((r) => `<tr>${cells(r, "td")}</tr>`).join("")}</tbody></table>
<div class="foot">${escapeHtml(footer)}</div>
</body></html>`;
}
