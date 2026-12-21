/* ================= Tafsir: two links on every verse, and a scholar's opening lines in the study guides =================
   1. On every verse of the Qur'an the app offers two links (Ramsey, Dec 21 2026): Sunni Tafsir opens Ibn Kathir's
      commentary on that verse on Quran.com; Shia Tafsir opens the page of al-Mīzān that covers that verse on
      almizan.org (Tawheed Institute Australia). The app shows no summary or analysis of its own: the Tafsir
      knowledge base is still being built and reviewed, and stays on the server, unseen (tafsir/).
      Quran.com has a page for every verse. al-Mīzān is published in pages of several verses, so MIZAN holds, for
      each of the 114 chapters, the page's name on almizan.org and the last verse of each of its pages (594 pages,
      read from almizan.org's own site map on Dec 21 2026; the full list is src/content/almizan_pages.txt and
      test/tafsir/links.test.mjs checks that the pages cover every verse exactly once).
   2. In a study guide: a few lines of a scholar's commentary on the focus verse, from the Quran Foundation
      (Quran.com) Content API by way of this app's server (/api/tafsir). Nothing here is written or reworded by the
      app or the Companion: it is the scholar's own opening lines, with a link to the rest. */
var MIZAN = "al-fateha|5 7;al-baqarah|5 7 20 25 27 29 33 34 39 44 46 48 61 62 74 82 88 93 99 101 103 105 107 115 117 119 123 124 129 134 141 151 152 157 158 162 167 171 176 177 179 182 185 186 187 188 189 195 203 207 210 212 213 214 215 218 220 221 223 227 242 243 252 254 255 257 260 274 281 283 284 286;al-imran|6 9 18 25 27 32 34 41 60 63 78 80 85 91 95 97 101 110 120 129 138 148 155 164 171 175 180 189 199 200;al-nisa|1 6 10 14 16 18 22 28 30 31 35 42 43 58 70 76 80 84 91 94 100 104 126 134 135 147 149 152 169 175 176;al-maidah|3 5 7 14 19 26 32 40 50 54 56 66 67 86 89 93 99 100 102 104 105 109 111 115 120;al-anam|3 11 18 20 32 36 55 73 83 90 105 113 121 127 135 150 157 160 165;al-araf|9 25 36 53 58 64 72 79 84 93 102 126 137 154 160 171 174 179 186 188 198 206;al-anfal|6 14 29 40 54 66 71 75;al-tawbah|16 24 28 35 37 48 63 74 80 96 106 110 123 129;yunus|10 14 25 30 36 45 56 70 74 93 103 109;hud|4 16 24 35 49 60 68 76 83 95 99 108 119 123;yusuf|3 6 21 34 42 57 62 82 92 102 111;al-rad|4 6 16 26 35 42 43;ibrahim|5 18 34 41 52;al-hijr|9 15 25 48 84 99;al-nahl|21 40 64 77 89 105 111 128;al-isra|1 8 22 39 55 65 72 81 100 111;al-kahf|8 26 31 46 59 82 102 108 109 110;maryam|15 40 50 57 63 65 72 80 96 98;ta-ha|8 48 79 98 114 126 135;al-anbiya|15 33 47 77 91 112;al-hajj|2 16 24 37 57 66 78;al-muminun|11 22 54 77 98 118;al-nur|10 26 34 46 57 64;al-furqan|3 20 31 40 62 77;al-shuara|9 68 104 122 140 159 175 191 227;al-naml|6 14 44 53 58 81 93;al-qasas|14 21 28 42 56 75 84 88;al-ankabut|13 40 55 60 69;al-rum|19 26 39 47 53 60;luqman|11 19 34;al-sajdah|14 30;al-ahzab|8 27 35 40 48 62 73;saba|9 21 30 54;al-fatir|1 8 14 26 38 45;ya-sin|12 32 47 65 83;al-saffat|11 70 113 132 148 182;sad|16 29 40 48 64 88;al-zumar|10 20 37 52 61 75;al-mumin|6 12 20 54 60 68 78 85;fussilat|12 25 39 54;al-shura|6 12 16 26 50 53;al-zukhruf|14 25 45 56 65 78 89;al-dukhan|8 33 59;al-jathiyah|13 19 37;al-ahqaf|14 20 28 35;muhammad|6 15 32 38;al-fath|7 10 17 28 29;al-hujarat|10 18;qaf|14 38 45;al-dhariyat|19 51 60;al-tur|10 28 44 49;al-najm|18 32 62;al-qamar|8 42 55;al-rahman|29 78;al-waqia|10 56 96;al-hadid|6 15 24 29;al-mujadilah|6 13 22;al-hashr|10 17 24;al-mumtahana|9 13;al-saff|9 14;al-jumuah|8 11;al-munafiqun|8 11;al-taghabun|10 18;al-talaq|7 12;al-tahrim|9 12;al-mulk|14 22 30;al-qalam|33 52;al-haqqah|12 37 52;al-maarij|18 35 44;nuh|24 28;al-jinn|17 28;al-muzzammil|19 20;al-muddaththir|7 31 48 56;al-qiyamah|15 40;al-insan|22 31;al-mursalat|15 50;al-naba|16 40;al-naziat|41 46;abasa|16 42;al-takwir|14 29;al-infitar|19;al-mutaffifin|21 36;al-inshiqaq|25;al-buruj|22;al-tariq|17;al-ala|19;al-ghashiyah|26;al-fajr|30;al-balad|20;al-shams|15;al-layl|21;al-duha|11;al-inshirah|8;al-tin|8;al-alaq|19;al-qadr|5;al-bayyinah|8;al-zilzal|8;al-adiyat|11;al-qariah|11;al-takathur|8;al-asr|3;al-humazah|9;al-fil|5;quraysh|4;al-maun|7;al-kawthar|3;al-kafirun|6;al-nasr|3;al-masad|5;al-ikhlas|4;al-falaq|5;al-nas|6".split(";").map(x => { const [slug, ends] = x.split("|"); return [slug, ends.split(" ").map(Number)]; });
function mizanUrl(s, a) {
  const c = MIZAN[s - 1]; if (!c) return "https://almizan.org/chapters/";
  const i = c[1].findIndex(e => a <= e); if (i < 0) return "https://almizan.org/chapters/";
  const from = i ? c[1][i - 1] + 1 : 1, to = c[1][i];
  return `https://almizan.org/chapter-${s}-${c[0]}/${from === to ? "verse-" + from : "verses-" + from + "-" + to}`;
}
var kathirUrl = (s, a) => `https://quran.com/${s}/${a}/tafsirs/en-tafisr-ibn-kathir`; /* "tafisr" is Quran.com's own spelling of this address */
/* Sunni first, as in every list of the app. Both open in a new tab, so the place in the reading is kept. */
function tafsirChips(s, a, cls) {
  cls = cls || "chip out";
  return `<a class="${cls} tfl" href="${kathirUrl(s, a)}" target="_blank" rel="noopener" data-t="sunni" aria-label="Sunni tafsir of ${s}:${a}: Ibn Kathir, on Quran.com. Opens in a new tab">Sunni Tafsir</a><a class="${cls} tfl" href="${mizanUrl(s, a)}" target="_blank" rel="noopener" data-t="shia" aria-label="Shia tafsir of ${s}:${a}: al-Mīzān, on almizan.org. Opens in a new tab">Shia Tafsir</a>`;
}
var TAFC = {}; /* "2:255|169" → what the server sent; "2:255|" is the first scholar on the list */
var TAF_WHO = [[/kathir/i, "classical, 14th century"], [/ma.?arif/i, "20th century"], [/tazkir/i, "20th century"]];
var tafFold = t => String(t || "").toLowerCase().replace(/[^a-z]/g, "");
function tafKey(focus) { const m = String(focus || "").match(/(\d{1,3}):(\d{1,3})/); return m ? `${+m[1]}:${+m[2]}` : ""; }
function tafWant() { return (S.profile && +S.profile.tafsir) || ""; }
function tafSpan(d) {
  const v = (d.verses || []).filter(k => k.split(":")[0] === d.key.split(":")[0]); if (v.length < 2) return d.key;
  const a = +v[0].split(":")[1], b = +v[v.length - 1].split(":")[1]; return b > a ? `${d.key.split(":")[0]}:${a}–${b}` : d.key;
}
function tafSection(x) {
  const key = tafKey(x.focus); if (!key) return "";
  return `<section class="card fcol" id="tafsir" data-key="${key}" style="gap:10px"><div><p class="kick">From the scholars · Tafsīr</p>
    <p class="muted small" style="margin-top:4px">A scholar’s commentary on the focus verse. Tafsīr is a scholar’s explanation, not the Qur’an itself, and scholars and schools differ. Read each as one learned voice.</p></div>
    <div id="taf-body" class="fcol" style="gap:10px" aria-live="polite">${tafBody(key)}</div>
    ${tafMore(key)}</section>`;
}
/* the full commentary on the focus verse, in each tradition, on the sites that publish it */
function tafMore(key) { const [s, a] = key.split(":").map(Number); return `<div class="fcol" id="taf-links" style="gap:6px;border-top:1px solid var(--line);padding-top:10px"><p class="muted small">Read the full commentary on Qur’an ${key}:</p><div class="chips">${tafsirChips(s, a)}</div></div>`; }
function tafBody(key) {
  if (!window.APP_PLATFORM) return `<p class="muted small">A scholar’s opening lines come from Quran.com through the published app, so they show there and not in this preview.</p>`;
  const d = TAFC[key + "|" + tafWant()];
  if (!d) return `<p class="muted dots">Opening the tafsīr</p>`;
  if (!d.ok) return `<p class="muted small">${d.reason === "not_configured" ? "Tafsīr isn’t connected on this copy of the app yet." : "The tafsīr couldn’t be opened just now. Please try again in a little while."}</p>${d.reason === "not_configured" ? "" : `<button class="mini" data-act="taf-retry" style="align-self:flex-start">Try again</button>`}`;
  const who = (TAF_WHO.find(([re]) => re.test(d.source.name)) || [])[1], by = [d.source.author && !tafFold(d.source.name).includes(tafFold(d.source.author)) ? d.source.author : "", who].filter(Boolean).join(" · ");
  const pick = d.sources.length > 1 ? `<div class="chips" role="radiogroup" aria-label="Choose a scholar">${d.sources.map(s => `<button class="chip${s.id === d.source.id ? "" : " out"}" role="radio" aria-checked="${s.id === d.source.id}" data-act="taf-pick" data-id="${s.id}">${esc(s.name.replace(/^Tafsir\s+/i, "").replace(/\s*\(.*\)\s*$/, "") || s.name)}</button>`).join("")}</div>` : "";
  if (!d.paras.length) return `${pick}<p class="muted small">${esc(d.source.name)} has no commentary listed for this verse.</p>`;
  return `${pick}<div><p class="pl" style="font-weight:600;color:var(--ink)">${esc(d.source.name)}</p><p class="muted small">${by ? esc(by) + " · " : ""}on Qur’an ${esc(tafSpan(d))}</p></div>
    <div class="reading fcol" style="gap:10px">${d.paras.map(p => p.h ? `<p style="font-weight:600;color:var(--ink)">${esc(p.t)}</p>` : p.ar ? `<p lang="ar" dir="rtl" class="arn" style="line-height:1.9">${esc(p.t)}</p>` : `<p>${esc(p.t)}</p>`).join("")}</div>
    <a class="vref" href="${esc(d.url)}" target="_blank" rel="noopener" style="align-self:flex-start">${d.more ? "Continue reading on Quran.com" : "Open it on Quran.com"}</a>
    <p class="muted small">Text from the Quran Foundation (Quran.com).</p>`;
}
async function tafLoad(force) {
  const box = $("#tafsir"); if (!box || !window.APP_PLATFORM) return;
  const key = box.dataset.key, ck = key + "|" + tafWant();
  if (force) delete TAFC[ck];
  if (!TAFC[ck]) {
    try { const d = await APP_PLATFORM.api("GET", `/api/tafsir?key=${encodeURIComponent(key)}${tafWant() ? "&id=" + tafWant() : ""}`); TAFC[ck] = d; if (d.ok) TAFC[key + "|" + d.source.id] = d; }
    catch (e) { TAFC[ck] = { ok: false, reason: "unavailable" }; }
  }
  const body = $("#taf-body"); if (body && $("#tafsir") && $("#tafsir").dataset.key === key) body.innerHTML = tafBody(key);
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=taf-pick],[data-act=taf-retry]"); if (!b) return; ev.preventDefault();
  if (b.dataset.act === "taf-retry") { const body = $("#taf-body"); if (body) body.innerHTML = `<p class="muted dots">Opening the tafsīr</p>`; return tafLoad(true); }
  const id = +b.dataset.id, k0 = $("#tafsir") && $("#tafsir").dataset.key;
  if (!id || id === tafWant()) return;
  S.profile.tafsir = id; const body = $("#taf-body"), key = $("#tafsir") && $("#tafsir").dataset.key;
  if (body && key && !TAFC[key + "|" + id]) body.innerHTML = `<p class="muted dots">Opening the tafsīr</p>`;
  Store.putProfile({ tafsir: id }).catch(() => {}); /* remembered for the next study guide */
  tafLoad();
});
