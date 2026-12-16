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
| `index.html` | Fixed page frame: the ledger (masthead, numbers, Ledger/News/Data/About tabs, sortable table), the map plate (controls, layers panel, legend, year ruler), the editor sheet |
| `app.js` | One IIFE: content, status through time (`stageAt`), the ledger, the map, OpenStreetMap buildings, zoning, the legend, the year ruler, light/dark, the editor, CSV/JSON, the Google Sheet feed, the "Use your AI" prompt |
| `style.css` | The atlas look (survey paper, ink, signal orange) plus a `[data-theme="dark"]` block. Four colours come from `colors` in the content |
| `my-shapes.js` | Building outlines, sites and routes for tracked projects, matched by `id` |
| `my-buildings.js` | OpenStreetMap buildings (under construction, government/public, dated and tall). Loaded after the map; named ones also become read-only ledger rows |
| `my-zoning.js` | The 2013 Bangkok Comprehensive Plan (607 zones). Loaded only when the zoning overlay is turned on |
| `logo.svg` | The logo |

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
| `basemap` | `"light"`, `"dark"` or `"streets"` (the page's dark mode always uses the dark map) |
| `status` | `{ level, message }`, level is `normal`, `watch`, `warning` or `severe` |
| `layers` | `[{ id, name, icon, color }]`: the ledger's category chips; the colour is used in the cost breakdown |
| `items` | `[{ id, layer, title, lat, lng, level?, note?, time?, source?, link?, icon? }]`: the projects. `time` is the source date, `"YYYY-MM-DDTHH:MM"` |
| project fields | `stage` (`planned`, `construction`, `closed`, `open`, `stalled`, `demolished`), `start` (year work began), `year` (year opened or due), `end` (year stopped or demolished), `progress`, `opens`, `value` (published cost), `impact` (published economic impact), `km`. Published figures only. The year ruler uses `start`/`year`/`end` |
| `hotlines` | `[{ name, phone }]` |
| `news` | `[{ title, time, link }]`: the News tab |
| `faq`, `links` | `[{ q, a }]`, `[{ label, url }]`: the About tab (with `hotlines`) |
| `sheetCsvUrl`, `refreshMinutes` | optional published Google Sheet CSV; columns as `COLS` in `app.js` |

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

## Data you can't edit in the browser

- `my-buildings.js` comes from an OpenStreetMap (Overpass) query of Bangkok; `my-zoning.js` from the
  BMA's planning GIS via github.com/SparshKaushik/bangkok-plot-envelope (MIT). Refresh them with the
  same sources; keep the property names (`k`, `n`, `h`, `y`… and `z`, `s`, `far`, `osr`).
- The new city plan (4th revision) has no published map data yet. If the BMA publishes it, save it as
  `my-zoning-draft.js` (`window.MY_ZONING_DRAFT`, same shape as `my-zoning.js`) and wire it to the
  "New plan (draft)" switch in `renderLayers`.
