const field = (key, label, value, type = "text") =>
  "<label>" +
  label +
  '<input name="' +
  key +
  '" type="' +
  type +
  '" ' +
  (type === "number"
    ? 'inputmode="numeric" min="' + (key === "total" ? 1 : 0) + '" max="999999"'
    : "") +
  ' value="' +
  value +
  '"></label>';
const pages = (b) =>
  Number(b.status === "Finished" && b.total ? b.total : b.current) || 0;
export function progress(b) {
  const n = pages(b),
    total = Number(b.total);
  if (!total) return n ? n + " pages" : "";
  let result =
    Math.min(100, Math.floor((100 * n) / total)) + "% · " + n + " / " + total;
  const start = new Date(b.started + "T00:00:00"),
    now = new Date();
  now.setHours(0, 0, 0, 0);
  if (b.status !== "Abandoned" && n > 0 && n < total && start <= now) {
    now.setDate(
      now.getDate() +
        Math.ceil(
          ((total - n) * (1 + Math.round((now - start) / 86400000))) / n,
        ),
    );
    result +=
      " · Est. " +
      now.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
  }
  return result;
}
export function tracker(form, b, E) {
  const f = form.elements;
  form
    .querySelector(".bookDates")
    .insertAdjacentHTML(
      "beforebegin",
      '<div class="tracking">' +
        field("current", "Current page", E(b.current), "number") +
        field("total", "Total pages", E(b.total), "number") +
        "<output></output>" +
        field("genre", "Genre", E(b.genre)) +
        field("language", "Language", E(b.language)) +
        "</div>",
    );
  const output = form.querySelector(".tracking output");
  function paint() {
    const item = Object.fromEntries(new FormData(form));
    f.current.setCustomValidity(
      +item.total && +item.current > +item.total ? "Check the page count." : "",
    );
    output.textContent =
      progress(item) || "Add pages and a start date for a finish estimate.";
    if (+item.total) {
      const bar = document.createElement("progress");
      bar.max = +item.total;
      bar.value = pages(item);
      output.append(bar);
    }
  }
  form.addEventListener("input", paint);
  form.addEventListener("submit", () => {
    if (f.status.value === "Finished") {
      if (f.total.value) f.current.value = f.total.value;
      if (!f.date.value && b.status !== "Finished") {
        const now = new Date();
        f.date.value = new Date(now - now.getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 10);
      }
    }
  });
  paint();
}
export function stats(books, E) {
  const done = books.filter((b) => b.status === "Finished");
  const months = Array.from({ length: 6 }, (_, i) => {
    const now = new Date(),
      date = new Date(now.getFullYear(), now.getMonth() + i - 5, 1);
    const key =
      date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
    return [
      date.toLocaleString("en", { month: "short" }),
      done.filter((b) => b.date?.startsWith(key)).length,
    ];
  });
  const max = Math.max(1, ...months.map((m) => m[1]));
  function top(key, label) {
    const count = new Map();
    for (const b of books) {
      const name = String(b[key] || "").trim();
      if (name) count.set(name, (count.get(name) || 0) + 1);
    }
    return (
      "<h3>" +
      label +
      "</h3>" +
      ([...count]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(
          ([name, n]) =>
            '<span class="pill">' + E(name) + " · " + n + "</span>",
        )
        .join("") || "Add " + key + " details to your books.")
    );
  }
  return (
    '<h2>Reading stats</h2><div class="totals">' +
    [
      [books.length, "Books"],
      [done.length, "Finished"],
      [books.reduce((n, b) => n + pages(b), 0).toLocaleString(), "Pages read"],
    ]
      .map(([n, l]) => "<div><b>" + n + "</b>" + l + "</div>")
      .join("") +
    '</div><h3>Finished by month</h3><div class="months">' +
    months
      .map(
        ([label, n]) =>
          "<div>" +
          n +
          '<i style="height:' +
          (4 + (80 * n) / max) +
          'px"></i>' +
          label +
          "</div>",
      )
      .join("") +
    "</div><p>Based on finish dates. Page counts include logged progress.</p>" +
    top("author", "Most collected authors") +
    top("genre", "Genres") +
    top("language", "Languages")
  );
}

// Content-based recommendation using a ratings-weighted centroid of sparse book vectors.
const catalogue = [
  ["雪国", "川端康成", "Classics", "Japanese", "Snow Country"],
  [
    "金閣寺",
    "三島由紀夫",
    "Classics",
    "Japanese",
    "The Temple of the Golden Pavilion",
  ],
  ["こころ", "夏目漱石", "Classics", "Japanese", "Kokoro"],
  ["海辺のカフカ", "村上春樹", "Fantasy", "Japanese", "Kafka on the Shore"],
  [
    "コンビニ人間",
    "村田沙耶香",
    "Fiction",
    "Japanese",
    "Convenience Store Woman",
  ],
  [
    "旅猫リポート",
    "有川浩",
    "Fiction",
    "Japanese",
    "The Travelling Cat Chronicles",
  ],
  [
    "容疑者Xの献身",
    "東野圭吾",
    "Mystery",
    "Japanese",
    "The Devotion of Suspect X",
  ],
  ["活着", "余华", "Fiction", "Chinese", "To Live"],
  ["傾城之戀", "張愛玲", "Romance", "Chinese", "Love in a Fallen City"],
  ["球状闪电", "刘慈欣", "Science fiction", "Chinese", "Ball Lightning"],
  ["解密", "麦家", "Mystery", "Chinese", "Decoded"],
  ["Conversations with Friends", "Sally Rooney", "Romance", "English"],
  ["Free Food for Millionaires", "Min Jin Lee", "Fiction", "English"],
  ["Klara and the Sun", "Kazuo Ishiguro", "Science fiction", "English"],
  ["Piranesi", "Susanna Clarke", "Fantasy", "English"],
  ["Educated", "Tara Westover", "Memoir", "English"],
  ["The Cat Who Saved Books", "Sōsuke Natsukawa", "Fantasy", "English"],
].map(([title, author, genre, language, enTitle]) => ({
  title,
  author,
  genre,
  language,
  enTitle,
}));
const norm = (x) =>
  String(x || "")
    .toLowerCase()
    .replace(/\s/g, "");
export function recommend(books, display, extra) {
  const model = new Map(),
    seen = new Set();
  const pool = [...extra, ...catalogue];
  function keys(b) {
    return [
      b.title,
      b.enTitle,
      b.jaTitle,
      display(b, "en").title,
      display(b, "ja").title,
    ]
      .map(norm)
      .filter(Boolean);
  }
  function features(b) {
    const lang =
      b.language ||
      (/[ぁ-ヿ]/.test(b.title)
        ? "Japanese"
        : /[一-龥]/.test(b.title)
          ? "Chinese"
          : /[a-z]/i.test(b.title)
            ? "English"
            : "");
    return [
      [b.author, 4],
      [display(b, "en").author, 2],
      [b.genre, 3],
      [lang, 1],
    ]
      .map(([x, w], i) => [i + ":" + norm(x), w, x])
      .filter((x) => x[2]);
  }
  for (const b of books) {
    keys(b).forEach((k) => seen.add(k));
    const weight =
      (b.favorite ? 4 : 0) +
      (+b.rating ? +b.rating - 3 : b.status === "Finished" ? 1.5 : 0.6);
    for (const [key, w] of features(b))
      model.set(key, (model.get(key) || 0) + weight * w);
  }
  return pool
    .flatMap((b) => {
      const names = keys(b);
      if (names.some((k) => seen.has(k))) return [];
      names.forEach((k) => seen.add(k));
      const scores = features(b)
        .map(([key, w, x]) => [(model.get(key) || 0) * w, x])
        .sort((a, b) => b[0] - a[0]);
      return [
        {
          ...b,
          score: scores.reduce((s, x) => s + x[0], 0),
          why:
            scores[0]?.[0] > 0
              ? "More · " + scores[0][1]
              : "Explore · " + (b.genre || b.author),
        },
      ];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
}
