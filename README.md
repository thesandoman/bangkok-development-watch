# Map templates

Two map templates you can fill with your own information. Nothing is fixed: the name, words,
colours, categories, pins, phone numbers and news are all yours to change, and you can do it
on screen with the **✎ Edit** button, without touching any code.

| Folder | What it is | Comes from |
|---|---|---|
| [`live-dashboard-template/`](live-dashboard-template/) | A full-screen live map: status bar, layer chips, pins, news ticker, and Help / News / Add / Data / Info tabs | The Sanroo (แสนรู้) live map |
| [`discover-map-template/`](discover-map-template/) | A page of places or events on a map, with filter chips, cards and a list view | The Jurrgun (BKK Social) Discover map |

Each folder works on its own, so you can copy just the one you need.

## Start in one minute

1. Download this repository (green **Code** button → **Download ZIP**) and unzip it.
2. Open a template folder and double-click **`index.html`**. It opens in your browser.
3. Press **✎ Edit** and change things: add pins or places, rename layers, pick colours.
4. Your edits are saved in that browser. To keep them for good, or to put the map online,
   press **Download my-…js** in the editor's **Save / load** tab and put the downloaded file
   in the folder, in place of the old one.

You need an internet connection: the map engine and the map pictures load from the web.

## Put it online for free

Any static web host works, because each template is just a folder of files.

- **GitHub Pages:** fork this repository, then Settings → Pages → Deploy from branch → `main`.
  Your maps appear at `https://<your-name>.github.io/<repo>/live-dashboard-template/` and
  `…/discover-map-template/`.
- **Netlify or Cloudflare Pages:** drag the template folder onto their "deploy" page.

Remember to replace `my-dashboard.js` / `my-places.js` with your downloaded copy first, or
visitors will see the example content.

## Licence

MIT (see [LICENSE](LICENSE)). The map engine (MapLibre GL, BSD) and the map data
(© Esri, HERE, Garmin, © OpenStreetMap contributors) keep their own licences.
