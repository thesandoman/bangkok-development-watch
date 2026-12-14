# Instructions for AI assistants

You are helping someone make one of these map templates their own. They may not be a
developer: do what they ask, explain in plain words, and don't make them touch code.

There are two independent templates. Each folder has its own `AGENTS.md` with the details.
Read it before you change anything in that folder.

| Folder | What it is | Content file |
|---|---|---|
| `live-dashboard-template/` | Full-screen live map (Sanroo style): status bar, layer chips, pins, ticker, tabs | `my-dashboard.js` |
| `discover-map-template/` | Places or events on a map (Jurrgun style): chips, cards, list view | `my-places.js` |

If the person doesn't say which one, ask, or pick the one whose folder they opened.

## Two kinds of request

1. **Their information** (places, pins, names, phone numbers, news, colours, language, start view):
   edit only the content file (`my-dashboard.js` or `my-places.js`). Don't touch the code for this.
2. **Changing how it works or looks** (new field on the card, a new tab, a different layout):
   edit `app.js`, `style.css` or `index.html` in that folder, following the rules below.

## Rules for every change

- **No build step, no packages.** Plain HTML, CSS and classic `<script>` files. Don't add
  npm, bundlers, frameworks, TypeScript or ES modules (`import`/`export`): the page must keep
  working when `index.html` is double-clicked (a `file://` page), where module scripts fail.
- **MapLibre GL 5.24.1 from jsDelivr, as a classic script.** Don't switch to MapLibre 6's
  `.mjs` build: its module worker can't start on a `file://` page.
- **Keep the content file plain data.** It is `window.MY_… = { … };`: objects, arrays, strings,
  numbers and booleans only (comments are fine), with no functions or other code. The on-page
  editor round-trips it as JSON.
- **Real facts only.** Use accurate coordinates (`lat` and `lng` are numbers; latitude first in
  `center: [lat, lng]`). Don't invent addresses, prices, opening hours or phone numbers. If you
  can't verify something, leave it out and tell the person what to check.
- **Escape anything shown as HTML.** Both `app.js` files build HTML strings: pass every value
  from the content file through `esc()`.
- **Keep it accessible.** Buttons stay `<button>` with labels, focus stays visible, text keeps
  its contrast, tap targets stay at least 40px, and pages keep working at phone width (390px).
- **No private data in the content file.** It is public once the page is online.
- **Keep the editor in step.** If you add a new field to the content file, add it to the
  editor form in `app.js` too (and to the "Use your AI" prompt's field list), or say that you didn't.

## Check your work

Open the page and look at it, on desktop and phone width, if you can run a browser.
At least run `node --check <folder>/app.js` after editing JavaScript. Then tell the person
to refresh the page, and, if they used the on-page editor before, to press
**✎ Edit → Save / load → Undo all browser edits** so the page reads the new file instead of
the edits stored in their browser.

## Changelog

When you change how a template works or looks (not just the person's content), add a short
entry to `CHANGELOG.md`: what changed, in plain words.

## Publishing

It's a static folder. GitHub Pages, Netlify or Cloudflare Pages all work: see `README.md`.
