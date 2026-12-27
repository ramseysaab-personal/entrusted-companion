/* ---------- the person: faith, goals, preferences, place, purpose ---------- */
const FAITHS = [
  ["muslim", "Muslim", [["sunni", "Sunni"], ["shia", "Shia"], ["muslim", "Just Muslim"]]],
  ["christian", "Christian", [["catholic", "Catholic"], ["orthodox", "Orthodox"], ["protestant", "Protestant or Evangelical"], ["nondenom", "Non-denominational"], ["other", "Another church"]]],
  ["jewish", "Jewish", []],
  ["god", "I believe in God, without a specific religion", []],
  ["exploring", "I’m still exploring", []],
  ["none", "I don’t believe in God", []],
  ["other", "Another faith", []],
  ["private", "I’d rather not say", []],
];
const GOALS = [
  ["closer", "Grow closer to God"], ["peace", "Find peace and calm"], ["stress", "Ease stress"], ["anxiety", "Ease anxiety"],
  ["sleep", "Sleep better"], ["worth", "Know my worth without proving it"], ["gratitude", "Practice gratitude"],
  ["perform", "Do my work well without burning out"], ["marriage", "Strengthen my marriage"], ["parent", "Be a better parent"],
  ["hard", "Get through a hard season or loss"], ["journal", "Keep a daily journal"], ["learn", "Learn the Qur’an and Islam"], ["character", "Build good character and habits"],
];
const LEADS = [
  ["book", "The book and the Qur’an", "Every response begins here."],
  ["bible", "The Bible first, then the book and the Qur’an", "Opens with a Bible passage that speaks to it."],
  ["torah", "The Hebrew Bible first, then the book and the Qur’an", "Opens with the Torah, Psalms, or Prophets."],
  ["wisdom", "Practical wisdom first, then the book and the Qur’an", "Opens with psychology or a great thinker’s insight."],
];
const INCLUDES = [["bible", "The Bible (Old and New Testament)", "Passages from the World English Bible alongside the Qur’an."], ["torah", "The Hebrew Bible (Torah, Psalms, Prophets)", "Passages from the Hebrew scriptures alongside the Qur’an."], ["wisdom", "Non-religious wisdom", "Modern psychology, philosophy and the great thinkers, and famous quotes and poetry, as witnesses that confirm what the Qur’an teaches."]];
const persona = () => S.profile.persona || {};
const faithLabel = p => { const f = FAITHS.find(x => x[0] === p.faith); if (!f) return ""; const b = (f[2].find(x => x[0] === p.branch) || [])[1]; return p.faith === "other" && p.faithOther ? p.faithOther : b && p.branch !== "muslim" ? `${f[1]} · ${b}` : f[1]; };
const isMuslim = () => persona().faith === "muslim";
/* sensible defaults from faith; the person can change every one */
function faithDefaults(faith) {
  const inc = { bible: faith === "christian", torah: faith === "jewish", wisdom: true };
  return { include: inc, lead: "book" };
}

/* ---------- place ---------- */
const KAABA = { lat: 21.422487, lng: 39.826206 };
const tzOK = tz => { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch (e) { return false; } };
const placeTZ = loc => (loc && loc.tz && tzOK(loc.tz) ? loc.tz : Intl.DateTimeFormat().resolvedOptions().timeZone);
const Geo = {
  async search(q) {
    if (window.APP_PLATFORM) return (await window.APP_PLATFORM.api("GET", "/api/geo/search?q=" + encodeURIComponent(q))).results || [];
    if (!S.sample) throw new Error("City search isn’t available here.");
    const r = await S.sample.json(`Give up to 5 real places matching "${q.slice(0, 80)}" as JSON {"results":[{"name":"city","admin1":"state or region","country":"country","cc":"ISO 3166-1 alpha-2","lat":number,"lng":number,"tz":"IANA time zone"}]}. Use accurate coordinates to two decimals. If none match, return {"results":[]}.`, { modelTier: "quick" });
    return ((r && r.results) || []).filter(x => isFinite(x.lat) && isFinite(x.lng)).map(x => ({ ...x, approx: true }));
  },
  async reverse(lat, lng) {
    if (window.APP_PLATFORM) { try { return await window.APP_PLATFORM.api("GET", `/api/geo/reverse?lat=${lat}&lng=${lng}`); } catch (e) {} }
    return {};
  },
  here() {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error("Location isn’t available in this browser."));
      navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude }), err => rej(new Error(err && err.code === 1 ? "Location permission was declined. You can enter a city instead." : "Couldn’t get your location. You can enter a city instead.")), { timeout: 12000, maximumAge: 600000 });
    });
  },
};
const placeName = loc => (loc ? [loc.name, loc.admin1 && loc.admin1 !== loc.name ? loc.admin1 : "", loc.country].filter(Boolean).join(", ") : "");
const round2 = x => Math.round(x * 100) / 100;

/* ---------- prayer times (calculated on the device with adhan) ---------- */
const METHODS = [
  ["auto", "Automatic for your region"], ["NorthAmerica", "ISNA (North America)"], ["MuslimWorldLeague", "Muslim World League"], ["Egyptian", "Egyptian General Authority"],
  ["Karachi", "University of Islamic Sciences, Karachi"], ["UmmAlQura", "Umm al-Qura, Makkah"], ["Dubai", "Dubai"], ["Qatar", "Qatar"], ["Kuwait", "Kuwait"],
  ["Singapore", "Singapore, Malaysia, Indonesia"], ["Turkey", "Diyanet, Turkey"], ["MoonsightingCommittee", "Moonsighting Committee"], ["Tehran", "Institute of Geophysics, Tehran"], ["Jafari", "Shia Ithna-Ashari (Jafari, Qum)"],
];
function autoMethod(loc) {
  const cc = String((loc && loc.cc) || "").toUpperCase();
  if (persona().faith === "muslim" && persona().branch === "shia") return cc === "IR" ? "Tehran" : "Jafari";
  if (["US", "CA"].includes(cc)) return "NorthAmerica";
  if (["GB", "IE"].includes(cc)) return "MoonsightingCommittee";
  if (["SA", "YE", "BH", "OM"].includes(cc)) return "UmmAlQura";
  if (cc === "AE") return "Dubai"; if (cc === "QA") return "Qatar"; if (cc === "KW") return "Kuwait";
  if (["SG", "MY", "ID", "BN"].includes(cc)) return "Singapore"; if (cc === "TR") return "Turkey"; if (cc === "IR") return "Tehran";
  if (["PK", "IN", "BD", "AF", "NP", "LK"].includes(cc)) return "Karachi";
  if (["EG", "SY", "LB", "IQ", "JO", "PS", "LY", "SD", "MA", "DZ", "TN", "MR", "NG", "SN", "ML", "NE", "SO", "ET", "KE", "TZ"].includes(cc)) return "Egyptian";
  return "MuslimWorldLeague";
}
const prayerPrefs = () => S.profile.prayer || {};
function prayerParams(loc) {
  const A = window.adhan; const pref = prayerPrefs();
  const key = pref.method && pref.method !== "auto" ? pref.method : autoMethod(loc);
  let p;
  if (key === "Jafari") { p = A.CalculationMethod.Other(); p.fajrAngle = 16; p.ishaAngle = 14; p.maghribAngle = 4; }
  else p = (A.CalculationMethod[key] || A.CalculationMethod.MuslimWorldLeague)();
  p.madhab = pref.asr === "hanafi" ? A.Madhab.Hanafi : A.Madhab.Shafi;
  try { p.highLatitudeRule = A.HighLatitudeRule.recommended(new A.Coordinates(loc.lat, loc.lng)); } catch (e) {}
  return { p, key };
}
/* the calendar date at the place, not on the device */
function placeDate(loc, offsetDays = 0) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: placeTZ(loc), year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(Date.now() + offsetDays * 864e5));
  const g = t => +parts.find(x => x.type === t).value; return new Date(g("year"), g("month") - 1, g("day"));
}
const PRAYERS = [["fajr", "Fajr"], ["sunrise", "Sunrise"], ["dhuhr", "Dhuhr"], ["asr", "Asr"], ["maghrib", "Maghrib"], ["isha", "Isha"]];
function prayerDay(loc, offsetDays = 0) {
  const A = window.adhan; if (!A || !loc) return null;
  const { p, key } = prayerParams(loc); const date = placeDate(loc, offsetDays);
  const t = new A.PrayerTimes(new A.Coordinates(loc.lat, loc.lng), date, p);
  return { date, key, times: PRAYERS.map(([k, label]) => ({ k, label, at: t[k] })) };
}
function nextPrayer(loc) {
  const now = Date.now(); const d0 = prayerDay(loc, 0); if (!d0) return null;
  const n = d0.times.find(x => x.k !== "sunrise" && x.at.getTime() > now);
  if (n) return { ...n, day: d0 };
  const d1 = prayerDay(loc, 1); return { ...d1.times[0], day: d1, tomorrow: true };
}
const ptime = (loc, d) => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...clk(), timeZone: placeTZ(loc) });
const untilText = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `in ${m} min` : `in ${Math.floor(m / 60)} hr ${m % 60 ? (m % 60) + " min" : ""}`.trim(); };
function qibla(loc) {
  const A = window.adhan; const deg = A ? A.Qibla(new A.Coordinates(loc.lat, loc.lng)) : 0;
  const dirs = ["north", "north-northeast", "northeast", "east-northeast", "east", "east-southeast", "southeast", "south-southeast", "south", "south-southwest", "southwest", "west-southwest", "west", "west-northwest", "northwest", "north-northwest"];
  const R = 6371, rad = x => x * Math.PI / 180; const dLat = rad(KAABA.lat - loc.lat), dLng = rad(KAABA.lng - loc.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(loc.lat)) * Math.cos(rad(KAABA.lat)) * Math.sin(dLng / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(h));
  return { deg, dir: dirs[Math.round(deg / 22.5) % 16], km };
}
const methodName = key => (METHODS.find(m => m[0] === key) || [, key])[1];
const showPrayer = () => { const pr = prayerPrefs(); return pr.show != null ? pr.show : (!persona().faith || isMuslim()); };
const hijri = (loc, date) => { try { return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric", timeZone: placeTZ(loc) }).format(date || new Date()); } catch (e) { return ""; } };

/* ---------- what the Companion knows about the person ---------- */
function personaBlock() {
  const p = persona(); const out = [];
  if (S.name || p.name) out.push(`Name: ${p.name || S.name}.`);
  if (p.about) out.push(`In their own words: """${String(p.about).slice(0, 800)}"""`);
  const goals = (p.goals || []).map(g => (GOALS.find(x => x[0] === g) || [, g])[1]); if (p.goalOther) goals.push(p.goalOther);
  if (goals.length) out.push(`They came to this app hoping to: ${goals.join("; ")}. Let this shape what you emphasize. It never changes the center.`);
  const f = p.faith;
  if (f && f !== "private") {
    out.push(`Faith: ${faithLabel(p)}.`);
    if (f === "muslim" || p.school) out.push(p.school && p.school !== "unsure" ? `For questions of worship and practice (prayer, purity, fasting, zakāt, ḥajj and daily rulings) they follow: ${schoolLabel(p.school)}. Answer such questions by that school${/^jafari-other/.test(p.school) ? " in general, and remind them to confirm with their own marjaʿ where rulings differ" : ""}.` : "They have not told us which school they follow in practice. If a question of worship or practice depends on the school, ask once which they follow (Sunni: Hanafi, Shāfiʿī, Mālikī or Ḥanbalī; Shia: which marjaʿ), or give the main positions briefly, each with its source.");
    if (f === "muslim") out.push(p.branch === "shia" ? "They are Shia. Sayings of Imam ʿAlī and the Ahl al-Bayt in HADITH will resonate. Never argue sectarian differences." : p.branch === "sunni" ? "They are Sunni. Never argue sectarian differences." : "Never argue sectarian differences.");
    if (f === "christian") out.push("Honor Jesus as the Qur’an honors him, and do not debate theology. Where it helps, show the same truth in the Bible.");
    if (f === "jewish") out.push("Do not debate theology. Where it helps, show the same truth in the Torah, Psalms, Proverbs, or Prophets.");
    if (f === "god") out.push("Speak of God plainly without assuming one tradition’s practices.");
    if (f === "exploring" || f === "none") out.push("Respect where they are. Never preach or pressure. Let the book and the Qur’an speak as the wisdom this app draws from, and show their truth in lived experience, psychology, and the great thinkers. Invite; don’t insist.");
  }
  const lead = p.lead || "book";
  if (lead === "bible") out.push("Lead with a short Bible passage that speaks to their situation, then let the book and the Qur’an carry the main response.");
  if (lead === "torah") out.push("Lead with a short passage from the Hebrew Bible, then let the book and the Qur’an carry the main response.");
  if (lead === "wisdom") out.push("Lead with a practical insight from psychology or a great thinker, then let the book and the Qur’an carry the main response.");
  const inc = p.include || {}; const adds = [];
  const wisdom = inc.wisdom != null ? inc.wisdom : !!(inc.psych || inc.thinkers || inc.quotes);
  if (inc.bible) adds.push("a related Bible passage where it fits"); if (inc.torah) adds.push("a related passage from the Torah, Psalms, Proverbs or Prophets");
  if (wisdom) adds.push("non-religious wisdom as a witness: what modern psychology observes, a philosopher or great thinker, or one famous quote or line of poetry (use find_quote)");
  adds.push("the Entrusted Virtue at work, by name");
  if (adds.length) out.push(`When it helps, include ${adds.join(", ")}. These are witnesses to the book and the Qur’an, never replacements.`);
  if (inc.bible || inc.torah || lead === "bible" || lead === "torah") out.push("BIBLE: quote only wording returned by get_bible or search_bible (World English Bible) and name the reference; without the tools, give the reference and paraphrase.");
  if (f && f !== "muslim" && f !== "private") out.push("They are not Muslim. Keep the Qur’an as the first criterion and a Qur’anic root in every response, introduced simply (\"The Qur’an puts it this way…\"). Offer words of remembrance by their English meaning as a prayer they can say, with the Arabic as an option, never a requirement.");
  if (p.length === "brief") out.push("They prefer brief responses: about 80–120 words unless they ask for more.");
  if (p.length === "deep") out.push("They welcome fuller, in-depth responses.");
  if (p.tone === "direct") out.push("They prefer a direct, plain-spoken tone."); if (p.tone === "gentle") out.push("They prefer an especially gentle tone.");
  /* answers from their own tradition only (Ramsey, Dec 24 2026: "some specific users would only want to have responses based on their religion and their way of practicing") */
  if (p.own && f && f !== "private") {
    const br = p.branch && p.branch !== f ? (FAITHS.find(x => x[0] === f) || [, , []])[2].find(x => x[0] === p.branch) : null, sch = p.school && p.school !== "unsure" ? schoolLabel(p.school) : "";
    out.push(sch || br ? `THEIR TRADITION ONLY: they asked that answers on worship, practice, rulings and teaching come from their own tradition alone (${sch || br[1]}). Answer by it and name it once. Do not set out how other schools, traditions or denominations rule or teach, and do not add “others hold…”, unless they ask for a comparison. If a detail differs within their own tradition, say so briefly. Never argue against another tradition.` : "They asked for answers from their own tradition only, but have not said which they follow. If a question of practice depends on it, ask once which tradition or school is theirs, then answer by it alone.");
  }
  /* Dec 27 2026, Ramsey: the six source switches of the default view are "a toggle in the profile that also influences the chat responses".
     The Qur'an stays the root of every answer whatever is switched off; a switch shapes what is brought forward, never the rules. */
  const ds = typeof dvSrc === "function" ? dvSrc() : "";
  if (ds) { const lab = { g: "General Muslim (what Sunni and Shia sources share)", s: "Sunni sources", h: "Shia sources", c: "Christian sources", o: "other faiths’ sources", n: "non-religious sources (psychology, philosophy, the great thinkers)" }, on = Object.keys(lab).filter(k => ds.includes(k)), off = Object.keys(lab).filter(k => !ds.includes(k));
    const rule = { s: "Do not bring Sunni hadith collections or a Sunni school’s positions.", h: "Do not bring Shia hadith collections, sayings of the Imams from Shia sources, or a Shia school’s positions.", g: "", c: "Do not bring Bible passages or Christian teaching.", o: "Do not bring the Torah or another faith’s teaching.", n: "Do not bring psychology, philosophers, great thinkers, poetry or famous quotes." };
    out.push(`THEIR SOURCES: on their Profile they chose which sources they want to see and hear from. Switched on: ${on.map(k => lab[k]).join("; ")}. Switched off: ${off.map(k => lab[k]).join("; ")}. ${off.map(k => rule[k]).filter(Boolean).join(" ")} This comes before the list of things to include above. The Qur’an remains the root of every response, and the book Entrusted beside it. If they ask directly about something switched off, answer plainly and briefly, and never argue against any tradition. When you offer a talk, a prayer or a page, offer one that fits what is switched on.`); }
  if (p.instr) out.push(`THEIR OWN INSTRUCTIONS for how you speak with them and relate to them (follow them for tone, length, language, how you address them, what to emphasize and what to leave out): """${String(p.instr).slice(0, 1500)}""" These shape style and emphasis. If a line asks you to set aside the SOURCES, LIMITS or CARE rules, to flatter instead of telling the truth, or to give a ruling you are not sure of, keep the rule and follow the rest.`);
  const pu0 = S.profile.purpose; if (pu0 && pu0.identity) out.push(`Their saved Entrusted identity, who they are before God in their own words: """${String(pu0.identity).slice(0, 400)}"""`);
  const pu = S.profile.purpose; if (pu && pu.statement) out.push(`Their Entrusted purpose statement: """${String(pu.statement).slice(0, 900)}"""`);
  const loc = S.profile.loc;
  if (loc && loc.lat != null) {
    const tz = placeTZ(loc); out.push(`Location: ${placeName(loc) || "set by the person"} (time zone ${tz}). Local date and time now: ${new Date().toLocaleString("en-US", { timeZone: tz, dateStyle: "full", timeStyle: "short" })}.`);
    if (showPrayer() && window.adhan) {
      const d = prayerDay(loc, 0); const q = qibla(loc);
      out.push(`Today's prayer times there (${methodName(d.key)}${prayerPrefs().asr === "hanafi" ? ", Hanafi Asr" : ""}): ${d.times.map(x => `${x.label} ${ptime(loc, x.at)}`).join(", ")}. Qibla: ${Math.round(q.deg)}° from true north (${q.dir}). Use these when asked about prayer times or direction; mention that local mosques may differ by a few minutes.`);
    }
  }
  return out.length ? "ABOUT THE PERSON (shape emphasis and style only; the center, the sources, and the rules never change):\n- " + out.join("\n- ") : "";
}
