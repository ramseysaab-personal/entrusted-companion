// Jan 1 2027: the admins' "Check the services": what a pasted YouTube link is, and that a key never reaches a message.
import test from "node:test"; import assert from "node:assert/strict";
import { ytIdOf, strike } from "../../checks/index.js";
test("a playlist, a video, or neither", () => {
  assert.deepEqual(ytIdOf("https://www.youtube.com/playlist?list=PLH7XEj_KFqRc0123456789"), { kind: "playlist", id: "PLH7XEj_KFqRc0123456789" });
  assert.deepEqual(ytIdOf("https://www.youtube.com/watch?v=klPCWGvdRUM&list=PLabcdefghijklmnop"), { kind: "playlist", id: "PLabcdefghijklmnop" }, "a video opened inside a playlist is the playlist");
  assert.deepEqual(ytIdOf("https://youtu.be/klPCWGvdRUM"), { kind: "video", id: "klPCWGvdRUM" }); assert.deepEqual(ytIdOf("https://www.youtube.com/watch?v=klPCWGvdRUM"), { kind: "video", id: "klPCWGvdRUM" });
  assert.deepEqual(ytIdOf("https://www.youtube.com/shorts/klPCWGvdRUM"), { kind: "video", id: "klPCWGvdRUM" }); assert.deepEqual(ytIdOf("klPCWGvdRUM"), { kind: "video", id: "klPCWGvdRUM" });
  assert.equal(ytIdOf("https://example.org/article"), null); assert.equal(ytIdOf(""), null);
});
test("a key is struck out of whatever a service says, and the message is kept short", () => {
  assert.equal(strike("Bad key AIzaSyEXAMPLEKEY000 for project", "AIzaSyEXAMPLEKEY000"), "Bad key [key] for project");
  assert.equal(strike("  two\n lines ", ""), "two lines"); assert.equal(strike("x".repeat(900)).length, 300); assert.equal(strike(null), "");
});
