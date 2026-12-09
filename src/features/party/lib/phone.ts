// nativeApp\src\features\party\lib\phone.ts

/**
 * The one phone rule for parties (form, bulk import, contacts import, restore checks).
 * Pakistani mobiles: 03001234567 or +923001234567. International: E.164, "+" and country code.
 * WhatsApp reachability can't be checked offline: a valid number is accepted and the user owns it.
 */
const PK_MOBILE_RE = /^(\+92|0)3\d{9}$/;
const E164_RE = /^\+[1-9]\d{7,14}$/;

/** Cleans what people paste or Excel produces: spaces, dashes, brackets, 00 prefix, missing leading 0. */
export function normalizePhone(raw: string) {
    let p = raw.replace(/[\s\-().]/g, "");
    if (p.startsWith("00")) p = `+${p.slice(2)}`;
    if (/^92\d{10}$/.test(p)) p = `+${p}`;
    else if (/^3\d{9}$/.test(p)) p = `0${p}`;
    return p;
}

export const isValidPhone = (normalized: string) => PK_MOBILE_RE.test(normalized) || E164_RE.test(normalized);

/** Duplicate check key: 03001234567 and +923001234567 are the same number. Empty for invalid numbers. */
export function phoneKey(raw?: string) {
    if (!raw) return "";
    const p = normalizePhone(raw);
    if (!isValidPhone(p)) return "";
    return p.startsWith("0") ? `+92${p.slice(1)}` : p;
}
