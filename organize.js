export const groups = { customShelves: "Shelves", tags: "Tags" };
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
  return labels(books.flatMap((b) => labels(b[field]))).sort((a, b) =>
    a.localeCompare(b),
  );
}
export function has(book, field, name) {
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
    label.textContent = title + " · separate with commas";
    input.name = field;
    input.value = labels(b[field]).join(", ");
    input.placeholder =
      field === "tags" ? "Japan, Modern classics" : "Home, Book club";
    label.append(input);
    area.append(label, chips);
    for (const name of names(books, field)) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = name;
      chip.onclick = () => {
        input.value = (
          has({ [field]: input.value }, field, name)
            ? labels(input.value).filter((x) => key(x) !== key(name))
            : [...labels(input.value), name]
        ).join(", ");
        paint();
      };
      chips.append(chip);
    }
    function paint() {
      const selected = new Set(labels(input.value).map(key));
      for (const chip of chips.children)
        chip.setAttribute("aria-pressed", selected.has(key(chip.textContent)));
    }
    input.addEventListener("input", paint);
    paint();
  }
}
