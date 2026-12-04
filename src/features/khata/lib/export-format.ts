// nativeApp\src\features\khata\lib\export-format.ts

/** One CSV cell. Text starting with = + - @ gets a leading ' so Excel never runs it as a formula. */
export const csvCell = (v: string | number) => {
    const s = String(v);
    const safe = typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
};

/** Rows to CSV text, with a BOM so Excel reads UTF-8 (Urdu names). */
export const toCsv = (rows: (string | number)[][]) => "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\n");

export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
