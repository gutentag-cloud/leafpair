import { normal, subject } from "./chinese.js";
import { work, display } from "./imports.js";

const clean = value => normal(String(value || "")).replace(/[\p{P}\s]/gu, "");
function canonical(value) {
  const code = String(value || "").replace(/[\s-]/g, "").toUpperCase();
  if (!/^\d{9}[\dX]$/.test(code)) return code;
  const stem = "978" + code.slice(0, 9);
  const sum = [...stem].reduce((n, d, i) => n + d * (i % 2 ? 3 : 1), 0);
  return stem + ((10 - sum % 10) % 10);
}
export function matchesISBN(list, code) {
  return list?.some(x => canonical(x) === canonical(code));
}

export function ranker(query, isbn) {
  const needle = clean(query), link = subject(query);
  return b => {
    if (!b?.title) return 0;
    if (isbn) return Number(matchesISBN([b.isbn], isbn));
    if (link) return 1;
    if (!needle) return 0;
    const w = work(b);
    const titles = [b.title,b.jaTitle,b.enTitle,w?.title,w?.ja,w?.en].filter(Boolean).map(clean);
    const authors = [b.author,b.jaAuthor,b.enAuthor,display(b,"ja").author,display(b,"en").author].filter(Boolean).map(clean);
    if (titles.includes(needle)) return 5;
    if (titles.some(t => t.startsWith(needle))) return 4;
    if (titles.some(t => t.includes(needle))) return 3;
    if (authors.some(a => a.includes(needle))) return 2;
    const words = normal(String(query).replace(/\s+/g,"|")).split("|").map(clean).filter(Boolean);
    return Number(words.length > 1 && words.every(word => [...titles,...authors].some(t => t.includes(word))));
  };
}
