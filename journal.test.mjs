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
