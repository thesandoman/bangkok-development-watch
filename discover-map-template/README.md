# Discover map template

A page of places or events on a map, from the Jurrgun (BKK Social) Discover map:
one-tap category chips, a "Free" chip, numbered pins where several things share a
spot, a card for each place, a "my location" button that sorts cards by distance,
and a Map / List switch. Use it for events, shops, cafés, volunteer spots, anything with a place.

## Make it yours

**On screen:** open `index.html`, press **✎ Edit**.

| Editor tab | What you change |
|---|---|
| Places | Add, edit or delete places |
| Categories | The filter chips (icon, id, name), and whether to show a "Free" chip |
| Page & look | Title, intro line, language of the map's own words, colours, font, start view |
| 🤖 Use your AI | Copy a ready-made request to any AI chat, paste the answer back, apply |
| Save / load | Download `my-places.js`, export or import JSON/CSV, start blank, undo |

Edits stay in your browser until you press **Download my-places.js** and put that file in
this folder, in place of the old one.

**With your AI:** press **✎ Edit → 🤖 Use your AI**, say what you want, copy the request into
ChatGPT, Claude, Gemini or any AI chat, paste its answer back and press **Apply**. With an AI
that can open this folder (Claude Code, Codex, Cursor, Copilot), just ask it: `AGENTS.md` tells it
how this map is built, so it can also change the look or add features.

**By hand:** open `my-places.js` in any text editor. Every setting is explained there.

## Putting a place on the map

Any of these works:

- **🎯 Tap the map** in the place form.
- **Paste a full Google Maps link** (the long one with `@13.74,100.53` in it). Short
  `maps.app.goo.gl` links don't contain the position, so open them first and copy the long link.
  OpenStreetMap and Apple Maps links work too.
- **Type the latitude and longitude.**

A place with no position is still listed, under the map and in the List view.
Tick **Only roughly here** when you only know the area: the pin is drawn dashed.

## Lots of places? Use a spreadsheet

Edit → Save / load → **Download places as CSV**, fill it in Excel or Google Sheets, save as CSV,
and **Load** it back. Columns: `id, title, icon, category, lat, lng, mapLink, when, where,
price, free, featured, full, area, link, image, note` (`free`/`featured`/`full`/`area` take yes or no).

## Files

| File | What it is |
|---|---|
| `my-places.js` | **Your content.** The only file you need to change |
| `index.html`, `app.js`, `style.css` | The page, how it works, how it looks |
| `sv-map/` | The map itself (pins, chips, cards, key). Colours come from CSS variables |
