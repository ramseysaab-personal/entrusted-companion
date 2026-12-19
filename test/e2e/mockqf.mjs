// A stand-in for the Quran Foundation API, for tests only. The "commentary" below is placeholder text written for the test.
import http from "node:http";
const log = [];
const lorem = n => Array.from({ length: n }, (_, i) => `Test sentence number ${i + 1} of the stand-in commentary, written only to check the layout.`).join(" ");
const T = {
  "169|2:261": { verses: { "2:261": { id: 262 } }, slug: "en-tafisr-ibn-kathir", text: `<h2>Stand-in heading: the virtue of the verse</h2><p>Stand-in opening paragraph for the first scholar &mdash; it isn&rsquo;t real commentary.<sup foot_note="1">1</sup> It has two sentences.</p><div class="text_uthmani arabic">ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ</div><p>${lorem(4)}</p><p>${lorem(12)}</p><h2>A later heading that must not show</h2><p>Later text that must not show.</p>` },
  "168|2:261": { verses: { "2:261": { id: 262 } }, slug: "en-tafsir-maarif-ul-quran", text: `<p>${lorem(30)}</p>` },
  "817|2:261": { verses: { "2:260": { id: 261 }, "2:261": { id: 262 }, "2:262": { id: 263 } }, slug: "tazkirul-quran-en", text: "" },
  "817|2:260": { verses: { "2:260": { id: 261 }, "2:261": { id: 262 }, "2:262": { id: 263 } }, slug: "tazkirul-quran-en", text: `<p>Short stand-in note for the third scholar. It covers three verses at once.</p>` },
  "169|1:5": { verses: { "1:5": { id: 5 } }, slug: "en-tafisr-ibn-kathir", text: `<p>Stand-in commentary on the first surah. Short and whole.</p>` },
};
let fail = 0, legacy = false;
http.createServer((req, res) => {
  let body = ""; req.on("data", c => body += c); req.on("end", () => {
    const u = new URL(req.url, "http://x"); const send = (code, j) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(j)); };
    log.push(req.method + " " + u.pathname + (u.search || "") + (body ? " " + decodeURIComponent(body) : ""));
    if (u.pathname === "/_log") return send(200, log);
    if (u.pathname === "/_legacy") { legacy = u.searchParams.get("on") === "1"; return send(200, { legacy }); }
    if (u.pathname === "/_fail") { fail = +u.searchParams.get("n") || 0; return send(200, { fail }); }
    if (u.pathname === "/oauth2/token") {
      const scope = new URLSearchParams(body).get("scope");
      if (!/^Basic /.test(req.headers.authorization || "")) return send(401, { error: "invalid_client" });
      if (legacy && scope === "content.tafsirs.read") return send(400, { error: "invalid_scope", error_description: "not granted" });
      if (!legacy && scope === "content") return send(400, { error: "invalid_scope", error_description: "not granted" });
      return send(200, { access_token: "tok-" + scope.replace(/\W/g, "_"), expires_in: 3600, scope });
    }
    if (!req.headers["x-auth-token"] || !req.headers["x-client-id"]) return send(401, { message: "no token" });
    const p = u.pathname.replace("/content/api/v4", "");
    if (p === "/chapters") return send(200, { chapters: [] });
    if (!(legacy ? /^tok-content$/ : /tafsirs_read/).test(req.headers["x-auth-token"])) return send(403, { message: "insufficient scope" });
    if (p === "/resources/tafsirs") return send(200, { tafsirs: [
      { id: 14, name: "Tafsir Ibn Kathir", author_name: "Hafiz Ibn Kathir", slug: "ar-tafsir-ibn-kathir", language_name: "arabic", translated_name: { name: "Tafsir Ibn Kathir", language_name: "english" } },
      { id: 817, name: "Tazkirul Quran(Maulana Wahiduddin Khan)", author_name: "Maulana Wahid Uddin Khan", slug: "tazkirul-quran-en", language_name: "english", translated_name: { name: "Tazkirul Quran(Maulana Wahiduddin Khan)", language_name: "english" } },
      { id: 168, name: "Ma'arif al-Qur'an", author_name: "Mufti Muhammad Shafi", slug: "en-tafsir-maarif-ul-quran", language_name: "english", translated_name: { name: "Ma'arif al-Qur'an", language_name: "english" } },
      { id: 169, name: "Tafsir Ibn Kathir", author_name: "Hafiz Ibn Kathir", slug: "en-tafisr-ibn-kathir", language_name: "english", translated_name: { name: "Ibn Kathir (Abridged)", language_name: "english" } },
      { id: 999, name: "Some other English commentary", author_name: "Someone", slug: "en-other", language_name: "english" },
    ] });
    const m = p.match(/^\/tafsirs\/(\d+)\/by_ayah\/(\d+:\d+)$/);
    if (m) {
      if (fail > 0) { fail--; return send(503, { message: "down" }); }
      const t = T[m[1] + "|" + m[2]] || (m[1] === "169" ? { verses: { [m[2]]: { id: 1 } }, slug: "en-tafisr-ibn-kathir", text: `<p>Stand-in commentary for ${m[2]}. ${lorem(3)}</p><p>${lorem(9)}</p>` } : null); if (!t) return send(200, { tafsir: { verses: { [m[2]]: { id: 1 } }, resource_id: +m[1], text: "" } });
      return send(200, { tafsir: { ...t, resource_id: +m[1], resource_name: "x", language_id: 38, translated_name: { name: "x", language_name: "english" } } });
    }
    send(404, { message: "not found" });
  });
}).listen(8790, () => console.log("mock QF on 8790"));
