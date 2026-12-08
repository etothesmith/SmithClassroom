// node tools/bank4_test.js — bank_plus4.js: 150 harder questions, bilingual, each on a real skill
global.window = {}; const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
(0, eval)(["content.js","bank_plus.js","bank_plus2.js","bank_plus3.js","bank_plus4.js","final_review_data.js"].map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n") + ";globalThis.__P=PACKS;");
let fail = 0; const ok = (c, m, x) => { console.log((c ? "PASS " : "FAIL ") + m + (x ? "  " + JSON.stringify(x) : "")); if (!c) fail++; };
const H = window.FINAL_REVIEW.units, ids = new Set(), qs = new Map(); let dup = 0, bad = [], w = 0, hard = 0; const units = new Set();
__P.forEach(p => p.units.forEach(u => u.items.forEach(i => { if (ids.has(i.id)) dup++; ids.add(i.id);
  const k = (i.q.en || "").toLowerCase(); if (qs.has(k) && i.id[0] === "w") bad.push(i.id + " repeats " + qs.get(k)); qs.set(k, i.id);
  if (i.id[0] !== "w") return; w++; units.add(u.id); if (i.diff >= 3) hard++;
  if (i.c.en.length !== 4 || i.c.es.length !== 4 || !i.q.es || !i.why.es || i.a !== 0) bad.push(i.id + " incomplete");
  if (u.id !== "gov-u6" && !H[u.id].hints[i.topic]) bad.push(i.id + " topic " + i.topic); })));
ok(window.BANK4 && window.BANK4.count === 150 && w === 150, "150 new questions placed", {w});
ok(units.size === 21, "all 21 units get new questions"); ok(hard >= 70, "at least 70 are exam level (level 3)", {hard});
ok(dup === 0, "ids unique"); ok(bad.length === 0, "bilingual, 4 choices, real skill, no repeats", bad.slice(0, 5));
process.exit(fail ? 1 : 0);
