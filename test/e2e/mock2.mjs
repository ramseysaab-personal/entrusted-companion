// Stand-ins for Anthropic (with web search), OpenStreetMap search and LaunchGood. Test data only: none of these places or campaigns are real.
import http from "node:http";
let mode = "ok", calls = [], paused = false;
const PLACES = { map: "mosques near Testville, MI", places: [
  { name: "Stand-in Mosque One", kind: "mosque", address: "100 Test Rd, Testville, MI 48000", phone: "(555) 010-0001", hours: "Open for the five daily prayers", friday: "1:00 PM and 2:00 PM", website: "https://one.example.org", donate: "https://one.example.org/donate", programs: [{ what: "Weekend school", when: "Saturdays 10 AM" }, { what: "Youth night", when: "Fridays after Maghrib" }], note: "Stand-in note about the first place." },
  { name: "Stand-in Center Two", kind: "Islamic center", address: "200 Sample Ave, Testville, MI 48000", phone: "", hours: "", friday: "", website: "javascript:alert(1)", donate: "", programs: [], note: "" },
  { name: "", kind: "x" } ] };
const answer = () => [
  { type: "text", text: "I'll look that up." },
  { type: "server_tool_use", id: "srvtoolu_1", name: "web_search", input: { query: "mosques near Testville MI" } },
  { type: "web_search_tool_result", tool_use_id: "srvtoolu_1", content: [{ type: "web_search_result", url: "https://one.example.org", title: "Stand-in Mosque One", encrypted_content: "x" }] },
  { type: "text", text: "I found two places near you. ", citations: [{ type: "web_search_result_location", url: "https://one.example.org", title: "Stand-in Mosque One", cited_text: "x" }] },
  { type: "text", text: "Stand-in Mosque One is the closest, and its youth night is this Friday. A simple first step is to go to Friday prayer and say hello to one person.\n\n<places>" + JSON.stringify(PLACES) + "</places>" } ];
const CAMPS = [
  { id: 101, slug: "standin-water-wells", url: "https://www.launchgood.com/v4/campaign/standin-water-wells", name: "Stand-in campaign: water wells", tagline: "Test tagline for the first campaign.", goal: 50000, raised: 32000, fundedPercentage: 64, daysLeft: 12, settlementCurrency: "USD", zakatVerified: true, country: "Testland", imageUrl: "https://images.example.org/a.jpg", organization: { id: 9, name: "Stand-in Relief" }, status: "live" },
  { id: 102, slug: "standin-school", url: "https://evil.example.com/x", name: "Stand-in campaign: a school", tagline: "", goal: 0, raised: 0, daysLeft: null, settlementCurrency: "USD", zakatVerified: false, imageUrl: "", creatorName: "Someone", status: "live" } ];
http.createServer((req, res) => {
  let body = ""; req.on("data", c => body += c); req.on("end", () => {
    const u = new URL(req.url, "http://x"), send = (code, j) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(j)); };
    if (u.pathname === "/_mode") { mode = u.searchParams.get("m") || "ok"; paused = false; return send(200, { mode }); }
    if (u.pathname === "/_calls") return send(200, calls);
    if (u.pathname === "/v1/messages") {
      const b = JSON.parse(body || "{}"); calls.push({ api: "anthropic", key: !!req.headers["x-api-key"], model: b.model, tool: b.tools && b.tools[0], system: (b.system || "").slice(0, 400), messages: b.messages.map(m => ({ role: m.role, content: typeof m.content === "string" ? m.content.slice(0, 160) : "[blocks:" + m.content.length + "]" })) });
      const usage = { input_tokens: 1200, output_tokens: 300 };
      /* the giving search asks the quick model for search terms only (no tools) */
      if (!b.tools && /search terms for a fundraising site/.test(b.system || "")) { const t = String(b.messages[b.messages.length - 1].content || ""); return send(200, { content: [{ type: "text", text: JSON.stringify({ terms: /orphan/i.test(t) ? ["orphans"] : /zzz/i.test(t) ? ["zzz nothing"] : [] }) }], stop_reason: "end_turn", usage: { input_tokens: 200, output_tokens: 20 } }); }
      if (!b.tools || !/^web_search/.test(b.tools[0].type)) return send(400, { type: "error", error: { message: "this stand-in only answers local searches" } });
      if (mode === "off") return send(400, { type: "error", error: { type: "invalid_request_error", message: "Web search is not enabled for this organization." } });
      if (mode === "busy") return send(529, { type: "error", error: { message: "overloaded" } });
      if (mode === "nosearch") return send(200, { content: [{ type: "text", text: "From memory: <places>" + JSON.stringify(PLACES) + "</places>" }], stop_reason: "end_turn", usage });
      if (mode === "pause" && !paused) { paused = true; return send(200, { content: answer().slice(0, 3), stop_reason: "pause_turn", usage }); }
      if (mode === "pause") return send(200, { content: answer().slice(3), stop_reason: "end_turn", usage });
      if (b.messages.length > 1) return send(200, { content: [{ type: "text", text: "A plain follow-up answer with no new places." }], stop_reason: "end_turn", usage });
      return send(200, { content: answer(), stop_reason: "end_turn", usage });
    }
    if (u.pathname === "/search") { calls.push({ api: "osm", q: u.searchParams.get("q"), ua: req.headers["user-agent"] });
      if (/nothing/i.test(u.searchParams.get("q"))) return send(200, []);
      return send(200, [{ name: "Stand-in Mosque One", display_name: "Stand-in Mosque One, 100, Test Rd, Testville, Michigan, 48000, United States", lat: "42.3", lon: "-83.4", type: "place_of_worship", address: { house_number: "100", road: "Test Rd", city: "Testville", state: "Michigan", postcode: "48000", country: "United States", country_code: "us" }, extratags: { religion: "muslim", website: "https://one.example.org", phone: "+1 555 010 0001" } }, { name: "", display_name: "Another Stand-in Hall, Sample Ave, Testville", lat: "42.31", lon: "-83.41", type: "community_centre", address: { road: "Sample Ave", town: "Testville", state: "Michigan", country_code: "us" } }]); }
    if (u.pathname === "/oauth/token") { calls.push({ api: "lg-token", basic: /^Basic /.test(req.headers.authorization || ""), body }); return /^Basic /.test(req.headers.authorization || "") && body === "grant_type=client_credentials" ? send(200, { access_token: "lgtok", token_type: "Bearer", expires_in: 900 }) : send(401, { error: "invalid_client" }); }
    if (u.pathname.startsWith("/campaigns")) {
      if (req.headers.authorization !== "Bearer lgtok") return send(401, { error: "unauthorized" });
      calls.push({ api: "lg", path: u.pathname + u.search });
      const id = +(u.pathname.split("/")[2] || 0);
      if (id) { const c = CAMPS.find(x => x.id === id); return c ? send(200, { data: { ...c, raised: c.raised + 500 } }) : send(404, { error: "not_found" }); }
      const slug = u.searchParams.get("slug"), text = u.searchParams.get("q") || ""; return send(200, { data: slug ? CAMPS.filter(c => c.slug === slug) : /nothing/i.test(text) ? [] : /orphan/i.test(text) ? [{ ...CAMPS[0], id: 103, slug: "standin-orphans", url: "https://www.launchgood.com/v4/campaign/standin-orphans", name: "Stand-in campaign: care for orphans" }] : CAMPS, meta: { hasMore: false } });
    }
    send(404, { message: "not found" });
  });
}).listen(8792, () => console.log("mock2 on 8792"));
