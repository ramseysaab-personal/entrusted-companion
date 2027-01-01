/* ================= Moving between sub-tabs (Dec 31 2026) =================
   Ramsey: "When you swap between the subtabs just under the pages search entry, it should not take you to the top of the page between
   navigating. It should move between tabs and come back to the search. The search line should be the first item in the screen when
   moving from one sub-tab to the next… All the pages with the sub-tab line dividers just under a search line in the app have that issue.
   Fix them all… That includes the Home page and the My Page modules and others."
   One rule for every page that has the line of sub-tabs (nav.subseg): after a tap on one of them, the page is drawn and then set so the
   search row above the sub-tabs is the first thing under the header. A page whose sub-tabs have no search row above them is set to the
   sub-tabs themselves. The module's own tabs at the very top still open at the top of the page. A touch, a wheel or a key from the
   member ends it at once, so the page never fights the hand. */
var FLW = { hop: 0 };
/* any other tap ends it: a module's own tab, a link or a chip tapped soon after must not be pulled back to the search row */
document.addEventListener("click", ev => { const a = ev.target.closest && ev.target.closest("nav.subseg a"); FLW.hop = a ? Date.now() : 0; }, true);
["wheel", "touchmove", "keydown"].forEach(k => window.addEventListener(k, () => { if (FLW.hop && Date.now() - FLW.hop > 250) FLW.hop = 0; }, { passive: true }));
function flowBar() {
  const nav = document.querySelector("#view nav.subseg"); if (!nav) return null;
  let p = nav.previousElementSibling;
  for (let i = 0; i < 3 && p; i++, p = p.previousElementSibling) if (p.classList && (p.classList.contains("ubar") || p.classList.contains("sclrline"))) { if (p.classList.contains("ubar")) return p; }
  return nav;
}
function flowHop() {
  const bar = flowBar(); if (!bar) return; const top = document.getElementById("top"), st = top ? getComputedStyle(top).position : "";
  const off = top && (st === "sticky" || st === "fixed") ? top.getBoundingClientRect().height : 0;
  window.scrollTo(0, Math.max(0, Math.round(bar.getBoundingClientRect().top + window.scrollY - off - 6)));
}
var _renderFlow = render;
render = function () { const out = _renderFlow.apply(this, arguments); if (FLW.hop && Date.now() - FLW.hop < 3500) { try { flowHop(); } catch (e) {} } else FLW.hop = 0; return out; };
