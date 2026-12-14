import { test } from "node:test";
import assert from "node:assert/strict";
import { progress, stats, recommend } from "./journal.js";
test("page estimates and finished totals", () => {
  const reading = {
    current: "60",
    total: "240",
    started: "2025-01-01",
    status: "Reading",
  };
  assert.match(progress(reading), /^25% .*Est\./);
  assert.match(progress({ ...reading, status: "Finished" }), /^100%/);
  assert.match(
    stats([reading, { status: "Finished", total: "100" }], String),
    />160<\/b>Pages read/,
  );
});
test("rating affects rank and saved titles are excluded", () => {
  const sample = { title: "One", author: "A", rating: "5" };
  const candidates = [
    sample,
    { title: "Two", author: "B" },
    { title: "Three", author: "A" },
  ];
  const result = (rating) =>
    recommend([{ ...sample, rating }], (b) => b, candidates);
  assert.equal(result(5)[0].title, "Three");
  assert.notEqual(result(1)[0].title, "Three");
  assert.ok(!result(5).some((b) => b.title === "One"));
});
import { activity, recordUpdate } from "./journal.js";
test("finish dates can remain blank and status changes persist separately", () => {
  const started = {status:"Reading",current:"21",total:"320"}
  started.updates=recordUpdate(null,started)
  const finished={status:"Finished",current:"320",total:"320",date:""}
  finished.updates=recordUpdate(started,finished)
  assert.equal(recordUpdate(finished,{...finished,notes:"revised"}).length,2)
  assert.equal(activity([finished]).length,2)
  assert.match(stats([finished],String),/1 finished without a date/)
  assert.match(stats([{...finished,date:"2015-03-21"}],String,"2015"),/1 finished · by month/)
})
