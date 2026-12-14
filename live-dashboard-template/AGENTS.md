# Live dashboard template: notes for AI assistants

Read the general rules in `../AGENTS.md` first, if this folder still sits in the full package.
In short: no build step or packages, classic `<script>` files only (the page must work when
`index.html` is double-clicked), MapLibre GL 5.24.1 UMD from jsDelivr, keep the content file
plain data (no functions), real facts only (accurate coordinates, no invented details), pass every shown
value through `esc()`, keep it accessible and phone-friendly, and keep the ✎ editor and the
"Use your AI" prompt in step with any new field.

## Files

| File | What's in it |
|---|---|
| `my-dashboard.js` | **All content**: `window.MY_DASHBOARD = { … }`. Change this for the person's information |
| `index.html` | Fixed page frame: ticker, top bar, status bar, chip bar, map, key, tab bar, sheet |
| `app.js` | One IIFE: loads the content, draws the map and pins, the tabs, search, the editor, CSV/JSON, the Google Sheet feed, the "Use your AI" prompt |
| `style.css` | The look. Colours are CSS variables; four of them are set from `colors` in the content |

## The content (`window.MY_DASHBOARD`)

Text fields take a string or `{ "en": "…", "th": "…" }`. `languages` lists the ones in use
(first is the default); when there are two, fill both. `tx()` in `app.js` picks the right one.

| Key | Shape |
|---|---|
| `name`, `tagline` | text |
| `logo` | an emoji, or an image URL / path |
| `languages` | `["en"]`, `["th"]`, `["en","th"]`… (UI words exist for `en` and `th`; others fall back to English, add them in `WORDS` in `app.js`) |
| `colors` | `{ background, panel, accent, action }`, hex |
| `font` | a Google Fonts family name |
| `center`, `zoom` | `[lat, lng]`, number |
| `basemap` | `"dark"`, `"light"` or `"streets"` |
| `status` | `{ level, message }`, level is `normal`, `watch`, `warning` or `severe` |
| `layers` | `[{ id, name, icon, color }]`: the chips. A layer whose id is `help` also lists its pins in the Help tab |
| `items` | `[{ id, layer, title, lat, lng, level?, note?, time?, source?, link?, icon? }]`: the pins. `time` is `"YYYY-MM-DDTHH:MM"` |
| `hotlines` | `[{ name, phone }]` |
| `news` | `[{ title, time, link }]`: News tab and the ticker |
| `faq`, `links` | `[{ q, a }]`, `[{ label, url }]`: Info tab |
| `sheetCsvUrl`, `refreshMinutes` | optional published Google Sheet CSV with columns `layer,title,lat,lng,level,note,time,source,link` |

## Where things are in `app.js`

- `WORDS`: the dashboard's own words per language.
- `applyLook`, `renderStatus`, `renderTicker`, `renderChips`: the fixed parts.
- `startMap`, `drawPins`, `BASEMAPS`: the map. Pins are HTML markers (`.pin`).
- `TABS`: Help, News, Data, Info. Add a tab here plus a button in `index.html`'s `.tabbar`.
- `showItem`: the card when a pin is tapped. Add fields to the card here.
- `editorHtml`, `ED_TABS`, `openItemForm`: the ✎ editor. Inputs with `data-path` write straight into the content.
- `aiPrompt`, `readAiAnswer`: the copy-paste round trip with a chat AI.
- `csvItems`, `loadSheet`: CSV import and the live sheet.

## Common requests

- **"Make it about X / for city Y"**: rewrite `name`, `tagline`, `layers`, `items`, `status`,
  `hotlines`, `news`, `faq`, `links`, `center`, `zoom` in `my-dashboard.js`. Use the city's real
  emergency numbers.
- **"Change the colours"**: `colors` in the content file. Keep light text readable on `panel`.
- **"Add a field to pins"** (e.g. photo): add it to the items, show it in `showItem`, add an input
  in `openItemForm`, add it to `COLS` for CSV, and list it in `aiPrompt`.
