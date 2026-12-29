import test from "node:test";
import assert from "node:assert/strict";
import { cleanRec, recList, recLast, recTotal, recText, recShort, recRule, recInstant, recAddMin, recMinutes, recWeekday, recNthOf } from "../../community/recur.js";

test("what a form sends is cleaned: unknown kinds, a count of one and a past end date do not repeat or do not end", () => {
  assert.equal(cleanRec(null, "2027-01-06T19:00"), null);
  assert.equal(cleanRec({ f: "x" }, "2027-01-06T19:00"), null);
  assert.equal(cleanRec({ f: "w" }, "not a time"), null);
  assert.equal(cleanRec({ f: "d", count: 1 }, "2027-01-06T19:00"), null);
  assert.deepEqual(cleanRec({ f: "d", n: 0 }, "2027-01-06T19:00"), { f: "d", n: 1 });
  assert.deepEqual(cleanRec({ f: "d", n: 500, count: 9999 }, "2027-01-06T19:00"), { f: "d", n: 99, count: 730 });
  /* the first day's own weekday (a Wednesday) is always one of the days */
  assert.deepEqual(cleanRec({ f: "w", days: [1, 1, 9, "5"] }, "2027-01-06T19:00"), { f: "w", n: 1, days: [1, 3, 5] });
  assert.deepEqual(cleanRec({ f: "m", by: "nonsense", until: "2027-06-30" }, "2027-01-06T19:00"), { f: "m", n: 1, by: "date", until: "2027-06-30" });
  assert.deepEqual(cleanRec({ f: "m", by: "last", until: "2020-01-01" }, "2027-01-06T19:00"), { f: "m", n: 1, by: "last" }, "an end before the first day is dropped");
  assert.deepEqual(cleanRec({ f: "y", until: "2030-01-06", count: 5 }, "2027-01-06T19:00"), { f: "y", n: 1, until: "2030-01-06" }, "an end date wins over a count");
});
test("daily, weekly, every two weeks on several days", () => {
  assert.deepEqual(recList("2027-01-06T19:00", { f: "d", n: 1 }, "", 3), ["2027-01-06T19:00", "2027-01-07T19:00", "2027-01-08T19:00"]);
  assert.deepEqual(recList("2027-01-06T19:00", { f: "d", n: 3 }, "", 3), ["2027-01-06T19:00", "2027-01-09T19:00", "2027-01-12T19:00"]);
  assert.deepEqual(recList("2027-01-06T19:00", { f: "w", n: 1, days: [3] }, "", 3), ["2027-01-06T19:00", "2027-01-13T19:00", "2027-01-20T19:00"]);
  /* a Wednesday start, Mondays, Wednesdays and Fridays every second week: the Monday before the start is not one */
  assert.deepEqual(recList("2027-01-06T19:00", { f: "w", n: 2, days: [1, 3, 5] }, "", 5), ["2027-01-06T19:00", "2027-01-08T19:00", "2027-01-18T19:00", "2027-01-20T19:00", "2027-01-22T19:00"]);
});
test("monthly: the same day, the nth weekday, the last weekday; a month without the day is passed over", () => {
  assert.deepEqual(recList("2027-01-31T10:00", { f: "m", n: 1, by: "date" }, "", 3), ["2027-01-31T10:00", "2027-03-31T10:00", "2027-05-31T10:00"]);
  /* Jan 6 2027 is the first Wednesday */
  assert.deepEqual(recNthOf("2027-01-06T19:00"), { k: 1, last: false });
  assert.deepEqual(recList("2027-01-06T19:00", { f: "m", n: 1, by: "nth" }, "", 3), ["2027-01-06T19:00", "2027-02-03T19:00", "2027-03-03T19:00"]);
  /* Jan 29 2027 is the fifth and last Friday: February has no fifth Friday */
  assert.deepEqual(recNthOf("2027-01-29T13:00"), { k: 5, last: true });
  assert.deepEqual(recList("2027-01-29T13:00", { f: "m", n: 1, by: "nth" }, "", 3), ["2027-01-29T13:00", "2027-04-30T13:00", "2027-07-30T13:00"]);
  assert.deepEqual(recList("2027-01-29T13:00", { f: "m", n: 1, by: "last" }, "", 3), ["2027-01-29T13:00", "2027-02-26T13:00", "2027-03-26T13:00"]);
  assert.deepEqual(recList("2027-01-15T09:00", { f: "m", n: 3, by: "date" }, "", 3), ["2027-01-15T09:00", "2027-04-15T09:00", "2027-07-15T09:00"]);
});
test("yearly, with a leap day", () => {
  assert.deepEqual(recList("2027-03-05T18:00", { f: "y", n: 1 }, "", 2), ["2027-03-05T18:00", "2028-03-05T18:00"]);
  assert.deepEqual(recList("2028-02-29T18:00", { f: "y", n: 1 }, "", 2), ["2028-02-29T18:00", "2032-02-29T18:00"]);
});
test("it ends on a date or after a count, and the next one is found from now", () => {
  const w = { f: "w", n: 1, days: [3], until: "2027-01-27" };
  assert.deepEqual(recList("2027-01-06T19:00", w, "", 10), ["2027-01-06T19:00", "2027-01-13T19:00", "2027-01-20T19:00", "2027-01-27T19:00"], "the end date itself counts");
  assert.equal(recTotal("2027-01-06T19:00", w), 4);
  assert.equal(recLast("2027-01-06T19:00", w), "2027-01-27T19:00");
  assert.deepEqual(recList("2027-01-06T19:00", w, "2027-01-14T00:00", 1), ["2027-01-20T19:00"]);
  assert.deepEqual(recList("2027-01-06T19:00", w, "2027-01-28T00:00", 1), [], "after the last one there is none");
  /* one that has begun still counts until it ends */
  assert.deepEqual(recList("2027-01-06T19:00", w, "2027-01-13T20:00", 1, 90), ["2027-01-13T19:00"]);
  assert.deepEqual(recList("2027-01-06T19:00", w, "2027-01-13T20:31", 1, 90), ["2027-01-20T19:00"]);
  const c = { f: "d", n: 1, count: 3 };
  assert.deepEqual(recList("2027-01-06T19:00", c, "", 10), ["2027-01-06T19:00", "2027-01-07T19:00", "2027-01-08T19:00"]);
  assert.equal(recLast("2027-01-06T19:00", c), "2027-01-08T19:00");
  assert.equal(recLast("2027-01-06T19:00", { f: "d", n: 1 }), "", "one that never ends has no last");
  assert.equal(recTotal("2027-01-06T19:00", { f: "d", n: 1 }), null);
  /* a daily event that began years ago is still found */
  assert.deepEqual(recList("2010-01-01T05:30", { f: "d", n: 1 }, "2027-06-01T00:00", 1), ["2027-06-01T05:30"]);
  /* not repeating */
  assert.deepEqual(recList("2027-01-06T19:00", null, "", 3), ["2027-01-06T19:00"]);
});
test("in words, and as a calendar's rule", () => {
  assert.equal(recText("2027-01-06T19:00", { f: "d", n: 1 }), "Every day");
  assert.equal(recText("2027-01-06T19:00", { f: "w", n: 1, days: [1, 3] }), "Every week on Monday and Wednesday");
  assert.equal(recText("2027-01-04T19:00", { f: "w", n: 1, days: [1, 2, 3, 4, 5] }), "Every weekday, Monday to Friday");
  assert.equal(recText("2027-01-06T19:00", { f: "w", n: 2, days: [3], until: "2027-03-05" }), "Every 2 weeks on Wednesday, until March 5, 2027");
  assert.equal(recText("2027-01-06T19:00", { f: "m", n: 1, by: "nth" }), "Every month on the first Wednesday");
  assert.equal(recText("2027-01-29T13:00", { f: "m", n: 1, by: "last" }), "Every month on the last Friday");
  assert.equal(recText("2027-01-15T09:00", { f: "m", n: 3, by: "date", count: 4 }), "Every 3 months on day 15, 4 times");
  assert.equal(recText("2027-03-05T18:00", { f: "y", n: 1 }), "Every year on March 5");
  assert.equal(recShort({ f: "w", n: 1 }), "Weekly"); assert.equal(recShort({ f: "m", n: 2 }), "Every 2 months"); assert.equal(recShort(null), "");
  assert.equal(recRule("2027-01-06T19:00", { f: "w", n: 2, days: [1, 3], until: "2027-01-27" }), "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;COUNT=3");
  assert.equal(recRule("2027-01-06T19:00", { f: "m", n: 1, by: "nth" }), "FREQ=MONTHLY;BYDAY=1WE");
  assert.equal(recRule("2027-01-29T13:00", { f: "m", n: 1, by: "last" }), "FREQ=MONTHLY;BYDAY=-1FR");
  assert.equal(recRule("2027-01-15T09:00", { f: "m", n: 1, by: "date", count: 6 }), "FREQ=MONTHLY;BYMONTHDAY=15;COUNT=6");
  assert.equal(recRule("2027-03-05T18:00", { f: "y", n: 1 }), "FREQ=YEARLY");
});
test("wall-clock helpers", () => {
  assert.equal(recAddMin("2027-01-31T23:30", 45), "2027-02-01T00:15");
  assert.equal(recMinutes("2027-01-06T19:00", "2027-01-06T20:30"), 90);
  assert.equal(recWeekday("2027-01-06T19:00"), 3);
  /* 7 PM in Detroit is midnight UTC in winter and 11 PM UTC in summer: the class stays at 7 PM */
  assert.equal(recInstant("2027-01-06T19:00", "America/Detroit").toISOString(), "2027-01-07T00:00:00.000Z");
  assert.equal(recInstant("2027-07-07T19:00", "America/Detroit").toISOString(), "2027-07-07T23:00:00.000Z");
});
