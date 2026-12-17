/* ================= Pictures on an entry =================
   Up to four per entry. Each is shrunk on the phone before it is sent (longest side 1600px, JPEG,
   usually a few hundred KB) with a small thumbnail. On the live app they are kept privately on the
   server (/api/photos) and fetched only for their owner; the admin console never shows them.
   In the Claude preview there is no server, so only the small thumbnail is kept inside the entry.
   The Companion cannot see pictures yet; it is told how many are attached so it can say so. */
var PHOTO = { max: 4, side: 1600, pending: [], urls: new Map(), busy: false };
function photoBlob(c, q) { return new Promise(ok => c.toBlob(ok, "image/jpeg", q)); }
async function photoShrink(file) {
  let src = null;
  if (window.createImageBitmap) { try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { try { src = await createImageBitmap(file); } catch (x) {} } }
  if (!src) src = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("unreadable")); i.src = URL.createObjectURL(file); });
  const W = src.width || src.naturalWidth, H = src.height || src.naturalHeight; if (!W || !H) throw new Error("unreadable");
  const draw = max => { const k = Math.min(1, max / Math.max(W, H)); const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k)); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return c; };
  let c = draw(PHOTO.side), full = await photoBlob(c, .8);
  if (full && full.size > 1100000) { c = draw(1280); full = await photoBlob(c, .68); }
  const thumb = await photoBlob(draw(360), .7);
  if (!full || !thumb) throw new Error("unreadable");
  return { full, thumb, w: c.width, h: c.height, url: URL.createObjectURL(thumb) };
}
function photoB64(blob) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = no; r.readAsDataURL(blob); }); }
function photoDataUrl(blob) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(blob); }); }
/* the button and the chosen pictures on New entry */
function photoAddButton() { return `<button type="button" class="fb" data-act="photo-add" aria-label="Add a picture" title="Add a picture">${svg("image", 20)}</button><input type="file" id="ph-file" accept="image/*" multiple hidden>`; }
function photoPending() {
  if (!PHOTO.pending.length && !PHOTO.busy) return "";
  return `<div class="phs" aria-label="Pictures to add">${PHOTO.pending.map((p, i) => `<span class="ph"><img src="${p.url}" alt="Picture ${i + 1}"><button type="button" class="phx" data-act="photo-drop" data-i="${i}" aria-label="Remove picture ${i + 1}">${svg("x", 14, 2.4)}</button></span>`).join("")}${PHOTO.busy ? `<span class="ph wait"><span class="dots"></span></span>` : ""}</div>`;
}
/* send the chosen pictures for a new entry; returns what the entry should remember about them */
async function photoSave(entryId) {
  const out = [], P = window.APP_PLATFORM; const list = PHOTO.pending; PHOTO.pending = [];
  for (const p of list) {
    try {
      if (P && P.api) { const j = await P.api("POST", "/api/photos", { entry_id: entryId, data: await photoB64(p.full), thumb: await photoB64(p.thumb), w: p.w, h: p.h }); if (j && j.id) { PHOTO.urls.set(j.id + "|t", p.url); out.push({ id: j.id, w: p.w, h: p.h }); } }
      else out.push({ id: "local-" + Math.random().toString(36).slice(2, 9), w: p.w, h: p.h, data: await photoDataUrl(p.thumb) });
    } catch (e) { toast((e && e.message) || "A picture couldn’t be added."); }
  }
  return out;
}
/* the pictures on a saved entry */
function photoStrip(e) {
  const ps = (e && e.photos) || []; if (!ps.length) return "";
  return `<div class="phs" aria-label="Pictures">${ps.map((p, i) => `<button type="button" class="ph" data-act="photo-open" data-id="${e.id}" data-i="${i}" aria-label="Open picture ${i + 1}"><img ${p.data ? `src="${p.data}"` : `data-photo="${esc(p.id)}" data-thumb="1"`} alt="Picture ${i + 1}"></button>`).join("")}</div>`;
}
async function photoUrl(id, thumb) {
  const k = id + (thumb ? "|t" : "|f"); if (PHOTO.urls.has(k)) return PHOTO.urls.get(k);
  const P = window.APP_PLATFORM; if (!P || !P.api) return "";
  const r = await P.api("GET", "/api/photos/" + encodeURIComponent(id) + (thumb ? "?thumb=1" : ""), undefined, { raw: true }); if (!r.ok) return "";
  const u = URL.createObjectURL(await r.blob()); PHOTO.urls.set(k, u); return u;
}
function photoFill() { document.querySelectorAll("img[data-photo]:not([src])").forEach(async img => { if (img.dataset.loading) return; img.dataset.loading = "1"; try { const u = await photoUrl(img.dataset.photo, !!img.dataset.thumb); if (u) img.src = u; } catch (e) {} }); }
new MutationObserver(() => { clearTimeout(PHOTO.ft); PHOTO.ft = setTimeout(photoFill, 30); }).observe(document.documentElement, { childList: true, subtree: true });
/* one picture, large */
function photoClose() { const v = document.getElementById("ph-view"); if (v) v.remove(); }
async function photoOpen(e, i) {
  const p = (e.photos || [])[i]; if (!p) return; photoClose();
  const v = document.createElement("div"); v.id = "ph-view"; v.setAttribute("role", "dialog"); v.setAttribute("aria-label", "Picture");
  v.innerHTML = `<img alt="Picture ${i + 1}" src="${p.data || PHOTO.urls.get(p.id + "|t") || ""}"><div class="row" style="gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn sec" style="width:auto" data-act="photo-close">Close</button><button class="btn ghost" style="width:auto;color:#fff" data-act="photo-remove" data-id="${e.id}" data-i="${i}">Remove from this entry</button></div>`;
  document.body.appendChild(v);
  if (!p.data) { try { const u = await photoUrl(p.id, false); const img = v.querySelector("img"); if (u && img) img.src = u; } catch (x) {} }
}
document.addEventListener("click", async ev => {
  const t = ev.target.closest && ev.target.closest("[data-act^=photo-]"); if (!t) { if (ev.target.id === "ph-view") photoClose(); return; }
  const a = t.dataset.act; ev.preventDefault();
  if (a === "photo-add") { if (PHOTO.pending.length >= PHOTO.max) { toast(`An entry can hold up to ${PHOTO.max} pictures.`); return; } const f = document.getElementById("ph-file"); if (f) f.click(); }
  else if (a === "photo-drop") { const p = PHOTO.pending.splice(+t.dataset.i, 1)[0]; if (p) URL.revokeObjectURL(p.url); render(); }
  else if (a === "photo-open") { const e = byId(t.dataset.id); if (e) photoOpen(e, +t.dataset.i); }
  else if (a === "photo-close") photoClose();
  else if (a === "photo-remove") {
    if (t.dataset.sure !== "1") { t.dataset.sure = "1"; t.textContent = "Tap again to remove it"; return; }
    const e = byId(t.dataset.id); if (!e) return; const p = (e.photos || []).splice(+t.dataset.i, 1)[0]; photoClose();
    if (p && !p.data && window.APP_PLATFORM && window.APP_PLATFORM.api) { try { await window.APP_PLATFORM.api("DELETE", "/api/photos/" + encodeURIComponent(p.id)); } catch (x) {} }
    await Store.putEntry(e); render();
  }
});
document.addEventListener("change", async ev => {
  const f = ev.target; if (!f || f.id !== "ph-file") return;
  const files = [...(f.files || [])].filter(x => /^image\//.test(x.type) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(x.name)); f.value = "";
  const room = PHOTO.max - PHOTO.pending.length; if (files.length > room) toast(`An entry can hold up to ${PHOTO.max} pictures.`);
  const w = document.getElementById("w-text"); if (w) S.draft = w.value;
  PHOTO.busy = true; render();
  for (const file of files.slice(0, Math.max(0, room))) { try { PHOTO.pending.push(await photoShrink(file)); } catch (e) { toast("That picture couldn’t be read."); } }
  PHOTO.busy = false; render();
});
document.addEventListener("keydown", ev => { if (ev.key === "Escape") photoClose(); });
