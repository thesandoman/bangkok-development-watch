# Discover map template: notes for AI assistants

Read the general rules in `../AGENTS.md` first, if this folder still sits in the full package.
In short: no build step or packages, classic `<script>` files only (the page must work when
`index.html` is double-clicked), MapLibre GL 5.24.1 UMD from jsDelivr, keep the content file
plain data (no functions), real facts only (accurate coordinates, no invented details), pass every shown
value through `esc()`, keep it accessible and phone-friendly, and keep the ✎ editor and the
"Use your AI" prompt in step with any new field.

## Files

| File | What's in it |
|---|---|
| `my-places.js` | **All content**: `window.MY_MAP = { … }`. Change this for the person's information |
| `index.html` | Page frame: title, Map/List switch, map box, list, editor panel, place form |
| `app.js` | One IIFE: loads the content, turns places into map points, the list, the editor, CSV/JSON, the "Use your AI" prompt |
| `style.css` | The page's look. `--brand`, `--highlight`, `--bg` come from `colors` |
| `sv-map/sv-map.js` | The map component (`window.SVMap.createMap`, `coordsFromMapUrl`). Pins, chips, key, card sheet, "my location" |
| `sv-map/sv-map.css` | The map's look, through `--svm-*` CSS variables |

Change `sv-map/` only for map behaviour (pins, sheet, chips). Page-level changes go in `app.js`
and `style.css`.

## The content (`window.MY_MAP`)

| Key | Shape |
|---|---|
| `title`, `intro` | text |
| `lang` | `"en"` or `"th"`: the map's own words |
| `colors` | `{ brand, highlight, background }`, hex |
| `font` | a Google Fonts family name |
| `center`, `zoom` | `[lat, lng]`, number |
| `categories` | `[{ id, label, icon }]`: the filter chips |
| `showFreeChip` | `true`/`false`: a "Free" chip for places with `free: true` |
| `places` | see below |

A place: `id` (unique), `title`, and a position: `lat` + `lng` numbers, or `mapLink` (a full
Google Maps / OpenStreetMap / Apple Maps link containing the coordinates; short
`maps.app.goo.gl` links don't). Optional: `icon`, `category` (a category id), `when`, `where`,
`price`, `free`, `featured` (gold pin), `full` (faded), `area` (dashed "roughly here" pin),
`link`, `image`, `note`. A place with no position shows in the list only.

## Where things are in `app.js`

- `position`, `toPoint`: a place → an SV Map point (`lines`, `badges`, `tags`, `precision`…).
  To show a new field on the map card, add it to `lines` or `badges` here.
- `renderList`: the List view cards.
- `render`: builds the map with `SVMap.createMap` (chips, legend, words).
- `fillEditor`, `openPlace`, the `#pd-form` submit handler: the ✎ editor and place form
  (fields are also in `index.html`'s `<dialog id="pd">`).
- `aiPrompt`, `readAiAnswer`: the copy-paste round trip with a chat AI.
- `COLS`, `parseCsv`: CSV export/import.

## Common requests

- **"Add these places"**: append to `places` with real coordinates (or a full map link),
  a fitting `category`, and an `icon`. Add a category if none fits.
- **"Make it for events / shops / X"**: rewrite `title`, `intro`, `categories`, `places`, `colors`.
- **"Add a field"** (e.g. phone): add it to the places, show it in `toPoint` and `renderList`,
  add an input to the form in `index.html` and to the save list in the submit handler,
  add it to `COLS`, and list it in `aiPrompt`.
