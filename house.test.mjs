import { test } from "node:test";
import assert from "node:assert/strict";
import { roomsFor, locationOf, address, buildLayout } from "./house.js";
test("old locations become distinct naturally sorted shelves", () => {
  const books = [
    { location: "Study, Shelf 10" },
    { location: "Study › Shelf 2" },
    { location: "study，Shelf 2" },
    { location: "客廳" },
    {},
  ];
  const rooms = roomsFor([], books);
  assert.equal(rooms.length, 2);
  assert.equal(rooms[0].count, 3);
  assert.deepEqual(
    rooms[0].shelves.map((s) => s.name),
    ["Shelf 2", "Shelf 10"],
  );
  assert.equal(rooms[0].shelves[0].books.length, 2);
  assert.deepEqual(
    buildLayout(roomsFor(buildLayout(rooms), [])),
    buildLayout(rooms),
  );
  assert.deepEqual(address(locationOf("書房", "左邊")), ["書房", "左邊"]);
});
