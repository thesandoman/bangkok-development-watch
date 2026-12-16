# Changelog

What changed in these templates, newest first.

## 2.0.0 · 2026-12-16 · Bangkok Development Watch: atlas redesign

**Changed**
- New look and layout, after goingup.city and the Skyscraper Center: a light "survey paper" atlas
  with big numerals and monospace labels, a ledger table beside a framed map "plate", and white 3D
  massing with buildings coloured by status. A dark mode switch follows the device by default.
- The ledger replaces the floating cards and the bottom tab bar: totals (projects, published cost,
  economic impact, cost by category), status filters, category chips that wrap, and a sortable table
  that scrolls up and down. On phones it is a sheet you drag between three heights.
- The ledger can be closed (and reopened from the map) and resized by dragging its edge.
- The year ruler runs from 1990 to the last published opening date, with a TODAY mark. Behind today,
  projects appear from the year work began and turn complete, stalled or demolished in their year.
  The markers on the ruler jump to that year.
- Logo in Bangkok green.

**Added**
- Past and abandoned projects since 1990: the Hopewell elevated railway, Sathorn Unique Tower, the
  1970 Dusit Thani, BTS (1999), MRT Blue (2004), Suvarnabhumi (2006), Airport Rail Link (2010),
  Purple (2016), Gold (2020), Red (2021), Yellow and Pink (2023) lines, MahaNakhon, ICONSIAM.
- Public sector: Parliament (Sappaya-Sapasathan), Krung Thep Aphiwat, the Chaeng Watthana
  Government Complex Zone C; and 974 OpenStreetMap buildings (under construction, government and
  public, tall and dated). The 577 named ones are ledger rows in three "(OSM)" categories.
- Zoning overlay: the 2013 Bangkok Comprehensive Plan, 607 zones, with land use, FAR and OSR on
  tap. The new plan's map is only published as PDF, so the switch explains that and shows the
  draft changes we track.
- An interactive legend: status, OpenStreetMap buildings and zoning classes each filter the map.
- New project fields: `start`, `end`, `impact`, and the `stalled` and `demolished` statuses,
  in the editor, CSV and the "Use your AI" prompt.

**Removed**
- The news ticker (the News tab stays) and the pulsing status dot.

## 1.1.0 · 2026-12-14 · Use your own AI

**Added**
- **🤖 Use your AI** tab in both editors. Say what you want, copy a ready-made request into
  any AI chat (ChatGPT, Claude, Gemini…), paste its answer back and press **Apply**. The request
  carries your current content and the rules the AI must follow: the whole update in one code
  block, the same structure, real coordinates, and no invented phone numbers, prices or hours.
  An answer that can't be read shows a plain message and changes nothing.
- `AGENTS.md` at the top and in each template folder, for AIs that can open the folder
  (Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI). It explains where your information
  goes, where the look and features live, what must keep working, and how to add a field.
- `CLAUDE.md`, `GEMINI.md` and `.github/copilot-instructions.md`, which point those tools to `AGENTS.md`.
- A "Use your own AI" section in each README.

**Changed**
- Dashboard editor: the 🤖 tab sits second, so it's visible without scrolling the tab row.

## 1.0.0 · 2026-12-14 · First release

**Added**
- `live-dashboard-template/`, from the Sanroo (แสนรู้) live map: a full-screen map with a
  status bar (normal, watch, warning, severe), layer chips, pins coloured by layer and ringed by
  level, a news ticker, search, and Help, News, Add, Data and Info tabs. It can show English,
  Thai or both, export CSV/JSON, and load pins from a published Google Sheet that it reloads
  on a timer.
- `discover-map-template/`, from the Jurrgun (BKK Social) Discover map: places on a map with
  category chips, a "Free" chip, shared numbered pins, cards, "my location" sorting, and a
  Map / List switch. A place can be put on the map by tapping it, pasting a full Google Maps
  link, or typing coordinates.
- An on-page **✎ Edit** panel in both. Edits are kept in your browser until you download
  `my-dashboard.js` or `my-places.js`, which you then put in the folder in place of the old file.
  You can also import and export JSON and CSV, start blank, or undo all browser edits.
- All content starts as marked examples, in one file per template.
- No build step: double-click `index.html`, or put the folder on any static host. The demos run
  on GitHub Pages.

**Known limits**
- The dashboard copies Sanroo's look and layout, not its server: the live feeds (Traffy, BMA
  sensors), AI summaries and photo reports aren't included.
- The templates use MapLibre GL 5.24.1, not 6.x: version 6 can't run when the page is opened
  by double-clicking `index.html`.
