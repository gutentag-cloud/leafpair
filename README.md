# Reading App

[Open the reading journal](https://gutentag-cloud.github.io/leafpair/)

Scan an ISBN barcode photo or choose a front cover. The cover reader downloads English, simplified Chinese and traditional Chinese OCR resources on first use. Check the suggested title before searching. Search queries go to Open Library, Google Books and, for text, Apple Books HK. Covers load from remote providers. Coverage and quotas vary. The starter suggestions include a verified [彩虹几度](https://book.douban.com/subject/35218575/) entry with the [Douban Read cover](https://read.douban.com/ebook/416840675/).

Books, notes, dates, loans and photos are stored locally and sync to Firebase when signed in. Guest libraries remain local. Export backups in Settings. Storage is limited, especially with uploaded photos. Share shelf creates a compressed URL fragment with all titles, authors, ISBNs and statuses. Anyone with the link can read it. Large shelves may exceed messaging app URL limits. Save a friend's snapshot and open a new link to refresh it. Record loans by editing Lent to and clear the field on return.

## Local helper

Run `python3 helper.py` on the computer using Leafpair, then enable the local helper in Settings. Requires Python 3.9+ and curl. Allow local network access if the browser asks. The helper accepts the GitHub Pages origin on loopback only. Stop with Ctrl+C. Some browsers block HTTPS-to-loopback requests.

ISBN searches also query Douban through the helper. For optional vision recognition install a local Ollama vision model with `ollama pull qwen2.5vl:3b` and keep Ollama running. Set LEAFPAIR_MODEL to select another installed local vision model. Cover photos go to the local model when enabled. Browser OCR is the fallback. GitHub Pages itself runs no model.

## Development

Run npm ci followed by npm run build. Serve the directory with python3 -m http.server 8000. Commit the generated app.js, scanner.js and ocr.js with source changes. GitHub Pages serves main from the root.

Uses Lucide, fflate, ZXing Browser and Tesseract.js. See third-party notices.

## iPhone

Open the hosted site in Safari, tap Share, then Add to Home Screen. Tap Scan ISBN and allow camera access. The camera stops on detection, dismissal or backgrounding.

Run `npm ci`, `npm run ios` and `npx cap open ios` with full Xcode installed. Select a signing team for cloud.gutentag.readingapp. The generated project uses Swift Package Manager.

## Google sign-in

Guest mode remains available until a Firebase project is connected. Enable Google in Firebase Authentication, authorize gutentag-cloud.github.io, and export the public web app configuration as the default object in firebase-config.js. Never add private keys. For iOS, register the matching bundle ID, add GoogleService-Info.plist to the App target and register its REVERSED_CLIENT_ID as a URL scheme. Follow the [plugin setup](https://github.com/capawesome-team/capacitor-firebase/blob/main/packages/authentication/docs/setup-google.md). Rebuild after configuring. Deploy database.rules.json before connecting a new Firebase project. Libraries are separated by Firebase UID. Local browser storage is not encrypted by the app.

### Connecting the registered Apple app

The web build uses Firebase project reading-app-e84df. Google authentication is enabled. For an iPhone build run `python3 configure-ios.py /path/to/GoogleService-Info.plist` before syncing. Alternatively, sign in to the Firebase CLI with the project owner account using `firebase login:add` and `firebase login:use`, then run `python3 configure-ios.py`. The script validates the bundle, adds the URL scheme and links the private local copy of the plist into the app target.

## Chinese book search

Search by title, scan an ISBN or paste a book.douban.com/subject/ link into Search. Select the edition to review and save it. Traditional Chinese is normalized locally with OpenCC. Chinese searches and ISBNs can be looked up on Douban through Jina Reader, with Microlink as a fallback for ISBNs. Only lookup terms or identifiers are sent to these services. Availability and cover access vary by provider. The built-in [雨中噴泉 edition](https://book.douban.com/subject/36242850/) uses the [Ferry Books cover](https://ferrybooks.com/products/雨中喷泉).

## Shelf controls

Choose Grid or List and use the sort menu to order by author, title, recent edits or dates. Author order follows the displayed name, ignoring leading country tags. The view and sort order are remembered on this device. Purchase, start and finish dates are optional and included in local backups. The app omits them from shared links. New entries start with ownership checked. Existing books keep their original setting.

The 9787521752137 cover thumbnail is included with the app so it can load directly from the site. Image credit and source: [Ferry Books](https://ferrybooks.com/products/雨中喷泉).

## Import and title display

Tap Import and paste an Eslite or Books.com.tw product URL. Only the canonical product URL is submitted to Microlink. If a store declines automated requests, copy the title, author and ISBN as text and paste them together instead. Review the details before saving. Douban links and ISBNs can also be pasted into Import.

The Book names menu changes display only. Japanese ISBNs use openBD and can load cover art via Rakuten. For saved English entries with a Japanese ISBN, Japanese mode can query openBD by ISBN. The app uses available edition names, a small bilingual list, and optional Japanese and English fields in the editor. Some English labels are descriptive translations, not official edition titles. As saved shows the original entries.

The three additional cover thumbnails are from Douban Read [浅草九宫鸟](https://read.douban.com/ebook/416840704/), [海之火祭](https://read.douban.com/ebook/431669987/) and [彩虹几度](https://read.douban.com/ebook/416840675/). Title matches are representative when an ISBN is missing. A personal cover photo takes precedence.

## Sync and recovery

Sign in with the same Google account on each device. The account library syncs through Realtime Database in Singapore. The project administrator can access stored data. The app keeps a copy on the device. Wait for Synced ✓ before leaving. Offline edits retry on reconnect. Books merge by ID and newer edit time wins for edits to the same entry. Do not rely on syncing as your only backup. Personal settings and friend snapshots stay local.

Recover books lets you copy guest books on the same device into your account, preserving the guest originals. Check the original browser and Home Screen app separately. Removed books remain in Recently Removed until restored. Restore backup adds missing entries without replacing current records. Clearing local storage before the first sync can lose unsynced data.

Starter thumbnails from Open Library are included in the app bundle, indexed by ISBN. The cat can be disabled in Settings and follows the reduced motion preference.
