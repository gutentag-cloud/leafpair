# Leafpair

[Open the reading journal](https://gutentag-cloud.github.io/leafpair/)

Scan an ISBN barcode photo or choose a front cover. The cover reader downloads English, simplified Chinese and traditional Chinese OCR resources on first use. Check the suggested title before searching. Search queries go to Open Library, Google Books and, for text, Apple Books HK. Covers load from remote providers. Coverage and quotas vary. The starter suggestions include a verified [彩虹几度](https://book.douban.com/subject/35218575/) entry with the [Douban Read cover](https://read.douban.com/ebook/416840675/).

Books, notes, dates and loans are saved in browser local storage on this device. Export backups in Settings. Storage is limited, especially with uploaded photos. Share shelf creates a compressed URL fragment with all titles, authors, ISBNs and statuses. Anyone with the link can read it. Large shelves may exceed messaging app URL limits. Save a friend's snapshot and open a new link to refresh it. Record loans by editing Lent to and clear the field on return.

## Local helper

Run `python3 helper.py` on the computer using Leafpair, then enable the local helper in Settings. Requires Python 3.9+ and curl. Allow local network access if the browser asks. The helper accepts the GitHub Pages origin on loopback only. Stop with Ctrl+C. Some browsers block HTTPS-to-loopback requests.

ISBN searches also query Douban through the helper. For optional vision recognition install a local Ollama vision model with `ollama pull qwen2.5vl:3b` and keep Ollama running. Set LEAFPAIR_MODEL to select another installed local vision model. Cover photos go to the local model when enabled. Browser OCR is the fallback. GitHub Pages itself runs no model.

## Development

Run npm ci followed by npm run build. Serve the directory with python3 -m http.server 8000. Commit the generated app.js, scanner.js and ocr.js with source changes. GitHub Pages serves main from the root.

Uses Lucide, fflate, ZXing Browser and Tesseract.js. See third-party notices.
