/* Entrusted Companion — platform layer for the Replit build.
   The app was first built on Claude's artifact host, which supplies `claude.use(...)` for
   storage, sign-in, AI, dictation, speech and downloads. This file supplies the same
   interface backed by this app's own server, so the app code runs unchanged. */
(() => {
  const CFG = window.APP_CONFIG || {};
  let token = null, me = null;
  let readyResolve; const ready = new Promise(r => (readyResolve = r));

  /* ---------- sign-in ---------- */
  const devUser = () => { try { return localStorage.getItem("entrusted-dev-user") || ""; } catch (e) { return ""; } };
  async function authHeaders() {
    const h = { "content-type": "application/json" };
    if (window.Clerk && Clerk.session) { try { token = await Clerk.session.getToken(); } catch (e) {} if (token) h.authorization = "Bearer " + token; }
    else if (CFG.devAuth && devUser()) h["x-dev-user"] = devUser();
    return h;
  }
  async function api(method, url, body, opts = {}) {
    const r = await fetch(url, { method, headers: await authHeaders(), body: body === undefined ? undefined : JSON.stringify(body), signal: opts.signal, credentials: "same-origin" });
    if (opts.raw) return r;
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { const err = new Error((j && (j.message || j.error)) || "Request failed (" + r.status + ")"); err.code = j && j.error; err.status = r.status; if (r.status === 401) showGate(); throw err; }
    return j;
  }
  window.APP_PLATFORM = {
    api,
    /* Ends the session on the server first, then asks Clerk, and never waits more than a few seconds for either. */
    signOut: async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      if (window.Clerk) {
        let h = {}; try { h = await Promise.race([authHeaders(), wait(2000).then(() => ({}))]); } catch (e) {}
        try { await Promise.race([fetch("/api/signout", { method: "POST", headers: h, credentials: "same-origin" }), wait(5000)]); } catch (e) {}
        try { await Promise.race([Clerk.signOut({ redirectUrl: location.origin + "/" }), wait(3000)]); } catch (e) {}
      } else { try { localStorage.removeItem("entrusted-dev-user"); } catch (e) {} }
      location.replace(location.origin + "/");
    },
    manageAccount: () => { if (window.Clerk) Clerk.openUserProfile(); },
    me: () => me,
  };

  function gateHTML(inner) {
    return `<div style="max-width:380px;width:100%;display:flex;flex-direction:column;gap:16px;align-items:center;text-align:center">
      <img src="logo.svg" alt="" width="72" height="72">
      <h1 style="margin:0;font-family:'EB Garamond',Georgia,serif;font-weight:500;font-size:32px;color:#2F4F4B">Entrusted Companion</h1>
      <p style="margin:0;color:#5B6150;font-size:16px;line-height:1.5">A quiet place to read, reflect, and return to God. Sign in to keep your journal and conversations.</p>
      ${inner}
      <p style="margin:6px 0 0;color:#5B6150;font-size:12px;line-height:1.5">This is an early test version. The Entrusted team can see what is saved here, so please don’t write anything you wouldn’t want them to read.</p></div>`;
  }
  const btn = "width:100%;padding:14px 16px;border-radius:14px;font:600 16px/1 inherit;cursor:pointer;";
  function showGate(msg) {
    let g = document.getElementById("gate");
    if (!g) { g = document.createElement("div"); g.id = "gate"; g.style.cssText = "position:fixed;inset:0;z-index:100;background:#F6F5EE;display:flex;align-items:center;justify-content:center;padding:24px;font-family:inherit"; document.body.append(g); }
    if (window.Clerk) {
      g.innerHTML = gateHTML(`${msg ? `<p role="alert" style="margin:0;color:#8A3B2E">${msg}</p>` : ""}
        <button id="g-in" style="${btn}background:#3D4826;color:#fff;border:0">Sign in</button>
        <button id="g-up" style="${btn}background:#fff;color:#3D4826;border:1.5px solid #C9D1B4">Create an account</button>
        <p style="margin:0;color:#5B6150;font-size:13px">Continue with Google, Apple, or your email.</p>`);
      g.querySelector("#g-in").onclick = () => Clerk.openSignIn({});
      g.querySelector("#g-up").onclick = () => Clerk.openSignUp({});
    } else if (CFG.devAuth) {
      g.innerHTML = gateHTML(`<form id="g-dev" style="width:100%;display:flex;flex-direction:column;gap:10px">
        <input id="g-email" type="email" required placeholder="you@example.com" aria-label="Email for test sign-in" style="padding:14px;border-radius:12px;border:1.5px solid #C9D1B4;font:16px inherit">
        <button style="${btn}background:#3D4826;color:#fff;border:0">Continue (test sign-in)</button></form>
        <p style="margin:0;color:#8A3B2E;font-size:13px">Test sign-in is on. Set up Clerk before sharing this app.</p>`);
      g.querySelector("#g-dev").onsubmit = ev => { ev.preventDefault(); try { localStorage.setItem("entrusted-dev-user", g.querySelector("#g-email").value.trim()); } catch (e) {} location.reload(); };
    } else {
      g.innerHTML = gateHTML(`<p role="alert" style="margin:0;color:#8A3B2E">Sign-in isn’t set up yet. Add Clerk Auth in Replit (Tools → Users &amp; Auth), then reload.</p>`);
    }
  }
/* Loads Clerk (v6 + its separate UI package), through this server's Clerk proxy (/api/__clerk) when the server says so. */
  async function loadClerk(cfg, appearance) {
    const pk = cfg.clerkPublishableKey;
    const proxy = cfg.clerkProxy ? location.origin + cfg.clerkProxy : "";
    const base = proxy || "https://" + atob(pk.split("_")[2] || "").replace(/\$$/, "");
    const add = (src, extra) => new Promise((res, rej) => { const s = document.createElement("script"); s.async = true; s.crossOrigin = "anonymous"; s.src = src; Object.assign(s.dataset, extra || {}); s.onload = res; s.onerror = () => rej(new Error("Couldn't load sign-in")); document.head.append(s); });
    const attrs = { clerkPublishableKey: pk }; if (proxy) attrs.clerkProxyUrl = proxy;
    await Promise.all([add(`${base}/npm/@clerk/clerk-js@6/dist/clerk.browser.js`, attrs), add(`${base}/npm/@clerk/ui@1/dist/ui.browser.js`)]);
    await window.Clerk.load({ ui: { ClerkUI: window.__internal_ClerkUICtor }, appearance });
  }
  async function start() {
    try {
      if (CFG.clerkPublishableKey) {
        await loadClerk(CFG, { variables: { colorPrimary: "#3D4826", colorText: "#2F4F4B", borderRadius: "12px" } });
        let had = !!Clerk.user;
        Clerk.addListener(({ user }) => { const has = !!user; if (has !== had) { had = has; location.reload(); } });
        if (!Clerk.user) return showGate();
      } else if (!(CFG.devAuth && devUser())) return showGate();
      me = await api("GET", "/api/me");
      readyResolve(true);
    } catch (e) {
      showGate(e.code === "disabled" ? e.message : "Something went wrong signing you in. Please reload.");
    }
  }

  /* ---------- storage (mirrors the artifact host's db, per signed-in person) ---------- */
  const parse = p => { const s = p.split("/"); return s; };
  function collRef(name) {
    let order = null, lim = 500;
    const q = {
      orderBy(f) { order = f; return q; },
      limit(n) { lim = n; return q; },
      async get() { const j = await api("GET", `/api/docs/${name}?limit=${lim}`); return { docs: j.docs.map(d => ({ id: d.id, data: () => d.data })) }; },
      doc(id) { return docRef(name, id); },
    };
    return q;
  }
  function docRef(coll, id) {
    return {
      async get() { const j = await api("GET", `/api/docs/${coll}/${encodeURIComponent(id)}`); return { exists: j.exists, data: () => j.data }; },
      async set(data) { await api("PUT", `/api/docs/${coll}/${encodeURIComponent(id)}`, { data }); },
      async delete() { await api("DELETE", `/api/docs/${coll}/${encodeURIComponent(id)}`); },
      collection: name => collRef(name),
    };
  }
  const db = {
    doc(p) {
      const s = parse(p); // data/users/<uid>/journal  or  data/users/<uid>/profile
      if (s[3] === "profile") return docRef("profile", "me");
      return { collection: name => collRef(name) };
    },
  };

  /* ---------- the Companion (AI) ---------- */
  async function streamOnce(body, signal, onDelta) {
    const r = await api("POST", "/api/ai", { ...body, stream: true }, { signal, raw: true });
    if (!r.ok) { let j = null; try { j = await r.json(); } catch (e) {} const err = new Error((j && j.message) || "The Companion couldn't answer just now."); err.code = j && j.error; if (r.status === 401) showGate(); throw err; }
    const reader = r.body.getReader(); const dec = new TextDecoder();
    const blocks = []; let stop = null, buf = "";
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const evt = buf.slice(0, i); buf = buf.slice(i + 2);
        const line = evt.split("\n").find(l => l.startsWith("data:")); if (!line) continue;
        let d; try { d = JSON.parse(line.slice(5)); } catch (e) { continue; }
        if (d.type === "content_block_start") blocks[d.index] = d.content_block.type === "tool_use" ? { type: "tool_use", id: d.content_block.id, name: d.content_block.name, json: "" } : { type: "text", text: "" };
        else if (d.type === "content_block_delta") { const b = blocks[d.index]; if (!b) continue; if (d.delta.type === "text_delta") { b.text += d.delta.text; onDelta(d.delta.text); } else if (d.delta.type === "input_json_delta") b.json += d.delta.partial_json; }
        else if (d.type === "message_delta") stop = d.delta && d.delta.stop_reason;
        else if (d.type === "error") throw new Error((d.error && d.error.message) || "The Companion stopped unexpectedly.");
      }
    }
    return { blocks: blocks.filter(Boolean), stop };
  }
  const toMsgs = input => (typeof input === "string" ? [{ role: "user", content: input }] : input.map(m => ({ role: m.role, content: m.content })));
  async function sample(input, opts = {}) {
    const messages = toMsgs(input);
    const tools = opts.tools || [];
    const defs = tools.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema || t.input_schema || { type: "object" } }));
    let text = "";
    for (let round = 0; round < 6; round++) {
      const out = await streamOnce({ tier: opts.modelTier || "default", messages, tools: defs, max_tokens: opts.maxTokens || 2048 }, opts.signal, t => { text += t; if (opts.onText) opts.onText({ text }); });
      if (out.stop !== "tool_use") break;
      const content = out.blocks.map(b => (b.type === "text" ? { type: "text", text: b.text } : { type: "tool_use", id: b.id, name: b.name, input: (() => { try { return JSON.parse(b.json || "{}"); } catch (e) { return {}; } })() })).filter(b => b.type !== "text" || b.text);
      messages.push({ role: "assistant", content });
      const results = [];
      for (const b of content.filter(c => c.type === "tool_use")) {
        const t = tools.find(x => x.name === b.name);
        try { const r = t ? await t.execute(b.input) : { error: "unknown tool" }; results.push({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(r).slice(0, 20000) }); }
        catch (e) { results.push({ type: "tool_result", tool_use_id: b.id, content: String(e.message || e), is_error: true }); }
      }
      messages.push({ role: "user", content: results });
      if (text && !/\s$/.test(text)) { text += "\n\n"; }
    }
    return { text: text.trim() };
  }
  sample.json = async (input, opts = {}) => {
    const messages = toMsgs(input);
    const last = messages[messages.length - 1];
    if (typeof last.content === "string") last.content += "\n\nRespond with only the JSON object, no other text.";
    const j = await api("POST", "/api/ai", { tier: opts.modelTier || "default", messages, max_tokens: opts.maxTokens || 2048 }, { signal: opts.signal });
    const t = (j.content || []).filter(b => b.type === "text").map(b => b.text).join("");
    const m = t.match(/\{[\s\S]*\}/); if (!m) throw new Error("The Companion's reply wasn't readable.");
    return JSON.parse(m[0]);
  };
  sample.limits = async () => ({ tools: true, maxInputBytes: 2_500_000 });

  /* ---------- dictation (browser speech recognition, where available) ---------- */
  function makeDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return null;
    const L = { state: [], partial: [], final: [] }; let rec = null;
    const emit = (k, v) => L[k].forEach(f => { try { f(v); } catch (e) {} });
    return {
      onState: f => L.state.push(f), onPartial: f => L.partial.push(f), onFinal: f => L.final.push(f),
      async start() {
        rec = new SR(); rec.continuous = true; rec.interimResults = true; rec.lang = navigator.language || "en-US";
        rec.onstart = () => emit("state", { state: "listening" });
        rec.onend = () => emit("state", { state: "idle" });
        rec.onerror = ev => { emit("state", { state: "idle" }); };
        rec.onresult = ev => { let part = ""; for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) emit("final", { text: r[0].transcript.trim() }); else part += r[0].transcript; } emit("partial", { text: part }); };
        try { rec.start(); } catch (e) { const err = new Error("Dictation unavailable"); err.code = "not_granted"; throw err; }
      },
      async stop() { if (rec) rec.stop(); },
    };
  }
  /* ---------- read aloud ---------- */
  function makeTTS() {
    if (!window.speechSynthesis) return null;
    const L = []; const emit = s => L.forEach(f => { try { f({ state: s }); } catch (e) {} });
    return {
      onState: f => L.push(f),
      speak(text, o = {}) { return new Promise(res => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = o.rate || 1; u.onstart = () => emit("speaking"); u.onend = u.onerror = () => { emit("idle"); res(); }; speechSynthesis.speak(u); }); },
      stop() { speechSynthesis.cancel(); emit("idle"); },
    };
  }
  const downloads = { async save({ filename, data }) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = filename; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } };
  const user = { id: async () => me && me.id, me: async () => ({ name: (me && me.name) || "" }) };

  const caps = { db, user, sample, dictation: makeDictation(), tts: makeTTS(), downloads };
  window.claude = { async use(name) { await ready; const c = caps[name]; if (!c) throw new Error("unavailable"); return c; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
