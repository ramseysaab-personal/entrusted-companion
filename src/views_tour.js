/* ===== views_tour.js · Jan 1 2027 · a tour of the app =====
   His words: "An intro walkthrough tour: grays out the background, spotlights key features with chat-like rounded callout boxes with an
   arrow to each feature. Say tour app, skip with an X to just use it."

   It is offered once, right after the welcome ends, and can be taken again from Settings (or by opening #tour). It is a layer over the
   page: it changes nothing, saves nothing but "I was offered it" (profile.tour), and makes no call to the model.

   The wording keeps the standing rules: the Companion is a companion for reflection, not a scholar, a therapist or a doctor; the Qur'an
   is studied and asked about, never "spoken with"; a talk's reading says what it rested on, and nothing is promised. */
var TOUR = { on: false, i: 0, saw: false, back: "" };
var TOUR_STEPS = [
  { k: "hello", t: "Welcome to Entrusted", d: "A God-centered AI life companion. Take a one-minute tour of what is here, or close this and just use it.", go: "Tour the app" },
  { k: "chat", sel: "#tabs a.center", t: "Chat about anything", d: "Talk through your day, a worry, a gratitude, or a question about faith, work or life. Your Companion answers with the Qur’an at the root, and the book Entrusted and the great thinkers beside it. It is a companion for reflection, not a scholar, a therapist or a doctor." },
  { k: "practice", sel: '#tabs a[href="#practices"]', t: "Build your practice", d: "Shape a program for becoming who you hope to be before God: practices and plans with a step for each day, prayers and supplications, and remembrance with a prayer bead counter." },
  { k: "quran", sel: '#tabs a[href="#quran"]', t: "Study the Qur’an", d: "Read and listen, study it passage by passage with a guide, and bring your questions to your Companion as you go. Save verses and pick up where you left off." },
  { k: "talks", sel: '#tabs a[href="#lectures"]', t: "Learn from scholars and teachers", d: "Talks, podcasts and readings on faith, mind and body. Add a link of your own and your Companion offers a reading of how it meets the virtues and the heart, and tells you what that reading rests on." },
  { k: "book", sel: '#tabs a[href="#virtues"]', t: "The Entrusted framework", d: "Forty virtues to form the heart, the diseases that stand against them, the seven truths, and the ten-day guide to the book Entrusted." },
  { k: "search", sel: 'header.top a[aria-label="Search"]', t: "Find and keep anything", d: "One search across the Qur’an, the book, talks, prayers, centers and members. What you pin, save or file is kept in My Life and My Folders." },
  { k: "community", sel: 'header.top a[aria-label="Community"]', t: "Your community", d: "Your center and others near you: events, groups, ways to serve, and places to give." },
  { k: "bell", sel: "header.top a.bell", t: "Notifications and messages", d: "News from the centers, speakers and members you follow, and messages between you and other members." },
  { k: "me", sel: "header.top a.av", t: "Your page, your coach, you", d: "My Page is how others see you. Me holds who you are and a snapshot of you now. My Coach brings today’s step of your plan. Settings holds privacy and reminders, and this tour." },
  { k: "home", sel: "header.top a.hlogo, #tabs a.side-brand", t: "Home brings it together", d: "Today, your open chats, what you intend, and where to carry on. Begin wherever you like. The effort is yours; the outcome is with Him.", go: "Begin" },
];
function tourVisible(el) { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }
function tourTarget(st) { if (!st.sel) return null; return [...document.querySelectorAll(st.sel)].find(tourVisible) || null; }
function tourClose(done) {
  const o = $("#tour"); if (o) o.remove(); TOUR.on = false; document.body.classList.remove("touring"); removeEventListener("resize", tourPlace); removeEventListener("keydown", tourKey, true);
  try { if (!(S.profile || {}).tour) Store.putProfile({ tour: { at: Date.now(), done: done ? 1 : 0 } }); } catch (e) {}
}
function tourKey(ev) { if (!TOUR.on) return; if (ev.key === "Escape") { ev.preventDefault(); tourClose(false); } else if (ev.key === "ArrowRight" || ev.key === "Enter") { ev.preventDefault(); tourStep(1); } else if (ev.key === "ArrowLeft") { ev.preventDefault(); tourStep(-1); } }
function tourStep(d) { const n = TOUR.i + d; if (n >= TOUR_STEPS.length) { tourClose(true); toast("That is the tour. You can take it again from Settings."); return; } TOUR.i = Math.max(0, n); tourDraw(); }
function tourStart(at) {
  if ($("#onb")) return; document.querySelectorAll(".sheet").forEach(s => s.remove());
  TOUR.on = true; TOUR.i = at || 0; document.body.classList.add("touring"); window.scrollTo(0, 0);
  let o = $("#tour"); if (!o) { o = document.createElement("div"); o.id = "tour"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "A tour of the app"); document.body.appendChild(o); }
  addEventListener("resize", tourPlace); addEventListener("keydown", tourKey, true); tourDraw();
}
function tourDraw() {
  const o = $("#tour"); if (!o) return; const st = TOUR_STEPS[TOUR.i], n = TOUR_STEPS.length, last = TOUR.i === n - 1;
  o.dataset.step = st.k; o.dataset.i = TOUR.i;
  o.innerHTML = `<div id="tour-hole" aria-hidden="true"></div><div id="tour-tip" class="tourtip"><i id="tour-arrow" aria-hidden="true"></i>
    <div class="row" style="gap:8px;align-items:flex-start"><p class="kick sp" id="tour-count" style="margin:0">${TOUR.i === 0 ? "A tour of the app" : TOUR.i + " of " + (n - 1)}</p><button class="ib sm" id="tour-x" data-act="tour-x" aria-label="Close the tour and just use the app">${svg("x", 18)}</button></div>
    <h2 class="serif" id="tour-title" style="font-size:22px;line-height:1.2;margin:2px 0 6px">${esc(st.t)}</h2>
    <p id="tour-body" style="margin:0 0 12px;line-height:1.5">${esc(st.d)}</p>
    <div class="row" style="gap:8px">${TOUR.i > 0 ? `<button class="btn sec" id="tour-back" data-act="tour-back" style="flex:0 0 auto;width:auto;padding:0 18px">Back</button>` : `<button class="btn sec" id="tour-skip" data-act="tour-x" style="flex:0 0 auto;width:auto;padding:0 18px">Just use it</button>`}<button class="btn sp" id="tour-next" data-act="tour-next">${esc(st.go || (last ? "Begin" : "Next"))}</button></div></div>`;
  tourPlace(); const b = $("#tour-next"); if (b) b.focus({ preventScroll: true });
}
/* the spotlight and the callout: the hole is laid over the feature, and the callout sits beside it with its arrow pointing at it */
function tourPlace() {
  const o = $("#tour"), hole = $("#tour-hole"), tip = $("#tour-tip"), ar = $("#tour-arrow"); if (!o || !hole || !tip) return;
  const st = TOUR_STEPS[TOUR.i], el = tourTarget(st), W = innerWidth, H = innerHeight, m = 12;
  tip.style.maxWidth = Math.min(380, W - 2 * m) + "px"; tip.style.width = Math.min(380, W - 2 * m) + "px";
  if (!el) { o.dataset.at = "none"; hole.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0`; const th = tip.offsetHeight; tip.style.left = Math.max(m, (W - tip.offsetWidth) / 2) + "px"; tip.style.top = Math.max(m, (H - th) / 2) + "px"; if (ar) ar.style.display = "none"; return; }
  const r = el.getBoundingClientRect(), pad = 6, hx = Math.max(2, r.left - pad), hy = Math.max(2, r.top - pad), hw = Math.min(W - 2 - hx, r.width + 2 * pad), hh = Math.min(H - 2 - hy, r.height + 2 * pad);
  hole.style.cssText = `left:${hx}px;top:${hy}px;width:${hw}px;height:${hh}px`;
  const tw = tip.offsetWidth, th = tip.offsetHeight, cx = hx + hw / 2, cy = hy + hh / 2, gap = 14;
  let side, x, y;
  /* on a wide screen the bar is a menu down the left side: the callout sits to its right, so the menu's other entries stay in view */
  if (el.closest("#tabs") && W >= 900 && hx + hw + gap + tw + m <= W) { side = "right"; x = hx + hw + gap; y = cy - Math.min(th / 2, 48); }
  else if (hy + hh + gap + th + m <= H) { side = "below"; y = hy + hh + gap; x = cx - tw / 2; }
  else if (hy - gap - th - m >= 0) { side = "above"; y = hy - gap - th; x = cx - tw / 2; }
  else if (hx + hw + gap + tw + m <= W) { side = "right"; x = hx + hw + gap; y = cy - th / 2; }
  else { side = "left"; x = hx - gap - tw; y = cy - th / 2; }
  x = Math.max(m, Math.min(W - tw - m, x)); y = Math.max(m, Math.min(H - th - m, y));
  tip.style.left = x + "px"; tip.style.top = y + "px"; o.dataset.at = side;
  if (ar) { ar.style.display = ""; ar.className = "tourarrow " + side;
    if (side === "below" || side === "above") { ar.style.left = Math.max(16, Math.min(tw - 28, cx - x - 7)) + "px"; ar.style.top = ""; }
    else { ar.style.top = Math.max(16, Math.min(th - 28, cy - y - 7)) + "px"; ar.style.left = ""; } }
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"), a = b && b.dataset.act;
  if (a === "tour-start") { ev.preventDefault(); ev.stopPropagation(); TOUR.back = route(); if (!isHomeRoute(route())) { location.hash = "#chat"; setTimeout(() => tourStart(1), 350); } else tourStart(1); return; }
  if (!TOUR.on) return;
  if (a === "tour-x") { ev.preventDefault(); ev.stopPropagation(); tourClose(false); return; }
  if (a === "tour-next") { ev.preventDefault(); ev.stopPropagation(); tourStep(1); return; }
  if (a === "tour-back") { ev.preventDefault(); ev.stopPropagation(); tourStep(-1); return; }
  /* while the tour is up nothing under it is pressed */
  if (!(ev.target.closest && ev.target.closest("#tour-tip"))) { ev.preventDefault(); ev.stopPropagation(); }
}, true);
/* offered once, when the welcome has just ended */
if (typeof renderWelcome === "function") { var _renderWelcomeTour = renderWelcome; renderWelcome = function () { TOUR.saw = true; return _renderWelcomeTour.apply(this, arguments); }; }
function tourMaybe() {
  if (TOUR.on || !S.loaded || $("#onb")) return;
  if (route() === "tour") { history.replaceState(null, "", "#chat"); render(); setTimeout(() => tourStart(0), 200); return; }
  if (!TOUR.saw) return; const p = S.profile || {}; if (!p.onboarded || p.tour) { TOUR.saw = false; return; }
  TOUR.saw = false; setTimeout(() => { if (!$("#onb") && !TOUR.on && !$(".sheet")) tourStart(0); }, 500);
}
if (typeof render === "function") { var _renderTour = render; render = function () { const r = _renderTour.apply(this, arguments); try { if (TOUR.on) setTimeout(tourPlace, 0); else tourMaybe(); } catch (e) {} return r; }; }
/* Settings: the way back to it */
function tourCard() { return `<section class="card fcol" id="set-tour" style="gap:8px"><p class="kick">A tour of the app</p><p style="margin:0">One minute through what is here: your Companion, your practice, the Qur’an, talks, your community and your page.</p><button class="btn sec" id="tour-again" data-act="tour-start" style="align-self:flex-start">${svg("info", 16)} Tour the app</button></section>`; }
if (typeof viewSettings === "function") { var _viewSettingsTour = viewSettings; viewSettings = function () { const h = _viewSettingsTour.apply(this, arguments), at = h.indexOf('id="set-h-about"'); if (at < 0) return h + tourCard(); const cut = h.lastIndexOf("<", at); return h.slice(0, cut) + tourCard() + h.slice(cut); }; }
