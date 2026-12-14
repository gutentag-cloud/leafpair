import { test } from "node:test";
import assert from "node:assert/strict";
import { ranker, matchesISBN } from "./search.js";
import { editions } from "./chinese.js";
test("traditional and simplified titles outrank suggestions", () => {
  for (const q of ["神與人之間", "神与人之间", "《神與人之間》"]) {
    const rank = ranker(q, "");
    assert.equal(rank({ title: "韓湘子" }), 0);
    assert.equal(editions.filter(rank).length, 2);
    assert.ok(rank(editions[1]) > rank({ title: "神與人之間：導讀" }));
  }
  assert.ok(ranker("谷崎润一郎", "")(editions[1]));
  assert.ok(matchesISBN(["9780375704024"], "0375704027"));
  assert.ok(!matchesISBN(["9780375704024"], "9789620455988"));
});
import { sanmin, coverRank, parseBooks } from "./catalogues.js";
test("Chinese edition covers use valid ISBNs only", () => {
  assert.equal(
    sanmin("978-7-5063-6543-7"),
    "https://cdnec.sanmin.com.tw/product_images/750/750636543.jpg",
  );
  assert.equal(sanmin("957587045X"), sanmin("9789575870454"));
  assert.equal(sanmin("9787506365430"), "");
  assert.equal(sanmin("9780375704024"), "");
});
test("Mishima titles and references in other titles", () => {
  assert.equal(coverRank("假面的告白", "禁色：繼《假面的告白》之後"), 0);
  assert.equal(coverRank("春雪", "丰饶之海（第一卷）：春雪"), 1);
  assert.equal(coverRank("美德的動搖", "美德的动摇"), 3);
  const rows = parseBooks(
    "[![Image 1: 假面的告白](https://cdnec.sanmin.com.tw/product_images/986/986359557.jpg)](https://www.sanmin.com.tw/product/index/006796256)\n**作者：**[三島由紀夫](https://www.sanmin.com.tw/search?au=1)",
    "三民",
  );
  assert.equal(rows[0].author, "三島由紀夫");
});
