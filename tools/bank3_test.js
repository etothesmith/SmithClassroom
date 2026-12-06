// node tools/bank3_test.js — checks bank_plus3.js loads cleanly on top of the bank
global.window = {}; const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
(0, eval)(["content.js","bank_plus.js","bank_plus2.js","bank_plus3.js"].map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n") + ";globalThis.__P=PACKS;");
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const ids = new Set(); let dup = 0, z = 0, bad = 0; const per = {};
__P.forEach(p => p.units.forEach(u => u.items.forEach(i => { if (ids.has(i.id)) dup++; ids.add(i.id);
  if (i.id[0] === "z") { z++; per[u.id] = (per[u.id] || 0) + 1;
    if (i.c.en.length !== 4 || i.c.es.length !== 4 || !i.q.en || !i.q.es || !i.why.en || !i.why.es || i.a !== 0) bad++; } })));
ok(window.BANK3 && window.BANK3.count === 168, "BANK3 count 168");
ok(z === 168, "168 z-items placed"); ok(dup === 0, "ids unique"); ok(bad === 0, "every item bilingual with 4 choices");
ok(Object.keys(per).length === 21 && Object.values(per).every(n => n === 8), "8 per unit across 21 units");
process.exit(fail ? 1 : 0);
