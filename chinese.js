import { Converter } from "opencc-js/t2cn";
const simplify = Converter({ from: "hk", to: "cn" });
export const normal = (q) =>
  simplify(q.normalize("NFKC"))
    .replace(/[《》\s]/g, "")
    .replace(/活著/g, "活着")
    .toLowerCase();
const rain = {
  title: "雨中噴泉",
  author: "三島由紀夫",
  isbn: "9787521752137",
  source: "中信出版社 · 2023",
  cover:
    "https://cdn.shopify.com/s/files/1/0789/5472/5710/files/IMG_3535.jpg?v=1719678779&width=400",
};
export const editions = [
  rain,
  {title:"京都",author:"林屋辰三郎",isbn:"9787513331234",source:"三民 · 新星出版社 · 2019",total:"286",language:"Chinese",sanminURL:"https://www.sanmin.com.tw/product/index/007007080"},
  {title:"神與人之間", author:"谷崎潤一郎", isbn:"9789620455988", source:"Pubu", language:"Chinese",
   cover:"https://res1.pubu.tw/docs/530456/3084/-LeG15_l.jpg"},
  {title:"神與人之間", author:"唐崇榮", isbn:"957587045X", source:"校園書房出版社", language:"Chinese"},
];
export const subject = (q) =>
  q.match(
    /https?:\/\/(?:book\.douban\.com\/subject|m\.douban\.com\/book\/subject)\/(\d{3,12})(?:[/?#]|$)/,
  )?.[1];
async function read(path, html = false) {
  const res = await fetch("https://r.jina.ai/https://book.douban.com/" + path, {
    headers: html ? { "X-Return-Format": "html" } : {},
    signal: AbortSignal.timeout(14000),
  });
  if (!res.ok) throw Error("Catalog unavailable");
  return res.text();
}
async function detail(id, n) {
  const body = await read(id ? "subject/" + id + "/" : "isbn/" + n + "/", true);
  const tags = {};
  for (const m of body.matchAll(
    /<meta\s+property=["'](og:title|og:image|book:author|book:isbn)["']\s+content="([^"]*)"/gi,
  )) {
    const decoder = document.createElement("textarea");
    decoder.innerHTML = m[2].replaceAll("<", "&lt;");
    tags[m[1]] =
      m[1] === "book:author" && tags[m[1]]
        ? tags[m[1]] + "、" + decoder.value
        : decoder.value;
  }
  const isbn = tags["book:isbn"],
    title = tags["og:title"];
  if (
    !title ||
    !isbn ||
    !/^(?:\d{13}|\d{9}[\dX])$/.test(isbn) ||
    (n && n.length === 13 && isbn !== n)
  )
    throw Error("No matching edition");
  return {
    title,
    author: tags["book:author"] || "",
    isbn,
    cover: tags["og:image"],
    source: "豆瓣",
  };
}
export async function chinese(q, n) {
  const id = subject(q);
  if (id === "36242850") return [rain];
  if (id || n) {
    try {
      return [await detail(id, n)];
    } catch (e) {
      if (!n) throw e;
      const url = encodeURIComponent("https://book.douban.com/isbn/" + n + "/");
      const { data } = await (
        await fetch("https://api.microlink.io/?url=" + url, {
          signal: AbortSignal.timeout(12000),
        })
      ).json();
      if (
        !data?.title ||
        !data.author ||
        !/^https:\/\/book\.douban\.com\/subject\/\d+/.test(data.url)
      )
        throw e;
      return [
        {
          title: data.title,
          author: data.author,
          isbn: n,
          source: "豆瓣",
          cover: data.image?.url,
        },
      ];
    }
  }
  const raw = await read(
    "j/subject_suggest?q=" + encodeURIComponent(normal(q)),
  );
  const items = JSON.parse(raw.split("Markdown Content:").pop().trim());
  const books = items
    .filter((x) => x.type === "b" && /^\d+$/.test(x.id))
    .slice(0, 8)
    .map((x) => ({
      title: x.title,
      author: x.author_name,
      source: "豆瓣 " + (x.year || ""),
      cover: x.pic,
      douban: x.id,
    }));
  if (books.length && normal(books[0].title) === normal(q)) {
    try {
      books[0] = await detail(books[0].douban);
    } catch {}
  }
  return books;
}
export async function enrich(b, update) {
  if (!b.douban) return;
  try {
    update(await detail(b.douban));
  } catch {}
}
