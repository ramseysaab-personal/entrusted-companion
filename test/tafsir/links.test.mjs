// The two tafsir links on every verse (src/views_tafsir.js): Ibn Kathir on Quran.com, al-Mizan on almizan.org.
// Run with: npm run test:tafsir
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const src = fs.readFileSync(path.join(ROOT, "src/views_tafsir.js"), "utf8");
const head = src.slice(src.indexOf("var MIZAN ="), src.indexOf("function tafsirChips"));
const { MIZAN, mizanUrl, kathirUrl } = new Function(head + "; return { MIZAN, mizanUrl, kathirUrl };")();
const quran = JSON.parse(fs.readFileSync(path.join(ROOT, "public/data/quran.json"), "utf8"));
const count = Object.fromEntries(quran.surahs.map(s => [s[0], s[4]]));

test("al-Mizan: 114 chapters, and their pages cover every verse exactly once", () => {
  assert.equal(MIZAN.length, 114);
  let pages = 0, verses = 0;
  MIZAN.forEach(([slug, ends], i) => {
    assert.match(slug, /^[a-z-]+$/);
    let last = 0; for (const e of ends) { assert.ok(e > last, `chapter ${i + 1}: ${e} after ${last}`); last = e; pages++; }
    assert.equal(last, count[i + 1], `chapter ${i + 1} ends at its last verse`); verses += last;
  });
  assert.equal(pages, 594); assert.equal(verses, 6236);
});
test("al-Mizan: the string in the app is the list read from almizan.org's site map", () => {
  const rows = fs.readFileSync(path.join(ROOT, "src/content/almizan_pages.txt"), "utf8").trim().split("\n").map(l => l.split("|"));
  assert.equal(rows.length, 114);
  rows.forEach(([n, slug, groups], i) => {
    assert.equal(+n, i + 1); assert.equal(slug, MIZAN[i][0]);
    assert.deepEqual(groups.split(" ").map(g => +g.split("-").pop()), MIZAN[i][1]);
    for (const g of groups.split(" ")) { const [a, b] = g.split("-").map(Number); assert.equal(mizanUrl(i + 1, a), `https://almizan.org/chapter-${n}-${slug}/${b ? `verses-${a}-${b}` : `verse-${a}`}`); }
  });
});
test("al-Mizan: single-verse pages, first and last verses, and a verse that does not exist", () => {
  assert.equal(mizanUrl(2, 255), "https://almizan.org/chapter-2-al-baqarah/verse-255");
  assert.equal(mizanUrl(2, 128), "https://almizan.org/chapter-2-al-baqarah/verses-125-129");
  assert.equal(mizanUrl(1, 1), "https://almizan.org/chapter-1-al-fateha/verses-1-5");
  assert.equal(mizanUrl(114, 6), "https://almizan.org/chapter-114-al-nas/verses-1-6");
  assert.equal(mizanUrl(73, 20), "https://almizan.org/chapter-73-al-muzzammil/verse-20");
  assert.equal(mizanUrl(2, 287), "https://almizan.org/chapters/");
  assert.equal(mizanUrl(115, 1), "https://almizan.org/chapters/");
});
test("al-Mizan: every address the research recorded for a verse is the one the app builds", { skip: !fs.existsSync(path.join(ROOT, "private_data/tafsir_master.json")) }, () => {
  const T = JSON.parse(fs.readFileSync(path.join(ROOT, "private_data/tafsir_master.json"), "utf8")).tabs.Commentary, h = T[0];
  let n = 0;
  for (const r of T.slice(1)) { const url = r[h.indexOf("Source URL")] || ""; if (!url.includes("almizan.org")) continue;
    const [s, a] = r[h.indexOf("Verse")].split(":").map(x => parseInt(x, 10)); assert.equal(mizanUrl(s, a), url.split("#")[0], r[h.indexOf("Verse")]); n++; }
  assert.equal(n, 517);
});
test("Quran.com: Ibn Kathir's page for a verse", () => {
  assert.equal(kathirUrl(2, 128), "https://quran.com/2/128/tafsirs/en-tafisr-ibn-kathir");
  assert.equal(kathirUrl(114, 6), "https://quran.com/114/6/tafsirs/en-tafisr-ibn-kathir");
});
