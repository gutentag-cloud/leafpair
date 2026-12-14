export const groups = {
  customShelves: "Shelves",
  tags: "Tags",
  location: "Home location",
};
export const key = (value) => value.trim().normalize("NFKC").toLowerCase();
export function labels(value) {
  const result = new Map();
  for (const s of (Array.isArray(value)
    ? value.join(",")
    : String(value || "")
  ).split(/[,，、\n]/)) {
    if (key(s) && !result.has(key(s))) result.set(key(s), s.trim());
  }
  return [...result.values()];
}
export function names(books, field) {
  if (field === "location") {
    const locations = new Map();
    for (const b of books) {
      const name = String(b.location || "").trim();
      if (name && !locations.has(key(name))) locations.set(key(name), name);
    }
    return [...locations.values()].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
  }
  return labels(books.flatMap((b) => labels(b[field]))).sort((a, b) =>
    a.localeCompare(b),
  );
}
export function has(book, field, name) {
  if (field === "location")
    return !name || key(String(book.location || "")) === key(name);
  return !name || labels(book[field]).some((s) => key(s) === key(name));
}
export function matches(book, filters) {
  return Object.keys(groups).every((field) => has(book, field, filters[field]));
}
export function editorLabels(editor, b, books) {
  const area = document.createElement("div");
  area.className = "organize";
  editor.elements.status.closest("label").after(area);
  for (const [field, title] of Object.entries(groups)) {
    const label = document.createElement("label"),
      input = document.createElement("input"),
      chips = document.createElement("div");
    const single = field === "location";
    label.textContent = single
      ? "Home location · private"
      : title + " · separate with commas";
    input.name = field;
    input.value = single
      ? String(b.location || "")
      : labels(b[field]).join(", ");
    input.placeholder = single
      ? "Bedroom, shelf 2"
      : field === "tags"
        ? "Japan, Modern classics"
        : "Home, Book club";
    label.append(input);
    area.append(label, chips);
    for (const name of names(books, field)) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = name;
      chip.onclick = () => {
        input.value = single
          ? key(name) === key(input.value)
            ? ""
            : name
          : (has({ [field]: input.value }, field, name)
              ? labels(input.value).filter((x) => key(x) !== key(name))
              : [...labels(input.value), name]
            ).join(", ");
        paint();
      };
      chips.append(chip);
    }
    function paint() {
      const selected = new Set(
        (single ? [input.value] : labels(input.value)).map(key),
      );
      for (const chip of chips.children)
        chip.setAttribute("aria-pressed", selected.has(key(chip.textContent)));
    }
    input.addEventListener("input", paint);
    paint();
  }
}
