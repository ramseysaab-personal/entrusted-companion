// Made-up records for the tests. None of this is tafsir: the "summaries" are placeholder sentences.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as C from "../../tafsir/core.js";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const REAL = JSON.parse(fs.readFileSync(path.join(root, "private_data", "tafsir_master.json"), "utf8")).tabs;
export const VIRTUES = JSON.parse(fs.readFileSync(path.join(root, "src", "content", "kb", "knowledge_base_tabs.json"), "utf8"))["Virtues"];
const words = (n, tag) => Array.from({ length: n }, (_, i) => `${tag}${i + 1}`).join(" ");
const H = C.REQUIRED, row = (tab, o) => H[tab].map(k => o[k] ?? "");
export const src = (id, tradition, work) => row("Sources", { "Source ID": id, Work: work, "Arabic title": "عنوان", "Scholar or team": `Scholar of ${id}`, Dates: "1900–1980", Place: "Testville", Tradition: tradition, School: "Test school", Method: "Test method", "Original language": "Arabic", Edition: `${work}, test edition`, Translator: "Test translator", Coverage: "Test", History: "Test history", "Scholarly context": "Test context", "How to cite": "Test", Status: "Approved" });
export const com = (verse, source, o = {}) => row("Commentary", { Verse: verse, "Source ID": source, Summary: words(45, source.toLowerCase()), "Heart teaching": `Heart teaching of ${source}.`, Remedy: "", "Key claim": `Key claim of ${source}.`, Scope: "VERSE_ONLY", "Passage covered": verse, "Occasion reported": "NOT_FOUND", Locator: "Vol. 1, p. 1", "Source URL": `https://example.org/${source}/${verse}`, "Access date": "2026-12-19", Confidence: "HIGH", Verified: "Yes", Revision: "1", Notes: "", ...o });
export const cmp = (verse, su, sh, o = {}) => row("Shared Ground", { Verse: verse, "Sunni source": su, "Shia source": sh, Finding: "MATERIAL_DIFFERENCE", "Shared ground": "Both works read the verse as a call to trust.", "Heart agreement": "Yes", "Shared heart teaching": "Trust steadies the heart.", Difference: "X_SUNNI reads the address as general. X_SHIA reads it as particular.", "Difference type": "SCOPE", "Sectarian issue": "No", "App safe": "Yes", Confidence: "HIGH", Verified: "Yes", Revision: "1", Notes: "", ...o });
export const link = (verse, type, code, source, o = {}) => row("Framework Links", { Verse: verse, Type: type, Code: code, "Name from directory": "", Strength: "PRIMARY", "Why this fits": `Why ${type} ${code} fits.`, "Source ID": source, "Entrusted reflection": `Reflection for ${type} ${code}?`, Verified: "Yes", Revision: "1", Notes: "", ...o });
export const question = (id, verse, text, o = {}) => row("Questions", { "Question ID": id, Verse: verse, Type: "SCHOLAR_REVIEW_NEEDED", Question: text, "Why it matters": "", "Works consulted": "", "Review by": "", Status: "Open", ...o });
export const review = (verse, su, sh, release, role, digest, o = {}) => row("Reviews", { Verse: verse, "Sunni source": su, "Shia source": sh, "Release ID": release, Role: role, Decision: "Approved", Reviewer: `Reviewer ${role}`, Date: "2026-12-20", Notes: "", "Content digest": digest, ...o });
// A small, fully verified knowledge base for one verse (2:255) and one pair, plus a second Sunni work.
export function fixture() {
  const V = "2:255";
  return {
    "Sources": [H["Sources"], src("X_SUNNI", "Sunni", "Test Sunni Work"), src("X_SHIA", "Shia", "Test Shia Work"), src("X_SUNNI2", "Sunni", "Second Sunni Work")],
    "Commentary": [H["Commentary"], com(V, "X_SUNNI"), com(V, "X_SHIA"), com(V, "X_SUNNI2")],
    "Surah Context": [H["Surah Context"], row("Surah Context", { "Surah no.": "2", "Source ID": "X_SUNNI", Period: "Madinan", "Timing and order": "NOT_FOUND", "Reported occasion": "NOT_FOUND", "Central theme": "A test theme.", "Heart relevance": "", Locator: "Intro", "Source URL": "https://example.org/X_SUNNI/2", "Access date": "2026-12-19", Confidence: "HIGH", Verified: "Yes", Revision: "1" })],
    "Shared Ground": [H["Shared Ground"], cmp(V, "X_SUNNI", "X_SHIA"), cmp(V, "X_SUNNI2", "X_SHIA")],
    "Framework Links": [H["Framework Links"], link(V, "VIRTUE", "7", "X_SUNNI"), link(V, "VIRTUE", "7", "X_SHIA"), link(V, "TRUTH", "T05", "X_SUNNI", { Strength: "SUPPORTING" }), link(V, "DISEASE", "D1", "X_SUNNI"), link(V, "LANGUAGE", "the unified heart", "X_SHIA")],
    "Framework": REAL["Framework"], "Questions": [H["Questions"]], "Reviews": [H["Reviews"]], "Virtue Directory": REAL["Virtue Directory"], "Surahs": REAL["Surahs"],
  };
}
export const PEOPLE = new Map([["sunni@example.com", "sunni"], ["shia@example.com", "shia"], ["rights@example.com", "rights"]]);
// The three signed-in approvals and the three matching rows of the Reviews tab, for the content as it stands.
export function approve(tabs, verse = "2:255", su = "X_SUNNI", sh = "X_SHIA") {
  const kb = C.buildKb(tabs, VIRTUES).kb, r = C.releaseOf(kb, verse, su, sh);
  tabs["Reviews"] = [H["Reviews"], ...["Sunni", "Shia", "Rights"].map(role => review(verse, su, sh, r.release, role, r.digest))];
  return { release: r, approvals: [...PEOPLE].map(([user, role]) => ({ release: r.release, digest: r.digest, role, decision: "Approved", user })) };
}
