/*
 * Live dashboard template (Sanroo style). Reads window.MY_DASHBOARD (my-dashboard.js),
 * draws the map, status bar, chips, ticker and tabs, and runs the on-page editor.
 * Browser edits are kept in localStorage until you download a new my-dashboard.js.
 * No build step and no server: MapLibre GL loads from a CDN.
 */
(function () {
  "use strict";
  const KEY = "live-dashboard-template:v1";
  const MAPLIBRE_CDN = "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist";
  const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_";
  const BASEMAPS = {
    dark: { tiles: [`${ESRI}Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, `${ESRI}Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`], credit: "© Esri, HERE, Garmin, © OpenStreetMap contributors", max: 16 },
    light: { tiles: [`${ESRI}Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, `${ESRI}Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`], credit: "© Esri, HERE, Garmin, © OpenStreetMap contributors", max: 16 },
    streets: { tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], credit: "© OpenStreetMap contributors", max: 19 },
  };
  const LEVELS = ["normal", "watch", "warning", "severe"];
  const LEVEL_RING = { normal: "#ffffff", watch: "#fde68a", warning: "#fb923c", severe: "#ef4444" };

  // Words the dashboard itself uses. Add a language by copying "en".
  const WORDS = {
    en: { help: "Help", news: "News", add: "Add", data: "Data", info: "Info", search: "Search pins", updated: "Updated", hotlines: "Emergency numbers",
      helpPoints: "Help points near the map", noNews: "No news yet.", noFaq: "Nothing here yet.", links: "Links", allData: "All data", download: "Download",
      pins: (n) => `${n} pins`, source: "Source", open: "Open link", pickHint: "Move the map so the ring is on the spot", pickHere: "Here", cancel: "Cancel",
      levels: { normal: "Normal", watch: "Watch", warning: "Warning", severe: "Severe" }, noLoc: "Couldn't find your location.", fromSheet: "live sheet",
      call: "Call", close: "Close", go: "Show", nothing: "No matches" },
    th: { help: "ช่วยเหลือ", news: "ข่าว", add: "เพิ่ม", data: "ข้อมูล", info: "ข้อมูลแอป", search: "ค้นหาหมุด", updated: "อัปเดต", hotlines: "เบอร์ฉุกเฉิน",
      helpPoints: "จุดช่วยเหลือบนแผนที่", noNews: "ยังไม่มีข่าว", noFaq: "ยังไม่มีข้อมูล", links: "ลิงก์", allData: "ข้อมูลทั้งหมด", download: "ดาวน์โหลด",
      pins: (n) => `${n} หมุด`, source: "แหล่งที่มา", open: "เปิดลิงก์", pickHint: "เลื่อนแผนที่ให้วงกลมอยู่ตรงจุด", pickHere: "ตรงนี้", cancel: "ยกเลิก",
      levels: { normal: "ปกติ", watch: "เฝ้าระวัง", warning: "เตือนภัย", severe: "อันตราย" }, noLoc: "หาตำแหน่งไม่ได้", fromSheet: "ชีตสด",
      call: "โทร", close: "ปิด", go: "ดู", nothing: "ไม่พบ" },
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const uid = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  // ---- data
  const FILE = clone(window.MY_DASHBOARD || {});
  let cfg = load() || clone(FILE);
  normalise(cfg);
  let sheetItems = [];
  let lang = cfg.languages[0];
  let hidden = new Set();
  let edit = false;

  function load() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { toast("This browser won't keep edits. Download the file to keep them."); } }
  function normalise(c) {
    c.languages = Array.isArray(c.languages) && c.languages.length ? c.languages : ["en"];
    c.colors = Object.assign({ background: "#06140d", panel: "#0a2217", accent: "#34d399", action: "#15803d" }, c.colors);
    c.status = Object.assign({ level: "normal", message: "" }, c.status);
    for (const k of ["layers", "items", "hotlines", "news", "faq", "links"]) if (!Array.isArray(c[k])) c[k] = [];
    c.center = Array.isArray(c.center) ? c.center : [13.7563, 100.5018];
    c.zoom = Number(c.zoom) || 11;
    for (const it of c.items) if (!it.id) it.id = uid();
  }
  const W = () => ({ ...WORDS.en, ...(WORDS[lang] || {}) });
  /** Text in the current language: plain strings, or { en, th, … } objects. */
  function tx(v) {
    if (v == null) return "";
    if (typeof v !== "object") return String(v);
    return v[lang] ?? v[cfg.languages[0]] ?? Object.values(v)[0] ?? "";
  }
  const layerOf = (id) => cfg.layers.find((l) => l.id === id);
  const allItems = () => [...cfg.items, ...sheetItems];
  const fmtTime = (t) => { if (!t) return ""; const d = new Date(t); return isNaN(d) ? String(t) : d.toLocaleString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };

  // ---- look and the fixed parts of the page
  function applyLook() {
    const r = document.documentElement.style;
    r.setProperty("--bg", cfg.colors.background);
    r.setProperty("--panel-solid", cfg.colors.panel);
    r.setProperty("--accent", cfg.colors.accent);
    r.setProperty("--action", cfg.colors.action);
    $('meta[name="theme-color"]').content = cfg.colors.panel;
    const font = (cfg.font || "").trim();
    if (font) {
      r.setProperty("--font", `"${font}", system-ui, sans-serif`);
      const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font).replace(/%20/g, "+")}:wght@400;600;700&display=swap`;
      let l = $("#gfont");
      if (!l) { l = document.createElement("link"); l.id = "gfont"; l.rel = "stylesheet"; document.head.appendChild(l); }
      if (l.href !== href) l.href = href;
    }
    document.documentElement.lang = lang;
    document.title = tx(cfg.name) || "Live Dashboard";
    const logo = String(cfg.logo || "");
    $("#logo").innerHTML = /^(https?:|data:|\.?\/|[\w-]+\.(png|jpe?g|svg|webp))/i.test(logo) ? `<img src="${esc(logo)}" alt="">` : esc(logo || "🗺️");
    $("#name").textContent = tx(cfg.name);
    $("#tagline").textContent = tx(cfg.tagline);
    $("#q").placeholder = W().search;
    const others = cfg.languages.filter((l) => l !== lang);
    $("#lang").hidden = cfg.languages.length < 2;
    $("#lang").textContent = (others[0] || "").toUpperCase();
    $$("[data-t]").forEach((el) => { const v = W()[el.dataset.t]; if (typeof v === "string") el.textContent = v; });
  }
  function renderStatus() {
    const s = cfg.status;
    $("#sitbar").dataset.level = LEVELS.includes(s.level) ? s.level : "normal";
    $("#sit-main").textContent = tx(s.message) || W().levels[s.level] || "";
    const n = allItems().filter((i) => !hidden.has(i.layer)).length;
    requestAnimationFrame(placeChips);
    $("#status-text").textContent = `${W().levels[s.level] || ""} · ${W().pins(n)}${sheetItems.length ? ` · ${W().fromSheet}` : ""}`;
  }
  // The chips sit just under the status bar, however many lines its message takes.
  function placeChips() { document.documentElement.style.setProperty("--chip-top", `${Math.round($("#sitbar").getBoundingClientRect().bottom + 8)}px`); }
  addEventListener("resize", placeChips);
  function renderTicker() {
    const items = cfg.news.filter((n) => tx(n.title));
    document.body.classList.toggle("has-ticker", items.length > 0);
    $("#ticker").hidden = !items.length;
    $("#tk-track").innerHTML = items.map((n) => `<span>${n.time ? `<b>${esc(fmtTime(n.time))}</b> · ` : ""}${esc(tx(n.title))}</span>`).join("");
  }
  function renderChips() {
    $("#chipbar").innerHTML = cfg.layers.map((l) => {
      const n = allItems().filter((i) => i.layer === l.id).length;
      const on = !hidden.has(l.id);
      return `<button type="button" class="chip" data-layer="${esc(l.id)}" aria-pressed="${on}"><i style="background:${esc(l.color || "#34d399")}"></i>${esc(l.icon || "")} ${esc(tx(l.name) || l.id)} <b>${n}</b></button>`;
    }).join("");
    $("#keystrip").innerHTML = LEVELS.slice(1).map((lv) => `<span><i style="background:${LEVEL_RING[lv]}"></i>${esc(W().levels[lv])}</span>`).join("");
  }
  function clockTick() {
    const d = new Date();
    $("#clock-time").textContent = d.toLocaleTimeString(lang === "th" ? "th-TH" : "en-GB", { hour: "2-digit", minute: "2-digit" });
    $("#clock-date").textContent = d.toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short" });
  }

  // ---- the map
  let ml = null, map = null, markers = [], meMarker = null;
  async function startMap() {
    try {
      ml = window.maplibregl || (await new Promise((ok, fail) => { const t = document.createElement("script"); t.src = `${MAPLIBRE_CDN}/maplibre-gl.js`; t.onload = () => ok(window.maplibregl); t.onerror = fail; document.head.appendChild(t); }));
    } catch { toast("The map couldn't load. Check the internet connection."); return; }
    const b = BASEMAPS[cfg.basemap] || BASEMAPS.dark;
    map = new ml.Map({
      container: "map", center: [cfg.center[1], cfg.center[0]], zoom: cfg.zoom, maxZoom: 18, attributionControl: { compact: true },
      style: { version: 8, sources: Object.fromEntries(b.tiles.map((t, i) => [`b${i}`, { type: "raster", tiles: [t], tileSize: 256, maxzoom: b.max, ...(i ? {} : { attribution: b.credit }) }])),
        layers: b.tiles.map((_, i) => ({ id: `b${i}`, type: "raster", source: `b${i}` })) },
    });
    drawPins();
  }
  function setBasemap() {
    if (!map) return;
    const b = BASEMAPS[cfg.basemap] || BASEMAPS.dark;
    b.tiles.forEach((t, i) => { const src = map.getSource(`b${i}`); if (src) src.setTiles([t]); });
  }
  function drawPins() {
    renderChips(); renderStatus();
    if (!map) return;
    for (const m of markers) m.remove();
    markers = allItems().filter((i) => !hidden.has(i.layer) && Number.isFinite(+i.lat) && Number.isFinite(+i.lng)).map((it) => {
      const l = layerOf(it.layer);
      const b = document.createElement("button");
      b.type = "button"; b.className = "pin"; b.dataset.level = it.level || "normal";
      b.style.setProperty("--c", l?.color || cfg.colors.accent);
      b.style.setProperty("--ring", LEVEL_RING[it.level] || "#fff");
      b.innerHTML = `<span aria-hidden="true">${esc(it.icon || l?.icon || "📍")}</span>`;
      b.setAttribute("aria-label", `${tx(it.title)}${it.level && it.level !== "normal" ? `, ${W().levels[it.level]}` : ""}`);
      b.addEventListener("click", (e) => { e.stopPropagation(); showItem(it); });
      return new ml.Marker({ element: b }).setLngLat([+it.lng, +it.lat]).addTo(map);
    });
  }
  function flyTo(it) { map?.flyTo({ center: [+it.lng, +it.lat], zoom: Math.max(map.getZoom(), 14), duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800 }); }

  // ---- the sheet (pin details, tabs, editor all use it)
  const sheet = $("#sheet");
  let opener = null;
  function openSheet(html, from) {
    opener = from || document.activeElement;
    $("#sheet-body").innerHTML = html;
    sheet.hidden = false;
    ($("#sheet-body h2") || $("#sheet-close")).setAttribute("tabindex", "-1");
    ($("#sheet-body h2") || $("#sheet-close")).focus({ preventScroll: true });
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true; edit = false;
    $$(".tab").forEach((t) => t.classList.remove("on"));
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }
  $("#sheet-close").addEventListener("click", closeSheet);

  function showItem(it) {
    const l = layerOf(it.layer);
    flyTo(it);
    openSheet(`<p class="sub">${esc(l?.icon || "")} ${esc(tx(l?.name) || it.layer || "")}</p>
      <h2 id="sheet-h">${esc(tx(it.title))}</h2>
      ${it.level ? `<span class="lvl ${esc(it.level)}">${esc(W().levels[it.level] || it.level)}</span>` : ""}
      ${tx(it.note) ? `<p>${esc(tx(it.note))}</p>` : ""}
      ${it.time ? `<p class="sub">${esc(W().updated)} ${esc(fmtTime(it.time))}</p>` : ""}
      ${it.source ? `<p class="sub">${esc(W().source)}: ${esc(tx(it.source))}</p>` : ""}
      ${it.link ? `<p><a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(W().open)} ↗</a></p>` : ""}
      ${it.fromSheet ? "" : `<div class="btns"><button type="button" class="btn ghost small" data-act="edit-item" data-id="${esc(it.id)}">✎ Edit</button></div>`}`);
  }

  const TABS = {
    help() {
      const pts = allItems().filter((i) => i.layer === "help" || /help|shelter|ช่วย/i.test(tx(layerOf(i.layer)?.name)));
      return `<h2 id="sheet-h">${esc(W().help)}</h2>
        <h3>${esc(W().hotlines)}</h3>
        <ul class="rows">${cfg.hotlines.map((h) => `<li><span><b>${esc(tx(h.name))}</b><small>${esc(h.phone)}</small></span><a class="call" href="tel:${esc(String(h.phone).replace(/[^\d+]/g, ""))}">${esc(W().call)}</a></li>`).join("") || `<li>${esc(W().noFaq)}</li>`}</ul>
        ${pts.length ? `<h3>${esc(W().helpPoints)}</h3><ul class="rows">${pts.map((p) => `<li><span><b>${esc(tx(p.title))}</b><small>${esc(tx(p.note))}</small></span><button type="button" class="go" data-act="show" data-id="${esc(p.id)}">${esc(W().go)}</button></li>`).join("")}</ul>` : ""}`;
    },
    news() {
      const list = cfg.news.slice().sort((a, b) => String(b.time || "").localeCompare(String(a.time || "")));
      return `<h2 id="sheet-h">${esc(W().news)}</h2><ul class="rows">${list.map((n) => `<li><span><b>${esc(tx(n.title))}</b><small>${esc(fmtTime(n.time))}</small></span>${n.link ? `<a href="${esc(n.link)}" target="_blank" rel="noopener">↗</a>` : ""}</li>`).join("") || `<li>${esc(W().noNews)}</li>`}</ul>`;
    },
    data() {
      const rows = allItems();
      return `<h2 id="sheet-h">${esc(W().allData)} · ${rows.length}</h2>
        <div class="btns"><button type="button" class="btn ghost small" data-act="dl-csv">⬇ CSV</button><button type="button" class="btn ghost small" data-act="dl-json">⬇ JSON</button></div>
        <div class="table-wrap"><table><thead><tr><th></th><th>Title</th><th>Level</th><th>Time</th><th>Lat, Lng</th><th>Source</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${esc(r.icon || layerOf(r.layer)?.icon || "")}</td><td><button type="button" class="go" data-act="show" data-id="${esc(r.id)}">${esc(tx(r.title))}</button></td><td>${esc(W().levels[r.level] || r.level || "")}</td><td>${esc(fmtTime(r.time))}</td><td>${(+r.lat).toFixed(4)}, ${(+r.lng).toFixed(4)}</td><td>${esc(tx(r.source))}</td></tr>`).join("")}
        </tbody></table></div>`;
    },
    info() {
      return `<h2 id="sheet-h">${esc(tx(cfg.name))}</h2><p class="sub">${esc(tx(cfg.tagline))}</p>
        ${cfg.faq.map((f) => `<details class="faq"><summary>${esc(tx(f.q))}</summary><p>${esc(tx(f.a))}</p></details>`).join("") || `<p class="sub">${esc(W().noFaq)}</p>`}
        ${cfg.links.length ? `<h3>${esc(W().links)}</h3><ul class="rows">${cfg.links.map((k) => `<li><span><a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(tx(k.label) || k.url)} ↗</a></span></li>`).join("")}</ul>` : ""}`;
    },
  };
  $("#tabbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    const t = b.dataset.tab;
    if (t === "add") return startPick((ll) => openItemForm(null, ll));
    if (!sheet.hidden && b.classList.contains("on")) return closeSheet();
    $$(".tab").forEach((x) => x.classList.toggle("on", x === b));
    edit = false;
    openSheet(TABS[t](), b);
  });

  // ---- search
  $("#q").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    const ul = $("#results");
    if (!q) { ul.hidden = true; return; }
    const hits = allItems().filter((i) => [tx(i.title), tx(i.note), tx(i.source)].join(" ").toLowerCase().includes(q)).slice(0, 12);
    ul.innerHTML = hits.map((h) => `<li><button type="button" data-act="show" data-id="${esc(h.id)}">${esc(h.icon || layerOf(h.layer)?.icon || "📍")} ${esc(tx(h.title))}</button></li>`).join("") || `<li><button type="button" disabled>${esc(W().nothing)}</button></li>`;
    ul.hidden = false;
  });
  $("#search").addEventListener("submit", (e) => { e.preventDefault(); $("#results button[data-id]")?.click(); });

  // ---- chips, language, map buttons
  $("#chipbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-layer]"); if (!b) return;
    const id = b.dataset.layer;
    hidden.has(id) ? hidden.delete(id) : hidden.add(id);
    drawPins();
  });
  $("#lang").addEventListener("click", () => {
    const i = cfg.languages.indexOf(lang);
    lang = cfg.languages[(i + 1) % cfg.languages.length];
    refreshAll();
  });
  $("#sitbar").addEventListener("click", () => openSheet(`<h2 id="sheet-h">${esc(tx(cfg.status.message) || W().levels[cfg.status.level])}</h2><span class="lvl ${esc(cfg.status.level)}">${esc(W().levels[cfg.status.level])}</span>`, $("#sitbar")));
  $("#btn-zin").addEventListener("click", () => map?.zoomIn());
  $("#btn-zout").addEventListener("click", () => map?.zoomOut());
  $("#btn-me").addEventListener("click", () => {
    if (!navigator.geolocation || !map) return toast(W().noLoc);
    navigator.geolocation.getCurrentPosition((p) => {
      const ll = [p.coords.longitude, p.coords.latitude];
      meMarker?.remove();
      const d = document.createElement("div"); d.className = "me-dot";
      meMarker = new ml.Marker({ element: d }).setLngLat(ll).addTo(map);
      map.flyTo({ center: ll, zoom: 14 });
    }, () => toast(W().noLoc), { timeout: 10000, maximumAge: 300000 });
  });

  // ---- pick a spot: move the map under the ring
  let pickDone = null;
  function startPick(done) {
    if (!map) return toast("The map hasn't loaded yet.");
    closeSheet();
    pickDone = done;
    $("#crosshair").hidden = false; $("#picking").hidden = false; $("#pick-ok").focus();
  }
  function endPick(ok) {
    $("#crosshair").hidden = true; $("#picking").hidden = true;
    const done = pickDone; pickDone = null;
    if (ok && done) { const c = map.getCenter(); done({ lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) }); }
    else if (resumeEditor) { const r = resumeEditor; resumeEditor = null; r(); }
  }
  let resumeEditor = null;
  $("#pick-ok").addEventListener("click", () => endPick(true));
  $("#pick-cancel").addEventListener("click", () => endPick(false));

  // ---- editor
  $("#edit-btn").addEventListener("click", () => openEditor("pins"));
  let edTab = "pins";
  let aiAsk = "";
  const ED_TABS = [["pins", "Pins"], ["ai", "🤖 Use your AI"], ["layers", "Layers"], ["status", "Status"], ["lists", "Help · News · Info"], ["look", "Look"], ["file", "Save / load"]];
  /** One text field per language. data-path says where it goes in cfg. */
  function biField(label, path, value, opts = {}) {
    const langs = cfg.languages;
    const tag = opts.area ? "textarea" : "input";
    return langs.map((l) => {
      const v = typeof value === "object" && value ? value[l] ?? "" : (l === langs[0] ? value ?? "" : "");
      return `<label>${esc(label)}${langs.length > 1 ? ` (${l.toUpperCase()})` : ""} <${tag} data-path="${esc(path)}" data-lang="${l}"${opts.area ? ' rows="2"' : ""}${opts.area ? `>${esc(v)}</textarea>` : ` value="${esc(v)}">`}</label>`;
    }).join("");
  }
  const field = (label, path, value, type = "text", extra = "") => `<label>${esc(label)} <input type="${type}" data-path="${esc(path)}" value="${esc(value ?? "")}" ${extra}></label>`;
  const levelSelect = (path, v) => `<label>Level <select data-path="${esc(path)}">${LEVELS.map((l) => `<option value="${l}"${l === v ? " selected" : ""}>${esc(WORDS.en.levels[l])}</option>`).join("")}</select></label>`;

  function editorHtml() {
    const tabs = `<nav class="ed-tabs" role="tablist">${ED_TABS.map(([id, label]) => `<button type="button" role="tab" data-edtab="${id}" aria-selected="${id === edTab}">${esc(label)}</button>`).join("")}</nav>`;
    let body = "";
    if (edTab === "pins") {
      body = `<div class="btns"><button type="button" class="btn" data-act="add-pin">＋ Add a pin</button></div>
        <ul class="rows">${cfg.items.map((it) => `<li><span>${esc(it.icon || layerOf(it.layer)?.icon || "📍")} <b>${esc(tx(it.title) || "Untitled")}</b><small>${esc(tx(layerOf(it.layer)?.name) || it.layer || "no layer")} · ${esc(WORDS.en.levels[it.level] || "Normal")}</small></span><button type="button" class="go" data-act="edit-item" data-id="${esc(it.id)}">Edit</button></li>`).join("") || `<li>No pins yet.</li>`}</ul>
        ${sheetItems.length ? `<p class="hint">+ ${sheetItems.length} pins from your live sheet (edit those in the sheet).</p>` : ""}`;
    } else if (edTab === "layers") {
      body = `<p class="hint">Each layer is a chip. The id is how pins (and sheet rows) say which layer they're on.</p>` +
        cfg.layers.map((l, i) => `<div class="grp"><div class="grp-h"><b>${esc(l.icon || "")} ${esc(tx(l.name) || l.id)}</b><button type="button" class="x" data-act="del" data-list="layers" data-i="${i}" aria-label="Remove layer">✕</button></div>
          <div class="row4">${field("Id", `layers.${i}.id`, l.id)}${field("Icon", `layers.${i}.icon`, l.icon, "text", 'maxlength="4"')}<label>Colour <input type="color" data-path="layers.${i}.color" value="${esc(l.color || "#34d399")}"></label></div>
          ${biField("Name", `layers.${i}.name`, l.name)}</div>`).join("") +
        `<div class="btns"><button type="button" class="btn ghost" data-act="add" data-list="layers">＋ Add a layer</button></div>`;
    } else if (edTab === "status") {
      body = `<div class="form">${levelSelect("status.level", cfg.status.level)}${biField("Message", "status.message", cfg.status.message)}
        <p class="hint">Watch, Warning and Severe colour the bar yellow, orange and red.</p></div>`;
    } else if (edTab === "lists") {
      const list = (key, title, render, blank) => `<h3>${title}</h3>` + cfg[key].map((x, i) => `<div class="grp"><div class="grp-h"><b>#${i + 1}</b><button type="button" class="x" data-act="del" data-list="${key}" data-i="${i}" aria-label="Remove">✕</button></div>${render(x, i)}</div>`).join("") +
        `<div class="btns"><button type="button" class="btn ghost small" data-act="add" data-list="${key}">＋ Add</button></div>`;
      body = list("hotlines", "Emergency numbers", (h, i) => biField("Name", `hotlines.${i}.name`, h.name) + field("Phone", `hotlines.${i}.phone`, h.phone, "tel")) +
        list("news", "News (also the ticker)", (n, i) => biField("Headline", `news.${i}.title`, n.title) + `<div class="row2">${field("Time", `news.${i}.time`, n.time, "datetime-local")}${field("Link", `news.${i}.link`, n.link, "url")}</div>`) +
        list("faq", "Questions and answers", (f, i) => biField("Question", `faq.${i}.q`, f.q) + biField("Answer", `faq.${i}.a`, f.a, { area: true })) +
        list("links", "Links", (k, i) => biField("Label", `links.${i}.label`, k.label) + field("Address", `links.${i}.url`, k.url, "url"));
    } else if (edTab === "look") {
      body = `<div class="form">${biField("Name", "name", cfg.name)}${biField("Tagline", "tagline", cfg.tagline)}
        ${field("Logo (emoji, or a link to an image)", "logo", cfg.logo)}
        <label>Languages <select data-path="languages"><option value="en"${cfg.languages.join() === "en" ? " selected" : ""}>English only</option><option value="th"${cfg.languages.join() === "th" ? " selected" : ""}>ไทย only</option><option value="en,th"${cfg.languages.join() === "en,th" ? " selected" : ""}>English + ไทย</option><option value="th,en"${cfg.languages.join() === "th,en" ? " selected" : ""}>ไทย + English</option></select></label>
        <div class="row4"><label>Background <input type="color" data-path="colors.background" value="${esc(cfg.colors.background)}"></label><label>Panels <input type="color" data-path="colors.panel" value="${esc(cfg.colors.panel)}"></label><label>Accent <input type="color" data-path="colors.accent" value="${esc(cfg.colors.accent)}"></label><label>Buttons <input type="color" data-path="colors.action" value="${esc(cfg.colors.action)}"></label></div>
        ${field("Font (Google Fonts name)", "font", cfg.font)}
        <label>Map style <select data-path="basemap">${["dark", "light", "streets"].map((b) => `<option${cfg.basemap === b ? " selected" : ""}>${b}</option>`).join("")}</select></label>
        <button type="button" class="btn ghost" data-act="set-center">📍 Use the current map view as the start view</button>
        <h3>Live data from a Google Sheet (optional)</h3>
        <p class="hint">In Google Sheets: File → Share → Publish to web → choose CSV → copy the link. Columns: layer, title, lat, lng, level, note, time, source, link.</p>
        ${field("Published CSV link", "sheetCsvUrl", cfg.sheetCsvUrl, "url")}${field("Reload every (minutes)", "refreshMinutes", cfg.refreshMinutes, "number", 'min="1"')}
        <button type="button" class="btn ghost" data-act="reload-sheet">↻ Load the sheet now</button></div>`;
    } else if (edTab === "ai") {
      body = `<p class="hint">Let ChatGPT, Claude, Gemini or any AI chat make the changes for you.</p>
        <label>1. Say what you want <textarea id="ai-ask" rows="3" placeholder="e.g. Make this a dashboard for Chiang Mai air quality: layers for PM2.5, fires and clinics, Thai and English, local emergency numbers">${esc(aiAsk)}</textarea></label>
        <button type="button" class="btn" data-act="ai-copy">📋 2. Copy the request for your AI</button>
        <p class="hint">3. Paste it into your AI chat. It answers with your updated dashboard in a code block.</p>
        <label>4. Paste the AI's whole answer here <textarea id="ai-answer" rows="5" placeholder="Paste the AI's reply (the code block is enough)"></textarea></label>
        <button type="button" class="btn" data-act="ai-apply">✓ 5. Apply it to my dashboard</button>
        <p class="hint">Not happy? <b>Save / load → Undo all browser edits</b> goes back to your file. Using an AI that can open this folder (Claude Code, Codex, Cursor, Copilot)? Just ask it: the folder's <b>AGENTS.md</b> tells it how this template works.</p>`;
    } else if (edTab === "file") {
      body = `<p class="hint">Edits are saved in this browser only. To keep them for good or share the dashboard, download <b>my-dashboard.js</b> and put it in this folder in place of the old one.</p>
        <div class="btns"><button type="button" class="btn" data-act="dl-js">⬇ Download my-dashboard.js</button>
        <button type="button" class="btn ghost" data-act="dl-cfg">⬇ Everything as JSON</button>
        <label class="btn ghost">⬆ Load JSON or CSV<input type="file" id="up" accept=".json,.csv" hidden></label></div>
        <p class="hint">A CSV replaces your pins (columns: layer, title, lat, lng, level, note, time, source, link). A JSON from “Everything as JSON” replaces everything.</p>
        <div class="btns"><button type="button" class="btn ghost" data-act="blank">Start blank (remove all pins)</button>
        <button type="button" class="btn danger" data-act="reset">Undo all browser edits</button></div>`;
    }
    return `<h2 id="sheet-h">✎ Edit your dashboard</h2>${tabs}<div class="form">${body}</div>`;
  }
  function openEditor(tab) {
    if (tab) edTab = tab;
    edit = true;
    const y = sheet.scrollTop;
    openSheet(editorHtml(), $("#edit-btn"));
    sheet.scrollTop = y;
  }

  function setPath(path, value, l) {
    const keys = path.split(".");
    let o = cfg;
    for (const k of keys.slice(0, -1)) o = o[k];
    const last = keys[keys.length - 1];
    if (l) {
      const cur = o[last];
      const obj = cur && typeof cur === "object" ? cur : { [cfg.languages[0]]: cur ?? "" };
      obj[l] = value;
      o[last] = cfg.languages.length === 1 ? obj[cfg.languages[0]] ?? value : obj;
    } else o[last] = value;
  }
  sheet.addEventListener("input", (e) => {
    const el = e.target.closest("[data-path]"); if (!el || !edit) return;
    let v = el.value;
    const path = el.dataset.path;
    if (path === "languages") v = v.split(",");
    if (path === "refreshMinutes") v = Math.max(1, +v || 5);
    if (/^layers\.\d+\.id$/.test(path)) {
      const i = +path.split(".")[1], old = cfg.layers[i].id;
      v = v.trim().replace(/\s+/g, "-").toLowerCase();
      for (const it of cfg.items) if (it.layer === old) it.layer = v;
      if (hidden.delete(old)) hidden.add(v);
    }
    setPath(path, v, el.dataset.lang);
    save();
    if (path === "languages") { if (!cfg.languages.includes(lang)) lang = cfg.languages[0]; openEditor(); }
    if (path === "basemap") setBasemap();
    applyLook(); renderStatus(); renderTicker(); drawPins();
  });

  // ---- one pin
  function openItemForm(id, ll, keep) {
    const base = id ? cfg.items.find((x) => x.id === id) : null;
    const it = keep ? { ...keep, lat: ll.lat, lng: ll.lng } : base || { layer: cfg.layers[0]?.id || "", level: "normal", lat: ll?.lat, lng: ll?.lng, time: new Date().toISOString().slice(0, 16) };
    if (!it) return;
    edit = true;
    const draft = clone(it);
    const html = `<h2 id="sheet-h">${id ? "Edit pin" : "New pin"}</h2><form class="form" id="item-form">
      ${cfg.languages.map((l) => `<label>Title${cfg.languages.length > 1 ? ` (${l.toUpperCase()})` : ""}${l === cfg.languages[0] ? " *" : ""} <input name="title-${l}" value="${esc(typeof draft.title === "object" ? draft.title?.[l] ?? "" : l === cfg.languages[0] ? draft.title ?? "" : "")}"${l === cfg.languages[0] ? " required" : ""}></label>`).join("")}
      <div class="row2"><label>Layer <select name="layer">${cfg.layers.map((l) => `<option value="${esc(l.id)}"${l.id === draft.layer ? " selected" : ""}>${esc(l.icon || "")} ${esc(tx(l.name) || l.id)}</option>`).join("")}</select></label>
      <label>Level <select name="level">${LEVELS.map((l) => `<option value="${l}"${l === (draft.level || "normal") ? " selected" : ""}>${esc(WORDS.en.levels[l])}</option>`).join("")}</select></label></div>
      <div class="row2"><label>Latitude <input name="lat" inputmode="decimal" value="${esc(draft.lat ?? "")}" required></label><label>Longitude <input name="lng" inputmode="decimal" value="${esc(draft.lng ?? "")}" required></label></div>
      <button type="button" class="btn ghost small" data-act="repick">🎯 Pick on the map</button>
      <div class="row2"><label>Icon (optional) <input name="icon" maxlength="4" value="${esc(draft.icon || "")}" placeholder="${esc(layerOf(draft.layer)?.icon || "📍")}"></label><label>Time <input type="datetime-local" name="time" value="${esc((draft.time || "").slice(0, 16))}"></label></div>
      <label>Note <textarea name="note" rows="2">${esc(tx(draft.note))}</textarea></label>
      <div class="row2"><label>Source <input name="source" value="${esc(tx(draft.source))}"></label><label>Link <input type="url" name="link" value="${esc(draft.link || "")}"></label></div>
      <div class="btns">${id ? `<button type="button" class="btn danger" data-act="del-item" data-id="${esc(id)}">Delete</button>` : ""}<button type="button" class="btn ghost" data-act="back">Cancel</button><button type="submit" class="btn">Save pin</button></div>
    </form>`;
    openSheet(html, $("#edit-btn"));
    const form = $("#item-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = form.elements;
      const lat = parseFloat(f.lat.value), lng = parseFloat(f.lng.value);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return toast("Latitude and longitude must be numbers.");
      const target = id ? cfg.items.find((x) => x.id === id) : { id: uid() };
      const titles = Object.fromEntries(cfg.languages.map((l) => [l, f[`title-${l}`].value.trim()]).filter(([, v]) => v));
      target.title = cfg.languages.length > 1 ? titles : titles[cfg.languages[0]] || "";
      Object.assign(target, { layer: f.layer.value, level: f.level.value, lat, lng, icon: f.icon.value.trim(), time: f.time.value, note: f.note.value.trim(), source: f.source.value.trim(), link: f.link.value.trim() });
      if (!id) cfg.items.push(target);
      save(); drawPins(); toast("Saved."); showItem(target);
    });
    form.querySelector('[data-act="repick"]').addEventListener("click", () => {
      const f = form.elements;
      const keep = { ...draft, title: Object.fromEntries(cfg.languages.map((l) => [l, f[`title-${l}`].value])), layer: f.layer.value, level: f.level.value, icon: f.icon.value, time: f.time.value, note: f.note.value, source: f.source.value, link: f.link.value };
      if (cfg.languages.length === 1) keep.title = keep.title[cfg.languages[0]];
      if (Number.isFinite(+f.lat.value) && f.lat.value) map?.jumpTo({ center: [+f.lng.value, +f.lat.value] });
      resumeEditor = () => openItemForm(id, { lat: f.lat.value, lng: f.lng.value }, keep);
      startPick((p) => { resumeEditor = null; openItemForm(id, p, keep); });
    });
  }
  // ---- actions (buttons inside the sheet and search results)
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const act = b.dataset.act, id = b.dataset.id;
    const find = (x) => allItems().find((i) => i.id === x);
    if (act === "show") { $("#results").hidden = true; const it = find(id); if (it) showItem(it); }
    else if (act === "edit-item") openItemForm(id);
    else if (act === "add-pin") startPick((ll) => openItemForm(null, ll));
    else if (act === "back") openEditor("pins");
    else if (act === "del-item") { if (confirm("Delete this pin?")) { cfg.items = cfg.items.filter((x) => x.id !== id); save(); drawPins(); openEditor("pins"); } }
    else if (act === "add") {
      const key = b.dataset.list;
      const blank = { layers: { id: "layer-" + (cfg.layers.length + 1), name: "New layer", icon: "⭐", color: "#a78bfa" }, hotlines: { name: "", phone: "" }, news: { title: "", time: new Date().toISOString().slice(0, 16), link: "" }, faq: { q: "", a: "" }, links: { label: "", url: "" } }[key];
      cfg[key].push(blank); save(); refreshAll(); openEditor();
    } else if (act === "del") { cfg[b.dataset.list].splice(+b.dataset.i, 1); save(); refreshAll(); openEditor(); }
    else if (act === "set-center") { if (!map) return; const c = map.getCenter(); cfg.center = [+c.lat.toFixed(5), +c.lng.toFixed(5)]; cfg.zoom = +map.getZoom().toFixed(1); save(); toast("Start view saved."); }
    else if (act === "reload-sheet") { await loadSheet(true); }
    else if (act === "dl-js") { download("my-dashboard.js", `/*\n * YOUR LIVE DASHBOARD — made with the ✎ Edit button. Edit by hand or with the editor again.\n */\nwindow.MY_DASHBOARD = ${JSON.stringify(cfg, null, 2)};\n`, "text/javascript"); toast("Downloaded. Put it in this folder in place of the old my-dashboard.js."); }
    else if (act === "ai-copy") {
      aiAsk = $("#ai-ask").value.trim();
      if (!aiAsk) { $("#ai-ask").focus(); return toast("First write what you want changed."); }
      const prompt = aiPrompt(aiAsk);
      try { await navigator.clipboard.writeText(prompt); toast("Copied. Paste it into your AI chat."); }
      catch { download("request-for-ai.txt", prompt, "text/plain"); toast("Couldn't copy, so it was downloaded as a text file."); }
    } else if (act === "ai-apply") {
      try {
        const next = readAiAnswer($("#ai-answer").value);
        if (!Array.isArray(next.items) && !Array.isArray(next.layers)) throw new Error("the answer has no items or layers");
        cfg = next; normalise(cfg); if (!cfg.languages.includes(lang)) lang = cfg.languages[0];
        hidden = new Set(); save(); refreshAll(); setBasemap(); loadSheet(false);
        if (map) map.jumpTo({ center: [cfg.center[1], cfg.center[0]], zoom: cfg.zoom });
        openEditor("ai"); toast(`Applied: ${cfg.items.length} pins, ${cfg.layers.length} layers. Download my-dashboard.js to keep it.`);
      } catch (err) { toast("Couldn't use that answer: " + err.message + ". Ask the AI for the whole JSON in one code block."); }
    }
    else if (act === "dl-cfg") download("dashboard.json", JSON.stringify(cfg, null, 2), "application/json");
    else if (act === "dl-json") download("data.json", JSON.stringify(allItems(), null, 2), "application/json");
    else if (act === "dl-csv") download("data.csv", toCsv(allItems()), "text/csv");
    else if (act === "blank") { if (confirm("Remove all pins?")) { cfg.items = []; save(); drawPins(); openEditor(); } }
    else if (act === "reset") { if (confirm("Throw away the edits saved in this browser?")) { try { localStorage.removeItem(KEY); } catch {} cfg = clone(FILE); normalise(cfg); lang = cfg.languages[0]; refreshAll(); setBasemap(); openEditor(); toast("Back to my-dashboard.js."); } }
  });
  sheet.addEventListener("click", (e) => {
    const t = e.target.closest("[data-edtab]"); if (t) openEditor(t.dataset.edtab);
  });
  sheet.addEventListener("change", async (e) => {
    if (e.target.id !== "up") return;
    const f = e.target.files[0]; if (!f) return;
    const text = await f.text();
    try {
      if (/\.csv$/i.test(f.name)) { const rows = csvItems(text); if (!confirm(`Replace your ${cfg.items.length} pins with ${rows.length} from the file?`)) return; cfg.items = rows; }
      else { const d = JSON.parse(text); if (Array.isArray(d)) cfg.items = d; else cfg = d; }
      normalise(cfg); if (!cfg.languages.includes(lang)) lang = cfg.languages[0];
      save(); refreshAll(); setBasemap(); openEditor(); toast("Loaded.");
    } catch (err) { toast("Couldn't read that file: " + err.message); }
  });
  // ---- files
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const COLS = ["layer", "title", "lat", "lng", "level", "note", "time", "source", "link", "icon"];
  const cell = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  function toCsv(items) { return [COLS.join(","), ...items.map((i) => COLS.map((k) => cell(k === "title" || k === "note" || k === "source" ? tx(i[k]) : i[k])).join(","))].join("\n"); }
  function parseCsv(text) {
    const rows = []; let row = [], c = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"' && text[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { row.push(c); c = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(c); rows.push(row); row = []; c = ""; }
      else c += ch;
    }
    if (c || row.length) { row.push(c); rows.push(row); }
    const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    return rows.filter((r) => r.some((x) => x.trim())).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
  }
  function csvItems(text) {
    return parseCsv(text).map((o) => ({ ...o, id: o.id || uid(), lat: parseFloat(o.lat ?? o.latitude), lng: parseFloat(o.lng ?? o.lon ?? o.longitude), level: LEVELS.includes((o.level || "").toLowerCase()) ? o.level.toLowerCase() : "normal" }))
      .filter((o) => Number.isFinite(o.lat) && Number.isFinite(o.lng));
  }

  // ---- "Use your AI": a copy-paste round trip with any AI chat
  function aiPrompt(ask) {
    return `You are helping me edit a live map dashboard made from the "Live dashboard" template (Sanroo style).
Its content is the JSON below. Change it to do what I ask, then reply with the WHOLE updated JSON in ONE \`\`\`json code block. Valid JSON only: no comments, no trailing commas, no "..." placeholders.

WHAT I WANT:
${ask}

RULES:
- Keep the same structure and field names. Don't remove things I didn't ask about.
- Text can be a plain string, or one per language like {"en": "Road closed", "th": "ถนนปิด"}. "languages" lists the languages in use, e.g. ["en"] or ["en","th"] (first = default). When there are two, give every text both.
- "layers": the chips. Each {"id": "short-id", "name": text, "icon": "emoji", "color": "#hex"}.
- "items": the pins. Each needs "id" (unique), "layer" (a layer id), "title", "lat" and "lng" (numbers). Optional: "level" ("normal" | "watch" | "warning" | "severe"), "note", "time" ("YYYY-MM-DDTHH:MM"), "source", "link", "icon".
- "status": {"level": one of the four levels, "message": text} is the coloured bar at the top.
- "hotlines" [{name, phone}], "news" [{title, time, link}], "faq" [{q, a}], "links" [{label, url}].
- "colors": background, panel, accent, action as "#hex". "font": a Google Fonts name. "basemap": "dark", "light" or "streets". "center": [latitude, longitude], "zoom": a number.
- "sheetCsvUrl": a published Google Sheet CSV link, or "".
- Use real, accurate coordinates and real phone numbers. Don't invent facts. If you aren't sure of something, leave it out and tell me after the code block what to check.

CURRENT JSON:
\`\`\`json
${JSON.stringify(cfg, null, 2)}
\`\`\`
`;
  }
  /** The JSON inside an AI reply, a downloaded my-dashboard.js, or plain JSON. */
  function readAiAnswer(text) {
    if (!text.trim()) throw new Error("nothing was pasted");
    const block = text.match(/```(?:json|js|javascript)?\s*([\s\S]*?)```/i);
    let t = (block ? block[1] : text).trim();
    t = t.replace(/^[\s\S]*?window\.MY_DASHBOARD\s*=\s*/, "").replace(/;\s*$/, "");
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b < a) throw new Error("no JSON found");
    const data = JSON.parse(t.slice(a, b + 1));
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("that isn't the dashboard's settings");
    return data;
  }

  // ---- live sheet
  let sheetTimer = null;
  async function loadSheet(say) {
    clearTimeout(sheetTimer);
    if (!cfg.sheetCsvUrl) { sheetItems = []; drawPins(); if (say) toast("Add a published CSV link first."); return; }
    try {
      const r = await fetch(cfg.sheetCsvUrl, { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      sheetItems = csvItems(await r.text()).map((x, i) => ({ ...x, id: "s" + i, fromSheet: true }));
      drawPins();
      if (say) toast(`Loaded ${sheetItems.length} rows from the sheet.`);
    } catch (err) { if (say) toast("Couldn't load the sheet. Is it published to the web as CSV?"); }
    sheetTimer = setTimeout(loadSheet, Math.max(1, +cfg.refreshMinutes || 5) * 60000);
  }

  let toastT;
  function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3500); }

  function refreshAll() { applyLook(); renderTicker(); renderStatus(); drawPins(); clockTick(); }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#picking").hidden) endPick(false); else if (!$("#results").hidden) $("#results").hidden = true; else closeSheet();
  });
  refreshAll();
  setInterval(clockTick, 30000);
  startMap();
  loadSheet(false);
})();
