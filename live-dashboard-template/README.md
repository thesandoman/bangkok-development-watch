# Live dashboard template

A full-screen live map in the style of Sanroo (แสนรู้): a status bar that turns yellow,
orange or red, layer chips, pins coloured by layer and ringed by level, a news ticker,
and five tabs: **Help** (emergency numbers and help points), **News**, **Add** (a pin),
**Data** (every pin in a table, downloadable as CSV or JSON) and **Info** (questions and links).

## Make it yours

**On screen:** open `index.html`, press **✎ Edit**.

| Editor tab | What you change |
|---|---|
| Pins | Add, edit or delete pins. To place one, move the map until the ring is on the spot |
| Layers | The chips: name, icon, colour, and the id pins use |
| Status | The bar's level (normal, watch, warning, severe) and message |
| Help · News · Info | Emergency numbers, news headlines, questions and answers, links |
| Look | Name, tagline, logo, languages, the four colours, font, map style, start view, live sheet |
| 🤖 Use your AI | Copy a ready-made request to any AI chat, paste the answer back, apply |
| Save / load | Download `my-dashboard.js`, export or import JSON/CSV, start blank, undo |

Edits stay in your browser until you press **Download my-dashboard.js** and put that file
in this folder, in place of the old one.

**With your AI:** press **✎ Edit → 🤖 Use your AI**, say what you want, copy the request into
ChatGPT, Claude, Gemini or any AI chat, paste its answer back and press **Apply**. With an AI
that can open this folder (Claude Code, Codex, Cursor, Copilot), just ask it: `AGENTS.md` tells it
how this dashboard is built, so it can also change the look or add features.

**By hand:** open `my-dashboard.js` in any text editor. Every setting is explained there.

## Two languages

Any text can be one string (`"Road closed"`) or one per language
(`{ en: "Road closed", th: "ถนนปิด" }`). Set `languages: ["en", "th"]` and an EN/TH button
appears. The editor shows one box per language.

## Live data from a Google Sheet

1. Make a sheet with these columns in the first row:
   `layer, title, lat, lng, level, note, time, source, link`
   (`layer` is a layer id, such as `flood`; `level` is normal, watch, warning or severe).
2. File → Share → **Publish to web** → choose the sheet and **Comma-separated values (.csv)** → Publish.
3. Copy the link into **Edit → Look → Published CSV link** (or `sheetCsvUrl` in the file).

The dashboard reloads the sheet every `refreshMinutes`. Rows from the sheet show next to
the pins you added yourself, and anyone you share the sheet with can update the map.

## Files

| File | What it is |
|---|---|
| `my-dashboard.js` | **Your content.** The only file you need to change |
| `index.html` | The page |
| `app.js` | How it works (map, tabs, editor) |
| `style.css` | How it looks |

## Good to know

- Pins and text you add are public once the page is online. Don't put people's private details in them.
- "My location" stays in the visitor's browser and is never sent anywhere.
- To start from nothing: Edit → Save / load → **Start blank**.
