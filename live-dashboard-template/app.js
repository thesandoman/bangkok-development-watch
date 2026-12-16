/*
 * Bangkok Development Watch, atlas edition: a ledger of projects beside a 3D map "plate", with a
 * year ruler that runs from the past to the published opening dates.
 * Reads window.MY_DASHBOARD (my-dashboard.js) and window.MY_SHAPES (my-shapes.js). Loads, when they
 * are needed, window.MY_BUILDINGS (my-buildings.js: OpenStreetMap buildings by status) and
 * window.MY_ZONING (my-zoning.js: the 2013 city plan). Runs the on-page editor.
 * Browser edits are kept in localStorage until you download a new my-dashboard.js.
 * No build step and no server. With a Mapbox token the map is Mapbox GL; without one it is
 * MapLibre GL with a free background. Both load from a CDN.
 */
(function () {
  "use strict";
  const KEY = "live-dashboard-template:v1";
  const MAPLIBRE_CDN = "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist";
  const MAPBOX_CDN = "https://api.mapbox.com/mapbox-gl-js/v3.17.0";
  const MIN_YEAR = 1990;
  // Status colours (after goingup.city's scheme). "dash" ones are drawn as outlines, so they read without colour.
  const STAGES = {
    construction: { color: "#e4572e" }, closed: { color: "#c9a227" }, planned: { color: "#5b5bd6" },
    open: { color: "#11866f" }, stalled: { color: "#6f767c", dash: true }, demolished: { color: "#a39e98", dash: true },
  };
  const ORDER = ["construction", "closed", "planned", "open", "stalled", "demolished", ""];
  const LEVELS = ["normal", "watch", "warning", "severe"];
  const OSM_COLORS = { construction: "#e4572e", public: "#7f9fd0" };
  // The 2013 plan's land-use classes and their official map colours.
  const ZONES = [
    [["ย.1", "ย.2", "ย.3", "ย.4"], "#f3dc6b", "Low-density residential", "ที่อยู่อาศัยหนาแน่นน้อย (สีเหลือง)"],
    [["ย.5", "ย.6", "ย.7"], "#f0a35e", "Medium-density residential", "ที่อยู่อาศัยหนาแน่นปานกลาง (สีส้ม)"],
    [["ย.8", "ย.9", "ย.10"], "#a8693f", "High-density residential", "ที่อยู่อาศัยหนาแน่นมาก (สีน้ำตาล)"],
    [["พ.1", "พ.2", "พ.3", "พ.4", "พ.5"], "#dc4b4b", "Commercial", "พาณิชยกรรม (สีแดง)"],
    [["อ.1", "อ.2"], "#8e5cb5", "Industrial", "อุตสาหกรรม (สีม่วง)"],
    [["อ.3"], "#c79fd8", "Warehouse", "คลังสินค้า (สีเม็ดมะปราง)"],
    [["ก.1", "ก.2", "ก.3"], "#cfe6c2", "Rural and agricultural conservation", "อนุรักษ์ชนบทและเกษตรกรรม (สีขาวมีกรอบและเส้นทแยงสีเขียว)"],
    [["ก.4", "ก.5"], "#79b86a", "Rural and agricultural", "ชนบทและเกษตรกรรม (สีเขียว)"],
    [["ศ.1", "ศ.2"], "#d4b48a", "Thai culture conservation", "อนุรักษ์เพื่อส่งเสริมเอกลักษณ์ศิลปวัฒนธรรมไทย (สีน้ำตาลอ่อน)"],
    [["ส."], "#4f7fd1", "Government and public institutions", "สถาบันราชการ สาธารณูปโภคและสาธารณูปการ (สีน้ำเงิน)"],
    [["ทหาร"], "#b9c0bb", "Military land", "ที่ดินของทหาร (สีขาว)"],
    [["ขาว"], "#ffffff", "White (no land-use class)", "สีขาว"],
  ];
  const zoneOf = (z) => ZONES.find((r) => r[0].includes(z));

  // Words the dashboard itself uses. Add a language by copying "en".
  const WORDS = {
    en: { ledger: "Ledger", news: "News", data: "Data", info: "About", layers: "Layers", search: "Search projects and buildings", hotlines: "Useful numbers",
      colProject: "Project", colYear: "Year", colValue: "Cost", all: "All", noNews: "No news yet.", noFaq: "Nothing here yet.", links: "Links", allData: "All data",
      source: "Source", open: "Open link", pickHint: "Move the map so the ring is on the spot", pickHere: "Here", cancel: "Cancel",
      levels: { normal: "Normal", watch: "Watch", warning: "Warning", severe: "Severe" }, noLoc: "Couldn't find your location.", fromSheet: "live sheet",
      call: "Call", go: "Show", nothing: "Nothing matches. Clear the search, pick All, or turn a status back on.",
      pause: "Pause", playYears: "Play the years", progress: "Progress", reported: "reported", stageFilter: "Show one status only",
      stages: { construction: "Under construction", closed: "Closed for works", planned: "Planned", open: "Complete", stalled: "Stalled or abandoned", demolished: "Demolished" },
      dueOpen: (y) => `Due by ${y}`, noFigure: "No progress figure published", approx: "height approximate",
      projects: "Projects", cost: "Published cost", impact: "Economic impact", impactNone: "None published yet",
      railNow: (n) => `${n} km of new rail under construction`, asOf: (y) => `As the city stood in ${y}`, byYear: (y) => `By ${y}, on published targets`,
      days: (n) => (n === 1 ? "day" : "days"), today: "TODAY",
      past: "Projects appear from the year work began; buildings from the year they were finished.", slide: "Drag back through the decades, or ahead to published opening dates.",
      dueThisYear: "Due this year:", happened: "This year:", nothingDue: "Nothing published for this year.",
      opens: "Opens", started: "Started", ended: "Stopped / came down", value: "Cost", impactF: "Economic impact", km: "New rail",
      buildingsFound: "Buildings on the map", osmBuilding: "Building", height: "Height", floors: "Floors", built: "Completed", operator: "Run by", kind: "Status",
      kinds: { construction: "Under construction (OpenStreetMap)", public: "Government or public building", built: "Building" },
      zone: "Zone", landUse: "Land use", far: "Floor area ratio", osr: "Open space ratio", plan: "Plan", plan2013: "2013 plan, in force", heightEst: "not mapped",
      lBuildings: "Buildings by status", lBuildingsSub: "Under construction and public buildings from OpenStreetMap", lZoning: "Zoning", lZoningSub: "Bangkok Comprehensive Plan", lSat: "Satellite", lSatSub: "Esri imagery",
      p2013: "2013 (in force)", pDraft: "New plan (draft)", draftNone: "The new plan's map has only been published as PDF documents, not as map data, so it can't be drawn yet. Showing the 2013 plan; the City plan tab lists the draft changes we track.", draftLink: "Official draft documents",
      legendStatus: "Status", legendOsm: "OpenStreetMap buildings", zoneCert: "Not legal advice: confirm a plot with a zoning certificate from the BMA.",
      plate: "Plate", osmCats: { "osm-sites": "Building sites (OSM)", "osm-public": "Public buildings (OSM)", "osm-towers": "Towers (OSM)" },
      plusOsm: (n) => `+ ${n} buildings from OpenStreetMap`, ledgerBtn: (n) => `Ledger · ${n}`, closeSide: "Close the ledger", dark: "Dark mode", light: "Light mode",
      legend: "Legend", showAll: "Show all", zoneOnly: "Tap a land use to show only that", fromOsm: "From OpenStreetMap. Name, height and year as mapped there.", },
    th: { ledger: "บัญชีโครงการ", news: "ข่าว", data: "ข้อมูล", info: "เกี่ยวกับ", layers: "ชั้นข้อมูล", search: "ค้นหาโครงการและอาคาร", hotlines: "เบอร์โทรที่ควรรู้",
      colProject: "โครงการ", colYear: "ปี", colValue: "มูลค่า", all: "ทั้งหมด", noNews: "ยังไม่มีข่าว", noFaq: "ยังไม่มีข้อมูล", links: "ลิงก์", allData: "ข้อมูลทั้งหมด",
      source: "แหล่งที่มา", open: "เปิดลิงก์", pickHint: "เลื่อนแผนที่ให้วงกลมอยู่ตรงจุด", pickHere: "ตรงนี้", cancel: "ยกเลิก",
      levels: { normal: "ปกติ", watch: "เฝ้าระวัง", warning: "เตือนภัย", severe: "อันตราย" }, noLoc: "หาตำแหน่งไม่ได้", fromSheet: "ชีตสด",
      call: "โทร", go: "ดู", nothing: "ไม่พบ ลองล้างคำค้นหา เลือกทั้งหมด หรือเปิดสถานะอีกครั้ง",
      pause: "หยุด", playYears: "เล่นตามปี", progress: "ความคืบหน้า", reported: "รายงานเมื่อ", stageFilter: "แสดงเฉพาะสถานะ",
      stages: { construction: "กำลังก่อสร้าง", closed: "ปิดเพื่อก่อสร้าง", planned: "วางแผน", open: "แล้วเสร็จ", stalled: "หยุดชะงักหรือถูกทิ้งร้าง", demolished: "รื้อถอนแล้ว" },
      dueOpen: (y) => `คาดว่าเปิดภายใน ${y}`, noFigure: "ไม่มีตัวเลขความคืบหน้าที่เผยแพร่", approx: "ความสูงโดยประมาณ",
      projects: "โครงการ", cost: "มูลค่าที่เผยแพร่", impact: "ผลทางเศรษฐกิจ", impactNone: "ยังไม่มีตัวเลขที่เผยแพร่",
      railNow: (n) => `รถไฟฟ้าสายใหม่ที่กำลังสร้าง ${n} กม.`, asOf: (y) => `เมืองในปี ${y}`, byYear: (y) => `ภายในปี ${y} ตามเป้าหมายที่เผยแพร่`,
      days: () => "วัน", today: "วันนี้",
      past: "โครงการแสดงตั้งแต่ปีที่เริ่มก่อสร้าง อาคารแสดงตั้งแต่ปีที่สร้างเสร็จ", slide: "เลื่อนย้อนดูหลายทศวรรษ หรือไปข้างหน้าตามกำหนดเปิดที่เผยแพร่",
      dueThisYear: "คาดว่าเปิดปีนี้:", happened: "ปีนี้:", nothingDue: "ไม่มีข้อมูลที่เผยแพร่สำหรับปีนี้",
      opens: "กำหนดเปิด", started: "เริ่ม", ended: "หยุด / รื้อถอน", value: "มูลค่า", impactF: "ผลทางเศรษฐกิจ", km: "รถไฟสายใหม่",
      buildingsFound: "อาคารบนแผนที่", osmBuilding: "อาคาร", height: "ความสูง", floors: "จำนวนชั้น", built: "สร้างเสร็จ", operator: "ผู้ดูแล", kind: "สถานะ",
      kinds: { construction: "กำลังก่อสร้าง (OpenStreetMap)", public: "อาคารราชการหรือสาธารณะ", built: "อาคาร" },
      zone: "ประเภท", landUse: "การใช้ประโยชน์ที่ดิน", far: "FAR", osr: "OSR", plan: "ผัง", plan2013: "ผังเมืองรวม พ.ศ. 2556 (ใช้บังคับ)", heightEst: "ไม่มีข้อมูล",
      lBuildings: "อาคารตามสถานะ", lBuildingsSub: "อาคารที่กำลังก่อสร้างและอาคารราชการจาก OpenStreetMap", lZoning: "ผังเมือง", lZoningSub: "ผังเมืองรวมกรุงเทพมหานคร", lSat: "ภาพดาวเทียม", lSatSub: "ภาพจาก Esri",
      p2013: "พ.ศ. 2556 (ใช้บังคับ)", pDraft: "ผังใหม่ (ร่าง)", draftNone: "แผนที่ของร่างผังใหม่เผยแพร่เป็นเอกสาร PDF เท่านั้น ยังไม่มีข้อมูลแผนที่ จึงยังวาดไม่ได้ ขณะนี้แสดงผังปี 2556 แท็บผังเมืองรวมรายการการเปลี่ยนแปลงในร่างที่เราติดตาม", draftLink: "เอกสารร่างผังอย่างเป็นทางการ",
      legendStatus: "สถานะ", legendOsm: "อาคารจาก OpenStreetMap", zoneCert: "ไม่ใช่คำแนะนำทางกฎหมาย โปรดตรวจสอบกับหนังสือรับรองการใช้ประโยชน์ที่ดินจาก กทม.",
      plate: "แผ่นที่", osmCats: { "osm-sites": "พื้นที่ก่อสร้าง (OSM)", "osm-public": "อาคารราชการ (OSM)", "osm-towers": "อาคารสูง (OSM)" },
      plusOsm: (n) => `+ อาคาร ${n} แห่งจาก OpenStreetMap`, ledgerBtn: (n) => `บัญชี · ${n}`, closeSide: "ปิดแถบข้าง", dark: "โหมดมืด", light: "โหมดสว่าง",
      legend: "คำอธิบาย", showAll: "แสดงทั้งหมด", zoneOnly: "แตะประเภทเพื่อแสดงเฉพาะประเภทนั้น", fromOsm: "จาก OpenStreetMap ชื่อ ความสูง และปีตามที่บันทึกไว้", },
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
  let cat = "all";
  let edit = false;

  function load() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { toast("This browser won't keep edits. Download the file to keep them."); } }
  function normalise(c) {
    c.languages = Array.isArray(c.languages) && c.languages.length ? c.languages : ["en"];
    c.colors = Object.assign({ background: "#e8ece8", panel: "#f7f8f5", accent: "#e4572e", action: "#14201b" }, c.colors);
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
  const OSM_LAYERS = [{ id: "osm-sites", color: "#e4572e" }, { id: "osm-public", color: "#7f9fd0" }, { id: "osm-towers", color: "#9aa5a0" }];
  const layerOf = (id) => cfg.layers.find((l) => l.id === id) || (OSM_LAYERS.find((l) => l.id === id) && { ...OSM_LAYERS.find((l) => l.id === id), name: W().osmCats[id] });
  let osmItems = [];
  const allItems = () => [...cfg.items, ...sheetItems, ...osmItems];
  /** Named OpenStreetMap buildings become read-only ledger rows. */
  function buildOsmItems() {
    const B = window.MY_BUILDINGS; if (!B) return;
    osmItems = B.features.map((f, i) => {
      const p = f.properties; if (!p.n) return null;
      const ring = f.geometry.type === "Polygon" ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
      const c = ring.reduce((a, q) => [a[0] + q[0] / ring.length, a[1] + q[1] / ring.length], [0, 0]);
      const lat = +c[1].toFixed(5), lng = +c[0].toFixed(5);
      return { id: "osm" + i, osm: i, layer: p.k === "construction" ? "osm-sites" : p.k === "public" ? "osm-public" : "osm-towers", title: p.n,
        stage: p.k === "construction" ? "construction" : "open", year: p.y || "", lat, lng, source: "OpenStreetMap", link: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`,
        note: [p.th && p.th !== p.n ? p.th : "", p.h && !p.est ? `${p.h} m` : "", p.lv ? `${p.lv} floors` : "", p.op || ""].filter(Boolean).join(" · ") };
    }).filter(Boolean);
  }
  let theme = (() => { try { return localStorage.getItem("bdw-theme"); } catch { return null; } })() || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const dark = () => theme === "dark";
  const yearOf = (t) => parseInt(String(t || "").slice(0, 4), 10) || 0;
  /** A time of exactly 00:00 means "date only": show the date and year, no hour. */
  const fmtTime = (t) => { if (!t) return ""; const d = new Date(t); if (isNaN(d)) return String(t);
    if (/T00:00$/.test(t)) return d.toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
    return d.toLocaleString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
  const loadScript = (src) => new Promise((ok, fail) => { const t = document.createElement("script"); t.src = src; t.onload = ok; t.onerror = fail; document.head.appendChild(t); });

  // ---- look and the fixed parts of the page
  function applyLook() {
    const r = document.documentElement.style;
    r.setProperty("--bg", cfg.colors.background);
    r.setProperty("--panel-solid", cfg.colors.panel);
    r.setProperty("--accent", cfg.colors.accent);
    r.setProperty("--action", cfg.colors.action);
    $('meta[name="theme-color"]').content = cfg.colors.background;
    const font = (cfg.font || "").trim();
    if (font) {
      r.setProperty("--font", `"${font}", system-ui, sans-serif`);
      const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;
      let l = $("#gfont");
      if (!l) { l = document.createElement("link"); l.id = "gfont"; l.rel = "stylesheet"; document.head.appendChild(l); }
      if (l.href !== href) l.href = href;
    }
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
    $("#theme-btn").setAttribute("aria-pressed", String(dark())); $("#theme-btn").setAttribute("aria-label", dark() ? W().light : W().dark);
    $('meta[name="theme-color"]').content = dark() ? "#0e1311" : cfg.colors.background;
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
    $("#status-text").textContent = `${W().levels[s.level] || ""}${sheetItems.length ? ` · ${W().fromSheet}` : ""}`;
    $("#sitbar").hidden = !tx(s.message);
  }
  function renderCats() {
    const inYear = allItems().filter((i) => stageAt(i) !== null);
    const btn = (id, label, n) => `<button type="button" class="cat" data-cat="${esc(id)}" aria-pressed="${cat === id}">${esc(label)} <b>${n}</b></button>`;
    $("#chipbar").innerHTML = btn("all", W().all, inYear.length) + cfg.layers.map((l) => btn(l.id, tx(l.name) || l.id, inYear.filter((i) => i.layer === l.id).length)).join("")
      + (osmItems.length ? OSM_LAYERS.map((l) => btn(l.id, W().osmCats[l.id], inYear.filter((i) => i.layer === l.id).length)).join("") : "");
  }

  // ---- stages through time
  const THIS_YEAR = new Date().getFullYear();
  let year = THIS_YEAR;
  let query = "";
  let stageOff = new Set();
  let selected = null;
  /**
   * What an item was in the year on the ruler. null = it didn't exist yet (not shown),
   * "" = it isn't a project (no stage). Ahead of today, a project counts as complete from its
   * target year. Behind today, it appears from its start year (or its finish year if the start
   * isn't known), is "under construction" until it was finished, and stalled or demolished
   * from its end year.
   */
  function stageAt(it) {
    const s = it.stage, y = year, done = +it.year || 0, start = +it.start || 0, end = +it.end || 0;
    if (!STAGES[s]) return y < THIS_YEAR && yearOf(it.time) > y ? null : "";
    if (y >= THIS_YEAR) return y > THIS_YEAR && ["planned", "construction", "closed"].includes(s) && done && y >= done ? "open" : s;
    const from = start || (["open", "demolished", "stalled"].includes(s) ? done : 0) || yearOf(it.time) || THIS_YEAR;
    if (y < from) return null;
    if (s === "demolished") return end && y >= end ? "demolished" : "open";
    if (s === "stalled") return end && y >= end ? "stalled" : "construction";
    if (s === "open") return done && y < done ? "construction" : "open";
    return s;
  }
  const colorOf = (it) => STAGES[stageAt(it)]?.color || layerOf(it.layer)?.color || cfg.colors.accent;
  /** "Civil works 40.66%, Train systems 7.89%" → [{ label, pct }] */
  const progressOf = (it) => String(tx(it.progress)).split(/[,;]/).map((s) => s.match(/^\s*(.*?)[\s:]*([\d.]+)\s*%/)).filter(Boolean).map((m) => ({ label: m[1] || W().progress, pct: Math.min(100, +m[2]) }));
  /** "THB 120bn" → 120 (the first number, in billions). "THB 449m" → 0.449. */
  const billions = (v) => { const s = String(tx(v)); const m = s.match(/([\d.,]+)\s*(?:[–-]\s*[\d.,]+\s*)?(bn|billion|tn|trillion|m\b|million)/i); if (!m) return 0;
    const n = +m[1].replace(/,/g, ""), u = m[2].toLowerCase(); return u.startsWith("t") ? n * 1000 : u.startsWith("m") ? n / 1000 : n; };
  const shortVal = (v) => { const b = billions(v); return !b ? "" : b < 1 ? `฿${Math.round(b * 1000)}m` : `฿${b >= 100 ? Math.round(b) : num(b)}bn`; };
  const inSearch = (it) => !query || [tx(it.title), tx(it.note), tx(it.source), tx(it.opens), tx(layerOf(it.layer)?.name)].join(" ").toLowerCase().includes(query);
  const inCat = (it) => cat === "all" || it.layer === cat;
  const visibleItems = () => allItems().filter((i) => { const k = stageAt(i); return k !== null && inCat(i) && !stageOff.has(k) && inSearch(i); });
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wide = () => innerWidth >= 900;
  const num = (n) => (Math.round(n * 10) / 10).toLocaleString("en-GB");

  /** Count a number up or down to its new value. */
  function countTo(el, to, fmt = num) {
    const from = +el.dataset.n || 0;
    el.dataset.n = to;
    if (calm() || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    (function step(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / 700));
      if (+el.dataset.n !== to) return;
      el.textContent = k < 1 ? fmt(Math.round(from + (to - from) * (1 - (1 - k) ** 3))) : fmt(to);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  // ---- the numbers at the top of the ledger
  function renderMetrics() {
    const w = W(), box = $("#metrics");
    const pool = allItems().filter((i) => STAGES[i.stage] && stageAt(i) !== null && inCat(i));
    const priced = pool.filter((i) => billions(i.value)), impacted = pool.filter((i) => billions(i.impact));
    const cost = priced.reduce((n, i) => n + billions(i.value), 0), impact = impacted.reduce((n, i) => n + billions(i.impact), 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const next = cfg.dates.map((d) => ({ ...d, days: Math.round((new Date(d.date + "T00:00") - today) / 864e5) })).filter((d) => d.days >= 0).sort((a, b) => a.days - b.days)[0];
    const railKm = pool.filter((i) => +i.km && stageAt(i) === "construction").reduce((n, i) => n + +i.km, 0);
    if (box.dataset.lang !== lang || !box.firstChild) {
      box.dataset.lang = lang;
      box.innerHTML = `<div class="kpis">
          <button type="button" class="kpi click" data-act="reset-view" title="${esc(w.showAll)}"><b data-m="n">0</b><small class="eyebrow">${esc(w.projects)}</small></button>
          <div class="kpi"><b>฿<span data-m="cost">0</span><span class="u">bn</span></b><small class="eyebrow">${esc(w.cost)}</small></div>
          <div class="kpi" data-k="impact"><b></b><small class="eyebrow">${esc(w.impact)}</small></div>
          <p class="kpi-note" id="kpi-note"></p>
        </div>
        <div class="costbar" id="costbar" role="img"></div><div class="costkey" id="costkey"></div>
        <div class="stagebar" role="group" aria-label="${esc(w.stageFilter)}"></div>
        <button type="button" class="next" id="next" hidden><b></b><span></span></button>`;
    }
    const curated = cat === "all" ? pool.filter((i) => i.osm == null) : pool, nOsm = pool.length - curated.length;
    countTo($('[data-m="n"]', box), curated.length, (n) => String(n));
    countTo($('[data-m="cost"]', box), Math.round(cost), (n) => Math.round(n).toLocaleString("en-GB"));
    $('[data-k="impact"] b', box).innerHTML = impact ? `฿${esc(Math.round(impact).toLocaleString("en-GB"))}<span class="u">bn</span>` : `<span class="na">${esc(w.impactNone)}</span>`;
    const notes = [year < THIS_YEAR ? w.asOf(year) : year > THIS_YEAR ? w.byYear(year) : "", railKm ? w.railNow(num(railKm)) : "", nOsm ? w.plusOsm(nOsm) : ""].filter(Boolean);
    $("#kpi-note").textContent = notes.join(" · ");
    $("#kpi-note").hidden = !notes.length;
    // cost by category
    const byLayer = cfg.layers.map((l) => [l, priced.filter((i) => i.layer === l.id).reduce((n, i) => n + billions(i.value), 0)]).filter(([, v]) => v);
    $("#costbar").innerHTML = byLayer.map(([l, v]) => `<i data-cat="${esc(l.id)}" title="${esc(tx(l.name))}: ฿${Math.round(v)}bn" style="flex-grow:${v};background:${esc(l.color || "#888")}"></i>`).join("");
    $("#costbar").setAttribute("aria-label", byLayer.map(([l, v]) => `${tx(l.name)} ฿${Math.round(v)}bn`).join(", "));
    $("#costbar").hidden = $("#costkey").hidden = !byLayer.length;
    $("#costkey").innerHTML = byLayer.map(([l, v]) => `<button type="button" data-cat="${esc(l.id)}" aria-pressed="${cat === l.id}"><i style="background:${esc(l.color || "#888")}"></i>${esc(tx(l.name))} <b>฿${Math.round(v).toLocaleString("en-GB")}bn</b></button>`).join("");
    // status filter
    const by = ORDER.filter((k) => k).map((k) => [k, pool.filter((i) => stageAt(i) === k).length]).filter(([k, n]) => n || stageOff.has(k));
    $(".stagebar", box).innerHTML = by.map(([k, n]) => `<button type="button" data-stage="${k}" aria-pressed="${!stageOff.has(k)}" style="--s:${STAGES[k].color}"><i aria-hidden="true"></i>${esc(w.stages[k])} <b>${n}</b></button>`).join("");
    const nx = $("#next");
    nx.hidden = !next || year !== THIS_YEAR;
    if (next) { $("b", nx).textContent = `${next.days} ${w.days(next.days)}`; $("span", nx).textContent = tx(next.title); nx.dataset.id = next.item || ""; }
  }

  // ---- the ledger rows
  const stageLabel = (it) => { const k = stageAt(it); return k ? `<span class="stage" style="--s:${STAGES[k].color}"><i aria-hidden="true"></i>${esc(k === "open" && it.stage !== "open" && year > THIS_YEAR ? W().dueOpen(it.year) : W().stages[k])}</span>` : ""; };
  let sortBy = "status", sortDir = 1;
  const statusKey = (it) => { const k = stageAt(it) || ""; return [it.osm != null ? 1 : 0, ORDER.indexOf(k), k === "open" ? -(+it.year || 0) : +it.year || 9999]; };
  function compare(a, b) {
    if (sortBy === "title") return sortDir * tx(a.title).localeCompare(tx(b.title));
    if (sortBy === "year") { const ya = +a.year || +a.start || 0, yb = +b.year || +b.start || 0; return (!ya - !yb) || sortDir * (ya - yb); }
    if (sortBy === "cost") { const ca = billions(a.value), cb = billions(b.value); return (!ca - !cb) || sortDir * (cb - ca); }
    const x = statusKey(a), y = statusKey(b); return x[0] - y[0] || sortDir * (x[1] - y[1]) || x[2] - y[2];
  }
  function renderSort() { $$(".thead [data-sort]").forEach((b) => { if (b.dataset.sort === sortBy) b.setAttribute("aria-sort", sortDir > 0 ? "ascending" : "descending"); else b.removeAttribute("aria-sort"); }); }
  $(".thead").addEventListener("click", (e) => { const b = e.target.closest("[data-sort]"); if (!b) return; if (sortBy === b.dataset.sort) sortDir = -sortDir; else { sortBy = b.dataset.sort; sortDir = 1; } renderSort(); renderList(); });
  function rowHtml(it) {
    const l = layerOf(it.layer), w = W(), pr = progressOf(it), on = selected === it.id, k = stageAt(it);
    const bars = pr.map((p) => `<div class="bar" role="img" aria-label="${esc(p.label)}: ${p.pct}%"><span>${esc(p.label)}</span><b>${p.pct}%</b><i><u style="width:${p.pct}%"></u></i></div>`).join("");
    const fact = (label, v) => (v ? `<div><span>${esc(label)}</span><b>${esc(v)}</b></div>` : "");
    const yr = +it.year || +it.start || "";
    const sv = shortVal(it.value);
    return `<article class="row${on ? " on" : ""}" data-id="${esc(it.id)}" style="--s:${colorOf(it)}">
      <button type="button" class="row-h" aria-expanded="${on}"><span class="sq${STAGES[k]?.dash ? " dash" : ""}" aria-hidden="true"></span>
        <span class="row-t"><b>${esc(tx(it.title))}</b><small>${esc([tx(l?.name), k ? w.stages[k] : ""].filter(Boolean).join(" · "))}</small></span>
        <span class="yr${yr ? "" : " empty"}">${yr || "—"}</span><span class="val${sv ? "" : " empty"}">${esc(sv || "—")}</span></button>
      <div class="more">${stageLabel(it)}
        <div class="facts">${fact(w.opens, tx(it.opens))}${fact(w.started, it.start)}${fact(w.ended, it.end)}${fact(w.value, tx(it.value))}${fact(w.impactF, tx(it.impact))}${fact(w.km, +it.km ? `${it.km} km` : "")}</div>
        ${bars || (k === "construction" && it.stage === "construction" ? `<p class="nofig">${esc(w.noFigure)}</p>` : "")}
        ${tx(it.note) ? `<p>${esc(tx(it.note))}</p>` : ""}${it.osm != null ? `<p class="src">${esc(w.fromOsm)}</p>` : ""}
        <p class="src">${it.source ? `${esc(w.source)}: ${it.link ? `<a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(tx(it.source))} ↗</a>` : esc(tx(it.source))}` : it.link ? `<a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(w.open)} ↗</a>` : ""}${it.time ? ` · ${esc(w.reported)} ${esc(fmtTime(it.time))}` : ""}</p></div>
    </article>`;
  }
  function renderList() {
    const list = visibleItems().sort(compare);
    const box = $("#list"), y = $("#pbody").scrollTop;
    box.innerHTML = list.map(rowHtml).join("");
    $("#pbody").scrollTop = y;
    setTimeout(() => box.classList.add("drawn"), 1000);   // the bars fill once, not on every redraw
    $("#none").hidden = !!list.length; $("#none").textContent = W().nothing;
    renderFound();
  }
  /** Named OpenStreetMap buildings that match the search. */
  function renderFound() {
    const box = $("#found"), B = window.MY_BUILDINGS;
    if (!query || !B || osmItems.length) { box.innerHTML = ""; return; }
    const hits = B.features.filter((f) => f.properties.n && `${f.properties.n} ${f.properties.th || ""} ${f.properties.op || ""}`.toLowerCase().includes(query)).slice(0, 12);
    box.innerHTML = hits.length ? `<h3 class="found-h eyebrow">${esc(W().buildingsFound)} · ${hits.length}</h3><div class="found">${hits.map((f) => {
      const p = f.properties, i = B.features.indexOf(f);
      return `<div class="row" style="--s:${OSM_COLORS[p.k] || "#9aa5a0"}"><button type="button" class="row-h" data-osm="${i}"><span class="sq" aria-hidden="true"></span><span class="row-t"><b>${esc(p.n)}</b><small>${esc([W().kinds[p.k], p.h && !p.est ? `${p.h} m` : "", p.y].filter(Boolean).join(" · "))}</small></span><span class="yr">${esc(p.y || "")}</span></button></div>`;
    }).join("")}</div>` : "";
  }
  $("#list").addEventListener("click", (e) => {
    const h = e.target.closest(".row-h"); if (!h) return;
    const id = h.closest(".row").dataset.id;
    stopTour();
    if (selected === id) return select(null);
    select(id);
  });
  $("#found").addEventListener("click", (e) => { const b = e.target.closest("[data-osm]"); if (b) showOsm(+b.dataset.osm); });
  $("#list").addEventListener("pointerover", (e) => hover(e.target.closest(".row")?.dataset.id || null));
  $("#list").addEventListener("pointerleave", () => hover(null));
  $("#list").addEventListener("focusin", (e) => hover(e.target.closest(".row")?.dataset.id || null));
  $("#metrics").addEventListener("click", (e) => {
    const s = e.target.closest("[data-stage]");
    if (s) {
      stopTour();
      const k = s.dataset.stage, others = ORDER.filter((x) => x !== k);
      // First press shows only this status; pressing it again shows everything.
      const alone = !stageOff.has(k) && others.filter((x) => x).every((x) => stageOff.has(x));
      stageOff = alone ? new Set() : new Set(others);
      drawPins(); $(`[data-stage="${k}"]`)?.focus();
      return;
    }
    const n = e.target.closest(".next"); if (n?.dataset.id) { stopTour(); select(n.dataset.id); return; }
    const c = e.target.closest("[data-cat]"); if (c) { cat = cat === c.dataset.cat ? "all" : c.dataset.cat; stopTour(); drawPins(); }
  });
  $("#chipbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]"); if (!b) return;
    cat = b.dataset.cat; stopTour(); drawPins(); $(`[data-cat="${CSS.escape(cat)}"]`)?.focus();
  });

  /** Make one project the focus: its row opens, its shape lights up and the map flies there. */
  function select(id, { scroll = true, fly = true } = {}) {
    const it = id ? allItems().find((x) => x.id === id) : null;
    selected = it ? it.id : null;
    $$(".row[data-id]").forEach((c) => { const on = c.dataset.id === selected; c.classList.toggle("on", on); $(".row-h", c).setAttribute("aria-expanded", String(on)); });
    markPins(); paintShapes();
    if (!it) return;
    closePop();
    if (!wide() && $("#panel").dataset.snap === "peek") setSnap("half");
    const row = $$(".row[data-id]").find((c) => c.dataset.id === it.id);
    if (row && scroll) row.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "nearest" });
    if (fly && it.osm != null) return showOsm(it.osm, true);
    if (fly) flyTo(it);
  }

  // ---- views: the ledger, news, data and about
  let view = "projects";
  function setView(v) {
    view = v;
    $$(".ptabs [data-view]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === v)));
    $("#view-projects").hidden = v !== "projects";
    $("#view-other").hidden = v === "projects";
    if (v !== "projects") $("#view-other").innerHTML = TABS[v]();
    $("#pbody").scrollTop = 0;
    if (!wide() && $("#panel").dataset.snap === "peek") setSnap("half");
  }
  $(".ptabs").addEventListener("click", (e) => { const b = e.target.closest("[data-view]"); if (b) setView(b.dataset.view); });
  const TABS = {
    news() {
      const list = cfg.news.slice().sort((a, b) => String(b.time || "").localeCompare(String(a.time || "")));
      return `<h2>${esc(W().news)}</h2><ul class="rows">${list.map((n) => `<li><span><b>${esc(tx(n.title))}</b><small>${esc(fmtTime(n.time))}</small></span>${n.link ? `<a href="${esc(n.link)}" target="_blank" rel="noopener" aria-label="${esc(W().open)}">↗</a>` : ""}</li>`).join("") || `<li>${esc(W().noNews)}</li>`}</ul>`;
    },
    data() {
      const rows = allItems();
      return `<h2>${esc(W().allData)} · ${rows.length}</h2>
        <div class="btns"><button type="button" class="btn ghost small" data-act="dl-csv">⬇ CSV</button><button type="button" class="btn ghost small" data-act="dl-json">⬇ JSON</button></div>
        <div class="table-wrap"><table><thead><tr><th>Project</th><th>Status today</th><th>Start</th><th>Opens / opened</th><th>End</th><th>Cost</th><th>Economic impact</th><th>Progress</th><th>Reported</th><th>Lat, Lng</th><th>Source</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td><button type="button" class="go" data-act="show" data-id="${esc(r.id)}">${esc(tx(r.title))}</button></td><td>${esc(W().stages[r.stage] || "")}</td><td>${esc(r.start || "")}</td><td>${esc(r.year || tx(r.opens))}</td><td>${esc(r.end || "")}</td><td>${esc(tx(r.value))}</td><td>${esc(tx(r.impact))}</td><td>${esc(tx(r.progress))}</td><td>${esc(fmtTime(r.time))}</td><td>${(+r.lat).toFixed(4)}, ${(+r.lng).toFixed(4)}</td><td>${esc(tx(r.source))}</td></tr>`).join("")}
        </tbody></table></div>`;
    },
    info() {
      return `<h2>${esc(tx(cfg.name))}</h2><p class="sub">${esc(tx(cfg.tagline))}</p>
        ${cfg.faq.map((f) => `<details class="faq"><summary>${esc(tx(f.q))}</summary><p>${esc(tx(f.a))}</p></details>`).join("") || `<p class="sub">${esc(W().noFaq)}</p>`}
        ${cfg.hotlines.length ? `<h3>${esc(W().hotlines)}</h3><ul class="rows">${cfg.hotlines.map((h) => `<li><span><b>${esc(tx(h.name))}</b><small>${esc(h.phone)}</small></span><a class="call" href="tel:${esc(String(h.phone).replace(/[^\d+]/g, ""))}">${esc(W().call)}</a></li>`).join("")}</ul>` : ""}
        ${cfg.links.length ? `<h3>${esc(W().links)}</h3><ul class="rows">${cfg.links.map((k) => `<li><span><a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(tx(k.label) || k.url)} ↗</a></span></li>`).join("")}</ul>` : ""}`;
    },
  };

  // ---- the map
  const SHAPES = window.MY_SHAPES || {};
  const fc = (x) => ({ type: "FeatureCollection", features: x?.features || [] });
  const ov = { buildings: true, zoning: false, satellite: false, plan: "2013" };
  let ml = null, map = null, markers = [], meMarker = null, isMapbox = false, ready = false, hovered = null, rise = calm() ? 1 : 0;
  const addCss = (href) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.prepend(l); };
  const tokenOk = () => /^pk\./.test((cfg.mapboxToken || "").trim());
  const baseNow = () => (dark() ? "dark" : ["dark", "light", "streets"].includes(cfg.basemap) ? cfg.basemap : "light");
  const lightMap = () => !ov.satellite && baseNow() !== "dark";
  function styleNow() {
    const b = baseNow();
    if (isMapbox) return `mapbox://styles/mapbox/${ov.satellite ? "satellite-streets-v12" : { dark: "dark-v11", light: "light-v11", streets: "streets-v12" }[b]}`;
    if (ov.satellite) return { version: 8, sources: { sat: { type: "raster", tileSize: 256, maxzoom: 18, tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], attribution: "© Esri, Maxar, Earthstar Geographics" } }, layers: [{ id: "sat", type: "raster", source: "sat" }] };
    return `https://tiles.openfreemap.org/styles/${{ dark: "dark", light: "positron", streets: "liberty" }[b]}`;
  }
  async function startMap() {
    isMapbox = tokenOk();
    try {
      if (isMapbox) { addCss(`${MAPBOX_CDN}/mapbox-gl.css`); await loadScript(`${MAPBOX_CDN}/mapbox-gl.js`); ml = window.mapboxgl; ml.accessToken = cfg.mapboxToken.trim(); }
      else { addCss(`${MAPLIBRE_CDN}/maplibre-gl.css`); await loadScript(`${MAPLIBRE_CDN}/maplibre-gl.js`); ml = window.maplibregl; }
      map = new ml.Map({ container: "map", style: styleNow(), center: [cfg.center[1], cfg.center[0]], zoom: cfg.zoom - (wide() ? 0 : 0.6), pitch: cfg.pitch, bearing: cfg.bearing, maxZoom: 18, maxPitch: 75, attributionControl: false, ...(isMapbox ? { projection: "mercator" } : {}) });
    } catch { toast("The map couldn't load. Check the internet connection."); return; }
    map.panBy(offset().map((n) => -n), { duration: 0 });
    map.addControl(new ml.AttributionControl({ compact: true, customAttribution: "Buildings and outlines © OpenStreetMap contributors · Zoning: BMA" }), "bottom-right");
    if (!wide()) map.once("load", () => $(".maplibregl-ctrl-attrib, .mapboxgl-ctrl-attrib")?.classList.remove("maplibregl-compact-show", "mapboxgl-compact-show"));
    let told = false;
    map.on("error", (e) => { if (isMapbox && !told && /401|403|token|unauthor/i.test(`${e.error?.status} ${e.error?.message}`)) { told = true; toast("Mapbox didn't accept the token. Check mapboxToken in my-dashboard.js."); } });
    map.on("style.load", setupLayers);
    map.on("zoom", zoomClass); zoomClass();
    map.on("moveend", caption); caption();
    for (const ev of ["mousedown", "touchstart", "wheel"]) map.getCanvasContainer().addEventListener(ev, () => stopTour(), { passive: true });
    map.on("mousemove", (e) => {
      const f = featureAt(e.point);
      map.getCanvas().style.cursor = f && f.kind !== "zone" ? "pointer" : "";
      hover(f?.kind === "project" ? f.id : null);
      if (!f || f.kind === "zone") return tip(null);
      if (f.kind === "project") { const it = allItems().find((i) => i.id === f.id); if (it) tipProject(it, e.originalEvent, f.p); }
      else tipOsm(f.p, e.originalEvent);
    });
    map.on("mouseout", () => { tip(null); hover(null); });
    map.on("click", (e) => {
      stopTour(); tip(null);
      const f = featureAt(e.point, true);
      if (f?.kind === "project") return select(f.id);
      select(null);
      if (f?.kind === "osm") return popOsm(f.p, e.originalEvent);
      if (f?.kind === "zone") return popZone(f.p, e.originalEvent);
      closePop();
    });
    loadScript("my-buildings.js").then(() => { buildOsmItems(); if (ready) setupOsm(); drawPins(); }).catch(() => {});
    drawPins();
  }
  /** What is under the pointer: a project shape first, then an OpenStreetMap building, then a zone. */
  function featureAt(pt, withZones) {
    const has = (l) => map.getLayer(l);
    const shown = new Set(visibleItems().map((i) => i.id));
    const pl = ["p-buildings", "p-areas", "p-lines-hit"].filter(has);
    const p = pl.length && map.queryRenderedFeatures(pt, { layers: pl }).find((f) => shown.has(f.properties.id));
    if (p) return { kind: "project", id: p.properties.id, p: p.properties };
    const ol = ["osm-b", "osm-sites"].filter(has);
    const o = ol.length && map.queryRenderedFeatures(pt, { layers: ol })[0];
    if (o) return { kind: "osm", p: o.properties };
    if (withZones && has("zoning")) { const z = map.queryRenderedFeatures(pt, { layers: ["zoning"] })[0]; if (z) return { kind: "zone", p: z.properties }; }
    return null;
  }
  function zoomClass() { const z = map.getZoom(); document.body.classList.toggle("z-near", z >= 14.6); }
  function caption() {
    if (!map) return;
    const c = map.getCenter();
    $("#caption").textContent = `${W().plate} 01 · Bangkok · ${c.lat.toFixed(3)}°N ${c.lng.toFixed(3)}°E · ${year}`;
  }
  function setBasemap() { if (map) { ready = false; map.setStyle(styleNow()); } }

  /** Adds the city's buildings, the zoning, OpenStreetMap buildings and our own shapes. Runs each time a background style loads. */
  let firstLabel;
  function setupLayers() {
    const layers = map.getStyle().layers;
    const lastGround = layers.reduce((n, l, i) => (l.type === "symbol" ? n : i), -1);
    firstLabel = layers[lastGround + 1]?.id;
    const set = (id, prop, v) => { try { if (map.getLayer(id)) map.setPaintProperty(id, prop, v); } catch {} };
    if (!ov.satellite && !isMapbox) {   // a paper tone (or night ink) to match the page
      const L = lightMap();
      for (const l of layers) { if (l.type === "background") set(l.id, "background-color", L ? "#eceee9" : "#121816"); if (/^water/.test(l.id) && l.type === "fill") set(l.id, "fill-color", L ? "#c9d6d6" : "#1a2a2d"); if (/^building/.test(l.id) && l.type === "fill") set(l.id, "fill-opacity", 0); }
    }
    const city = isMapbox ? (map.getSource("composite") ? { source: "composite", "source-layer": "building", h: "height", b: "min_height", filter: ["==", ["get", "extrude"], "true"] } : null)
      : map.getSource("openmaptiles") ? { source: "openmaptiles", "source-layer": "building", h: "render_height", b: "render_min_height" } : null;
    const lightC = lightMap();
    if (city) map.addLayer({ id: "city-3d", type: "fill-extrusion", source: city.source, "source-layer": city["source-layer"], minzoom: 12.5, ...(city.filter ? { filter: city.filter } : {}),
      paint: { "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", city.h], 5], 0, lightC ? "#fbfbf9" : "#2a332f", 80, lightC ? "#f1f3ef" : "#3a4540", 250, lightC ? "#e4e8e3" : "#566560"],
        "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 12.5, 0, 13.6, ["coalesce", ["get", city.h], 5]], "fill-extrusion-base": ["interpolate", ["linear"], ["zoom"], 12.5, 0, 13.6, ["coalesce", ["get", city.b], 0]], "fill-extrusion-opacity": ov.satellite ? 0.55 : 0.94 } }, firstLabel);
    setupZoning();
    for (const k of ["buildings", "areas", "lines"]) map.addSource(`p-${k}`, { type: "geojson", data: fc(null) });
    const C = ["get", "color"], O = ["get", "o"];
    map.addLayer({ id: "p-areas", type: "fill", source: "p-areas", paint: { "fill-color": C, "fill-opacity": ["*", 0.22, O] } }, map.getLayer("city-3d") ? "city-3d" : firstLabel);
    map.addLayer({ id: "p-areas-line", type: "line", source: "p-areas", paint: { "line-color": C, "line-width": ["case", ["get", "on"], 3, 1.6], "line-dasharray": [2, 1.5], "line-opacity": O } }, firstLabel);
    map.addLayer({ id: "p-lines-glow", type: "line", source: "p-lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C, "line-width": ["case", ["get", "on"], 12, 7], "line-blur": 6, "line-opacity": ["*", 0.3, O] } }, firstLabel);
    map.addLayer({ id: "p-lines", type: "line", source: "p-lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C, "line-width": ["case", ["get", "on"], 5, 3], "line-opacity": O } }, firstLabel);
    map.addLayer({ id: "p-lines-hit", type: "line", source: "p-lines", paint: { "line-color": "#000", "line-width": 18, "line-opacity": 0.01 } }, firstLabel);
    map.addLayer({ id: "p-buildings", type: "fill-extrusion", source: "p-buildings", paint: { "fill-extrusion-color": C, "fill-extrusion-height": height(rise), "fill-extrusion-opacity": 0.95 } }, firstLabel);
    ready = true;
    if (window.MY_BUILDINGS) setupOsm();
    paintShapes();
    if (rise < 1) setTimeout(growBuildings, 500);
  }
  /** OpenStreetMap buildings: under construction (orange) and government or public buildings (blue). */
  function setupOsm() {
    if (!map || map.getSource("osm")) return;
    map.addSource("osm", { type: "geojson", data: { type: "FeatureCollection", features: window.MY_BUILDINGS.features } });
    const before = map.getLayer("p-areas") ? "p-areas" : firstLabel;
    map.addLayer({ id: "osm-sites", type: "fill", source: "osm", filter: ["==", ["get", "site"], 1], paint: { "fill-color": OSM_COLORS.construction, "fill-opacity": 0.16 } }, before);
    map.addLayer({ id: "osm-sites-line", type: "line", source: "osm", filter: ["==", ["get", "site"], 1], paint: { "line-color": OSM_COLORS.construction, "line-width": 1.2, "line-dasharray": [2, 2] } }, before);
    map.addLayer({ id: "osm-b", type: "fill-extrusion", source: "osm", minzoom: 12, filter: ["all", ["!=", ["get", "site"], 1], ["!=", ["get", "k"], "built"]],
      paint: { "fill-extrusion-color": ["match", ["get", "k"], "construction", OSM_COLORS.construction, OSM_COLORS.public], "fill-extrusion-height": ["coalesce", ["get", "h"], 12], "fill-extrusion-opacity": 0.92 } }, "p-buildings");
    paintOsm();
  }
  /** Shows or hides OpenStreetMap buildings by the toggle and the year (nothing "under construction" before today). */
  function paintOsm() {
    if (!map?.getLayer("osm-b")) return;
    const vis = ov.buildings ? "visible" : "none";
    for (const l of ["osm-b", "osm-sites", "osm-sites-line"]) map.setLayoutProperty(l, "visibility", vis);
    const past = year < THIS_YEAR;
    const yr = ["any", ["!", ["has", "y"]], ["<=", ["get", "y"], year]];
    map.setFilter("osm-b", ["all", ["!=", ["get", "site"], 1], ["!=", ["get", "k"], "built"], yr, past ? ["!=", ["get", "k"], "construction"] : true]);
    const siteF = ["all", ["==", ["get", "site"], 1], past ? false : true];
    map.setFilter("osm-sites", siteF); map.setFilter("osm-sites-line", siteF);
  }
  /** The 2013 city plan, drawn under the buildings. Loaded the first time it's turned on. */
  function setupZoning() {
    if (!map || !ov.zoning || !window.MY_ZONING || map.getSource("zoning")) return;
    map.addSource("zoning", { type: "geojson", data: { type: "FeatureCollection", features: window.MY_ZONING.features } });
    const color = ["match", ["get", "z"], ...ZONES.flatMap(([codes, c]) => [codes, c]), "#dddddd"];
    const before = map.getLayer("city-3d") ? "city-3d" : firstLabel;
    map.addLayer({ id: "zoning", type: "fill", source: "zoning", ...(ov.zoneOnly ? { filter: ["in", ["get", "z"], ["literal", ov.zoneOnly]] } : {}), paint: { "fill-color": color, "fill-opacity": ov.satellite ? 0.45 : 0.42 } }, before);
    map.addLayer({ id: "zoning-line", type: "line", source: "zoning", paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.3, 15, 1.2], "line-opacity": 0.8 } }, before);
  }
  async function setZoning(on) {
    ov.zoning = on;
    if (on && !window.MY_ZONING) { try { await loadScript("my-zoning.js"); } catch { ov.zoning = false; toast("The zoning file (my-zoning.js) couldn't load."); } }
    if (map && ready) {
      if (ov.zoning) setupZoning();
      for (const l of ["zoning", "zoning-line"]) if (map.getLayer(l)) map.setLayoutProperty(l, "visibility", ov.zoning ? "visible" : "none");
    }
    renderLayers(); renderLegend();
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
  const lighter = (hex) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.6 + 255 * 0.4).toString(16).padStart(2, "0")).join("");
  /** Colours every shape by its project's status in the year shown, and lights up the one in focus. */
  function paintShapes() {
    if (!map || !ready) return;
    const shown = new Map(visibleItems().map((i) => [i.id, i]));
    const focus = selected || hovered;
    for (const k of ["buildings", "areas", "lines"]) {
      const features = fc(SHAPES[k]).features.filter((f) => shown.has(f.properties.id) && !(k === "buildings" && +f.properties.year > year && year < THIS_YEAR)).map((f) => {
        const it = shown.get(f.properties.id), on = it.id === selected || it.id === hovered, c = colorOf(it);
        return { ...f, properties: { ...f.properties, on, color: on && k === "buildings" ? lighter(c) : c, o: !focus || on || k !== "lines" ? 1 : 0.35 } };
      });
      map.getSource(`p-${k}`)?.setData({ type: "FeatureCollection", features });
    }
  }
  function hover(id) {
    if (id === hovered) return;
    hovered = id;
    $$(".row[data-id]").forEach((c) => c.classList.toggle("hov", c.dataset.id === id));
    markPins(); paintShapes();
  }
  function tip(html, ev) {
    const t = $("#tip");
    if (!html) { t.hidden = true; return; }
    t.innerHTML = html; t.hidden = false;
    t.style.left = `${Math.min(innerWidth - t.offsetWidth - 8, ev.clientX + 14)}px`; t.style.top = `${Math.max(8, ev.clientY - t.offsetHeight - 12)}px`;
  }
  function tipProject(it, ev, p) {
    const named = p?.name && p.name !== tx(it.title), k = stageAt(it);
    tip(`<b>${esc(named ? p.name : tx(it.title))}</b>${p?.h ? `<span>${esc(p.approx ? W().approx : `${p.h} m`)}</span>` : ""}${k ? `<span>${esc(W().stages[k])}</span>` : ""}`, ev);
  }
  function tipOsm(p, ev) { tip(`<b>${esc(p.n || W().kinds[p.k] || W().osmBuilding)}</b><span>${esc([p.n ? W().kinds[p.k] : "", p.h && !p.est ? `${p.h} m` : "", p.y].filter(Boolean).join(" · "))}</span>`, ev); }

  // ---- popups for things on the map that aren't projects
  function openPop(html, ev) {
    const p = $("#pop");
    p.innerHTML = `<button type="button" class="x-pop" aria-label="Close">✕</button>${html}`;
    p.hidden = false;
    const x = ev ? ev.clientX : innerWidth / 2, y = ev ? ev.clientY : innerHeight / 3;
    p.style.left = `${Math.max(10, Math.min(innerWidth - p.offsetWidth - 10, x + 12))}px`;
    p.style.top = `${Math.max(10, Math.min(innerHeight - p.offsetHeight - 10, y - 20))}px`;
    $(".x-pop", p).focus({ preventScroll: true });
  }
  function closePop() { $("#pop").hidden = true; }
  $("#pop").addEventListener("click", (e) => { if (e.target.closest(".x-pop")) closePop(); });
  function popZone(p, ev) {
    const w = W(), z = zoneOf(p.z);
    openPop(`<p class="eyebrow">${esc(w.lZoningSub)} · ${esc(w.plan2013)}</p><h3 id="pop-h"><span class="sw" style="background:${esc(z ? z[1] : "#ddd")};box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)"></span>${esc(p.s || p.z)}</h3>
      <dl><dt>${esc(w.landUse)}</dt><dd>${esc(z ? z[2] : p.z)}<br><small>${esc(z ? z[3] : "")}</small></dd>
      ${p.far ? `<dt>${esc(w.far)}</dt><dd>${esc(p.far)}</dd>` : ""}${p.osr ? `<dt>${esc(w.osr)}</dt><dd>${esc(p.osr)}%</dd>` : ""}</dl>
      <p>${esc(w.zoneCert)}</p>`, ev);
  }
  function popOsm(p, ev) {
    const w = W();
    openPop(`<p class="eyebrow">${esc(w.kinds[p.k] || w.osmBuilding)}</p><h3 id="pop-h">${esc(p.n || w.osmBuilding)}</h3>
      <dl>${p.th && p.th !== p.n ? `<dt>ไทย</dt><dd>${esc(p.th)}</dd>` : ""}<dt>${esc(w.height)}</dt><dd>${p.h && !p.est ? `${esc(p.h)} m` : esc(w.heightEst)}</dd>
      ${p.lv ? `<dt>${esc(w.floors)}</dt><dd>${esc(p.lv)}</dd>` : ""}${p.y ? `<dt>${esc(w.built)}</dt><dd>${esc(p.y)}</dd>` : ""}${p.op ? `<dt>${esc(w.operator)}</dt><dd>${esc(p.op)}</dd>` : ""}</dl>
      <p>© OpenStreetMap contributors</p>`, ev);
  }
  /** A named building from the search: fly to it and open its card. */
  function showOsm(i, keepSheet) {
    const f = window.MY_BUILDINGS?.features[i]; if (!f || !map) return;
    const ring = f.geometry.type === "Polygon" ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
    const c = ring.reduce((a, p) => [a[0] + p[0] / ring.length, a[1] + p[1] / ring.length], [0, 0]);
    if (!ov.buildings && f.properties.k !== "built") { ov.buildings = true; paintOsm(); renderLayers(); }
    if (!wide() && !keepSheet) setSnap("peek");
    map.flyTo({ center: c, zoom: 16.2, pitch: tilt() ? 60 : 0, offset: offset(), duration: calm() ? 0 : 1600 });
    map.once("moveend", () => { const pt = map.project(c), r = map.getContainer().getBoundingClientRect(); popOsm(f.properties, { clientX: r.left + pt.x, clientY: r.top + pt.y }); });
  }

  function markPins() {
    for (const { el, id } of markers) { el.classList.toggle("on", id === selected || id === hovered); el.style.zIndex = id === selected || id === hovered ? 3 : ""; }
  }
  function drawPins() {
    renderCats(); renderStatus(); renderMetrics(); renderList(); paintShapes(); renderLegend();
    if (!map) return;
    for (const m of markers) m.marker.remove();
    markers = visibleItems().filter((i) => i.osm == null && Number.isFinite(+i.lat) && Number.isFinite(+i.lng)).map((it) => {
      const k = stageAt(it);
      const b = document.createElement("button");
      b.type = "button"; b.className = `pin${STAGES[k]?.dash ? " dash" : ""}`;
      b.style.setProperty("--ring", colorOf(it));
      b.innerHTML = `<span class="pin-l" aria-hidden="true">${esc(tx(it.title).split(/[:(,]/)[0].trim())}</span>`;
      b.setAttribute("aria-label", `${tx(it.title)}${k ? `, ${W().stages[k]}` : ""}`);
      b.addEventListener("click", (e) => { e.stopPropagation(); stopTour(); select(it.id); });
      b.addEventListener("pointerenter", () => hover(it.id)); b.addEventListener("pointerleave", () => hover(null));
      return { id: it.id, el: b, marker: new ml.Marker({ element: b }).setLngLat([+it.lng, +it.lat]).addTo(map) };
    });
    markPins();
  }
  /** Space taken by the controls, the ruler and (on phones) the sheet, so things land where you can see them. */
  const room = () => (wide() ? { left: 60, right: 80, top: 70, bottom: 130 } : { left: 24, right: 60, top: 70, bottom: Math.round(innerHeight - $("#panel").getBoundingClientRect().top) + 90 });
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
    map.flyTo({ center: [+it.lng, +it.lat], zoom: it.id === "bangkok-port" ? 13.9 : built || site ? 15.4 : 14.6, pitch: tilt() ? (built || site ? 62 : 50) : 0, bearing: tilt() ? cfg.bearing : 0, offset: offset(), duration });
  }
  function wholeCity() {
    if (!map) return;
    const b = new ml.LngLatBounds(); for (const i of visibleItems()) if (i.osm == null && Number.isFinite(+i.lng)) b.extend([+i.lng, +i.lat]);
    for (const f of fc(SHAPES.lines).features) for (const s of f.geometry.coordinates) for (const p of s) b.extend(p);
    if (!b.isEmpty()) map.fitBounds(b, { padding: room(), pitch: 0, bearing: 0, duration: calm() ? 0 : 1600 });
  }
  const showItem = (it) => { closeSheet(); setView("projects"); if (!visibleItems().some((x) => x.id === it.id)) { cat = "all"; stageOff = new Set(); query = ""; $("#q").value = ""; if (stageAt(it) === null) { year = THIS_YEAR; renderYear(); } drawPins(); } select(it.id); };

  // ---- layers panel and legend
  function renderLayers() {
    const w = W(), sw = (id, on, label, sub) => `<div class="sw-row"><span>${esc(label)}<small>${esc(sub)}</small></span><button type="button" class="switch" role="switch" aria-checked="${on}" data-ov="${id}" aria-label="${esc(label)}"></button></div>`;
    $("#layers").innerHTML = `<section>${sw("buildings", ov.buildings, w.lBuildings, w.lBuildingsSub)}</section>
      <section>${sw("zoning", ov.zoning, w.lZoning, w.lZoningSub)}
        ${ov.zoning ? `<div class="seg" role="group" aria-label="${esc(w.plan)}"><button type="button" data-plan="2013" aria-pressed="${ov.plan === "2013"}">${esc(w.p2013)}</button><button type="button" data-plan="draft" aria-pressed="${ov.plan === "draft"}">${esc(w.pDraft)}</button></div>
        ${ov.plan === "draft" ? `<p class="note">${esc(w.draftNone)} <a href="https://plan4bangkok.com/download/" target="_blank" rel="noopener">${esc(w.draftLink)} ↗</a></p>` : ""}
` : ""}</section>
      <section>${sw("satellite", ov.satellite, w.lSat, w.lSatSub)}</section>`;
  }
  let legendOpen = wide();
  function renderLegend() {
    const w = W(), box = $("#legend"), parts = [];
    $("#btn-legend").setAttribute("aria-expanded", String(legendOpen));
    box.hidden = !legendOpen;
    if (!legendOpen) return;
    const pool = allItems().filter((i) => stageAt(i) !== null && inCat(i));
    const used = ORDER.filter((k) => k && pool.some((i) => stageAt(i) === k) || stageOff.has(k));
    parts.push(`<section><h4 class="eyebrow">${esc(w.legendStatus)}${stageOff.size ? `<button type="button" data-lg="all">${esc(w.showAll)}</button>` : ""}</h4><ul>${used.filter(Boolean).map((k) => `<li><button type="button" data-lg-stage="${k}" aria-pressed="${!stageOff.has(k)}"><i style="background:${STAGES[k].dash ? "none" : STAGES[k].color};box-shadow:inset 0 0 0 2px ${STAGES[k].color}"></i>${esc(w.stages[k])}<b>${pool.filter((i) => stageAt(i) === k).length}</b></button></li>`).join("")}</ul></section>`);
    if (ov.buildings) parts.push(`<section><h4 class="eyebrow">${esc(w.legendOsm)}</h4><ul><li><button type="button" data-lg-cat="osm-sites" aria-pressed="${cat === "osm-sites"}"><i style="background:${OSM_COLORS.construction}"></i>${esc(w.kinds.construction)}</button></li><li><button type="button" data-lg-cat="osm-public" aria-pressed="${cat === "osm-public"}"><i style="background:${OSM_COLORS.public}"></i>${esc(w.kinds.public)}</button></li></ul></section>`);
    if (ov.zoning) parts.push(`<section><h4 class="eyebrow">${esc(w.lZoning)} · 2013${ov.zoneOnly ? `<button type="button" data-lg="zones">${esc(w.showAll)}</button>` : ""}</h4><ul>${ZONES.map(([codes, col, en]) => `<li><button type="button" data-lg-zone="${esc(codes.join(","))}" aria-pressed="${!ov.zoneOnly || ov.zoneOnly.join() === codes.join()}"><i style="background:${col};box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)"></i>${esc(en)}<b>${esc(codes[0].replace(/\.\d+$/, "."))}</b></button></li>`).join("")}</ul><p class="lnote">${esc(w.zoneOnly)}</p></section>`);
    box.innerHTML = parts.join("");
  }
  $("#legend").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.lgStage) { const k = b.dataset.lgStage; stageOff.has(k) ? stageOff.delete(k) : stageOff.add(k); drawPins(); }
    else if (b.dataset.lgCat) { cat = cat === b.dataset.lgCat ? "all" : b.dataset.lgCat; setView("projects"); drawPins(); }
    else if (b.dataset.lgZone) { const z = b.dataset.lgZone.split(","); ov.zoneOnly = ov.zoneOnly && ov.zoneOnly.join() === z.join() ? null : z; zoneFilter(); renderLegend(); }
    else if (b.dataset.lg === "all") { stageOff = new Set(); drawPins(); }
    else if (b.dataset.lg === "zones") { ov.zoneOnly = null; zoneFilter(); renderLegend(); }
    const again = b.dataset.lgStage ? `[data-lg-stage="${b.dataset.lgStage}"]` : b.dataset.lgZone ? `[data-lg-zone="${b.dataset.lgZone}"]` : b.dataset.lgCat ? `[data-lg-cat="${b.dataset.lgCat}"]` : null;
    if (again) $(again, $("#legend"))?.focus();
  });
  function zoneFilter() { if (map?.getLayer("zoning")) for (const l of ["zoning", "zoning-line"]) map.setFilter(l, ov.zoneOnly ? ["in", ["get", "z"], ["literal", ov.zoneOnly]] : null); }
  $("#btn-legend").addEventListener("click", () => { legendOpen = !legendOpen; renderLegend(); });

  $("#btn-layers").addEventListener("click", (e) => {
    const open = $("#layers").hidden; $("#layers").hidden = !open; e.currentTarget.setAttribute("aria-expanded", String(open));
    if (open) { renderLayers(); $("#layers button")?.focus(); }
  });
  $("#layers").addEventListener("click", async (e) => {
    const s = e.target.closest("[data-ov]"), p = e.target.closest("[data-plan]");
    if (s) {
      const k = s.dataset.ov;
      if (k === "zoning") await setZoning(!ov.zoning);
      else if (k === "satellite") { ov.satellite = !ov.satellite; setBasemap(); renderLayers(); }
      else { ov.buildings = !ov.buildings; paintOsm(); renderLayers(); renderLegend(); }
      $(`[data-ov="${k}"]`)?.focus();
    } else if (p) {
      ov.plan = p.dataset.plan;
      if (ov.plan === "draft") { cat = "zoning"; setView("projects"); drawPins(); }
      renderLayers(); $(`[data-plan="${ov.plan}"]`)?.focus();
    }
  });

  // ---- the year ruler: from 1990 to the last published opening date
  const lastYear = () => Math.max(THIS_YEAR + 1, ...allItems().map((i) => +i.year || 0));
  const pct = (y) => ((y - MIN_YEAR) / (lastYear() - MIN_YEAR)) * 100;
  function setYear(y) {
    year = y;
    $("#yr").value = y;
    renderYear(); drawPins(); paintOsm(); caption();
  }
  function renderYear() {
    const w = W(), max = lastYear(), r = $("#yr");
    r.min = MIN_YEAR; r.max = max; r.value = year;
    const marks = (y) => allItems().filter((i) => STAGES[i.stage] && (+i.year === y || +i.start === y || +i.end === y));
    const now = marks(year);
    const label = year === THIS_YEAR ? esc(w.slide) : now.length ? `${esc(year > THIS_YEAR ? w.dueThisYear : w.happened)} ${esc(now.map((i) => tx(i.title)).join(" · "))}` : year < THIS_YEAR ? esc(w.past) : esc(w.nothingDue);
    $("#yr-text").innerHTML = `<b>${year}</b>${label}`;
    r.setAttribute("aria-valuetext", $("#yr-text").textContent);
    let h = `<div class="fut" style="left:${pct(THIS_YEAR)}%"></div><div class="today" style="left:${pct(THIS_YEAR)}%" data-l="${esc(w.today)}"></div>`;
    for (let y = MIN_YEAR; y <= max; y++) {
      const major = y % 5 === 0;
      h += `<i class="${major ? "major" : ""}" style="left:${pct(y)}%"></i>`;
      if (major || y === max) h += `<span class="${y === MIN_YEAR || y === max ? "keep" : ""}" style="left:${pct(y)}%">${y}</span>`;
      const m = marks(y);
      if (m.length) h += `<button type="button" class="has${y === year ? " on" : ""}" data-y="${y}" style="left:${pct(y)}%" title="${y}: ${esc(m.map((i) => tx(i.title)).join(", "))}" aria-label="${y}: ${esc(m.map((i) => tx(i.title)).join(", "))}"></button>`;
    }
    $("#yr-ticks").innerHTML = h;
  }
  let playT = 0;
  function stopYears() { clearInterval(playT); playT = 0; $("#yr-play").innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" class="fillsvg"/></svg>'; $("#yr-play").setAttribute("aria-label", W().playYears); }
  $("#yr").addEventListener("input", (e) => { stopTour(); stopYears(); setYear(+e.target.value); });
  $("#yr-ticks").addEventListener("click", (e) => { const b = e.target.closest("[data-y]"); if (b) { stopTour(); stopYears(); setYear(+b.dataset.y); } });
  $("#yr-play").addEventListener("click", () => {
    if (playT) return stopYears();
    stopTour(); select(null); wholeCity();
    if (year >= lastYear()) setYear(MIN_YEAR);
    $("#yr-play").innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4h3v12H6zM11 4h3v12h-3z" class="fillsvg"/></svg>'; $("#yr-play").setAttribute("aria-label", W().pause);
    playT = setInterval(() => { if (year >= lastYear()) return stopYears(); setYear(year + 1); }, 850);
  });

  // ---- the tour: flies from project to project by itself
  let tourT = 0, tourI = -1;
  function stopTour() {
    if (!tourT) return;
    clearTimeout(tourT); tourT = 0; map?.stop();
    $("#btn-tour").setAttribute("aria-pressed", "false");
  }
  function startTour() {
    const stops = visibleItems().filter((i) => i.osm == null && STAGES[i.stage] && Number.isFinite(+i.lat));
    if (!map || !stops.length) return;
    closeSheet(); stopYears();
    $("#btn-tour").setAttribute("aria-pressed", "true");
    if (!wide()) setSnap("peek");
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
  $("#btn-tour").addEventListener("click", () => (tourT ? stopTour() : startTour()));

  // ---- light and dark
  $("#theme-btn").addEventListener("click", () => {
    theme = dark() ? "light" : "dark"; try { localStorage.setItem("bdw-theme", theme); } catch {}
    applyLook(); setBasemap();
  });

  // ---- wide screens: close, reopen and resize the ledger
  const resizeMap = () => map?.resize();
  function setSide(open) {
    document.body.classList.toggle("side-closed", !open);
    $("#side-open").hidden = open;
    $("#side-open-t").textContent = W().ledgerBtn(visibleItems().filter((i) => i.osm == null).length);
    try { localStorage.setItem("bdw-side", open ? "open" : "closed"); } catch {}
    setTimeout(resizeMap, 320);
    (open ? $("#side-close") : $("#side-open")).focus({ preventScroll: true });
  }
  $("#side-close").addEventListener("click", () => setSide(false));
  $("#side-open").addEventListener("click", () => setSide(true));
  (function resizer() {
    const r = $("#resizer"), root = document.documentElement;
    const setW = (px) => { const v = Math.round(Math.max(340, Math.min(Math.min(720, innerWidth - 420), px))); root.style.setProperty("--side", `${v}px`); try { localStorage.setItem("bdw-side-w", v); } catch {} requestAnimationFrame(resizeMap); };
    try { const v = +localStorage.getItem("bdw-side-w"); if (v) root.style.setProperty("--side", `${v}px`); } catch {}
    r.addEventListener("pointerdown", (e) => { r.setPointerCapture(e.pointerId); document.body.classList.add("resizing"); });
    r.addEventListener("pointermove", (e) => { if (document.body.classList.contains("resizing")) setW(e.clientX); });
    const done = () => document.body.classList.remove("resizing");
    r.addEventListener("pointerup", done); r.addEventListener("pointercancel", done);
    r.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setW($("#panel").getBoundingClientRect().width + (e.key === "ArrowRight" ? 24 : -24)); } });
  })();
  try { if (localStorage.getItem("bdw-side") === "closed" && wide()) { document.body.classList.add("side-closed"); $("#side-open").hidden = false; } } catch {}

  // ---- phones: drag the ledger up and down
  const SNAPS = ["peek", "half", "full"];
  function setSnap(s) { $("#panel").dataset.snap = s; $("#panel").style.removeProperty("--sheet-h"); }
  (function sheetDrag() {
    const panel = $("#panel");
    let y0 = 0, h0 = 0, moved = false, on = false;
    const start = (e) => { if (wide() || e.target.closest("button:not(#grab), a, input")) return; on = true; moved = false; y0 = e.clientY; h0 = panel.getBoundingClientRect().height; panel.classList.add("dragging"); e.currentTarget.setPointerCapture?.(e.pointerId); };
    const move = (e) => { if (!on) return; const dy = y0 - e.clientY; if (Math.abs(dy) > 4) moved = true; panel.style.setProperty("--sheet-h", `${Math.max(120, Math.min(innerHeight - 40, h0 + dy))}px`); };
    const end = (e) => {
      if (!on) return; on = false; panel.classList.remove("dragging");
      if (!moved) { if (e.currentTarget.id === "grab") setSnap(SNAPS[(SNAPS.indexOf(panel.dataset.snap) + 1) % 3]); else panel.style.removeProperty("--sheet-h"); return; }
      const h = panel.getBoundingClientRect().height;
      const px = SNAPS.map((s) => { panel.dataset.snap = s; panel.style.removeProperty("--sheet-h"); return [s, panel.getBoundingClientRect().height]; });
      setSnap(px.reduce((a, b) => (Math.abs(b[1] - h) < Math.abs(a[1] - h) ? b : a))[0]);
    };
    for (const el of [$("#grab"), $(".mast"), $("#metrics")]) { el.addEventListener("pointerdown", start); el.addEventListener("pointermove", move); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end); }
    $("#grab").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSnap(SNAPS[(SNAPS.indexOf(panel.dataset.snap) + 1) % 3]); } });
  })();

  // ---- the editor sheet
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
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }
  $("#sheet-close").addEventListener("click", closeSheet);

  // ---- search: filters the ledger and the map while you type
  $("#q").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); stopTour(); drawPins(); });
  $("#search").addEventListener("submit", (e) => { e.preventDefault(); const it = visibleItems()[0]; if (it) select(it.id); else { const b = $("#found [data-osm]"); if (b) showOsm(+b.dataset.osm); } });

  // ---- language and map buttons
  $("#btn-3d").addEventListener("click", (e) => {
    const on = !tilt(); e.currentTarget.setAttribute("aria-pressed", String(on)); stopTour();
    map?.easeTo({ pitch: on ? 60 : 0, bearing: on ? cfg.bearing : 0, duration: calm() ? 0 : 900 });
  });
  $("#btn-city").addEventListener("click", () => { stopTour(); select(null); wholeCity(); });
  $("#lang").addEventListener("click", () => {
    const i = cfg.languages.indexOf(lang);
    lang = cfg.languages[(i + 1) % cfg.languages.length];
    refreshAll(); if (view !== "projects") setView(view);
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
    if (!wide()) setSnap("peek");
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
  const ED_TABS = [["pins", "Projects"], ["ai", "🤖 Use your AI"], ["layers", "Categories"], ["status", "Status"], ["lists", "Dates · News · About"], ["look", "Look"], ["file", "Save / load"]];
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
      body = `<div class="btns"><button type="button" class="btn" data-act="add-pin">＋ Add a project or pin</button></div>
        <ul class="rows">${cfg.items.map((it) => `<li><span><b>${esc(tx(it.title) || "Untitled")}</b><small>${esc(tx(layerOf(it.layer)?.name) || it.layer || "no category")} · ${esc(WORDS.en.stages[it.stage] || "not a project")}${it.year ? ` · ${esc(it.year)}` : ""}</small></span><button type="button" class="go" data-act="edit-item" data-id="${esc(it.id)}">Edit</button></li>`).join("") || `<li>Nothing yet.</li>`}</ul>
        ${sheetItems.length ? `<p class="hint">+ ${sheetItems.length} rows from your live sheet (edit those in the sheet).</p>` : ""}`;
    } else if (edTab === "layers") {
      body = `<p class="hint">Each category is a tab above the ledger. The id is how projects (and sheet rows) say which category they're in. The colour is used in the cost breakdown.</p>` +
        cfg.layers.map((l, i) => `<div class="grp"><div class="grp-h"><b>${esc(l.icon || "")} ${esc(tx(l.name) || l.id)}</b><button type="button" class="x" data-act="del" data-list="layers" data-i="${i}" aria-label="Remove category">✕</button></div>
          <div class="row4">${field("Id", `layers.${i}.id`, l.id)}${field("Icon", `layers.${i}.icon`, l.icon, "text", 'maxlength="4"')}<label>Colour <input type="color" data-path="layers.${i}.color" value="${esc(l.color || "#3d5a80")}"></label></div>
          ${biField("Name", `layers.${i}.name`, l.name)}</div>`).join("") +
        `<div class="btns"><button type="button" class="btn ghost" data-act="add" data-list="layers">＋ Add a category</button></div>`;
    } else if (edTab === "status") {
      body = `<div class="form">${levelSelect("status.level", cfg.status.level)}${biField("Message", "status.message", cfg.status.message)}
        <p class="hint">The line at the top of the ledger. Leave the message empty to hide it.</p></div>`;
    } else if (edTab === "lists") {
      const list = (key, title, render) => `<h3>${title}</h3>` + cfg[key].map((x, i) => `<div class="grp"><div class="grp-h"><b>#${i + 1}</b><button type="button" class="x" data-act="del" data-list="${key}" data-i="${i}" aria-label="Remove">✕</button></div>${render(x, i)}</div>`).join("") +
        `<div class="btns"><button type="button" class="btn ghost small" data-act="add" data-list="${key}">＋ Add</button></div>`;
      body = list("dates", "Dates to count down to", (d, i) => biField("What happens", `dates.${i}.title`, d.title) + `<div class="row2">${field("Date", `dates.${i}.date`, d.date, "date")}<label>Project <select data-path="dates.${i}.item"><option value="">None</option>${cfg.items.map((it) => `<option value="${esc(it.id)}"${it.id === d.item ? " selected" : ""}>${esc(tx(it.title))}</option>`).join("")}</select></label></div>`) +
        list("hotlines", "Useful numbers", (h, i) => biField("Name", `hotlines.${i}.name`, h.name) + field("Phone", `hotlines.${i}.phone`, h.phone, "tel")) +
        list("news", "News", (n, i) => biField("Headline", `news.${i}.title`, n.title) + `<div class="row2">${field("Time", `news.${i}.time`, n.time, "datetime-local")}${field("Link", `news.${i}.link`, n.link, "url")}</div>`) +
        list("faq", "Questions and answers", (f, i) => biField("Question", `faq.${i}.q`, f.q) + biField("Answer", `faq.${i}.a`, f.a, { area: true })) +
        list("links", "Links", (k, i) => biField("Label", `links.${i}.label`, k.label) + field("Address", `links.${i}.url`, k.url, "url"));
    } else if (edTab === "look") {
      body = `<div class="form">${biField("Name", "name", cfg.name)}${biField("Tagline", "tagline", cfg.tagline)}
        ${field("Logo (emoji, or a link to an image)", "logo", cfg.logo)}
        <label>Languages <select data-path="languages"><option value="en"${cfg.languages.join() === "en" ? " selected" : ""}>English only</option><option value="th"${cfg.languages.join() === "th" ? " selected" : ""}>ไทย only</option><option value="en,th"${cfg.languages.join() === "en,th" ? " selected" : ""}>English + ไทย</option><option value="th,en"${cfg.languages.join() === "th,en" ? " selected" : ""}>ไทย + English</option></select></label>
        <div class="row4"><label>Paper <input type="color" data-path="colors.background" value="${esc(cfg.colors.background)}"></label><label>Ledger <input type="color" data-path="colors.panel" value="${esc(cfg.colors.panel)}"></label><label>Accent <input type="color" data-path="colors.accent" value="${esc(cfg.colors.accent)}"></label><label>Buttons <input type="color" data-path="colors.action" value="${esc(cfg.colors.action)}"></label></div>
        ${field("Body font (Google Fonts name)", "font", cfg.font)}
        <label>Map style <select data-path="basemap">${["light", "dark", "streets"].map((b) => `<option${cfg.basemap === b ? " selected" : ""}>${b}</option>`).join("")}</select></label>
        ${field("Mapbox public token (starts with pk.)", "mapboxToken", cfg.mapboxToken, "text", 'autocomplete="off" spellcheck="false"')}
        <p class="hint">Use a public token limited to your website's address. Never paste a secret one (sk.). Refresh the page after changing it.</p>
        <button type="button" class="btn ghost" data-act="set-center">📍 Use the current map view as the start view</button>
        <h3>Live data from a Google Sheet (optional)</h3>
        <p class="hint">In Google Sheets: File → Share → Publish to web → choose CSV → copy the link. Columns: ${COLS.join(", ")}.</p>
        ${field("Published CSV link", "sheetCsvUrl", cfg.sheetCsvUrl, "url")}${field("Reload every (minutes)", "refreshMinutes", cfg.refreshMinutes, "number", 'min="1"')}
        <button type="button" class="btn ghost" data-act="reload-sheet">↻ Load the sheet now</button></div>`;
    } else if (edTab === "ai") {
      body = `<p class="hint">Let ChatGPT, Claude, Gemini or any AI chat make the changes for you.</p>
        <label>1. Say what you want <textarea id="ai-ask" rows="3" placeholder="e.g. Add the MRT Pink Line (opened 2023) and the Bangkok Mass Transit projects of the 1990s that were cancelled, with sources">${esc(aiAsk)}</textarea></label>
        <button type="button" class="btn" data-act="ai-copy">📋 2. Copy the request for your AI</button>
        <p class="hint">3. Paste it into your AI chat. It answers with your updated dashboard in a code block.</p>
        <label>4. Paste the AI's whole answer here <textarea id="ai-answer" rows="5" placeholder="Paste the AI's reply (the code block is enough)"></textarea></label>
        <button type="button" class="btn" data-act="ai-apply">✓ 5. Apply it to my dashboard</button>
        <p class="hint">Not happy? <b>Save / load → Undo all browser edits</b> goes back to your file. Using an AI that can open this folder (Claude Code, Codex, Cursor, Copilot)? Just ask it: the folder's <b>AGENTS.md</b> tells it how this works.</p>`;
    } else if (edTab === "file") {
      body = `<p class="hint">Edits are saved in this browser only. To keep them for good or share the dashboard, download <b>my-dashboard.js</b> and put it in this folder in place of the old one.</p>
        <div class="btns"><button type="button" class="btn" data-act="dl-js">⬇ Download my-dashboard.js</button>
        <button type="button" class="btn ghost" data-act="dl-cfg">⬇ Everything as JSON</button>
        <label class="btn ghost">⬆ Load JSON or CSV<input type="file" id="up" accept=".json,.csv" hidden></label></div>
        <p class="hint">A CSV replaces your projects (columns: ${COLS.join(", ")}). A JSON from “Everything as JSON” replaces everything.</p>
        <div class="btns"><button type="button" class="btn ghost" data-act="blank">Start blank (remove all projects)</button>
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
      if (cat === old) cat = v;
    }
    setPath(path, v, el.dataset.lang);
    save();
    if (path === "languages") { if (!cfg.languages.includes(lang)) lang = cfg.languages[0]; openEditor(); }
    if (path === "basemap") setBasemap();
    applyLook(); renderStatus(); drawPins(); renderYear();
  });

  // ---- one project or pin
  const intOrBlank = (v) => parseInt(v, 10) || "";
  const extras = (f) => ({ stage: f.stage.value, progress: f.progress.value.trim(), opens: f.opens.value.trim(), start: intOrBlank(f.start.value), year: intOrBlank(f.year.value), end: intOrBlank(f.end.value), value: f.value.value.trim(), impact: f.impact.value.trim(), km: parseFloat(f.km.value) || "" });
  function openItemForm(id, ll, keep) {
    const base = id ? cfg.items.find((x) => x.id === id) : null;
    const it = keep ? { ...keep, lat: ll.lat, lng: ll.lng } : base || { layer: cfg.layers[0]?.id || "", level: "normal", lat: ll?.lat, lng: ll?.lng, time: new Date().toISOString().slice(0, 16) };
    if (!it) return;
    edit = true;
    const draft = clone(it);
    const html = `<h2 id="sheet-h">${id ? "Edit project" : "New project"}</h2><form class="form" id="item-form">
      ${cfg.languages.map((l) => `<label>Title${cfg.languages.length > 1 ? ` (${l.toUpperCase()})` : ""}${l === cfg.languages[0] ? " *" : ""} <input name="title-${l}" value="${esc(typeof draft.title === "object" ? draft.title?.[l] ?? "" : l === cfg.languages[0] ? draft.title ?? "" : "")}"${l === cfg.languages[0] ? " required" : ""}></label>`).join("")}
      <div class="row2"><label>Category <select name="layer">${cfg.layers.map((l) => `<option value="${esc(l.id)}"${l.id === draft.layer ? " selected" : ""}>${esc(tx(l.name) || l.id)}</option>`).join("")}</select></label>
      <label>Status <select name="stage"><option value="">None (not a project)</option>${Object.keys(STAGES).map((k) => `<option value="${k}"${k === draft.stage ? " selected" : ""}>${esc(WORDS.en.stages[k])}</option>`).join("")}</select></label></div>
      <div class="row3"><label>Start year <input name="start" inputmode="numeric" value="${esc(draft.start ?? "")}" placeholder="2019"></label><label>Opened / due, year <input name="year" inputmode="numeric" value="${esc(draft.year ?? "")}" placeholder="2030"></label><label>Stopped / demolished <input name="end" inputmode="numeric" value="${esc(draft.end ?? "")}" placeholder="1997"></label></div>
      <label>Progress (published figures only) <input name="progress" value="${esc(tx(draft.progress))}" placeholder="Civil works 40%, Train systems 8%"></label>
      <label>Opening date, in words <input name="opens" value="${esc(tx(draft.opens))}" placeholder="Targeted for July 2030"></label>
      <div class="row3"><label>Cost <input name="value" value="${esc(tx(draft.value))}" placeholder="THB 83bn"></label><label>Economic impact (published) <input name="impact" value="${esc(tx(draft.impact))}" placeholder="THB 40bn a year"></label><label>New rail, km <input name="km" inputmode="decimal" value="${esc(draft.km ?? "")}"></label></div>
      <div class="row2"><label>Latitude <input name="lat" inputmode="decimal" value="${esc(draft.lat ?? "")}" required></label><label>Longitude <input name="lng" inputmode="decimal" value="${esc(draft.lng ?? "")}" required></label></div>
      <button type="button" class="btn ghost small" data-act="repick">🎯 Pick on the map</button>
      <div class="row2"><label>Level <select name="level">${LEVELS.map((l) => `<option value="${l}"${l === (draft.level || "normal") ? " selected" : ""}>${esc(WORDS.en.levels[l])}</option>`).join("")}</select></label><label>Reported <input type="datetime-local" name="time" value="${esc((draft.time || "").slice(0, 16))}"></label></div>
      <label>Note <textarea name="note" rows="3">${esc(tx(draft.note))}</textarea></label>
      <div class="row2"><label>Source <input name="source" value="${esc(tx(draft.source))}"></label><label>Link <input type="url" name="link" value="${esc(draft.link || "")}"></label></div>
      <input type="hidden" name="icon" value="${esc(draft.icon || "")}">
      <div class="btns">${id ? `<button type="button" class="btn danger" data-act="del-item" data-id="${esc(id)}">Delete</button>` : ""}<button type="button" class="btn ghost" data-act="back">Cancel</button><button type="submit" class="btn">Save</button></div>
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
      save(); drawPins(); renderYear(); toast("Saved."); showItem(target);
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
  // ---- actions (buttons inside the sheet, the views and search results)
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const act = b.dataset.act, id = b.dataset.id;
    const find = (x) => allItems().find((i) => i.id === x);
    if (act === "reset-view") { cat = "all"; stageOff = new Set(); query = ""; $("#q").value = ""; if (year !== THIS_YEAR) { year = THIS_YEAR; renderYear(); paintOsm(); } drawPins(); }
    else if (act === "show") { const it = find(id); if (it) showItem(it); }
    else if (act === "edit-item") openItemForm(id);
    else if (act === "add-pin") startPick((ll) => openItemForm(null, ll));
    else if (act === "back") openEditor("pins");
    else if (act === "del-item") { if (confirm("Delete this project?")) { cfg.items = cfg.items.filter((x) => x.id !== id); save(); drawPins(); openEditor("pins"); } }
    else if (act === "add") {
      const key = b.dataset.list;
      const blank = { layers: { id: "category-" + (cfg.layers.length + 1), name: "New category", icon: "⭐", color: "#3d5a80" }, dates: { date: new Date().toISOString().slice(0, 10), title: "", item: "" }, hotlines: { name: "", phone: "" }, news: { title: "", time: new Date().toISOString().slice(0, 16), link: "" }, faq: { q: "", a: "" }, links: { label: "", url: "" } }[key];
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
        cat = "all"; stageOff = new Set(); save(); refreshAll(); setBasemap(); loadSheet(false);
        if (map) map.jumpTo({ center: [cfg.center[1], cfg.center[0]], zoom: cfg.zoom, pitch: cfg.pitch, bearing: cfg.bearing });
        openEditor("ai"); toast(`Applied: ${cfg.items.length} projects, ${cfg.layers.length} categories. Download my-dashboard.js to keep it.`);
      } catch (err) { toast("Couldn't use that answer: " + err.message + ". Ask the AI for the whole JSON in one code block."); }
    }
    else if (act === "dl-cfg") download("dashboard.json", JSON.stringify(cfg, null, 2), "application/json");
    else if (act === "dl-json") download("data.json", JSON.stringify(allItems(), null, 2), "application/json");
    else if (act === "dl-csv") download("data.csv", toCsv(allItems()), "text/csv");
    else if (act === "blank") { if (confirm("Remove all projects?")) { cfg.items = []; save(); drawPins(); openEditor(); } }
    else if (act === "reset") { if (confirm("Throw away the edits saved in this browser?")) { try { localStorage.removeItem(KEY); } catch {} cfg = clone(FILE); normalise(cfg); lang = cfg.languages[0]; cat = "all"; refreshAll(); setBasemap(); openEditor(); toast("Back to my-dashboard.js."); } }
  });
  sheet.addEventListener("click", (e) => {
    const t = e.target.closest("[data-edtab]"); if (t) openEditor(t.dataset.edtab);
  });
  sheet.addEventListener("change", async (e) => {
    if (e.target.id !== "up") return;
    const f = e.target.files[0]; if (!f) return;
    const text = await f.text();
    try {
      if (/\.csv$/i.test(f.name)) { const rows = csvItems(text); if (!confirm(`Replace your ${cfg.items.length} projects with ${rows.length} from the file?`)) return; cfg.items = rows; }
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
  const COLS = ["id", "layer", "title", "lat", "lng", "stage", "progress", "opens", "start", "year", "end", "value", "impact", "km", "level", "note", "time", "source", "link", "icon"];
  const TEXT_COLS = ["title", "note", "source", "progress", "opens", "value", "impact"];
  const cell = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  function toCsv(items) { return [COLS.join(","), ...items.map((i) => COLS.map((k) => cell(TEXT_COLS.includes(k) ? tx(i[k]) : i[k])).join(","))].join("\n"); }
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
    return parseCsv(text).map((o) => ({ ...o, id: o.id || uid(), lat: parseFloat(o.lat ?? o.latitude), lng: parseFloat(o.lng ?? o.lon ?? o.longitude), level: LEVELS.includes((o.level || "").toLowerCase()) ? o.level.toLowerCase() : "normal",
      stage: STAGES[(o.stage || "").toLowerCase()] ? o.stage.toLowerCase() : "", start: intOrBlank(o.start), year: intOrBlank(o.year), end: intOrBlank(o.end) }))
      .filter((o) => Number.isFinite(o.lat) && Number.isFinite(o.lng));
  }

  // ---- "Use your AI": a copy-paste round trip with any AI chat
  function aiPrompt(ask) {
    return `You are helping me edit "${tx(cfg.name) || "a live map dashboard"}", an atlas of building projects made from the "Live dashboard" template.
Its content is the JSON below. Change it to do what I ask, then reply with the WHOLE updated JSON in ONE \`\`\`json code block. Valid JSON only: no comments, no trailing commas, no "..." placeholders.

WHAT I WANT:
${ask}

RULES:
- Keep the same structure and field names. Don't remove things I didn't ask about.
- Text can be a plain string, or one per language like {"en": "Road closed", "th": "ถนนปิด"}. "languages" lists the languages in use, e.g. ["en"] or ["en","th"] (first = default). When there are two, give every text both.
- "layers": the categories (ledger tabs). Each {"id": "short-id", "name": text, "icon": "emoji", "color": "#hex"}.
- "items": the projects. Each needs "id" (unique), "layer" (a layer id), "title", "lat" and "lng" (numbers). Optional: "level" ("normal" | "watch" | "warning" | "severe"), "note", "time" (the date of the source, "YYYY-MM-DDTHH:MM"; use T00:00 when only the date is known), "source", "link", "icon".
- Projects also have: "stage" ("planned" | "construction" | "closed" (closed for works) | "open" (finished) | "stalled" (stopped or abandoned) | "demolished"), "start" (year work began, a number), "year" (year it opened or is due to open, a number), "end" (year it stopped or was demolished, a number), "progress" (published figures only, like "Civil works 40%, Train systems 8%"), "opens" (the date in words), "value" (published cost, like "THB 83bn"), "impact" (a published economic-impact estimate, like "THB 40bn a year"), "km" (length of new rail, a number). Never estimate these: leave them out if no one published them. Keep each "id": building outlines are matched by it.
- "dates": [{"date": "YYYY-MM-DD", "title": text, "item": a project's id}], shown as a countdown.
- "status": {"level": one of the four levels, "message": text} is the line at the top of the ledger.
- "hotlines" [{name, phone}], "news" [{title, time, link}], "faq" [{q, a}], "links" [{label, url}].
- "colors": background, panel, accent, action as "#hex". "font": a Google Fonts name. "basemap": "light", "dark" or "streets". "center": [latitude, longitude], "zoom", "pitch" and "bearing": numbers. Leave "mapboxToken" as it is.
- "sheetCsvUrl": a published Google Sheet CSV link, or "".
- Use real, accurate coordinates. Don't invent facts. Give a source and link for every project. If you aren't sure of something, leave it out and tell me after the code block what to check.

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
      drawPins(); renderYear();
      if (say) toast(`Loaded ${sheetItems.length} rows from the sheet.`);
    } catch (err) { if (say) toast("Couldn't load the sheet. Is it published to the web as CSV?"); }
    sheetTimer = setTimeout(loadSheet, Math.max(1, +cfg.refreshMinutes || 5) * 60000);
  }

  let toastT;
  function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3500); }

  function refreshAll() { applyLook(); drawPins(); renderYear(); renderLayers(); renderSort(); caption(); $("#side-open-t").textContent = W().ledgerBtn(visibleItems().filter((i) => i.osm == null).length); }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#picking").hidden) endPick(false); else if (!$("#pop").hidden) closePop(); else if (!$("#layers").hidden) $("#btn-layers").click(); else if (tourT) stopTour(); else if (!sheet.hidden) closeSheet(); else if (selected) select(null);
  });
  refreshAll();
  addEventListener("resize", () => { renderYear(); renderLegend(); });
  startMap();
  loadSheet(false);
})();
