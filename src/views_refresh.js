/* ---------- staying current on the home-screen app ----------
   1. Pull down at the top of any screen to reload (home-screen app only; Safari has its own).
   2. When a new version is published, a small bar offers to update. Checked when the app
      comes back to the front and every 30 minutes. It never reloads on its own, so a
      half-written entry is never lost. */
var STANDALONE = (() => { try { return navigator.standalone === true || matchMedia("(display-mode: standalone)").matches; } catch (e) { return false; } })();
var PTR = null;
function ptrEl() {
  let el = document.getElementById("ptr");
  if (!el) {
    el = document.createElement("div"); el.id = "ptr"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<span class="ptr-dot">${svg("refresh", 18, 2)}</span><span class="ptr-t">Pull to refresh</span>`;
    document.body.appendChild(el);
  }
  return el;
}
function ptrBlocked(t) { return !t || t.closest(".sheet, #gate, #vsheet, textarea, input, select, .swp, [contenteditable=true], audio, video, iframe") || document.querySelector(".sheet, #vsheet, #gate"); }
document.addEventListener("touchstart", ev => {
  PTR = null;
  if (!STANDALONE || ev.touches.length !== 1 || (window.scrollY || document.documentElement.scrollTop) > 0 || ptrBlocked(ev.target)) return;
  PTR = { y: ev.touches[0].clientY, x: ev.touches[0].clientX, d: 0, on: false };
}, { passive: true });
document.addEventListener("touchmove", ev => {
  if (!PTR) return; const t = ev.touches[0]; const dy = t.clientY - PTR.y, dx = t.clientX - PTR.x;
  if (!PTR.on) { if (dy > 10 && dy > Math.abs(dx) * 1.5 && (window.scrollY || 0) <= 0) PTR.on = true; else if (Math.abs(dx) > 10 || dy < -6) { PTR = null; return; } else return; }
  ev.preventDefault();
  PTR.d = Math.min(130, dy * 0.55);
  const el = ptrEl(); el.style.transition = "none"; el.style.transform = `translate(-50%, ${PTR.d - 56}px)`; el.style.opacity = String(Math.min(1, PTR.d / 60));
  el.querySelector(".ptr-dot").style.transform = `rotate(${PTR.d * 3}deg)`;
  el.classList.toggle("ready", PTR.d > 72); el.querySelector(".ptr-t").textContent = PTR.d > 72 ? "Release to refresh" : "Pull to refresh";
}, { passive: false });
document.addEventListener("touchend", () => {
  if (!PTR || !PTR.on) { PTR = null; return; } const go = PTR.d > 72; PTR = null;
  const el = ptrEl(); el.style.transition = "transform .25s ease, opacity .25s ease";
  if (go) { el.classList.add("spin"); el.querySelector(".ptr-t").textContent = "Refreshing"; el.style.transform = "translate(-50%, 18px)"; setTimeout(() => location.reload(), 250); }
  else { el.style.transform = "translate(-50%, -56px)"; el.style.opacity = "0"; }
});

/* new version available */
var UPD = { last: 0, shown: false };
async function checkForUpdate(force) {
  if (!window.BUILD_ID || UPD.shown || (!force && Date.now() - UPD.last < 60_000)) return; UPD.last = Date.now();
  try {
    const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" }); if (!r.ok) return;
    const v = await r.json(); if (v && v.id && v.id !== window.BUILD_ID) showUpdateBar();
  } catch (e) {}
}
function showUpdateBar() {
  if (UPD.shown || document.getElementById("upd")) return; UPD.shown = true;
  const d = document.createElement("div"); d.id = "upd"; d.setAttribute("role", "status");
  d.innerHTML = `<span class="sp">A new version of Entrusted is ready.</span><button class="btn" data-upd="go" style="width:auto;min-height:36px;padding:6px 14px">Update</button><button class="ib xs" data-upd="x" aria-label="Later">${svg("x", 15)}</button>`;
  d.addEventListener("click", ev => { const b = ev.target.closest("[data-upd]"); if (!b) return; if (b.dataset.upd === "go") location.reload(); else d.remove(); });
  document.body.appendChild(d);
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkForUpdate(); });
window.addEventListener("pageshow", ev => { if (ev.persisted) checkForUpdate(true); });
setInterval(() => { if (document.visibilityState === "visible") checkForUpdate(); }, 30 * 60 * 1000);
setTimeout(() => checkForUpdate(true), 8000);
