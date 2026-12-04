// nativeApp\scripts\check-icons.mjs

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const walk = (dir) =>
    readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? walk(p) : p.endsWith(".tsx") ? [p] : [];
    });

let bad = 0;
for (const file of walk("src")) {
    const src = readFileSync(file, "utf8");
    const m = src.match(/import\s*\{([^}]*)\}\s*from\s*"lucide-react-native"/);
    if (!m) continue;
    const names = m[1]
        .split(",")
        .map((s) => s.trim().split(/\s+as\s+/).pop())
        .filter((n) => /^[A-Z]/.test(n) && n !== "LucideIcon");
    names.push("Icon");
    for (const n of names) {
        if (new RegExp(`<${n}\\b[^>]*?\\bclassName=`, "s").test(src)) {
            bad++;
            console.log(`✗ ${file}: <${n}> uses className (use <Icon color="token" />)`);
        }
    }
}
console.log(bad ? `\n${bad} icon colour problem(s)` : "icons OK");
process.exit(bad ? 1 : 0);
