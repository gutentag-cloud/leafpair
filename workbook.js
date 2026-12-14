import { labels } from "./organize.js";
import { activity } from "./journal.js";

export async function makeWorkbook(books, coverSource) {
  const wb = new window.ExcelJS.Workbook();
  wb.creator = "Reading App";
  function sheet(name, headers, widths, color) {
    const tab = wb.addWorksheet(name, {
      views: [{ state: "frozen", xSplit: 1, ySplit: 1 }],
      properties: { tabColor: { argb: color } },
    });
    tab.columns = headers.map((header, i) => ({
      header,
      width: widths[i] || 18,
    }));
    const top = tab.getRow(1);
    top.height = 26;
    top.eachCell((cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: color },
      };
      cell.font = { color: { argb: "FFFFFFFF" }, bold: true };
      cell.alignment = { vertical: "middle" };
    });
    tab.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: headers.length },
    };
    return tab;
  }
  const list = sheet(
    "Library",
    [
      "Title",
      "Author",
      "ISBN",
      "Status",
      "Page",
      "Total pages",
      "Progress",
      "Started",
      "Finished",
      "Bought",
      "Owned",
      "Favourite",
      "Rating / 5",
      "Genre",
      "Language",
      "Lent to",
      "Private notes",
      "Japanese title",
      "Japanese author",
      "English title",
      "English author",
      "Cover",
      "Cover URL",
      "Source",
      "Last edited (UTC)",
      "Record ID",
      "Custom shelves",
      "Tags",
      "Home location",
    ],
    [
      34, 24, 19, 19, 11, 14, 14, 15, 15, 15, 11, 12, 14, 20, 16, 24, 48, 30,
      22, 32, 22, 14, 48, 25, 26, 40, 32, 32, 32,
    ],
    "FF594183",
  );
  const log = sheet(
    "Reading history",
    [
      "Title",
      "Author",
      "ISBN",
      "Event",
      "Date",
      "Status",
      "Page",
      "Total pages",
      "Progress",
      "Record ID",
    ],
    [34, 24, 19, 16, 26, 18, 11, 14, 14, 40],
    "FF246B60",
  );
  const count = (v) =>
    v === "" || v == null || !Number.isFinite(+v) ? null : +v;
  const date = (v) =>
    v && /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(v + "T00:00:00Z") : null;
  const ratio = (b) =>
    b.status === "Finished"
      ? 1
      : +b.total > 0 && count(b.current) != null
        ? +b.current / +b.total
        : null;
  const yn = (v) => (v ? "Yes" : "No");
  const text = (v) => String(v ?? "");
  for (const b of books) {
    const cover = coverSource(b) || "";
    const row = list.addRow([
      text(b.title),
      text(b.author),
      text(b.isbn),
      text(b.status),
      count(b.current),
      count(b.total),
      ratio(b),
      date(b.started),
      date(b.date),
      date(b.bought),
      yn(b.owned),
      yn(b.favorite),
      count(b.rating),
      text(b.genre),
      text(b.language),
      text(b.loan),
      text(b.notes),
      text(b.jaTitle),
      text(b.jaAuthor),
      text(b.enTitle),
      text(b.enAuthor),
      "",
      cover.startsWith("https:") ? cover : "",
      text(b.source),
      b._v ? new Date(b._v) : null,
      text(b.id),
      labels(b.customShelves).join(", "),
      labels(b.tags).join(", "),
      text(b.location),
    ]);
    row.alignment = { vertical: "middle", wrapText: true };
    row.height = 46;
    row.getCell(7).numFmt = "0%";
    for (const col of [8, 9, 10]) row.getCell(col).numFmt = "yyyy-mm-dd";
    row.getCell(25).numFmt = "yyyy-mm-dd hh:mm:ss";
    const image = cover.match(/^data:image\/(jpeg|png);base64,/);
    if (image) {
      const id = wb.addImage({ base64: cover, extension: image[1] });
      list.addImage(id, {
        tl: { col: 21.1, row: row.number - 1 },
        br: { col: 21.55, row: row.number },
        editAs: "oneCell",
      });
    }
  }
  for (const e of activity(books)) {
    const b = e.book;
    const row = log.addRow([
      text(b.title),
      text(b.author),
      text(b.isbn),
      e.kind,
      e.kind === "Update" ? new Date(e.at) : date(e.at),
      text(e.status),
      count(e.current),
      count(e.total),
      ratio(e),
      text(b.id),
    ]);
    row.getCell(5).numFmt =
      e.kind === "Update" ? 'yyyy-mm-dd hh:mm:ss "UTC"' : "yyyy-mm-dd";
    row.getCell(9).numFmt = "0%";
  }
  return new Blob([await wb.xlsx.writeBuffer()], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
