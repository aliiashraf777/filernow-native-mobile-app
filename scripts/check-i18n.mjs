// nativeApp\scripts\check-i18n.mjs

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = "src/i18n/locales";
const base = "en";
const langs = readdirSync(root).filter((d) => d !== base);

const keys = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" && !Array.isArray(v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
const load = (lang, file) => keys(JSON.parse(readFileSync(join(root, lang, file), "utf8")));

let bad = 0;
for (const file of readdirSync(join(root, base))) {
  const ref = load(base, file);
  for (const lang of langs) {
    let got;
    try {
      got = load(lang, file);
    } catch {
      console.log(`✗ ${lang}/${file} missing or invalid`);
      bad++;
      continue;
    }
    const missing = ref.filter((k) => !got.includes(k));
    const extra = got.filter((k) => !ref.includes(k));
    const order = !missing.length && !extra.length && ref.some((k, i) => k !== got[i]);
    if (missing.length || extra.length || order) {
      bad++;
      console.log(`✗ ${lang}/${file}`);
      missing.forEach((k) => console.log(`   missing: ${k}`));
      extra.forEach((k) => console.log(`   extra:   ${k}`));
      if (order) console.log("   same keys, different order");
    }
  }
}
console.log(bad ? `\n${bad} problem file(s)` : "i18n OK");
process.exit(bad ? 1 : 0);