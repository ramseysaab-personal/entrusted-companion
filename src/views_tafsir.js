/* ================= Tafsir in the Qur'an study guides =================
   A few lines of a scholar's commentary on the guide's focus verse, from the Quran Foundation
   (Quran.com) Content API by way of this app's server (/api/tafsir). Nothing here is written or
   reworded by the app or the Companion: it is the scholar's own opening lines, with a link to the rest. */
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
    <p class="muted small" style="margin-top:4px">A scholar’s commentary on the focus verse, and on the chapter. Tafsīr is a scholar’s explanation, not the Qur’an itself, and scholars and schools differ. Read each as one learned voice.</p></div>
    <div id="taf-body" class="fcol" style="gap:10px" aria-live="polite">${tafBody(key)}</div></section>`;
}
function tafBody(key) {
  const fallback = `<a class="vref" href="https://quran.com/${key.replace(":", "/")}" target="_blank" rel="noopener" style="align-self:flex-start">Open Qur’an ${key} on Quran.com</a>`;
  if (!window.APP_PLATFORM) return `<p class="muted small">Tafsīr comes from Quran.com through the published app, so it shows there and not in this preview.</p>${fallback}`;
  const d = TAFC[key + "|" + tafWant()], dbChips = typeof exStudyChips === "function" ? exStudyChips(key) : "", dbSel = typeof EXT !== "undefined" && EXT[key];
  const more = `<button class="btn sec" data-act="explore" data-r="${key}" data-v="understand" id="taf-explore">Explore this verse</button>`;
  if (dbSel) return `<div class="chips" role="radiogroup" aria-label="Choose a scholar">${d && d.ok ? d.sources.map(s => `<button class="chip out" role="radio" aria-checked="false" data-act="taf-pick" data-id="${s.id}">${esc(s.name.replace(/^Tafsir\s+/i, "").replace(/\s*\(.*\)\s*$/, "") || s.name)}</button>`).join("") : `<button class="chip out" role="radio" aria-checked="false" data-act="taf-pick" data-id="${tafWant() || 0}">Quran.com</button>`}${dbChips}</div>${exStudyBody(key)}`;
  if (!d) return `<p class="muted dots">Opening the tafsīr</p>`;
  if (!d.ok) return `<p class="muted small">${d.reason === "not_configured" ? "Tafsīr isn’t connected on this copy of the app yet." : "The tafsīr couldn’t be opened just now. Please try again in a little while."}</p>${d.reason === "not_configured" ? "" : `<button class="mini" data-act="taf-retry" style="align-self:flex-start">Try again</button>`}${fallback}`;
  const who = (TAF_WHO.find(([re]) => re.test(d.source.name)) || [])[1], by = [d.source.author && !tafFold(d.source.name).includes(tafFold(d.source.author)) ? d.source.author : "", who].filter(Boolean).join(" · ");
  const pick = d.sources.length > 1 || dbChips ? `<div class="chips" role="radiogroup" aria-label="Choose a scholar">${d.sources.map(s => `<button class="chip${s.id === d.source.id ? "" : " out"}" role="radio" aria-checked="${s.id === d.source.id}" data-act="taf-pick" data-id="${s.id}">${esc(s.name.replace(/^Tafsir\s+/i, "").replace(/\s*\(.*\)\s*$/, "") || s.name)}</button>`).join("")}${dbChips}</div>` : "";
  if (!d.paras.length) return `${pick}<p class="muted small">${esc(d.source.name)} has no commentary listed for this verse.</p>${fallback}${more}`;
  return `${pick}<div><p class="pl" style="font-weight:600;color:var(--ink)">${esc(d.source.name)}</p><p class="muted small">${by ? esc(by) + " · " : ""}on Qur’an ${esc(tafSpan(d))}</p></div>
    <div class="reading fcol" style="gap:10px">${d.paras.map(p => p.h ? `<p style="font-weight:600;color:var(--ink)">${esc(p.t)}</p>` : p.ar ? `<p lang="ar" dir="rtl" class="arn" style="line-height:1.9">${esc(p.t)}</p>` : `<p>${esc(p.t)}</p>`).join("")}</div>
    <a class="vref" href="${esc(d.url)}" target="_blank" rel="noopener" style="align-self:flex-start">${d.more ? "Continue reading on Quran.com" : "Open it on Quran.com"}</a>
    <p class="muted small">Text from the Quran Foundation (Quran.com).</p>${more}`;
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
  if (typeof EXT !== "undefined" && k0 && EXT[k0]) { EXT[k0] = ""; if (!id || id === tafWant() || id === (TAFC[k0 + "|" + tafWant()] || { source: {} }).source.id) { const bd = $("#taf-body"); if (bd) bd.innerHTML = tafBody(k0); return; } }
  if (!id || id === tafWant()) return;
  S.profile.tafsir = id; const body = $("#taf-body"), key = $("#tafsir") && $("#tafsir").dataset.key;
  if (body && key && !TAFC[key + "|" + id]) body.innerHTML = `<p class="muted dots">Opening the tafsīr</p>`;
  Store.putProfile({ tafsir: id }).catch(() => {}); /* remembered for the next study guide */
  tafLoad();
});
