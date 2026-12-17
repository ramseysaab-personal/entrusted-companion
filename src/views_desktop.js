/* ---------- wide screens: one codebase that adapts ----------
   At 1024px and wider the bottom tabs become a left sidebar (CSS), Chat shows past
   conversations in a left column beside the conversation, and reading pages put the
   reading beside the reflection. Crossing the breakpoint re-renders once. */
var WIDE_Q = (() => { try { return matchMedia("(min-width: 1024px)"); } catch (e) { return { matches: false }; } })();
function isWide() { return !!WIDE_Q.matches; }
function convList(r) {
  const cur = r.startsWith("entry-") ? r.slice(6) : "";
  const es = S.entries.filter(e => !e.hidden && (!e.archived || e.id === cur));
  const pins = es.filter(e => e.pinned), rest = es.filter(e => !e.pinned);
  const when = t => { const d = new Date(t); const now = new Date(); return d.toDateString() === now.toDateString() ? fmtTime(t) : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" }); };
  const row = e => `<a class="cv${e.id === cur ? " on" : ""}" href="#entry-${e.id}"${e.id === cur ? ' aria-current="page"' : ""}><span class="cv-t">${esc(e.title || firstWords(e.text || "") || "Untitled")}</span><span class="cv-d">${esc(when(e.created))}${e.thread && e.thread.length ? ` · ${e.thread.filter(m => !m.syn).length} messages` : ""}</span></a>`;
  return `<div class="row" style="padding:2px 6px 8px"><p class="kick sp">Your conversations</p><a class="ib xs" href="#write" aria-label="New entry" title="New entry">${svg("plus", 16)}</a></div>
  ${pins.length ? `<p class="cv-h">${svg("tack", 12)} Pinned</p>${pins.map(row).join("")}<p class="cv-h">Recent</p>` : ""}
  ${rest.length ? rest.map(row).join("") : pins.length ? "" : `<p class="muted small" style="padding:8px 12px">Nothing here yet. Write your first entry and it will appear here.</p>`}`;
}
(() => { const go = () => { if (typeof render === "function" && S.loaded) render(); };
  if (WIDE_Q.addEventListener) WIDE_Q.addEventListener("change", go); else if (WIDE_Q.addListener) WIDE_Q.addListener(go); })();
