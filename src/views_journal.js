/* ---------- journal entries, editing, saving for later ----------
   1. A journal entry (e.mode === "journal") walks the person's five steps: my day, gratitude,
      self-awareness, character, my tasks. Each step they write joins the same conversation
      and the Companion receives it; tasks become a checklist they can return to.
   2. The last thing the person wrote in a conversation can be edited; the Companion then
      responds again from that point.
   3. Any entry can be saved for later (a bookmark); saved entries are listed on Search. */
var JSTEPS = [
  { k: "day", n: 1, t: "My day" },
  { k: "gratitude", n: 2, t: "Gratitude", head: "I am grateful to God for:", help: ["Include at least three things that required no achievement, no leadership and no impressing."], ph: "1. \n2. \n3. " },
  { k: "aware", n: 3, t: "Self-awareness", head: "Witness, not to fix", help: ["What is true right now, without judgment?", "Where did I override my limits? Where did I honor them?", "Where did I confuse effort with worth?", "Body sensations, emotions, what I avoided, the signals I noticed.", "Where did I act from alignment rather than validation?", "Where did I choose presence over image?", "Where did I tell the truth instead of curating myself?"], rule: "No fixing, optimizing or judging language here. Only noticing.", ph: "I noticed…" },
  { k: "character", n: 4, t: "Character", head: "One character or virtue theme to work on", help: ["One or two intentions to work on developing your character ahead, shaped by the virtues, the book, the Qur’an and the recentering of your heart. One per line."], ph: "This week I intend to…", pick: true },
  { k: "tasks", n: 5, t: "My tasks", head: "My tasks for the week", help: ["These tasks are expressions of who I already am, not requirements for my worth.", "Work and life, insha’Allah. One task per line; you can return and check them off."], foot: "If only half of this gets done, I am still aligned.", ph: "One task per line" }
];
var JSTEP = Object.fromEntries(JSTEPS.map(s => [s.k, s]));
const isJournal = e => e && e.mode === "journal";
const jDone = (e, k) => k === "day" || !!(e.j && e.j[k]);
const jLines = t => String(t || "").split(/\n+/).map(l => l.replace(/^\s*(?:(?:[-*•▢☐□○]|\d+[.)])\s*)?(?:\[[ xX]?\]\s*)?/, "").trim()).filter(Boolean);

function journalBar(e) {
  if (S.busy[e.id] || e.status === "reading") return "";
  if (S.jstep && S.jstep.id === e.id) return stepComposer(e, JSTEP[S.jstep.k]);
  const n = JSTEPS.filter(s => jDone(e, s.k)).length;
  return `<section class="card fcol" style="gap:10px" aria-label="Journal steps"><p class="kick">Your journal · ${n} of 5 steps</p>
    <div class="jsteps">${JSTEPS.map(s => { const d = jDone(e, s.k); return `<button class="jstep${d ? " done" : ""}" data-act="jstep" data-id="${e.id}" data-k="${s.k}"${s.k === "day" ? " disabled" : ""} aria-label="${esc(s.t)}${d ? ", written" : ""}"><span class="n">${d ? svg("check", 13, 2.6) : s.n}</span><span>${esc(s.t)}</span></button>`; }).join("")}</div>
    <p class="muted small">${e.jauto && n <= 1 ? "This reads like a journal entry, so the five steps are here if you want them. " : ""}${n < 5 ? "Take the next step when you’re ready, in any order. Or keep writing below." : "All five steps are written. Return to your tasks any time."}</p>
    ${n <= 1 ? `<button class="chip out" style="align-self:flex-start" data-act="journal-off" data-id="${e.id}">Not a journal entry</button>` : ""}
    ${!e.reflection && S.sample ? `<div class="chips"><button class="chip" data-act="reflect" data-id="${e.id}">${svg("leaf", 13)} Reflect on it with the Qur’an</button></div>` : ""}</section>`;
}
function stepComposer(e, s) {
  return `<section class="card fcol" style="gap:10px;border-color:var(--box)"><p class="kick">Step ${s.n} of 5 · ${esc(s.t)}</p>
    <label for="j-text" class="serif" style="font-size:21px;line-height:1.25;color:var(--ink)">${esc(s.head)}</label>
    ${s.help.length > 1 ? `<ul class="jhelp">${s.help.map(h => `<li>${esc(h)}</li>`).join("")}</ul>` : `<p class="muted" style="font-size:15px">${esc(s.help[0])}</p>`}
    ${s.rule ? `<p class="small" style="color:var(--ol800)"><b>Rule:</b> ${esc(s.rule)}</p>` : ""}
    ${s.pick ? `<div class="fcol" style="gap:6px"><label class="fl" for="j-virtue" style="margin-top:0">A virtue to work on <span class="muted" style="font-weight:400">(optional, for ideas)</span></label>
      <select id="j-virtue" class="jsel"><option value="">Choose one of the Forty Entrusted Virtues…</option>${VIRT.map(v => `<option value="${v.n}">${v.n}. ${esc(v.en)} · ${esc(v.ar)}</option>`).join("")}<option value="other">Other (my own)</option></select>
      <div id="j-vhint" class="jvh"></div></div>` : ""}
    ${fmtBar("j-text")}
    <textarea id="j-text" class="big" style="min-height:170px" placeholder="${esc(s.ph || "")}">${s.k === "tasks" ? "1. " : ""}</textarea>
    ${s.foot ? `<p class="serif" style="font-style:italic;color:var(--ol800)">${esc(s.foot)}</p>` : ""}
    <div class="row"><button class="btn sp" data-act="jstep-save" data-id="${e.id}" data-k="${s.k}">Save this step</button><button class="btn sec" data-act="jstep-cancel" style="width:auto">Cancel</button></div></section>`;
}
function tasksCard(e) {
  const ts = e.tasks || []; if (!ts.length) return "";
  return `<section class="card fcol" style="gap:6px" aria-label="My tasks"><div class="row" style="align-items:center"><p class="kick sp">My tasks</p><span class="muted small">${ts.filter(t => t.done).length} of ${ts.length} done</span></div>
    <p class="muted small">Expressions of who I already am, not requirements for my worth.</p>
    ${ts.map((t, i) => taskRow(e, t, i)).join("")}
    <p class="serif" style="font-style:italic;color:var(--ol800);margin-top:4px">If only half of this gets done, I am still aligned.</p>
    <button class="mini" data-act="jstep" data-id="${e.id}" data-k="tasks" style="align-self:flex-start">${svg("plus", 13)} Add tasks</button></section>`;
}
const taskRow = (e, t, i, home) => `<div class="jt${t.done ? " done" : ""}"><input type="checkbox" data-jtask="${i}" data-id="${e.id}"${t.done ? " checked" : ""} aria-label="${esc(t.text)}">${home ? `<a class="sp tt" href="#entry-${e.id}">${esc(t.text)}${t.note ? `<span class="tn">${esc(t.note)}</span>` : ""}</a>` : `<span class="sp tt">${esc(t.text)}${t.note ? `<span class="tn">${esc(t.note)}</span>` : ""}</span>`}<button class="jx" data-act="jtask-edit" data-id="${e.id}" data-i="${i}" aria-label="Edit this task">${svg("edit", 14)}</button><button class="jx" data-act="jtask-del" data-id="${e.id}" data-i="${i}" aria-label="Delete this task">${svg("x", 14)}</button></div>`;
/* Home: open tasks from recent journal entries */
function homeTasks() {
  /* Open tasks from every recent entry. A finished task stays, crossed off, until a new journal entry is started. */
  const cut = Date.now() - 30 * 864e5, lastJ = Math.max(0, ...S.entries.filter(isJournal).map(e => e.created)), rows = []; let done = 0;
  for (const e of S.entries) { if (e.created < cut) continue; (e.tasks || []).forEach((t, i) => { if (!t.done || (t.doneAt || 0) > lastJ) { rows.push(typeof swipeWrap === "function" ? swipeWrap("task", e.id, i, taskRow(e, t, i, true), "task") : taskRow(e, t, i, true)); if (t.done) done++; } });
    if (typeof checkRows === "function") checkRows(e, lastJ).forEach(x => { rows.push(x.html); if (x.done) done++; }); }
  if (!rows.length) return "";
  return `<section class="card fcol" style="gap:6px" aria-label="My tasks"><div class="row" style="align-items:center"><p class="kick sp">My tasks</p>${done ? `<span class="muted small">${done} of ${rows.length} done</span>` : ""}<button class="mini" data-act="tasks-new">${svg("plus", 13)} New task</button></div>
    ${rows.slice(0, 40).join("")}
    <p class="note" style="text-align:left;margin-top:4px">Tap a task to open its journal entry, or swipe left on it to delete it. Finished tasks stay here, crossed off, until you start a new journal entry.</p></section>`;
}
function journalLine(e) {
  if (!isJournal(e)) return "";
  const done = JSTEPS.filter(s => jDone(e, s.k)).map(s => s.t), left = JSTEPS.filter(s => !jDone(e, s.k)).map(s => s.t);
  return `JOURNAL ENTRY: This is a journal entry the person is writing in their own five-step practice: 1 My day (the entry itself); 2 Gratitude (what they are grateful to God for, especially things that required no achievement, no leadership and no impressing); 3 Self-awareness (witness, not to fix: what is true right now, without judgment); 4 Character (one character or virtue theme to work on: one or two intentions for developing their character ahead; they may name one of the Forty Entrusted Virtues or a theme of their own); 5 My tasks (expressions of who they already are, not requirements for their worth). Written so far: ${done.join(", ")}. Not yet written: ${left.join(", ") || "none"}. A message marked [Journal step: …] is them writing that step, not asking you something. Receive it like a friend reading over their shoulder: two to five sentences, specific to what they wrote and building on the whole entry so far. When it truly fits, add one verse or a short Qur'anic reflection. For Self-awareness, only notice with them: no fixing, no optimizing, no advice, no judgment. For Character, you may name one Entrusted Virtue that fits their intention (end with its [[virtue:N]] tag). For My tasks, do not add or reorder tasks. Then, in one short line, invite one step not yet written (they may take the steps in any order); if all are written, close with a word of release. Keep these replies short: the TEACHING MOMENT and length guidance do not apply to step messages. If their message is a question or anything else, answer that well first; the steps can wait.`;
}
/* the virtue or theme chosen with a Character step: "Patience · Ṣabr", or the person's own words */
const stepTheme = m => { const v = m && m.virtue ? VIRT.find(x => x.n === m.virtue) : null; return v ? `${v.en} · ${v.ar}` : (m && m.theme) || ""; };
const turnText = m => m.step && JSTEP[m.step] ? `[Journal step: ${JSTEP[m.step].t}${stepTheme(m) ? " · theme they chose to work on: " + stepTheme(m) + (m.virtue ? " (Entrusted Virtue " + m.virtue + ")" : "") : ""}]\n${m.content}` : m.content;

/* ----- editing the last thing they wrote ----- */
const lastUserMsg = e => [...(e.thread || [])].reverse().find(m => m.role === "user" && !m.syn);
const canEditEntry = e => e.kind !== "identity" && e.kind !== "crisis" && e.status !== "reading" && !S.busy[e.id] && !lastUserMsg(e);
function editBox(e, val, what) {
  return `<div class="fcol" style="gap:8px;width:100%"><label class="kick" for="ed-text">Edit ${what}</label>
    ${fmtBar("ed-text")}
    <textarea id="ed-text" class="big" style="min-height:150px">${esc(val)}</textarea>
    <div class="row"><button class="btn sp" data-act="edit-save" data-id="${e.id}">${S.sample ? "Save and ask again" : "Save"}</button><button class="btn sec" data-act="edit-cancel" style="width:auto">Cancel</button></div>
    ${S.sample ? `<p class="muted small">Your Companion will read the new version and respond again. Its earlier response to this is replaced.</p>` : ""}</div>`;
}
function entryBody(e) {
  if (S.edit && S.edit.id === e.id && S.edit.t === "entry") return editBox(e, e.text, "your entry");
  return noteHtml(e.text, e.id, "entry");
}
function entryTools(e) {
  if (e.kind === "identity" || (S.edit && S.edit.id === e.id)) return "";
  const inner = `${canEditEntry(e) ? `<button class="mini" data-act="edit-entry" data-id="${e.id}">${svg("edit", 13)} Edit</button>` : ""}${e.edited ? `<span class="muted small sp" style="text-align:right">Edited</span>` : ""}`;
  return inner.trim() ? `<div class="row etools">${inner}</div>` : "";
}
function userBubble(e, m, last) {
  if (S.edit && S.edit.id === e.id && String(S.edit.t) === String(m.t)) return editBox(e, m.content, m.step && JSTEP[m.step] ? JSTEP[m.step].t.toLowerCase() : "your message");
  const st = m.step && JSTEP[m.step];
  return `<div class="me">${st ? `<span class="me-k">${esc(st.t)}${stepTheme(m) ? " · " + esc(stepTheme(m)) : ""}</span>` : ""}${noteHtml(m.content, e.id, m.t)}</div>${last && !S.busy[e.id] && e.kind !== "crisis" ? `<div class="me-bar"><button class="mini" data-act="edit-msg" data-id="${e.id}" data-t="${m.t}">${svg("edit", 13)} Edit</button></div>` : ""}`;
}
function syncStep(e, m) { /* after a step message is written or edited, keep the checklist in step with it */
  if (m.step !== "tasks") return;
  const old = e.tasks || []; const mine = old.filter(t => t.src === m.t), rest = old.filter(t => t.src !== m.t);
  e.tasks = rest.concat(jLines(m.content).map(text => { const was = mine.find(t => t.text === text); return { text, done: !!(was && was.done), src: m.t, ...(was && was.note ? { note: was.note } : {}), ...(was && was.doneAt ? { doneAt: was.doneAt } : {}) }; }));
}
/* saved entries, for the Search page */
function savedSection() {
  const es = S.entries.filter(e => e.saved).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  return `<section><h2 class="kick" style="color:var(--muted);display:flex;align-items:center;gap:6px">${svg("bookmark", 13)} Saved for later${es.length ? " · " + es.length : ""}</h2>
    ${es.length ? es.map(e => swipeRow(e.id, `<a class="res" href="#entry-${e.id}"><span class="k">${esc(isJournal(e) ? "Journal entry" : KIND[e.kind] || "Journal")} · ${esc(new Date(e.created).toLocaleDateString())}</span><span class="t">${esc(e.title || firstWords(e.text))}</span><span class="x">${esc(String(e.text).slice(0, 110))}</span></a>`)).join("") : `<p class="muted small" style="margin-top:6px">Nothing saved yet. Open any entry and tap <b>Save for later</b> to keep it here.</p>`}</section>`;
}
function nameCard() {
  const cur = (S.profile.persona && S.profile.persona.name) || S.name || "";
  return `<div class="card fcol" style="gap:8px"><label class="kick" for="pf-name">Your name</label>
    <div class="row"><input id="pf-name" class="search sp" style="margin:0" type="text" maxlength="60" autocomplete="given-name" placeholder="What should we call you?" value="${esc(cur)}"><button class="btn" data-act="name-save" style="width:auto">Save</button></div>
    <p class="muted small">This is how the app greets you and how your Companion speaks to you.</p></div>`;
}

document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, e = b.dataset.id && byId(b.dataset.id);
  const focus = sel => setTimeout(() => { const t = document.querySelector(sel); if (t) { t.focus(); try { t.setSelectionRange(t.value.length, t.value.length); } catch (x) {} t.scrollIntoView({ block: "center", behavior: "smooth" }); } }, 40);
  switch (a) {
    case "tasks-new": { const w = document.querySelector("#w-text"); S.draftKind = "tasks"; S.draftPrompt = ""; S.wctx = null; if (!String(S.draft || "").trim()) S.draft = "1. "; S.taskBack = location.hash === "#write" ? "#chat" : location.hash || "#chat"; S.jfresh = location.hash !== "#write"; if (location.hash === "#write") render(); else location.hash = "#write"; setTimeout(() => { const t = document.querySelector("#w-text"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 120); break; }
    case "journal-new": S.draftKind = "journal"; S.draftPrompt = ""; S.jfresh = location.hash !== "#write"; location.hash = "#write"; if (!S.jfresh) render(); break;
    case "jtask-del": if (e && e.tasks) { e.tasks.splice(+b.dataset.i, 1); await Store.putEntry(e); toast("Task removed."); render(); } break;
    case "journal-off": if (e) { e.mode = null; e.jauto = false; e.offer = e.offer0 || "Would you like to reflect on it together?"; if (S.jstep && S.jstep.id === e.id) S.jstep = null; await Store.putEntry(e); } break;
    case "kind-journal": { const t = document.querySelector("#w-text"); if (t) S.draft = t.value; S.draftKind = S.draftKind === "journal" ? "" : "journal"; render(); break; }
    case "journal-mode": if (e) { e.mode = "journal"; e.j = e.j || {}; if (e.kind !== "crisis") e.kind = "journal"; await Store.putEntry(e); } break;
    case "jstep": if (e && b.dataset.k !== "day") { if (!isJournal(e)) { e.mode = "journal"; e.j = e.j || {}; } S.jstep = { id: e.id, k: b.dataset.k }; S.edit = null; render(); focus("#j-text"); } break;
    case "jstep-cancel": S.jstep = null; render(); break;
    case "jstep-save": {
      const t = document.querySelector("#j-text"); const v = (t && t.value || "").trim(); if (!e) return; if (!v || (b.dataset.k === "tasks" && !jLines(v).length)) { toast(b.dataset.k === "tasks" ? "Write your first task after the 1." : "Write a few words first."); return; }
      const k = b.dataset.k, now = Date.now(); e.j = e.j || {}; e.j[k] = { t: now }; e.thread = e.thread || [];
      const m = { role: "user", content: v, t: now, step: k };
      if (k === "character") { const sel = document.querySelector("#j-virtue"), own = document.querySelector("#j-vown"); if (sel && +sel.value) m.virtue = +sel.value; else if (sel && sel.value === "other" && own && own.value.trim()) m.theme = own.value.trim().slice(0, 80); }
      e.thread.push(m); syncStep(e, m);
      if (k === "character") { const due = tomorrow(); for (const text of jLines(v).slice(0, 3)) await Store.putIntention({ id: uid(), created: now, entryId: e.id, kind: "Intention", text, due, status: "open" }); }
      S.jstep = null;
      if (S.sample) chat(e, null); else await Store.putEntry(e);
      break;
    }
    case "edit-entry": if (e) { S.edit = { id: e.id, t: "entry" }; S.jstep = null; render(); focus("#ed-text"); } break;
    case "edit-msg": if (e) { S.edit = { id: e.id, t: b.dataset.t }; S.jstep = null; render(); focus("#ed-text"); } break;
    case "edit-cancel": S.edit = null; render(); break;
    case "edit-save": {
      const t = document.querySelector("#ed-text"); const v = (t && t.value || "").trim(); if (!e || !S.edit) return; if (!v) { toast("Write a few words first."); return; }
      const now = Date.now();
      if (S.edit.t === "entry") {
        if (v === e.text) { S.edit = null; render(); return; }
        Object.assign(e, { text: v, edited: now, thread: [], reflection: null, steps: null, added: false, dismissed: false, auto: false, reflected: false, question: null });
        if (isJournal(e)) { e.j = {}; e.tasks = []; }
        /* a prayer the Companion was never asked to read stays unread when its words are changed (Jan 1 2027, night) */
        const keptPrayer = e.mode === "prayer" && e.status !== "ready" && e.status !== "error"; if (keptPrayer) { e.title = firstWords(v); e.status = "kept"; }
        S.edit = null; await Store.putEntry(e);
        if (S.sample && !keptPrayer) readEntry(e);
      } else {
        const i = (e.thread || []).findIndex(x => String(x.t) === String(S.edit.t)); if (i < 0) { S.edit = null; render(); return; }
        const m = e.thread[i]; if (v === m.content) { S.edit = null; render(); return; }
        e.thread = e.thread.slice(0, i + 1); m.content = v; m.edited = now; syncStep(e, m); S.edit = null;
        if (S.sample) chat(e, null); else await Store.putEntry(e);
      }
      break;
    }
    case "keep": if (e) { e.saved = !e.saved; e.savedAt = e.saved ? Date.now() : null; await Store.putEntry(e); toast(e.saved ? "Saved for later. Find it in Folders." : "Removed from saved."); const d = document.querySelector("#cm-sheet"); if (d) d.remove(); } break;
    case "name-save": {
      const t = document.querySelector("#pf-name"); const name = (t && t.value || "").trim().slice(0, 60); if (!name) { toast("Type the name you’d like us to use."); return; }
      await Store.putProfile({ persona: { ...(S.profile.persona || {}), v: 1, name } }); S.name = name.split(/\s+/)[0]; if (S.pd) S.pd.name = name; toast("Saved. We’ll call you " + S.name + "."); render(); break;
    }
  }
});
document.addEventListener("change", async ev => {
  const c = ev.target.closest("input[data-jtask]"); if (!c) return;
  const e = byId(c.dataset.id); const t = e && (e.tasks || [])[+c.dataset.jtask]; if (!t) return;
  t.done = c.checked; t.doneAt = c.checked ? Date.now() : null; await Store.putEntry(e); render();
});

/* ----- Step 4: choosing a virtue shows what it is and one way to practise it, without touching what was typed ----- */
document.addEventListener("change", ev => {
  const sel = ev.target; if (!sel || sel.id !== "j-virtue") return; const box = document.querySelector("#j-vhint"); if (!box) return;
  const v = +sel.value ? VIRT.find(x => x.n === +sel.value) : null;
  box.innerHTML = v ? `<div class="soft fcol" style="gap:4px"><p><b style="color:var(--ink)">${esc(v.en)} · ${esc(v.ar)}.</b> ${esc(v.def || "")}</p>${v.practice ? `<p class="small"><b style="color:var(--ol800)">One way to practise it:</b> ${esc(v.practice)}</p>` : ""}</div>`
    : sel.value === "other" ? `<label for="j-vown" style="position:absolute;left:-9999px">Your own theme</label><input id="j-vown" class="search" style="margin:0" type="text" maxlength="80" placeholder="Name your own theme, in a word or two">` : "";
  if (sel.value === "other") { const o = document.querySelector("#j-vown"); if (o) o.focus(); }
});
/* ----- editing a task: on the Chat home list, in a journal entry, and in My Tasks ----- */
function openTaskEdit(e, text, data) {
  sheet("te-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">Edit this task</h2>${closeX("te-sheet")}</div>
    <label for="te-text" style="position:absolute;left:-9999px">Task</label><input id="te-text" class="search" style="margin:0" type="text" maxlength="200" autocomplete="off" value="${esc(text)}">
    <button class="btn" data-act="jtask-save" data-id="${e.id}" ${data}>Save</button>`);
  setTimeout(() => { const i = document.querySelector("#te-text"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 60);
}
document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target && ev.target.id === "te-text") { ev.preventDefault(); const b = document.querySelector("#te-sheet [data-act=jtask-save]"); if (b) b.click(); } });
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=jtask-edit],[data-act=chk-edit],[data-act=jtask-save]"); if (!b) return; ev.preventDefault();
  const e = byId(b.dataset.id); if (!e) return; const a = b.dataset.act;
  if (a === "jtask-edit") { const t = (e.tasks || [])[+b.dataset.i]; if (t) openTaskEdit(e, t.text, `data-i="${+b.dataset.i}"`); return; }
  if (a === "chk-edit") { openTaskEdit(e, b.dataset.text || "", `data-k="${esc(b.dataset.k)}" data-line="${+b.dataset.line}"`); return; }
  const v = (document.querySelector("#te-text").value || "").replace(/\s+/g, " ").trim().slice(0, 200); if (!v) { toast("Type the task first."); return; }
  const d = document.querySelector("#te-sheet"); if (d) d.remove();
  /* the line a task came from is changed too, so the entry and the list keep saying the same thing */
  const swapLine = (text, was) => String(text || "").split("\n").map(l => { const m = l.match(/^(\s*(?:(?:[-*•▢☐□○]|\d+[.)])\s*)?(?:\[[ xX]?\]\s*)?)(.*)$/); return m && m[2].trim() === was ? m[1] + v : l; }).join("\n");
  if (b.dataset.i != null) {
    const t = (e.tasks || [])[+b.dataset.i]; if (!t) return; const was = t.text; t.text = v;
    const m = (e.thread || []).find(x => x.t === t.src && x.step === "tasks"); if (m) m.content = swapLine(m.content, was);
  } else {
    const k = b.dataset.k, i = +b.dataset.line, fix = text => { const L = String(text || "").split("\n"); const mm = L[i] && L[i].match(NOTE_RX.check); if (!mm) return text; const was = k + "|" + mm[2], now = k + "|" + v;
      for (const map of [e.chkAt, e.chkHide]) if (map && map[was] != null) { map[now] = map[was]; delete map[was]; }
      L[i] = L[i].slice(0, L[i].length - mm[2].length) + v; return L.join("\n"); };
    if (k === "entry") e.text = fix(e.text); else { const m = (e.thread || []).find(x => String(x.t) === k); if (m) m.content = fix(m.content); }
  }
  await Store.putEntry(e); toast("Task updated."); render();
});

/* ----- Many tasks at once -----
   The task box takes a list (it starts at "1. "), notes under a task, and sometimes a whole journal entry.
   Each line is sorted into: a task, a note about the task above it, or journal writing.
   Lists are sorted by rule; lines of plain writing are sorted by the Companion when it is available.
   Nothing is reworded: tasks and journal text are the person's own lines.
   Only tasks  -> they join today's journal entry (or a new one), and the person goes back where they were.
   With journal writing -> a new journal entry opens with that writing as "My day" and the tasks step already done. */
function taskLines(text) {
  return String(text || "").split("\n").map(l => { const m = l.match(/^(\s*)((?:[-*•▢☐□○]|\d+[.)])\s*)?(?:\[[ xX]?\]\s*)?(.*)$/); return { indent: m[1].length, marked: !!m[2], text: m[3].trim() }; }).filter(x => x.text);
}
function taskGuess(x, prev) { /* without the Companion: a list line is a task; a short plain line is a task or a note; longer writing is journal */
  if (x.marked) return "task"; const words = x.text.split(/\s+/).length, sentences = (x.text.match(/[.!?](\s|$)/g) || []).length;
  if (words <= 10 && sentences <= 1) return prev === "task" && x.indent > 0 ? "note" : "task";
  return prev && (x.indent > 0 || words <= 22) && sentences <= 2 && prev !== "journal" ? "note" : "journal";
}
async function taskSort(items) {
  let labels = null;
  if (items.some(x => !x.marked) && S.sample && S.sample.json) {
    try {
      const r = await S.sample.json(`Someone typed the lines below into a to-do box in a journaling app. Sort every line into exactly one of:
"task": something to do (an errand, a job, a call, a plan to carry out).
"note": a detail about the task on the line just above it.
"journal": writing about their day, their feelings, a reflection or a question. Not a to-do.
Lines that begin with a number or a bullet are almost always tasks. Return JSON only: {"labels":["task","note",...]} with one label per line, in the same order. Do not rewrite, add or drop lines.

LINES:
${items.map((x, i) => `${i + 1}. ${x.marked ? "[list item] " : ""}${x.text.slice(0, 400)}`).join("\n")}`, { modelTier: "quick", cache: false, maxTokens: 500 });
      if (r && Array.isArray(r.labels) && r.labels.length === items.length && r.labels.every(l => /^(task|note|journal)$/.test(l))) labels = r.labels;
    } catch (e) {}
  }
  if (!labels) { labels = []; items.forEach((x, i) => labels.push(taskGuess(x, labels[i - 1]))); }
  const tasks = [], journal = [];
  items.forEach((x, i) => { const l = x.marked ? "task" : labels[i]; if (l === "task") tasks.push({ text: x.text.slice(0, 200), note: "" }); else if (l === "note" && tasks.length) { const t = tasks[tasks.length - 1]; t.note = (t.note ? t.note + " " : "") + x.text; } else journal.push(x.text); });
  return { tasks, journal: journal.join("\n") };
}
async function saveTasks(text) {
  const items = taskLines(text); if (!items.length) { toast("Write your first task after the 1."); return; }
  if (S.saving) return; S.saving = true; document.querySelectorAll('[data-act="save"]').forEach(b => { b.disabled = true; b.setAttribute("aria-busy", "true"); });
  try {
    const { tasks, journal } = await taskSort(items), now = Date.now(), full = journal.split(/\s+/).filter(Boolean).length >= 8;
    const done = () => { S.draft = ""; S.draftKind = ""; S.draftPrompt = ""; };
    if (full) {
      /* a journal entry: their writing is "My day"; the tasks step is already written */
      const en = { id: uid(), created: now, text: journal, prompt: null, ctx: null, status: S.sample ? "reading" : "nocomp", themes: [], thread: [], mode: "journal", j: {} };
      if (tasks.length) { const m = { role: "user", content: tasks.map((t, i) => `${i + 1}. ${t.text}`).join("\n"), t: now + 1, step: "tasks" }; en.thread.push(m); en.j.tasks = { t: now + 1 }; syncStep(en, m); en.tasks.forEach((t, i) => { if (tasks[i] && tasks[i].note) t.note = tasks[i].note.slice(0, 600); }); }
      if (S.draftFolder && typeof fGet === "function" && fGet(S.draftFolder)) { en.folder = S.draftFolder; en.filedAt = now; } S.draftFolder = "";
      done(); await Store.putEntry(en); location.hash = "#entry-" + en.id; toast(tasks.length ? `A journal entry, with ${tasks.length} task${tasks.length === 1 ? "" : "s"} in it.` : "Saved as a journal entry."); if (S.sample) readEntry(en);
    } else {
      const all = tasks.length ? tasks : [{ text: journal.replace(/\s+/g, " ").slice(0, 200), note: "" }];
      if (!tasks.length && journal) all[0].note = "";
      else if (journal && all.length) all[all.length - 1].note = ((all[all.length - 1].note || "") + " " + journal.replace(/\s+/g, " ")).trim();
      const e = await fTodayJournal("tasks");
      e.tasks = (e.tasks || []).concat(all.map(t => ({ text: t.text, done: false, src: "quick", ...(t.note ? { note: t.note.slice(0, 600) } : {}) })));
      e.j = e.j || {}; e.j.tasks = e.j.tasks || { t: now };
      await Store.putEntry(e); done(); toast(all.length === 1 ? "Added to your tasks." : `${all.length} tasks added.`); location.hash = S.taskBack && S.taskBack !== "#write" ? S.taskBack : "#chat"; S.taskBack = "";
    }
  } catch (err) { toast("Couldn’t save. Please try again."); }
  finally { S.saving = false; document.querySelectorAll('[data-act="save"]').forEach(b => { b.disabled = false; b.removeAttribute("aria-busy"); }); }
}

/* a chat's card carries the same three icons as every page: pin to the top, folder, save for later */
/* Dec 28 2026: "the top header also [has] a like, dislike, repost, and share button… show it on the top as you have it also on the
   bottom." Repost puts a copy the member chooses on their page (never by itself, never a crisis entry); like and dislike are feedback on
   the Companion's last reply, as under the reply; share is the conversation's own share sheet. */
function entryIcons(e) {
  const on = ' style="color:var(--ol800);background:var(--ol100)"', f = e.folder && typeof fGet === "function" ? fGet(e.folder) : null;
  const last = e.kind === "crisis" ? null : (e.thread || []).filter(m => m.role === "assistant" && !m.syn).slice(-1)[0] || (e.reflection ? { t: "r", fb: e.reflFb } : null), soc = typeof socApi === "function" && socApi() && e.kind !== "crisis" && e.kind !== "identity";
  return `${soc ? `<button class="ib sm" id="en-repost" data-act="soc-share-entry" data-id="${e.id}" aria-label="Repost: share this reflection on my page">${svg("repost", 17)}</button>` : ""}<button class="ib sm" data-act="pin" data-id="${e.id}" aria-pressed="${e.pinned ? "true" : "false"}" aria-label="${e.pinned ? "Pinned to the top. Tap to unpin" : "Pin to the top"}"${e.pinned ? on : ""}>${svg("tack", 17)}</button><button class="ib sm" data-act="f-file" data-id="${e.id}" aria-label="${f ? "In the folder " + esc(f.name) + ". Move it" : "Add to a folder"}"${f ? on : ""}>${svg("folder", 17)}</button><button class="ib sm" data-act="keep" data-id="${e.id}" aria-pressed="${e.saved ? "true" : "false"}" aria-label="${e.saved ? "Saved for later. Tap to remove" : "Save for later"}"${e.saved ? on : ""}>${svg("bookmark", 17)}</button>${e.kind === "crisis" ? "" : `<button class="ib sm" id="en-share" data-act="c-share" data-id="${e.id}" aria-label="Share this conversation">${svg("share", 17)}</button>`}${last ? `<button class="ib sm" id="en-up" data-act="m-up" data-id="${e.id}" data-t="${last.t}" aria-pressed="${last.fb === "up"}" aria-label="This was helpful"${last.fb === "up" ? on : ""}>${svg("tup", 17)}</button><button class="ib sm" id="en-down" data-act="m-down" data-id="${e.id}" data-t="${last.t}" aria-pressed="${last.fb === "down"}" aria-label="Report a problem or give feedback"${last.fb === "down" ? ' style="color:var(--gold);background:var(--ol100)"' : ""}>${svg("tdown", 17)}</button>` : ""}`;
}
