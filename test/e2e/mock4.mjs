// A stand-in for the email service (Resend) on port 8794, for the reminder checks.
// POST /emails keeps what it is sent; GET /_emails lists it; DELETE /_emails forgets it.
import http from "node:http";
let box = [];
http.createServer((req, res) => {
  let b = ""; req.on("data", c => (b += c)); req.on("end", () => {
    res.setHeader("content-type", "application/json");
    if (req.method === "POST" && req.url === "/emails") { let j = {}; try { j = JSON.parse(b); } catch (e) {} box.push({ auth: req.headers.authorization || "", ...j }); return res.end(JSON.stringify({ id: "m" + box.length })); }
    if (req.url === "/_emails") { if (req.method === "DELETE") box = []; return res.end(JSON.stringify(box)); }
    res.statusCode = 404; res.end("{}");
  });
}).listen(8794, "127.0.0.1", () => console.log("mock email on 8794"));
