// A stand-in for the email service (Resend) on port 8794, for the reminder checks.
// POST /emails keeps what it is sent; GET /_emails lists it; DELETE /_emails forgets it.
// Since Dec 22 2026 it also stands in for two things the Lectures checks need (shot54.py):
//   GET  /oembed?url=…    YouTube's public card for a video (YT_OEMBED_URL=http://127.0.0.1:8794/oembed)
//   POST /v1/messages     the model, for the two JSON questions those checks reach (ANTHROPIC_BASE_URL=http://127.0.0.1:8794):
//                         the Companion's reading of a member's lecture, and the reading of a new entry. GET /_ai lists what it was asked.
import http from "node:http";
let box = [], asked = [];
http.createServer((req, res) => {
  let b = ""; req.on("data", c => (b += c)); req.on("end", () => {
    res.setHeader("content-type", "application/json");
    if (req.method === "POST" && req.url === "/emails") { let j = {}; try { j = JSON.parse(b); } catch (e) {} box.push({ auth: req.headers.authorization || "", ...j }); return res.end(JSON.stringify({ id: "m" + box.length })); }
    if (req.method === "GET" && req.url.startsWith("/oembed")) { const v = (decodeURIComponent(req.url).match(/v=([A-Za-z0-9_-]{11})/) || [])[1]; if (!v || v === "notfound000") { res.statusCode = 404; return res.end("{}"); } return res.end(JSON.stringify({ title: "The stand-in’s title for " + v, author_name: "Stand-in Channel" })); }
    if (req.url === "/_ai") return res.end(JSON.stringify(asked));
    if (req.method === "POST" && req.url === "/v1/messages") { let j = {}; try { j = JSON.parse(b); } catch (e) {} const last = j.messages && j.messages[j.messages.length - 1], q = typeof (last && last.content) === "string" ? last.content : JSON.stringify(last && last.content); asked.push(q.slice(0, 3000));
      const text = /added a recorded lecture from YouTube/.test(q)
        ? JSON.stringify({ sum: "It seems to be about patience when a prayer is not yet answered.", link: "It could help a person keep faithful effort and leave the outcome with God.", virtues: [25, 7, 99], diseases: ["D19", "D77"], chambers: ["CH3", "CH9"], quran: ["2:153", "999:1"], practice: "Name one outcome you are gripping and say Ḥasbiyallāh.", mod: "faith" })
        : JSON.stringify({ kind: "journal", title: "Notes while listening", themes: ["my day"], chamber: null, virtue_hint: null, question: null, acknowledgement: "Thank you for writing this down.", offer: "Would you like to reflect on it together?", journal_entry: false });
      return res.end(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", content: [{ type: "text", text }], stop_reason: "end_turn", usage: { input_tokens: 100, output_tokens: 50 } })); }
    if (req.url === "/_emails") { if (req.method === "DELETE") box = []; return res.end(JSON.stringify(box)); }
    res.statusCode = 404; res.end("{}");
  });
}).listen(8794, "127.0.0.1", () => console.log("mock email on 8794"));
