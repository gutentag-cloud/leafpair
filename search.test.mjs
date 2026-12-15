import { test } from "node:test";
import assert from "node:assert/strict";
import { ranker, matchesISBN } from "./search.js";
import { editions } from "./chinese.js";
test("traditional and simplified titles outrank suggestions", () => {
  for (const q of ["神與人之間", "神与人之间", "《神與人之間》"]) {
    const rank = ranker(q, "");
    assert.equal(rank({ title: "韓湘子" }), 0);
    assert.equal(editions.filter(rank).length, 2);
    assert.ok(rank(editions.find(book=>book.isbn==="9789620455988")) > rank({ title: "神與人之間：導讀" }));
  }
  assert.ok(ranker("谷崎润一郎", "")(editions.find(book=>book.isbn==="9789620455988")));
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
import {parseSanmin} from "./catalogues.js"
import {importBook} from "./imports.js"
test("Sanmin ISBN metadata only accepts an unambiguous exact match",async()=>{
 const info="ISBN：9787513331234 顯示 共 1 筆 第1 / 1 頁 滿額折 1.京都（簡體書） 出版日：2019/01/01 作者：(日)林屋辰三郎 出版社：新星出版社 裝訂：精裝"
 assert.equal(parseSanmin({info},"9787513331234")[0].title,"京都")
 assert.deepEqual(parseSanmin({info},"9787506365437"),[])
 assert.deepEqual(parseSanmin({info:info.replace("共 1","共 2")},"9787513331234"),[])
 const b=await importBook("https://www.sanmin.com.tw/product/index/007007080")
 assert.equal(b.isbn,"9787513331234")
 assert.equal(b.author,"林屋辰三郎")
})
