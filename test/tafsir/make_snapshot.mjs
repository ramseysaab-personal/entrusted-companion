// Writes a made-up snapshot for the server tests:  node test/tafsir/make_snapshot.mjs <file> approved|edited|broken
import fs from "node:fs";
import { fixture, approve, com, cmp, VIRTUES } from "./fixture.mjs";
const [file, kind = "approved"] = process.argv.slice(2);
const t = fixture();
t["Commentary"][1] = com("2:255", "X_SUNNI", { Notes: "PRIVATE-NOTE for the editor" }); t["Shared Ground"][1] = cmp("2:255", "X_SUNNI", "X_SHIA", { Notes: "PRIVATE-NOTE for the editor" });
const a = approve(t);                                   // release ID and digest of the approved content, and its three Reviews rows
if (kind === "edited") t["Commentary"][1] = com("2:255", "X_SUNNI", { "Key claim": "A claim edited after approval.", Revision: "2" });
if (kind === "broken") delete t["Commentary"];
t["Virtues"] = VIRTUES;
fs.writeFileSync(file, JSON.stringify({ meta: { origin: `made-up test records (${kind})` }, tabs: t }));
console.log(JSON.stringify({ release: a.release.release, digest: a.release.digest }));
