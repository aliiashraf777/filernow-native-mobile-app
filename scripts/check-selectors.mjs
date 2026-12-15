// nativeApp\scripts\check-selectors.mjs

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// A Zustand selector must return a value that stays the same between renders. One that builds a new
// array or object each time (.map, .filter, { }, [ ]) makes React re-render forever ("Maximum update depth").
const walk = (dir) =>
    readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : [];
    });

const BAD = /use\w*Store\(\s*\(?\w+\)?\s*=>\s*(?:[^)]*\.(?:map|filter|slice|concat|reduce|flatMap)\(|\(?\s*[{[])/;

let bad = 0;
for (const file of walk("src")) {
    readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
            if (BAD.test(line)) {
                bad++;
                console.log(`✗ ${file}:${i + 1}: selector builds a new value on every render. Select the raw slice, then derive it in the component.`);
            }
        });
}
console.log(bad ? `\n${bad} selector problem(s)` : "selectors OK");
process.exit(bad ? 1 : 0);
