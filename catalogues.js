import { ConverterFactory } from "opencc-js/core";
import chars from "opencc-js/dict/STCharacters";
import { normal } from "./chinese.js";
const traditional = ConverterFactory([chars]);

// San Min keys print covers by the nine digits between 978 and the check digit.
export function sanmin(code) {
  const n = String(code || "").replace(/[\s-]/g, "");
  if (!/^(?:978\d{10}|\d{9}[\dX])$/i.test(n)) return "";
  const key = n.slice(-10, -1);
  if (!/^(7|957|986|626|962|988|99937|99965|99981)/.test(key)) return "";
  const sum = [...n.toUpperCase()].reduce(
    (v, c, i) =>
      v +
      (c === "X" ? 10 : Number(c)) * (n.length === 10 ? 10 - i : i % 2 ? 3 : 1),
    0,
  );
  if (sum % (n.length === 10 ? 11 : 10)) return "";
  return (
    "https://cdnec.sanmin.com.tw/product_images/" +
    key.slice(0, 3) +
    "/" +
    key +
    ".jpg"
  );
}

export function parseBooks(text, source) {
  const rows = [];
  if (source === "微信讀書") {
    const data = JSON.parse(text.split("Markdown Content:").pop().trim());
    for (const entry of data.books || []) {
      const b = entry.bookInfo;
      if (b?.title && b.cover)
        rows.push({
          source,
          title: b.title,
          author: b.author || "",
          cover: b.cover.replace("/s_", "/t7_"),
        });
    }
  } else {
    const pictures = [
      ...text.matchAll(
        /!\[Image \d+: ([^\]\n]+)\]\((https:\/\/(?:cdnec\.sanmin\.com\.tw\/product_images\/|im\d+\.book\.com\.tw\/image\/getImage\?i=https:\/\/www\.books\.com\.tw\/img\/)[^\s)]+)\)/g,
      ),
    ];
    for (const [i, m] of pictures.entries()) {
      const info = text.slice(
        m.index,
        Math.min(m.index + 2200, pictures[i + 1]?.index ?? Infinity),
      );
      const author =
        info.match(
          /\[([^\]\n]{1,90})\]\(https:\/\/(?:www\.sanmin\.com\.tw\/search\?au=|search\.books\.com\.tw\/search\/query\/[^\s]*adv_author\/)/,
        )?.[1] || "";
      const publisher = info.match(/出版社：\*\*\[([^\]]+)\]/)?.[1] || "";
      const year = info.match(/出版日：\*\*(\d{4})/)?.[1] || "";
      rows.push({
        title: m[1],
        cover: m[2].replaceAll("&amp;", "&"),
        author,
        source: [source, publisher, year].filter(Boolean).join(" · "),
      });
    }
  }
  const unique = new Map();
  for (const row of rows)
    if (!unique.has(row.cover) || !unique.get(row.cover).author)
      unique.set(row.cover, row);
  return [...unique.values()];
}
const recent = new Map();
function read(url, source) {
  if (recent.has(url)) return recent.get(url);
  const request = fetch("https://r.jina.ai/" + url, {
    signal: AbortSignal.timeout(21000),
  })
    .then(async (r) => {
      if (!r.ok) throw Error(source);
      const result = parseBooks(await r.text(), source);
      if (!result.length) recent.delete(url);
      return result;
    })
    .catch((e) => {
      recent.delete(url);
      throw e;
    });
  if (recent.size >= 36) recent.delete(recent.keys().next().value);
  recent.set(url, request);
  return request;
}
export function catalogues(title, code = "") {
  const key = title
    .trim()
    .replace(/[《》]/g, "")
    .split(/[：:（(【]/)[0]
    .trim();
  const jobs = [];
  if (code && sanmin(code)) {
    const cover = sanmin(code);
    jobs.push(
      read("https://www.sanmin.com.tw/search?qu=" + code, "三民").then((rows) =>
        rows
          .filter((x) => x.cover === cover)
          .map((x) => ({ ...x, isbn: code })),
      ),
    );
  }
  if (!/[一-龥]/.test(key) || key.length > 100 || key.includes("://"))
    return jobs;
  const tw = encodeURIComponent(traditional(key));
  jobs.push(
    read("https://www.sanmin.com.tw/search?qu=" + tw, "三民"),
    read(
      "https://search.books.com.tw/search/query/key/" + tw + "/cat/all",
      "博客來",
    ),
    read(
      "https://weread.qq.com/web/search/global?keyword=" +
        encodeURIComponent(normal(key)),
      "微信讀書",
    ),
  );
  return jobs;
}

export function coverRank(title, candidate) {
  const clean = (x) => normal(x).replace(/[《》「」]/g, "");
  const q = clean(title).split(/[：:（(【]/)[0],
    t = clean(candidate);
  if (!q) return 0;
  if (q === t) return 3;
  if (t.startsWith(q)) return 2;
  if (
    t
      .split(/[：:]/)
      .slice(1)
      .some((part) => part.startsWith(q))
  )
    return 1;
  return 0;
}
