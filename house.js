import { key } from "./organize.js";

export const starter = ["Living room", "Bedroom", "Study", "Reading nook"].map(
  (room) => [room, ["Main shelf"]],
);
export function address(value) {
  const [room, ...parts] = String(value || "")
    .trim()
    .split(/\s*[,，›]\s*/);
  return [room, parts.join(", ") || "Main shelf"];
}
export function roomsFor(layout, books) {
  const rooms = new Map();
  function add(name, shelf, book) {
    const id = key(name);
    if (!id) return;
    if (!rooms.has(id)) rooms.set(id, { name, shelves: new Map(), count: 0 });
    const room = rooms.get(id);
    if (!shelf) return;
    if (!room.shelves.has(key(shelf)))
      room.shelves.set(key(shelf), { name: shelf, books: [] });
    if (book) {
      room.shelves.get(key(shelf)).books.push(book);
      room.count++;
    }
  }
  for (const [name, shelves] of layout) {
    add(name);
    for (const shelf of shelves) add(name, shelf);
  }
  for (const book of books) add(...address(book.location), book);
  return [...rooms.values()].map((r) => ({
    ...r,
    shelves: [...r.shelves.values()].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true }),
    ),
  }));
}
export function locationOf(room, shelf) {
  return key(shelf) === "main shelf" ? room : room + " › " + shelf;
}
export function buildLayout(rooms) {
  return rooms.map((r) => [r.name, r.shelves.map((s) => s.name)]);
}

export const roof = `<svg class="attic" viewBox="0 0 400 94" aria-hidden="true">
<g stroke="#693942" stroke-width="2.5" stroke-linejoin="round">
<path fill="#b4594d" d="M296 57V18h31v61"/><rect x="292" y="12" width="39" height="10" rx="2" fill="#fdc595"/>
<path fill="#cb5658" d="M4 88L72 32h256l68 56Z"/>
<path d="M56 46h289M37 61h326M20 76h360M108 32l-33 56m67-56-20 56m136-56 20 56m14-56 33 56" stroke="#923e48" fill="none"/>
<path d="M128 88L200 8l72 80" fill="#ffdb9e"/>
<path d="M119 88l81-85 81 85h-13l-68-71-68 71Z" fill="#e66f67"/>
<circle cx="200" cy="58" r="20" fill="#864444"/><circle cx="200" cy="58" r="16" fill="#bde6da"/>
<path d="M184 58h32M200 42v32"/>
<rect x="2" y="85" width="396" height="8" rx="3" fill="#994e40"/>
<g fill="#f3a955"><path d="M82 32q2-23 27-21 25-2 26 21Z"/><path d="M90 24Q56 24 61 8" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M77 21L78 5l10 8h9l9-8 1 16Q109 34 92 33T77 21Z"/>
<path d="M82 21q3 4 6 0m7 0q3 4 6 0M90 26h3m23-14-2 6m10-4-3 6" fill="none" stroke-width="1.8"/></g>
</g></svg>`;

export function scene(i, count) {
  const [wall, cloth, light] = [
    ["#fbd6a7", "#598c79", "#ffedca"],
    ["#d7c7ed", "#925988", "#f6e8ff"],
    ["#b9dfd4", "#bf6549", "#e3fae5"],
    ["#f5c2c7", "#54729b", "#ffe7d4"],
  ][i % 4];
  const colors = [
    "#9a4054",
    "#589181",
    "#ffc660",
    "#6c5692",
    "#d27147",
    "#5381ae",
  ];
  let spines = "";
  for (let k = 0; k < Math.min(18, count); k++) {
    const h = 12 + ((k * 7) % 10);
    spines +=
      '<rect stroke-width=".65" rx="1" x="' +
      (126 + (k % 6) * 7.7) +
      '" y="' +
      (37 + Math.floor(k / 6) * 26 - h) +
      '" width="7" height="' +
      h +
      '" fill="' +
      colors[(i + k + Math.floor(k / 6)) % 6] +
      '"/>';
  }
  const furniture = [
    '<path fill="' +
      cloth +
      '" d="M29 90V65q0-9 10-9h54q8 0 8 9v25Z"/><rect x="32" y="74" width="66" height="13" rx="6" fill="#a5c5a1"/><rect x="23" y="69" width="14" height="23" rx="6"/><rect x="93" y="69" width="14" height="23" rx="6"/><rect x="47" y="60" width="16" height="15" rx="3" fill="#ffd283" transform="rotate(-12 55 68)"/>',
    '<rect x="13" y="50" width="15" height="46" rx="6" fill="#ab6651"/><rect x="20" y="65" width="85" height="25" rx="6" fill="#fff5db"/><rect x="23" y="56" width="32" height="13" rx="6" fill="#fffdfa"/><path fill="' +
      cloth +
      '" d="M51 64h45q12 0 12 12v13H51Z"/><path stroke="#f6c0db" d="M60 65v23m7-23v23M93 65v23"/>',
    '<path d="M22 94V67H101V94M20 68h84" stroke-width="5"/><path d="M66 65h29m-23-1-2-8h23l-2 8Z" fill="#eb875b"/><path d="M28 66l8-21 9 2" fill="none"/><path d="M42 43q12-4 12 10l-18-3Z" fill="#fbb64c"/><rect x="47" y="74" width="31" height="14" rx="4" fill="' +
      cloth +
      '"/><path d="M51 88v9m22-9v9" stroke-width="4"/>',
    '<path d="M27 89V37" stroke-width="3"/><path d="M13 44l6-19h16l7 19Z" fill="#ffbe67"/><rect x="49" y="50" width="48" height="40" rx="14" fill="' +
      cloth +
      '"/><rect x="42" y="70" width="61" height="22" rx="9" fill="#83a6bf"/><path d="M48 91v5m49-5v5" stroke-width="4"/>',
  ][i % 4];
  return `<svg viewBox="0 0 190 109" aria-hidden="true">
 <rect width="190" height="109" fill="${wall}"/>
 <path fill="${light}" d="M40 11h49l25 77H56Z"/>
 <path fill="#c68b64" d="M0 85h190v24H0z"/><path stroke="#eac09a" d="M0 93h190M0 102h190M22 85 5 109M130 85l15 24"/>
 <ellipse cx="70" cy="96" rx="53" ry="9" fill="${cloth}"/><ellipse cx="70" cy="96" rx="46" ry="6" fill="${light}"/>
 <g stroke="#623f40" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="#ffe1a1">
 <rect x="41" y="10" width="47" height="36" rx="3" fill="#fff0d4"/><path fill="#a1d9e8" d="M45 14h39v28H45Z"/><circle cx="76" cy="22" r="5" fill="#ffe689" stroke="none"/><path d="M64 13v30M45 29h39M38 10h53"/>
 <rect x="119" y="11" width="59" height="85" rx="2" fill="#a66348"/><path d="M124 15h49v75h-49z" fill="#834c3a"/>${spines}
 <path d="M121 38h55v4h-55zM121 64h55v4h-55zM119 89h59v6h-59zM116 9h65v6h-65z" fill="#edb47b"/>
 ${furniture}
 <path d="M72 71q1-12 11-11 11 0 12 11Z" fill="#f4aa57"/><path d="M66 66v-9l6 4h5l5-4v9q0 7-8 7t-8-7Z" fill="#fff2cf"/><path d="M69 66l2 1m5 0 2-1"/>
 </g></svg>`;
}
