/*
 * Live dashboard: one page with the map, the numbers and the project list. Reads
 * window.MY_DASHBOARD (my-dashboard.js) and window.MY_SHAPES (my-shapes.js: building
 * outlines, sites and routes), and runs the on-page editor.
 * Browser edits are kept in localStorage until you download a new my-dashboard.js.
 * No build step and no server. With a Mapbox token the map is Mapbox GL; without one it is
 * MapLibre GL with a free background. Both load from a CDN.
 */
(function () {
  "use strict";
  const KEY = "live-dashboard-template:v1";
  const MAPLIBRE_CDN = "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist";
  const MAPBOX_CDN = "https://api.mapbox.com/mapbox-gl-js/v3.17.0";
  // Stages have a colour and a mark, so they can be told apart without colour.
  const STAGES = { planned: { color: "#a78bfa", mark: "◇" }, construction: { color: "#fb923c", mark: "▲" }, closed: { color: "#f87171", mark: "✕" }, open: { color: "#34d399", mark: "✓" } };
  const LEVELS = ["normal", "watch", "warning", "severe"];
  const LEVEL_RING = { normal: "#ffffff", watch: "#fde68a", warning: "#fb923c", severe: "#ef4444" };

  // Words the dashboard itself uses. Add a language by copying "en".
  const WORDS = {
    en: { help: "Help", news: "News", add: "Add", data: "Data", info: "Info", search: "Search projects", updated: "Updated", hotlines: "Useful numbers",
      helpPoints: "Help points near the map", noNews: "No news yet.", noFaq: "Nothing here yet.", links: "Links", allData: "All data", download: "Download",
      pins: (n) => `${n} pins`, source: "Source", open: "Open link", pickHint: "Move the map so the ring is on the spot", pickHere: "Here", cancel: "Cancel",
      levels: { normal: "Normal", watch: "Watch", warning: "Warning", severe: "Severe" }, noLoc: "Couldn't find your location.", fromSheet: "live sheet",
      call: "Call", close: "Close", go: "Show", nothing: "Nothing matches. Clear the search or turn a layer back on.",
      tour: "Tour", pause: "Pause", playYears: "Play the years", progress: "Progress", reported: "reported", stageFilter: "Show one stage only",
      stages: { planned: "Planned", construction: "Being built", closed: "Closed for works", open: "Open" },
      openOrDue: "Open or due", dueOpen: (y) => `Due by ${y}`, noFigure: "No progress figure published", approx: "height approximate",
      openOf: (n, y) => (y ? `of ${n} projects and plans due by ${y}` : `of ${n} projects and plans open now`), railNow: "of new rail being built", railOpen: (n, y) => `of ${n} km new rail due open by ${y}`,
      valueOf: (n) => `published value of ${n} projects`, days: (n) => (n === 1 ? "day" : "days"),
      slide: "Slide ahead to see what is due to open, by published targets.", dueThisYear: "Due this year:", nothingDue: "No new openings published for this year." },
    th: { help: "ช่วยเหลือ", news: "ข่าว", add: "เพิ่ม", data: "ข้อมูล", info: "ข้อมูลแอป", search: "ค้นหาโครงการ", updated: "อัปเดต", hotlines: "เบอร์โทรที่ควรรู้",
      helpPoints: "จุดช่วยเหลือบนแผนที่", noNews: "ยังไม่มีข่าว", noFaq: "ยังไม่มีข้อมูล", links: "ลิงก์", allData: "ข้อมูลทั้งหมด", download: "ดาวน์โหลด",
      pins: (n) => `${n} หมุด`, source: "แหล่งที่มา", open: "เปิดลิงก์", pickHint: "เลื่อนแผนที่ให้วงกลมอยู่ตรงจุด", pickHere: "ตรงนี้", cancel: "ยกเลิก",
      levels: { normal: "ปกติ", watch: "เฝ้าระวัง", warning: "เตือนภัย", severe: "อันตราย" }, noLoc: "หาตำแหน่งไม่ได้", fromSheet: "ชีตสด",
      call: "โทร", close: "ปิด", go: "ดู", nothing: "ไม่พบ ลองล้างคำค้นหาหรือเปิดชั้นข้อมูล",
      tour: "นำชม", pause: "หยุด", playYears: "เล่นตามปี", progress: "ความคืบหน้า", reported: "รายงานเมื่อ", stageFilter: "แสดงเฉพาะสถานะ",
      stages: { planned: "วางแผน", construction: "กำลังก่อสร้าง", closed: "ปิดเพื่อก่อสร้าง", open: "เปิดแล้ว" },
      openOrDue: "เปิดแล้วหรือตามกำหนด", dueOpen: (y) => `คาดว่าเปิดภายใน ${y}`, noFigure: "ไม่มีตัวเลขความคืบหน้าที่เผยแพร่", approx: "ความสูงโดยประมาณ",
      openOf: (n, y) => (y ? `จาก ${n} โครงการ คาดว่าเปิดภายใน ${y}` : `จาก ${n} โครงการ เปิดแล้ว`), railNow: "รถไฟฟ้าสายใหม่ที่กำลังสร้าง", railOpen: (n, y) => `จาก ${n} กม. คาดว่าเปิดภายใน ${y}`,
      valueOf: (n) => `มูลค่าที่เผยแพร่ของ ${n} โครงการ`, days: () => "วัน",
      slide: "เลื่อนเพื่อดูว่าอะไรจะเปิดตามเป้าหมายที่เผยแพร่", dueThisYear: "คาดว่าเปิดปีนี้:", nothingDue: "ไม่มีกำหนดเปิดใหม่ในปีนี้" },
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
    for (const k of ["layers", "items", "dates", "hotlines", "news", "faq", "links"]) if (!Array.isArray(c[k])) c[k] = [];
    c.center = Array.isArray(c.center) ? c.center : [13.7563, 100.5018];
    c.zoom = Number(c.zoom) || 11;
    c.pitch = Number(c.pitch) || 0; c.bearing = Number(c.bearing) || 0;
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
  /** A time of exactly 00:00 means "date only": show the date and year, no hour. */
  const fmtTime = (t) => { if (!t) return ""; const d = new Date(t); if (isNaN(d)) return String(t);
    if (/T00:00$/.test(t)) return d.toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
    return d.toLocaleString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };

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
    requestAnimationFrame(placeChips);
    $("#status-text").textContent = `${W().levels[s.level] || ""} · ${W().pins(visibleItems().length)}${sheetItems.length ? ` · ${W().fromSheet}` : ""}`;
  }
  // The chips (phones) and the panel (wide screens) sit just under the status bar, however tall it is.
  function placeChips() { document.documentElement.style.setProperty("--under-sit", `${Math.round($("#sitbar").getBoundingClientRect().bottom + 8)}px`); }
  addEventListener("resize", () => { placeChips(); });
  function renderTicker() {
    const items = cfg.news.filter((n) => tx(n.title));
    document.body.classList.toggle("has-ticker", items.length > 0);
    $("#ticker").hidden = !items.length;
    $("#tk-track").innerHTML = items.map((n) => `<span>${n.time ? `<b>${esc(fmtTime(n.time))}</b> · ` : ""}${esc(tx(n.title))}</span>`).join("");
    // Keep a steady reading speed however much news there is (about 70 pixels a second).
    $("#tk-track").style.animationDuration = `${Math.max(40, Math.round($("#tk-track").offsetWidth / 70))}s`;
  }
  $("#ticker").addEventListener("click", () => { const b = $("#ticker"); b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); });
  function renderChips() {
    $("#chipbar").innerHTML = cfg.layers.map((l) => {
      const n = allItems().filter((i) => i.layer === l.id).length;
      return `<button type="button" class="chip" data-layer="${esc(l.id)}" aria-pressed="${!hidden.has(l.id)}"><i style="background:${esc(l.color || "#34d399")}"></i>${esc(l.icon || "")} ${esc(tx(l.name) || l.id)} <b>${n}</b></button>`;
    }).join("");
  }
  function clockTick() {
    const d = new Date();
    $("#clock-time").textContent = d.toLocaleTimeString(lang === "th" ? "th-TH" : "en-GB", { hour: "2-digit", minute: "2-digit" });
    $("#clock-date").textContent = d.toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short" });
  }

  // ---- stages, progress and the year slider
  const THIS_YEAR = new Date().getFullYear();
  let year = THIS_YEAR;
  let query = "";
  let stageOff = new Set();
  let selected = null;
  /** The stage of an item in the year shown: from its target year on, it counts as open. */
  const stageOf = (it) => (!STAGES[it.stage] ? "" : year > THIS_YEAR && +it.year && year >= +it.year ? "open" : it.stage);
  const colorOf = (it) => STAGES[stageOf(it)]?.color || layerOf(it.layer)?.color || cfg.colors.accent;
  /** "Civil works 40.66%, Train systems 7.89%" → [{ label, pct }] */
  const progressOf = (it) => String(tx(it.progress)).split(/[,;]/).map((s) => s.match(/^\s*(.*?)[\s:]*([\d.]+)\s*%/)).filter(Boolean).map((m) => ({ label: m[1] || W().progress, pct: Math.min(100, +m[2]) }));
  /** "THB 120bn" → 120 (the first number, in billions). */
  const billions = (it) => { const m = String(tx(it.value)).match(/([\d.]+)\s*(?:[–-]\s*[\d.]+\s*)?bn/i); return m ? +m[1] : 0; };
  const inSearch = (it) => !query || [tx(it.title), tx(it.note), tx(it.source), tx(it.opens), tx(layerOf(it.layer)?.name)].join(" ").toLowerCase().includes(query);
  const visibleItems = () => allItems().filter((i) => !hidden.has(i.layer) && !stageOff.has(i.stage || "") && inSearch(i));
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wide = () => innerWidth >= 900;

  const num = (n) => (Math.round(n * 10) / 10).toLocaleString("en-GB");
  /** Count a number up or down to its new value. */
  function countTo(el, to) {
    const from = +el.dataset.n || 0;
    el.dataset.n = to;
    if (calm() || from === to) { el.textContent = num(to); return; }
    const t0 = performance.now();
    (function step(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / 700));
      if (+el.dataset.n !== to) return;
      el.textContent = k < 1 ? num(Math.round(from + (to - from) * (1 - (1 - k) ** 3))) : num(to);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  function renderMetrics() {
    const w = W(), all = allItems().filter((i) => STAGES[i.stage]);
    const box = $("#metrics");
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const next = cfg.dates.map((d) => ({ ...d, days: Math.round((new Date(d.date + "T00:00") - today) / 864e5) })).filter((d) => d.days >= 0).sort((a, b) => a.days - b.days)[0];
    const rail = all.filter((i) => +i.km && i.stage === "construction");
    const railDone = rail.filter((i) => stageOf(i) === "open").reduce((n, i) => n + +i.km, 0);
    const railAll = rail.reduce((n, i) => n + +i.km, 0);
    const priced = all.filter(billions);
    const by = Object.keys(STAGES).map((k) => [k, all.filter((i) => stageOf(i) === k).length]);
    if (!all.length) { box.hidden = true; return; }
    box.hidden = false;
    if (box.dataset.lang !== lang || !box.firstChild) {
      box.dataset.lang = lang;
      box.innerHTML = `<div class="tiles">
          <div class="tile"><b data-m="open">0</b><small></small></div>
          <div class="tile" data-tile="rail"><b><span data-m="rail">0</span> km</b><small></small><span class="mini"><i></i></span></div>
          <div class="tile" data-tile="value"><b>฿<span data-m="value">0</span>bn</b><small></small></div>
          <button type="button" class="tile next" data-tile="next"><b><span data-m="next">0</span> <em></em></b><small></small></button>
        </div>
        <div class="stagebar" role="group" aria-label="${esc(w.stageFilter)}"></div>`;
    }
    const nOpen = by.find(([k]) => k === "open")[1];
    countTo($('[data-m="open"]', box), nOpen);
    $(".tile small", box).textContent = w.openOf(all.length, year > THIS_YEAR ? year : 0);
    $('[data-tile="rail"]', box).hidden = !railAll;
    countTo($('[data-m="rail"]', box), year > THIS_YEAR ? railDone : railAll);
    $('[data-tile="rail"] small', box).textContent = year > THIS_YEAR ? w.railOpen(num(railAll), year) : w.railNow;
    $('[data-tile="rail"] .mini i', box).style.width = `${railAll ? (railDone / railAll) * 100 : 0}%`;
    $('[data-tile="value"]', box).hidden = !priced.length;
    countTo($('[data-m="value"]', box), priced.reduce((n, i) => n + billions(i), 0));
    $('[data-tile="value"] small', box).textContent = w.valueOf(priced.length);
    const nx = $('[data-tile="next"]', box);
    nx.hidden = !next;
    if (next) { countTo($('[data-m="next"]', box), next.days); $("em", nx).textContent = w.days(next.days); $("small", nx).textContent = tx(next.title); nx.dataset.id = next.item || ""; }
    $(".stagebar", box).innerHTML = by.filter(([k, n]) => n || all.some((i) => i.stage === k)).map(([k, n]) => `<button type="button" data-stage="${k}" aria-pressed="${!stageOff.has(k)}" style="--s:${STAGES[k].color};flex-grow:${Math.max(n, 0.6)}"><i aria-hidden="true">${STAGES[k].mark}</i><span><b>${n}</b> ${esc(k === "open" && year > THIS_YEAR ? w.openOrDue : w.stages[k])}</span></button>`).join("");
  }

  const stageBadge = (it) => { const k = stageOf(it); return k ? `<span class="stage" style="--s:${STAGES[k].color}"><i aria-hidden="true">${STAGES[k].mark}</i>${esc(k === "open" && it.stage !== "open" ? W().dueOpen(it.year) : W().stages[k])}</span>` : ""; };
  function cardHtml(it) {
    const l = layerOf(it.layer), w = W(), pr = progressOf(it), on = selected === it.id;
    const bars = pr.map((p) => `<div class="bar" role="img" aria-label="${esc(p.label)}: ${p.pct}%"><span>${esc(p.label)}</span><b>${p.pct}%</b><i><u style="width:${p.pct}%"></u></i></div>`).join("");
    return `<article class="card${on ? " on" : ""}" data-id="${esc(it.id)}" style="--s:${colorOf(it)}">
      <button type="button" class="card-h" aria-expanded="${on}"><span class="card-i" aria-hidden="true">${esc(it.icon || l?.icon || "📍")}</span>
        <span class="card-t"><b>${esc(tx(it.title))}</b>${tx(it.opens) ? `<small>${esc(tx(it.opens))}</small>` : ""}</span>${tx(it.value) ? `<span class="val">${esc(tx(it.value))}</span>` : ""}</button>
      ${stageBadge(it)}${it.level && it.level !== "normal" && !it.stage ? `<span class="lvl ${esc(it.level)}">${esc(w.levels[it.level] || it.level)}</span>` : ""}
      ${bars || (it.stage === "construction" ? `<p class="nofig">${esc(w.noFigure)}</p>` : "")}
      <div class="more">${tx(it.note) ? `<p>${esc(tx(it.note))}</p>` : ""}
        <p class="src">${it.source ? `${esc(w.source)}: ${it.link ? `<a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(tx(it.source))} ↗</a>` : esc(tx(it.source))}` : it.link ? `<a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(w.open)} ↗</a>` : ""}${it.time ? ` · ${esc(w.reported)} ${esc(fmtTime(it.time))}` : ""}</p></div>
    </article>`;
  }
  function renderCards() {
    const list = visibleItems(), box = $("#cards");
    const panel = $("#panel"), x = panel.scrollLeft, y = box.scrollTop;
    box.innerHTML = list.map(cardHtml).join("");
    panel.scrollLeft = x; box.scrollTop = y;
    setTimeout(() => box.classList.add("drawn"), 1000);   // the bars fill once, not on every redraw
    $("#none").hidden = !!list.length; $("#none").textContent = W().nothing;
  }
  $("#cards").addEventListener("click", (e) => {
    const h = e.target.closest(".card-h"); if (!h) return;
    const id = h.closest(".card").dataset.id;
    stopTour();
    if (selected === id) return select(null);
    select(id);
  });
  $("#cards").addEventListener("pointerover", (e) => hover(e.target.closest(".card")?.dataset.id || null));
  $("#cards").addEventListener("pointerleave", () => hover(null));
  $("#cards").addEventListener("focusin", (e) => hover(e.target.closest(".card")?.dataset.id || null));
  $("#metrics").addEventListener("click", (e) => {
    const s = e.target.closest("[data-stage]");
    if (s) {
      stopTour();
      const k = s.dataset.stage, others = Object.keys(STAGES).filter((x) => x !== k);
      // First press shows only this stage; pressing it again shows everything.
      const alone = !stageOff.has(k) && others.every((x) => stageOff.has(x));
      stageOff = alone ? new Set() : new Set([...others, ""]);
      drawPins(); $(`[data-stage="${k}"]`)?.focus();
      return;
    }
    const n = e.target.closest(".next"); if (n?.dataset.id) { stopTour(); select(n.dataset.id); }
  });
  // On phones the cards are a strip: swipe to one and the map goes there.
  let swipeT = 0, scrolling = 0;
  $("#panel").addEventListener("scroll", () => {
    if (wide() || Date.now() < scrolling) return;
    clearTimeout(swipeT);
    swipeT = setTimeout(() => {
      const mid = innerWidth / 2;
      const c = $$(".card").find((x) => { const r = x.getBoundingClientRect(); return r.left <= mid && r.right >= mid; });
      if (c && c.dataset.id !== selected) { stopTour(); select(c.dataset.id, { scroll: false }); }
    }, 160);
  }, { passive: true });

  /** Make one project the focus: its card opens, its shape lights up and the map flies there. */
  function select(id, { scroll = true, fly = true } = {}) {
    const it = id ? allItems().find((x) => x.id === id) : null;
    selected = it ? it.id : null;
    $$(".card").forEach((c) => { const on = c.dataset.id === selected; c.classList.toggle("on", on); $(".card-h", c).setAttribute("aria-expanded", String(on)); });
    markPins(); paintShapes();
    if (!it) return;
    const card = $$(".card").find((c) => c.dataset.id === it.id);
    if (card && scroll) { scrolling = Date.now() + 900; card.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "nearest", inline: "center" }); }
    if (fly) flyTo(it);
  }

  // ---- the map
  const SHAPES = window.MY_SHAPES || {};
  const fc = (x) => ({ type: "FeatureCollection", features: x?.features || [] });
  let ml = null, map = null, markers = [], meMarker = null, satellite = false, isMapbox = false, ready = false, hovered = null, rise = calm() ? 1 : 0;
  const addScript = (src) => new Promise((ok, fail) => { const t = document.createElement("script"); t.src = src; t.onload = ok; t.onerror = fail; document.head.appendChild(t); });
  const addCss = (href) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.prepend(l); };
  const tokenOk = () => /^pk\./.test((cfg.mapboxToken || "").trim());
  function styleNow() {
    const b = ["dark", "light", "streets"].includes(cfg.basemap) ? cfg.basemap : "dark";
    if (isMapbox) return `mapbox://styles/mapbox/${satellite ? "satellite-streets-v12" : { dark: "dark-v11", light: "light-v11", streets: "streets-v12" }[b]}`;
    if (satellite) return { version: 8, sources: { sat: { type: "raster", tileSize: 256, maxzoom: 18, tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], attribution: "© Esri, Maxar, Earthstar Geographics" } }, layers: [{ id: "sat", type: "raster", source: "sat" }] };
    return `https://tiles.openfreemap.org/styles/${{ dark: "dark", light: "positron", streets: "liberty" }[b]}`;
  }
  async function startMap() {
    isMapbox = tokenOk();
    try {
      if (isMapbox) { addCss(`${MAPBOX_CDN}/mapbox-gl.css`); await addScript(`${MAPBOX_CDN}/mapbox-gl.js`); ml = window.mapboxgl; ml.accessToken = cfg.mapboxToken.trim(); }
      else { addCss(`${MAPLIBRE_CDN}/maplibre-gl.css`); await addScript(`${MAPLIBRE_CDN}/maplibre-gl.js`); ml = window.maplibregl; }
      map = new ml.Map({ container: "map", style: styleNow(), center: [cfg.center[1], cfg.center[0]], zoom: cfg.zoom - (wide() ? 0 : 0.6), pitch: cfg.pitch, bearing: cfg.bearing, maxZoom: 18, maxPitch: 75, attributionControl: false, ...(isMapbox ? { projection: "mercator" } : {}) });
    } catch { toast("The map couldn't load. Check the internet connection."); return; }
    map.panBy(offset().map((n) => -n), { duration: 0 });   // the start point goes in the open part of the map
    map.addControl(new ml.AttributionControl({ compact: true, customAttribution: "Outlines © OpenStreetMap contributors" }), "bottom-right");
    // On phones the map credits start folded behind their ⓘ button.
    if (!wide()) map.once("load", () => $(".maplibregl-ctrl-attrib, .mapboxgl-ctrl-attrib")?.classList.remove("maplibregl-compact-show", "mapboxgl-compact-show"));
    let told = false;
    map.on("error", (e) => { if (isMapbox && !told && /401|403|token|unauthor/i.test(`${e.error?.status} ${e.error?.message}`)) { told = true; toast("Mapbox didn't accept the token. Check mapboxToken in my-dashboard.js."); } });
    map.on("style.load", setupLayers);
    map.on("zoom", zoomClass); zoomClass();
    for (const ev of ["mousedown", "touchstart", "wheel"]) map.getCanvasContainer().addEventListener(ev, () => stopTour(), { passive: true });
    map.on("mousemove", (e) => {
      const f = shapeAt(e.point), p = f?.properties;
      map.getCanvas().style.cursor = p ? "pointer" : "";
      hover(p?.id || null);
      if (!p) return tip(null);
      const it = allItems().find((i) => i.id === p.id);
      if (it) tip(it, e.originalEvent.clientX, e.originalEvent.clientY, p);
    });
    map.on("mouseout", () => { tip(null); hover(null); });
    map.on("click", (e) => { const id = shapeAt(e.point)?.properties.id; stopTour(); select(id || null); });
    drawPins();
  }
  const shapeAt = (pt) => {
    const ls = ["p-buildings", "p-areas", "p-lines-hit"].filter((l) => map.getLayer(l));
    const shown = new Set(visibleItems().map((i) => i.id));
    return ls.length ? map.queryRenderedFeatures(pt, { layers: ls }).find((f) => shown.has(f.properties.id)) : null;
  };
  function zoomClass() { const z = map.getZoom(); document.body.classList.toggle("z-far", z < 12.8); document.body.classList.toggle("z-near", z >= 13.8); }
  function setBasemap() { if (map) { ready = false; map.setStyle(styleNow()); } }

  /** Adds the city's grey buildings and our own shapes. Runs each time a background style loads. */
  function setupLayers() {
    const layers = map.getStyle().layers;
    // Our shapes go above every ground layer (roads come after some labels in some styles) and below the place names.
    const lastGround = layers.reduce((n, l, i) => (l.type === "symbol" ? n : i), -1);
    const firstLabel = layers[lastGround + 1]?.id;
    const set = (id, prop, v) => { try { if (map.getLayer(id)) map.setPaintProperty(id, prop, v); } catch {} };
    if (!satellite && cfg.basemap === "dark") {   // tint the dark map to match the page's green
      for (const l of layers) { if (l.type === "background") set(l.id, "background-color", "#12241c"); if (l.id === "water" && l.type === "fill") set(l.id, "fill-color", "#0e4a5c"); }
      for (const id of ["land", "landcover", "landuse"]) set(id, id === "land" ? "background-color" : "fill-opacity", id === "land" ? "#12241c" : 0.3);
    }
    const city = isMapbox ? (map.getSource("composite") ? { source: "composite", "source-layer": "building", h: "height", b: "min_height", filter: ["==", ["get", "extrude"], "true"] } : null)
      : map.getSource("openmaptiles") ? { source: "openmaptiles", "source-layer": "building", h: "render_height", b: "render_min_height" } : null;
    const dark = satellite || cfg.basemap === "dark";
    if (city) map.addLayer({ id: "city-3d", type: "fill-extrusion", source: city.source, "source-layer": city["source-layer"], minzoom: 13, ...(city.filter ? { filter: city.filter } : {}),
      paint: { "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", city.h], 5], 0, dark ? "#4d6158" : "#dfe5e1", 60, dark ? "#6f877c" : "#cdd6d1", 250, dark ? "#a3b8ae" : "#b4c0ba"],
        "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 13, 0, 13.8, ["coalesce", ["get", city.h], 5]], "fill-extrusion-base": ["interpolate", ["linear"], ["zoom"], 13, 0, 13.8, ["coalesce", ["get", city.b], 0]], "fill-extrusion-opacity": satellite ? 0.55 : 0.85 } }, firstLabel);
    for (const k of ["buildings", "areas", "lines"]) map.addSource(`p-${k}`, { type: "geojson", data: fc(null) });
    const C = ["get", "color"], O = ["get", "o"];
    map.addLayer({ id: "p-areas", type: "fill", source: "p-areas", paint: { "fill-color": C, "fill-opacity": ["*", 0.28, O] } }, map.getLayer("city-3d") ? "city-3d" : firstLabel);
    map.addLayer({ id: "p-areas-line", type: "line", source: "p-areas", paint: { "line-color": C, "line-width": ["case", ["get", "on"], 3.5, 2], "line-dasharray": [2, 1.5], "line-opacity": O } }, firstLabel);
    map.addLayer({ id: "p-lines-glow", type: "line", source: "p-lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C, "line-width": ["case", ["get", "on"], 16, 9], "line-blur": 8, "line-opacity": ["*", 0.45, O] } }, firstLabel);
    map.addLayer({ id: "p-lines", type: "line", source: "p-lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C, "line-width": ["case", ["get", "on"], 5, 3], "line-opacity": O } }, firstLabel);
    map.addLayer({ id: "p-lines-hit", type: "line", source: "p-lines", paint: { "line-color": "#000", "line-width": 18, "line-opacity": 0.01 } }, firstLabel);
    map.addLayer({ id: "p-buildings", type: "fill-extrusion", source: "p-buildings", paint: { "fill-extrusion-color": C, "fill-extrusion-height": height(rise), "fill-extrusion-opacity": 0.94 } }, firstLabel);
    ready = true;
    paintShapes();
    if (rise < 1) setTimeout(growBuildings, 500);
  }
  const height = (k) => ["*", ["get", "h"], k];
  /** The project towers rise from the ground. */
  function growBuildings() {
    const t0 = performance.now();
    (function step(t) {
      rise = Math.min(1, Math.max(0.01, (t - t0) / 1600)); const k = 1 - (1 - rise) ** 3;
      if (ready && map.getLayer("p-buildings")) map.setPaintProperty("p-buildings", "fill-extrusion-height", height(k));
      if (rise < 1) requestAnimationFrame(step);
    })(t0);
  }
  const lighter = (hex) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.55 + 255 * 0.45).toString(16).padStart(2, "0")).join("");
  /** Colours every shape by its project's stage, and lights up the one in focus. */
  function paintShapes() {
    if (!map || !ready) return;
    const shown = new Map(visibleItems().map((i) => [i.id, i]));
    const focus = selected || hovered;
    for (const k of ["buildings", "areas", "lines"]) {
      const features = fc(SHAPES[k]).features.filter((f) => shown.has(f.properties.id)).map((f) => {
        const it = shown.get(f.properties.id), on = it.id === selected || it.id === hovered, c = colorOf(it);
        return { ...f, properties: { ...f.properties, on, color: on && k === "buildings" ? lighter(c) : c, o: !focus || on || k !== "lines" ? 1 : 0.35 } };
      });
      map.getSource(`p-${k}`)?.setData({ type: "FeatureCollection", features });
    }
  }
  function hover(id) {
    if (id === hovered) return;
    hovered = id;
    $$(".card").forEach((c) => c.classList.toggle("hov", c.dataset.id === id));
    markPins(); paintShapes();
  }
  function tip(it, x, y, p) {
    const t = $("#tip");
    if (!it) { t.hidden = true; return; }
    const named = p?.name && p.name !== tx(it.title), pr = progressOf(it)[0];
    t.innerHTML = `<b>${esc(named ? p.name : tx(it.title))}</b>${p?.h ? `<span>${esc(p.approx ? W().approx : `${p.h} m`)}</span>` : ""}${stageBadge(it)}${pr ? `<span>${esc(pr.label)} ${pr.pct}%</span>` : ""}`;
    t.hidden = false;
    t.style.left = `${Math.min(innerWidth - t.offsetWidth - 8, x + 14)}px`; t.style.top = `${Math.max(8, y - t.offsetHeight - 12)}px`;
  }
  function markPins() {
    for (const { el, id } of markers) { el.classList.toggle("on", id === selected || id === hovered); el.style.zIndex = id === selected || id === hovered ? 3 : ""; }
  }
  function drawPins() {
    renderChips(); renderStatus(); renderMetrics(); renderCards(); paintShapes();
    if (!map) return;
    for (const m of markers) m.marker.remove();
    markers = visibleItems().filter((i) => Number.isFinite(+i.lat) && Number.isFinite(+i.lng)).map((it) => {
      const l = layerOf(it.layer), k = stageOf(it);
      const b = document.createElement("button");
      b.type = "button"; b.className = "pin";
      b.style.setProperty("--c", l?.color || cfg.colors.accent);
      b.style.setProperty("--ring", STAGES[k]?.color || LEVEL_RING[it.level] || "#fff");
      b.innerHTML = `<span class="pin-i" aria-hidden="true">${esc(it.icon || l?.icon || "📍")}</span>${k ? `<i aria-hidden="true">${STAGES[k].mark}</i>` : ""}<span class="pin-l" aria-hidden="true">${esc(tx(it.title).split(":")[0])}</span>`;
      b.setAttribute("aria-label", `${tx(it.title)}${k ? `, ${W().stages[k]}` : ""}`);
      b.addEventListener("click", (e) => { e.stopPropagation(); stopTour(); select(it.id); });
      b.addEventListener("pointerenter", () => hover(it.id)); b.addEventListener("pointerleave", () => hover(null));
      return { id: it.id, el: b, marker: new ml.Marker({ element: b }).setLngLat([+it.lng, +it.lat]).addTo(map) };
    });
    markPins();
  }
  /** Space taken by the panel and bars, so things land in the part of the map you can see. */
  const room = () => (wide() ? { left: 400, right: 80, top: 130, bottom: 150 } : { left: 24, right: 64, top: Math.round($("#years").getBoundingClientRect().bottom) + 12, bottom: 300 });
  const offset = () => { const r = room(); return [(r.left - r.right) / 2, (r.top - r.bottom) / 2]; };
  const tilt = () => $("#btn-3d").getAttribute("aria-pressed") === "true";
  function flyTo(it, slow) {
    if (!map) return;
    const line = fc(SHAPES.lines).features.find((f) => f.properties.id === it.id);
    const duration = calm() ? 0 : slow ? 3200 : 1600;
    if (line) {
      const b = new ml.LngLatBounds(); for (const s of line.geometry.coordinates) for (const p of s) b.extend(p);
      return map.fitBounds(b, { padding: room(), pitch: tilt() ? 25 : 0, bearing: 0, maxZoom: 13, duration });
    }
    const built = fc(SHAPES.buildings).features.some((f) => f.properties.id === it.id), site = fc(SHAPES.areas).features.some((f) => f.properties.id === it.id);
    map.flyTo({ center: [+it.lng, +it.lat], zoom: it.id === "bangkok-port" ? 13.9 : built || site ? 15.4 : 14, pitch: tilt() ? (built || site ? 62 : 45) : 0, bearing: tilt() ? cfg.bearing : 0, offset: offset(), duration });
  }
  function wholeCity() {
    if (!map) return;
    const b = new ml.LngLatBounds(); for (const i of visibleItems()) b.extend([+i.lng, +i.lat]);
    for (const f of fc(SHAPES.lines).features) for (const s of f.geometry.coordinates) for (const p of s) b.extend(p);
    if (!b.isEmpty()) map.fitBounds(b, { padding: room(), pitch: 0, bearing: 0, duration: calm() ? 0 : 1600 });
  }
  const showItem = (it) => { closeSheet(); if (!visibleItems().some((x) => x.id === it.id)) { hidden = new Set(); stageOff = new Set(); query = ""; $("#q").value = ""; drawPins(); } select(it.id); };

  // ---- the year slider: what should be open by then
  const lastYear = () => Math.max(THIS_YEAR + 1, ...allItems().map((i) => +i.year || 0));
  function setYear(y) {
    year = y;
    $("#yr").value = y;
    renderYear();
    drawPins();
  }
  function renderYear() {
    const w = W(), max = lastYear(), r = $("#yr");
    r.min = THIS_YEAR; r.max = max; r.value = year;
    const dated = allItems().filter((i) => STAGES[i.stage] && +i.year);
    $("#years").hidden = !dated.length;
    const now = dated.filter((i) => +i.year === year && i.stage !== "open");
    $("#yr-text").innerHTML = year <= THIS_YEAR ? `<b>${year}</b> ${esc(w.slide)}` : `<b>${year}</b> ${now.length ? `${esc(w.dueThisYear)} ${esc(now.map((i) => tx(i.title)).join(" · "))}` : esc(w.nothingDue)}`;
    r.setAttribute("aria-valuetext", $("#yr-text").textContent);
    $("#yr-ticks").innerHTML = Array.from({ length: max - THIS_YEAR + 1 }, (_, i) => THIS_YEAR + i).map((y) => `<span class="${y === year ? "on" : ""}${dated.some((i) => +i.year === y && i.stage !== "open") ? " has" : ""}">${wide() ? y : `’${String(y).slice(2)}`}</span>`).join("");
    r.style.setProperty("--p", `${((year - THIS_YEAR) / (max - THIS_YEAR)) * 100}%`);
  }
  let playT = 0;
  function stopYears() { clearInterval(playT); playT = 0; $("#yr-play").textContent = "▶"; $("#yr-play").setAttribute("aria-label", W().playYears); }
  $("#yr").addEventListener("input", (e) => { stopTour(); stopYears(); setYear(+e.target.value); });
  $("#yr-play").addEventListener("click", () => {
    if (playT) return stopYears();
    stopTour(); select(null); wholeCity();
    setYear(THIS_YEAR);
    $("#yr-play").textContent = "⏸"; $("#yr-play").setAttribute("aria-label", W().pause);
    playT = setInterval(() => { if (year >= lastYear()) return stopYears(); setYear(year + 1); }, 1900);
  });

  // ---- the tour: flies from project to project by itself
  let tourT = 0, tourI = -1;
  function stopTour() {
    if (!tourT) return;
    clearTimeout(tourT); tourT = 0; map?.stop();
    $('[data-tab="tour"]').setAttribute("aria-pressed", "false"); $("#tour-icon").textContent = "▶";
  }
  function startTour() {
    const stops = visibleItems().filter((i) => STAGES[i.stage]);
    if (!map || !stops.length) return;
    closeSheet(); stopYears(); if (year !== THIS_YEAR) setYear(THIS_YEAR);
    $('[data-tab="tour"]').setAttribute("aria-pressed", "true"); $("#tour-icon").textContent = "⏸";
    const go = () => {
      tourI = (tourI + 1) % stops.length;
      const it = stops[tourI];
      select(it.id, { fly: false }); flyTo(it, true);
      tourT = setTimeout(() => {   // a slow turn around the buildings, then on to the next stop
        if (!calm() && tilt() && fc(SHAPES.buildings).features.some((f) => f.properties.id === it.id)) map.easeTo({ center: [+it.lng, +it.lat], offset: offset(), bearing: map.getBearing() + 40, duration: 4500, easing: (t) => t });
        tourT = setTimeout(go, 4600);
      }, 3300);
    };
    go();
  }

  // ---- the sheet (menu tabs and the editor use it)
  const sheet = $("#sheet");
  let opener = null;
  function openSheet(html, from) {
    stopTour();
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
        <div class="table-wrap"><table><thead><tr><th></th><th>Project</th><th>Stage</th><th>Progress</th><th>Opens</th><th>Value</th><th>Reported</th><th>Lat, Lng</th><th>Source</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${esc(r.icon || layerOf(r.layer)?.icon || "")}</td><td><button type="button" class="go" data-act="show" data-id="${esc(r.id)}">${esc(tx(r.title))}</button></td><td>${stageBadge(r)}</td><td>${esc(tx(r.progress))}</td><td>${esc(tx(r.opens))}</td><td>${esc(tx(r.value))}</td><td>${esc(fmtTime(r.time))}</td><td>${(+r.lat).toFixed(4)}, ${(+r.lng).toFixed(4)}</td><td>${esc(tx(r.source))}</td></tr>`).join("")}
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
    if (t === "tour") { if (tourT) stopTour(); else startTour(); return; }
    if (!sheet.hidden && b.classList.contains("on")) return closeSheet();
    $$(".tab").forEach((x) => x.classList.toggle("on", x === b));
    edit = false;
    openSheet(TABS[t](), b);
  });

  // ---- search: filters the cards and the map while you type
  $("#q").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); stopTour(); drawPins(); });
  $("#search").addEventListener("submit", (e) => { e.preventDefault(); const it = visibleItems()[0]; if (it) select(it.id); });

  // ---- chips, language, map buttons
  $("#chipbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-layer]"); if (!b) return;
    const id = b.dataset.layer;
    hidden.has(id) ? hidden.delete(id) : hidden.add(id);
    stopTour(); drawPins(); $(`[data-layer="${CSS.escape(id)}"]`)?.focus();
  });
  $("#btn-3d").addEventListener("click", (e) => {
    const on = !tilt(); e.currentTarget.setAttribute("aria-pressed", String(on)); stopTour();
    map?.easeTo({ pitch: on ? 60 : 0, bearing: on ? cfg.bearing : 0, duration: calm() ? 0 : 900 });
  });
  $("#btn-sat").addEventListener("click", (e) => { satellite = !satellite; e.currentTarget.setAttribute("aria-pressed", String(satellite)); setBasemap(); });
  $("#btn-city").addEventListener("click", () => { stopTour(); select(null); wholeCity(); });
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
    stopTour(); map.jumpTo({ pitch: 0, bearing: 0 });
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
      body = list("dates", "Dates to count down to", (d, i) => biField("What happens", `dates.${i}.title`, d.title) + `<div class="row2">${field("Date", `dates.${i}.date`, d.date, "date")}<label>Pin <select data-path="dates.${i}.item"><option value="">None</option>${cfg.items.map((it) => `<option value="${esc(it.id)}"${it.id === d.item ? " selected" : ""}>${esc(tx(it.title))}</option>`).join("")}</select></label></div>`) +
        list("hotlines", "Useful numbers", (h, i) => biField("Name", `hotlines.${i}.name`, h.name) + field("Phone", `hotlines.${i}.phone`, h.phone, "tel")) +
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
        ${field("Mapbox public token (starts with pk.)", "mapboxToken", cfg.mapboxToken, "text", 'autocomplete="off" spellcheck="false"')}
        <p class="hint">Use a public token limited to your website's address. Never paste a secret one (sk.). Refresh the page after changing it.</p>
        <button type="button" class="btn ghost" data-act="set-center">📍 Use the current map view as the start view</button>
        <h3>Live data from a Google Sheet (optional)</h3>
        <p class="hint">In Google Sheets: File → Share → Publish to web → choose CSV → copy the link. Columns: layer, title, lat, lng, stage, progress, opens, year, value, km, level, note, time, source, link.</p>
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
        <p class="hint">A CSV replaces your pins (columns: layer, title, lat, lng, stage, progress, opens, year, value, km, level, note, time, source, link). A JSON from “Everything as JSON” replaces everything.</p>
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
  const extras = (f) => ({ stage: f.stage.value, progress: f.progress.value.trim(), opens: f.opens.value.trim(), year: parseInt(f.year.value, 10) || "", value: f.value.value.trim(), km: parseFloat(f.km.value) || "" });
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
      <div class="row2"><label>Stage <select name="stage"><option value="">None (not a project)</option>${Object.keys(STAGES).map((k) => `<option value="${k}"${k === draft.stage ? " selected" : ""}>${esc(WORDS.en.stages[k])}</option>`).join("")}</select></label><label>Due open, year <input name="year" inputmode="numeric" value="${esc(draft.year ?? "")}" placeholder="2030"></label></div>
      <label>Progress (published figures only) <input name="progress" value="${esc(tx(draft.progress))}" placeholder="Civil works 40%, Train systems 8%"></label>
      <label>Opening date, in words <input name="opens" value="${esc(tx(draft.opens))}" placeholder="Targeted for July 2030"></label>
      <div class="row2"><label>Value <input name="value" value="${esc(tx(draft.value))}" placeholder="THB 83bn"></label><label>New rail, km <input name="km" inputmode="decimal" value="${esc(draft.km ?? "")}"></label></div>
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
      Object.assign(target, { layer: f.layer.value, level: f.level.value, lat, lng, icon: f.icon.value.trim(), time: f.time.value, note: f.note.value.trim(), source: f.source.value.trim(), link: f.link.value.trim(), ...extras(f) });
      if (!id) cfg.items.push(target);
      save(); drawPins(); toast("Saved."); showItem(target);
    });
    form.querySelector('[data-act="repick"]').addEventListener("click", () => {
      const f = form.elements;
      const keep = { ...draft, title: Object.fromEntries(cfg.languages.map((l) => [l, f[`title-${l}`].value])), layer: f.layer.value, level: f.level.value, icon: f.icon.value, time: f.time.value, note: f.note.value, source: f.source.value, link: f.link.value, ...extras(f) };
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
    if (act === "show") { const it = find(id); if (it) showItem(it); }
    else if (act === "edit-item") openItemForm(id);
    else if (act === "add-pin") startPick((ll) => openItemForm(null, ll));
    else if (act === "back") openEditor("pins");
    else if (act === "del-item") { if (confirm("Delete this pin?")) { cfg.items = cfg.items.filter((x) => x.id !== id); save(); drawPins(); openEditor("pins"); } }
    else if (act === "add") {
      const key = b.dataset.list;
      const blank = { layers: { id: "layer-" + (cfg.layers.length + 1), name: "New layer", icon: "⭐", color: "#a78bfa" }, dates: { date: new Date().toISOString().slice(0, 10), title: "", item: "" }, hotlines: { name: "", phone: "" }, news: { title: "", time: new Date().toISOString().slice(0, 16), link: "" }, faq: { q: "", a: "" }, links: { label: "", url: "" } }[key];
      cfg[key].push(blank); save(); refreshAll(); openEditor();
    } else if (act === "del") { cfg[b.dataset.list].splice(+b.dataset.i, 1); save(); refreshAll(); openEditor(); }
    else if (act === "set-center") { if (!map) return; const o = offset(), el = map.getContainer(), c = map.unproject([el.clientWidth / 2 + o[0], el.clientHeight / 2 + o[1]]); cfg.center = [+c.lat.toFixed(5), +c.lng.toFixed(5)]; cfg.zoom = +map.getZoom().toFixed(1); cfg.pitch = Math.round(map.getPitch()); cfg.bearing = Math.round(map.getBearing()); save(); toast("Start view saved."); }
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
        if (!next.mapboxToken) next.mapboxToken = cfg.mapboxToken;
        cfg = next; normalise(cfg); if (!cfg.languages.includes(lang)) lang = cfg.languages[0];
        hidden = new Set(); stageOff = new Set(); save(); refreshAll(); setBasemap(); loadSheet(false);
        if (map) map.jumpTo({ center: [cfg.center[1], cfg.center[0]], zoom: cfg.zoom, pitch: cfg.pitch, bearing: cfg.bearing });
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
  const COLS = ["id", "layer", "title", "lat", "lng", "stage", "progress", "opens", "year", "value", "km", "level", "note", "time", "source", "link", "icon"];
  const cell = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  function toCsv(items) { return [COLS.join(","), ...items.map((i) => COLS.map((k) => cell(["title", "note", "source", "progress", "opens", "value"].includes(k) ? tx(i[k]) : i[k])).join(","))].join("\n"); }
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
- "items": the pins. Each needs "id" (unique), "layer" (a layer id), "title", "lat" and "lng" (numbers). Optional: "level" ("normal" | "watch" | "warning" | "severe"), "note", "time" ("YYYY-MM-DDTHH:MM"; use T00:00 when only the date is known), "source", "link", "icon".
- Projects also have: "stage" ("planned" | "construction" | "closed" | "open"), "progress" (published figures only, like "Civil works 40%, Train systems 8%"), "opens" (the date in words), "year" (the target opening year, a number), "value" (like "THB 83bn"), "km" (length of new rail, a number). Never estimate these. Keep each "id": the building outlines are matched by it.
- "dates": [{"date": "YYYY-MM-DD", "title": text, "item": a pin's id}], shown as a countdown.
- "status": {"level": one of the four levels, "message": text} is the coloured bar at the top.
- "hotlines" [{name, phone}], "news" [{title, time, link}], "faq" [{q, a}], "links" [{label, url}].
- "colors": background, panel, accent, action as "#hex". "font": a Google Fonts name. "basemap": "dark", "light" or "streets". "center": [latitude, longitude], "zoom", "pitch" and "bearing": numbers. Leave "mapboxToken" as it is.
- "sheetCsvUrl": a published Google Sheet CSV link, or "".
- Use real, accurate coordinates and real phone numbers. Don't invent facts. If you aren't sure of something, leave it out and tell me after the code block what to check.

CURRENT JSON:
\`\`\`json
${JSON.stringify({ ...cfg, mapboxToken: "" }, null, 2)}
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

  function refreshAll() { applyLook(); renderTicker(); drawPins(); renderYear(); clockTick(); }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#picking").hidden) endPick(false); else if (tourT) stopTour(); else if (!sheet.hidden) closeSheet(); else if (selected) select(null);
  });
  refreshAll();
  setInterval(clockTick, 30000);
  addEventListener("resize", renderYear);
  startMap();
  loadSheet(false);
})();
