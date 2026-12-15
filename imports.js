import {sanminDetails} from "./catalogues.js"
import {editions} from "./chinese.js"
import { normal } from "./chinese.js";
export const works = [
  [
    "浅草九宫鸟",
    "9787532789030",
    "浅草の九官鳥",
    "The Mynah Bird of Asakusa",
    "416840704.jpg",
  ],
  [
    "海之火祭",
    "9787532792115",
    "海の火祭",
    "Fire Festival at Sea",
    "431669987.jpg",
  ],
  ["彩虹几度", "9787532785230", "虹いくたび", "The Rainbow", "416840675.jpg"],
  [
    "雨中噴泉",
    "9787521752137",
    "雨のなかの噴水",
    "Fountains in the Rain",
    "rain.jpg",
  ],
  ["挪威的森林", "9784062748681", "ノルウェイの森", "Norwegian Wood", ""],
].map(([title, isbn, ja, en, asset], i) => ({
  title,
  author: ["川端康成", "川端康成", "川端康成", "三島由紀夫", "村上春樹"][i],
  isbn,
  ja,
  en,
  asset,
}));
const authors = [
  ["川端康成", "Yasunari Kawabata"],
  ["三島由紀夫", "Yukio Mishima"],
  ["村上春樹", "Haruki Murakami"],
  ["夏目漱石", "Natsume Sōseki"],
  ["太宰治", "Osamu Dazai"],
  ["東野圭吾", "Keigo Higashino"],
  ["芥川龍之介", "Ryūnosuke Akutagawa"],
  ["吉本ばなな", "Banana Yoshimoto"],
  ["宮崎駿", "Hayao Miyazaki"],
  ["小川洋子", "Yōko Ogawa"],
];
const code = (b) => String(b.isbn || "").replace(/[^0-9X]/gi, "");
const clean = (s) => normal(String(s || "")).replace(/[・。,.．【】「」]/g, "");
export function work(b) {
  const title = clean(b.title).split(/[（(:：—]/)[0];
  return (
    works.find((w) => code(b) === w.isbn) ||
    works.find((w) => {
      const author = authors.find((pair) => pair[0] === w.author);
      return (
        [w.title, w.ja, w.en].some((t) => clean(t) === title) &&
        (!b.author ||
          author.some((name) => clean(b.author).includes(clean(name))) ||
          (clean(w.title) === title && w.asset))
      );
    })
  );
}
export function display(b, mode) {
  if (mode === "saved") return b;
  const jp = mode !== "en";
  const w = work(b);
  const a = authors.find((names) =>
    names.some((name) => clean(b.author).includes(clean(name))),
  );
  const suffix =
    w?.en === "Norwegian Wood" && /[上下]$/.test(b.title)
      ? b.title.endsWith("上")
        ? jp
          ? " 上"
          : " Vol. 1"
        : jp
          ? " 下"
          : " Vol. 2"
      : "";
  return {
    ...b,
    title:
      (jp ? b.jaTitle : b.enTitle) ||
      (w ? (jp ? w.ja : w.en) + suffix : b.title),
    author: (jp ? b.jaAuthor : b.enAuthor) || (a ? a[jp ? 0 : 1] : b.author),
  };
}
export const japanese = (n) =>
  /^9784\d{9}$/.test(n) || /^4\d{8}[\dX]$/i.test(n);
export function jpCode(n) {
  if (!japanese(n)) return "";
  if (n.length === 13) return n;
  let base = "978" + n.slice(0, 9);
  return (
    base +
    ((10 -
      ([...base].reduce((a, v, i) => a + Number(v) * (i % 2 ? 3 : 1), 0) %
        10)) %
      10)
  );
}
export async function original(n) {
  const isbn = jpCode(n);
  const r = await fetch("https://api.openbd.jp/v1/get?isbn=" + isbn, {
    signal: AbortSignal.timeout(9000),
  });
  const x = (await r.json())[0]?.summary;
  if (!x?.title) return [];
  return [
    {
      title: x.title,
      author: (x.author || "")
        .replace(/,\d{4}-\d*/g, "")
        .replaceAll(",", "")
        .replace(/(著|作)$/, ""),
      isbn,
      source: "openBD · 日本",
      cover: x.cover,
    },
  ];
}
export function product(text) {
  const m = text.match(
    /https?:\/\/(?:www\.|m\.)?(sanmin\.com\.tw\/product\/index\/\d+|eslite\.com\/product\/\d+|books\.com\.tw\/products\/[a-z0-9]+)/i,
  );
  return m ? "https://www." + m[1] : "";
}
function fromText(text) {
  const lines = text
    .split(/\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const author = text
    .match(
      /(?:作者|著者|Author)\s*[:：]\s*(.{1,90}?)(?=\s*(?:譯者|翻譯|出版社|出版日期|原文作者|編者|[\n\r]|$))/i,
    )?.[1]
    ?.trim();
  const title =
    text.match(/(?:書名|标题|Title)\s*[:：]\s*([^\n]+)/i)?.[1] ||
    lines.find(
      (x) =>
        !/^https?:|^(作者|ISBN|出版社|原文作者|譯者|出版日期)[:：]/i.test(x),
    );
  const isbn = text.match(/97[89](?:[ -]?\d){10}/)?.[0].replace(/\D/g, "");
  return {
    title: title
      ?.replace(/^博客來[-－]/, "")
      .replace(/\s*[|│] 誠品線上.*$/, "")
      .split(/(?:作者|出版社)[:：]/)[0]
      .trim(),
    author,
    isbn,
  };
}
export async function importBook(text) {
  const url = product(text);
  const copied = fromText(text.replace(/https?:\/\/\S+/g,""));
  if (copied.title && (copied.author || copied.isbn)) return copied;
  if (!url) throw Error();
  if(url.startsWith("https://www.sanmin.com.tw/")){
    const match=editions.find(x=>x.sanminURL===url) || (await sanminDetails(url))[0]
    if(!match)throw Error("No edition")
    return match
  }
  const params = new URLSearchParams({
    url,
    "data.info.selector": "body",
    "data.info.attr": "text",
    "data.schema.selector": 'script[type="application/ld+json"]',
    "data.schema.attr": "text",
  });
  const res = await fetch("https://api.microlink.io/?" + params, {
    signal: AbortSignal.timeout(25000),
  });
  if(res.status===429)throw Error("limited");
  const { data } = await res.json();
  const schema = [data?.schema]
    .flat()
    .find((x) => ["Book", "Product"].includes(x?.["@type"]));
  if (!schema && !data?.info) throw Error();
  const details = fromText(data.info || "");
  const title = String(schema?.name || data.title || "")
    .replace(/^博客來[-－]/, "")
    .replace(/\s*[|│] 誠品線上.*$/, "")
    .trim();
  const isbn = String(
    schema?.isbn || schema?.gtin13 || details.isbn || "",
  ).replace(/[^0-9X]/gi, "");
  const author = details.author || schema?.author?.name || "";
  if (
    !title ||
    (!isbn && !author) ||
    /歡迎光臨|Just a moment|Access denied/i.test(title)
  )
    throw Error();
  return {
    title,
    author,
    isbn,
    cover: data.image?.url || [schema?.image].flat()[0],
  };
}
