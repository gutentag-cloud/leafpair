import { test } from "node:test";
import assert from "node:assert/strict";
import { names, labels, matches } from "./organize.js";
test("labels accept multiple scripts and deduplicate", () => {
  assert.deepEqual(labels(" Fiction， 旅遊、fiction , ,Ｆｉｃｔｉｏｎ"), [
    "Fiction",
    "旅遊",
  ]);
  assert.deepEqual(
    names([{ tags: ["Japan"] }, { tags: ["japan"] }, {}], "tags"),
    ["Japan"],
  );
});
test("shelf and tag filters work together and accept earlier records", () => {
  const b = { customShelves: ["Home", "Book club"], tags: ["文學", "Modern"] };
  assert.ok(matches(b, { customShelves: "book club", tags: "文學" }));
  assert.ok(!matches(b, { customShelves: "Home", tags: "Other" }));
  assert.ok(matches({}, {}));
  assert.ok(!matches({}, { tags: "Modern" }));
});
test("physical locations are single names, sort numerically and combine with tags", () => {
  const books = [
    { location: "Study, shelf 10" },
    { location: "Study, shelf 2", tags: ["小說"] },
    { location: "study, shelf 2" },
    {},
  ];
  assert.deepEqual(names(books, "location"), [
    "Study, shelf 2",
    "Study, shelf 10",
  ]);
  assert.ok(matches(books[1], { location: "study, Shelf 2", tags: "小說" }));
  assert.ok(!matches(books[1], { location: "Study" }));
  assert.ok(!matches(books[3], { location: "Study, shelf 2" }));
});
