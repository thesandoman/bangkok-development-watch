/*
 * Discover map template: reads window.MY_MAP (my-places.js), draws the map and the
 * list, and runs the on-page editor. Browser edits are kept in localStorage until
 * you download a new my-places.js. No build step, no server needed.
 */
(function () {
  "use strict";
  const KEY = "discover-map-template:v1";
  const FILE = JSON.parse(JSON.stringify(window.MY_MAP || {}));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const uid = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  // ---- data: the file, unless this browser has saved edits
  let cfg = load() || clone(FILE);
  normalise(cfg);
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function load() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { toast("This browser won't save edits here. Download the file to keep them."); } }
  function normalise(c) {
    c.colors = Object.assign({ brand: "#0f6b5c", highlight: "#c08a1e", background: "#faf7f2" }, c.colors);
    c.categories = Array.isArray(c.categories) ? c.categories : [];
    c.places = Array.isArray(c.places) ? c.places : [];
    c.center = Array.isArray(c.center) ? c.center : [13.7563, 100.5018];
    c.zoom = Number(c.zoom) || 11;
    for (const p of c.places) if (!p.id) p.id = uid();
  }

  // ---- where a place goes: its own lat/lng, else the coordinates inside its map link
  function position(p) {
    const lat = parseFloat(p.lat), lng = parseFloat(p.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
    const c = p.mapLink && window.SVMap.coordsFromMapUrl(p.mapLink);
    return c ? { lat: c.lat, lng: c.lng } : null;
  }
  const catOf = (id) => cfg.categories.find((c) => c.id === id);

  function toPoint(p) {
    const at = position(p);
    if (!at) return null;
    const badges = [];
    if (p.full) badges.push({ text: cfg.lang === "th" ? "เต็มแล้ว" : "Full", tone: "warn" });
    if (p.free) badges.push({ text: cfg.lang === "th" ? "ฟรี" : "Free", tone: "ok" });
    if (p.price) badges.push({ text: p.price });
    return {
      id: p.id, lat: at.lat, lng: at.lng, title: p.title || "Untitled",
      icon: p.icon || catOf(p.category)?.icon || "📍",
      tags: p.category ? [p.category] : [], href: p.link || undefined, image: p.image || undefined,
      lines: [p.when, p.where, p.note].filter(Boolean), badges,
      precision: p.area ? "area" : "exact", highlight: !!p.featured, muted: !!p.full, free: !!p.free,
    };
  }

  // ---- page
  let mapApi = null, building = 0;
  function applyLook() {
    const r = document.documentElement.style;
    r.setProperty("--brand", cfg.colors.brand);
    r.setProperty("--highlight", cfg.colors.highlight);
    if (cfg.colors.background) r.setProperty("--bg", cfg.colors.background);
    const font = (cfg.font || "").trim();
    if (font) {
      r.setProperty("--font", `"${font}", system-ui, sans-serif`);
      const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font).replace(/%20/g, "+")}:wght@400;600;700&display=swap`;
      let l = $("#gfont");
      if (!l) { l = document.createElement("link"); l.id = "gfont"; l.rel = "stylesheet"; document.head.appendChild(l); }
      if (l.href !== href) l.href = href;
    }
    document.documentElement.lang = cfg.lang === "th" ? "th" : "en";
    $("#title").textContent = cfg.title || "";
    $("#intro").textContent = cfg.intro || "";
    document.title = cfg.title || "Discover Map";
  }

  async function render({ rebuild = false } = {}) {
    applyLook();
    const points = cfg.places.map(toPoint).filter(Boolean);
    const missing = cfg.places.filter((p) => !position(p));
    $("#unplaced").hidden = !missing.length;
    $("#unplaced").textContent = missing.length ? `Not on the map yet (no position): ${missing.map((p) => p.title || "Untitled").join(", ")}` : "";
    renderList();
    if (mapApi && !rebuild) { mapApi.setPoints(points, { refit: false }); return; }
    const mine = ++building;
    mapApi?.destroy();
    const extra = cfg.showFreeChip ? [{ value: "__free", label: cfg.lang === "th" ? "ฟรี" : "Free", icon: "💸", test: (p) => p.free }] : [];
    const next = await window.SVMap.createMap($("#map"), {
      lang: cfg.lang === "th" ? "th" : "en",
      center: cfg.center, zoom: cfg.zoom, points,
      chips: cfg.categories.map((c) => ({ value: c.id, label: c.label || c.id, icon: c.icon })),
      extraChips: extra,
      legend: [{ kind: "exact" }, { kind: "area" }, { kind: "highlight", label: cfg.lang === "th" ? "แนะนำ" : "Featured" }],
      skipHref: "#list",
    });
    if (mine !== building) return;
    mapApi = next;
    mapApi.map?.on("click", (e) => { if (picking) finishPick(e.lngLat); });
  }

  function renderList() {
    const list = $("#list");
    if (!cfg.places.length) { list.innerHTML = `<p class="empty">No places yet. Press ✎ Edit → Add a place.</p>`; return; }
    list.innerHTML = cfg.places.map((p) => {
      const c = catOf(p.category);
      const media = p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : `<span class="ic" aria-hidden="true">${esc(p.icon || c?.icon || "📍")}</span>`;
      const tags = [c ? `<span class="tag">${esc(c.icon || "")} ${esc(c.label)}</span>` : "", p.free ? `<span class="tag ok">Free</span>` : "", p.price ? `<span class="tag">${esc(p.price)}</span>` : "", p.full ? `<span class="tag warn">Full</span>` : ""].join("");
      const body = `${media}<span><b>${esc(p.title || "Untitled")}</b>${[p.when, p.where].filter(Boolean).map((x) => `<small>${esc(x)}</small>`).join("")}${p.note ? `<small>${esc(p.note)}</small>` : ""}${tags}</span>`;
      const cls = `card${p.full ? " full" : ""}`;
      return p.link ? `<a class="${cls}" href="${esc(p.link)}" target="_blank" rel="noopener">${body}</a>` : `<div class="${cls}">${body}</div>`;
    }).join("");
  }

  // ---- map / list switch
  $(".switch").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]"); if (!b) return;
    $$(".switch button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    document.body.classList.toggle("view-list", b.dataset.view === "list");
  });

  // ---- editor
  const editor = $("#editor");
  $("#edit-btn").addEventListener("click", () => { editor.hidden = false; fillEditor(); $("#ed-close").focus(); });
  $("#ed-close").addEventListener("click", () => { editor.hidden = true; $("#edit-btn").focus(); });
  $(".ed-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    $$(".ed-tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    $$(".ed-pane").forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.tab));
  });

  function fillEditor() {
    $("#ed-places").innerHTML = cfg.places.map((p) => `<li><span>${esc(p.icon || catOf(p.category)?.icon || "📍")} ${esc(p.title || "Untitled")}</span>${position(p) ? "" : "<em>no position</em>"}<button type="button" data-edit="${esc(p.id)}">Edit</button></li>`).join("") || `<li><span>No places yet.</span></li>`;
    $("#ed-cats").innerHTML = cfg.categories.map((c, i) => `<div class="cat-row" data-i="${i}"><input aria-label="Icon" data-k="icon" value="${esc(c.icon || "")}" maxlength="4"><input aria-label="Id" data-k="id" value="${esc(c.id)}"><input aria-label="Label" data-k="label" value="${esc(c.label || "")}"><button type="button" data-delcat="${i}" aria-label="Remove category">✕</button></div>`).join("");
    $("#f-free").checked = !!cfg.showFreeChip;
    $("#f-title").value = cfg.title || ""; $("#f-intro").value = cfg.intro || ""; $("#f-lang").value = cfg.lang === "th" ? "th" : "en";
    $("#f-brand").value = cfg.colors.brand; $("#f-highlight").value = cfg.colors.highlight; $("#f-bg").value = cfg.colors.background || "#faf7f2";
    $("#f-font").value = cfg.font || "";
  }
  function changed(opts) { save(); render(opts); fillEditor(); }

  $("#ed-places").addEventListener("click", (e) => { const b = e.target.closest("[data-edit]"); if (b) openPlace(b.dataset.edit); });
  $("#add-place").addEventListener("click", () => openPlace(null));

  $("#ed-cats").addEventListener("change", (e) => {
    const row = e.target.closest(".cat-row"); if (!row) return;
    const c = cfg.categories[+row.dataset.i], k = e.target.dataset.k, old = c.id;
    c[k] = k === "id" ? e.target.value.trim().replace(/\s+/g, "-").toLowerCase() : e.target.value;
    if (k === "id") for (const p of cfg.places) if (p.category === old) p.category = c.id;
    changed({ rebuild: true });
  });
  $("#ed-cats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-delcat]"); if (!b) return;
    cfg.categories.splice(+b.dataset.delcat, 1); changed({ rebuild: true });
  });
  $("#add-cat").addEventListener("click", () => { cfg.categories.push({ id: "new-" + (cfg.categories.length + 1), label: "New category", icon: "⭐" }); changed({ rebuild: true }); });
  $("#f-free").addEventListener("change", (e) => { cfg.showFreeChip = e.target.checked; changed({ rebuild: true }); });
  for (const [id, set] of [["#f-title", (v) => (cfg.title = v)], ["#f-intro", (v) => (cfg.intro = v)], ["#f-font", (v) => (cfg.font = v)],
    ["#f-brand", (v) => (cfg.colors.brand = v)], ["#f-highlight", (v) => (cfg.colors.highlight = v)], ["#f-bg", (v) => (cfg.colors.background = v)]]) {
    $(id).addEventListener("input", (e) => { set(e.target.value); save(); applyLook(); });
  }
  $("#f-lang").addEventListener("change", (e) => { cfg.lang = e.target.value; changed({ rebuild: true }); });
  $("#f-center").addEventListener("click", () => {
    const m = mapApi?.map; if (!m) return toast("The map hasn't loaded yet.");
    const c = m.getCenter(); cfg.center = [+c.lat.toFixed(5), +c.lng.toFixed(5)]; cfg.zoom = +m.getZoom().toFixed(1); save(); toast("Start view saved.");
  });

  // ---- one place
  const pd = $("#pd"), form = $("#pd-form");
  let editingId = null, picking = false;
  function openPlace(id) {
    editingId = id;
    const p = id ? cfg.places.find((x) => x.id === id) : { category: cfg.categories[0]?.id || "" };
    form.reset();
    form.elements.category.innerHTML = `<option value="">(none)</option>` + cfg.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.icon || "")} ${esc(c.label || c.id)}</option>`).join("");
    for (const k of ["title", "icon", "category", "mapLink", "lat", "lng", "when", "where", "price", "link", "image", "note"]) form.elements[k].value = p[k] ?? "";
    for (const k of ["area", "free", "featured", "full"]) form.elements[k].checked = !!p[k];
    $("#pd-h").textContent = id ? "Edit place" : "New place";
    $("#pd-del").hidden = !id;
    pd.showModal();
  }
  form.elements.mapLink.addEventListener("change", (e) => {
    const c = window.SVMap.coordsFromMapUrl(e.target.value);
    if (c) { form.elements.lat.value = c.lat; form.elements.lng.value = c.lng; toast("Position read from the link."); }
    else if (e.target.value) toast("No coordinates in that link. Use a full Google Maps link (with @lat,lng), or tap the map.");
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = form.elements;
    if (!f.title.value.trim()) return f.title.focus();
    const p = editingId ? cfg.places.find((x) => x.id === editingId) : { id: uid() };
    for (const k of ["title", "icon", "category", "mapLink", "when", "where", "price", "link", "image", "note"]) p[k] = f[k].value.trim();
    const lat = parseFloat(f.lat.value), lng = parseFloat(f.lng.value);
    if (Number.isFinite(lat) && Number.isFinite(lng)) { p.lat = lat; p.lng = lng; } else { delete p.lat; delete p.lng; }
    for (const k of ["area", "free", "featured", "full"]) p[k] = f[k].checked;
    if (!editingId) cfg.places.push(p);
    pd.close(); changed();
    toast(position(p) ? "Saved." : "Saved, but it has no position yet, so it's only in the list.");
  });
  $("#pd-cancel").addEventListener("click", () => pd.close());
  $("#pd-del").addEventListener("click", () => {
    if (!confirm("Delete this place?")) return;
    cfg.places = cfg.places.filter((x) => x.id !== editingId); pd.close(); changed();
  });
  $("#pd-pick").addEventListener("click", () => {
    picking = true; pd.close(); editor.hidden = true;
    document.body.classList.remove("view-list"); $$(".switch button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.view === "map")));
    document.body.classList.add("picking-on"); $("#picking").hidden = false;
    $("#map").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  function stopPick() { picking = false; document.body.classList.remove("picking-on"); $("#picking").hidden = true; editor.hidden = false; pd.showModal(); }
  function finishPick(ll) { form.elements.lat.value = ll.lat.toFixed(6); form.elements.lng.value = ll.lng.toFixed(6); form.elements.mapLink.value = ""; stopPick(); }
  $("#pick-cancel").addEventListener("click", stopPick);

  // ---- save / load files
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const COLS = ["id", "title", "icon", "category", "lat", "lng", "mapLink", "when", "where", "price", "free", "featured", "full", "area", "link", "image", "note"];
  const csvCell = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  $("#dl-js").addEventListener("click", () => {
    const head = FILE_HEADER;
    download("my-places.js", `${head}window.MY_MAP = ${JSON.stringify(cfg, null, 2)};\n`, "text/javascript");
    toast("Downloaded. Put it in this folder in place of the old my-places.js.");
  });
  $("#dl-json").addEventListener("click", () => download("places.json", JSON.stringify(cfg, null, 2), "application/json"));
  $("#dl-csv").addEventListener("click", () => download("places.csv", [COLS.join(","), ...cfg.places.map((p) => COLS.map((k) => csvCell(p[k])).join(","))].join("\n"), "text/csv"));
  $("#up").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const text = await f.text();
    try {
      if (/\.csv$/i.test(f.name)) {
        const places = parseCsv(text);
        if (!confirm(`Replace your ${cfg.places.length} places with ${places.length} from the file?`)) return;
        cfg.places = places;
      } else {
        const data = JSON.parse(text);
        if (Array.isArray(data)) cfg.places = data; else cfg = data;
      }
      normalise(cfg); changed({ rebuild: true }); toast("Loaded.");
    } catch (err) { toast("Couldn't read that file: " + err.message); }
    e.target.value = "";
  });
  $("#start-blank").addEventListener("click", () => { if (confirm("Remove all places?")) { cfg.places = []; changed(); } });
  $("#reset").addEventListener("click", () => {
    if (!confirm("Throw away the edits saved in this browser?")) return;
    try { localStorage.removeItem(KEY); } catch {}
    cfg = clone(FILE); normalise(cfg); changed({ rebuild: true }); toast("Back to my-places.js.");
  });

  // ---- "Use your AI": a copy-paste round trip with any AI chat
  $("#ai-copy").addEventListener("click", async () => {
    const ask = $("#ai-ask").value.trim();
    if (!ask) { $("#ai-ask").focus(); return toast("First write what you want changed."); }
    const prompt = aiPrompt(ask);
    try { await navigator.clipboard.writeText(prompt); toast("Copied. Paste it into your AI chat."); }
    catch { download("request-for-ai.txt", prompt, "text/plain"); toast("Couldn't copy, so it was downloaded as a text file instead."); }
  });
  $("#ai-apply").addEventListener("click", () => {
    try {
      const next = readAiAnswer($("#ai-answer").value);
      if (!Array.isArray(next.places)) throw new Error("the answer has no places list");
      const before = cfg.places.length;
      cfg = next; normalise(cfg); changed({ rebuild: true });
      $("#ai-answer").value = "";
      toast(`Applied: ${before} → ${cfg.places.length} places. Download my-places.js to keep it.`);
    } catch (err) { toast("Couldn't use that answer: " + err.message + ". Ask the AI to reply with the whole JSON in one code block."); }
  });
  function aiPrompt(ask) {
    return `You are helping me edit a map web page made from the "Discover map" template.
Its content is the JSON below. Change it to do what I ask, then reply with the WHOLE updated JSON in ONE \`\`\`json code block. Valid JSON only: no comments, no trailing commas, no "..." placeholders.

WHAT I WANT:
${ask}

RULES:
- Keep the same structure and field names. Don't remove places, categories or settings I didn't ask about.
- Each place needs "id" (unique short text), "title", and a position: "lat" and "lng" numbers, or "mapLink" (a full Google Maps link containing @lat,lng). Use real, accurate coordinates; if you are not sure of a place's position, leave lat/lng out, keep the place, and tell me which ones to check.
- "category" must be the "id" of one of the categories. To add a filter chip, add to "categories": {"id": "short-id", "label": "Name", "icon": "emoji"}.
- Optional place fields: icon (emoji), when, where, price, free (true/false), featured (true/false, gold pin), full (true/false, faded), area (true/false, dashed "roughly here" pin), link (URL), image (picture URL), note.
- colors.brand / colors.highlight / colors.background are hex colours like "#0f6b5c". font is a Google Fonts name. lang is "en" or "th". center is [latitude, longitude].
- Don't invent facts like prices, dates or opening hours. If you don't know, leave the field empty and say so after the code block.

CURRENT JSON:
\`\`\`json
${JSON.stringify(cfg, null, 2)}
\`\`\`
`;
  }
  /** The JSON inside an AI reply, a downloaded my-places.js, or plain JSON. */
  function readAiAnswer(text) {
    if (!text.trim()) throw new Error("nothing was pasted");
    const block = text.match(/```(?:json|js|javascript)?\s*([\s\S]*?)```/i);
    let t = (block ? block[1] : text).trim();
    t = t.replace(/^[\s\S]*?window\.MY_MAP\s*=\s*/, "").replace(/;\s*$/, "");
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b < a) throw new Error("no JSON found");
    const data = JSON.parse(t.slice(a, b + 1));
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("that isn't the map's settings");
    return data;
  }

  function parseCsv(text) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const head = (rows.shift() || []).map((h) => h.trim());
    return rows.filter((r) => r.some((c) => c.trim())).map((r) => {
      const o = {};
      head.forEach((h, i) => { o[h] = (r[i] ?? "").trim(); });
      for (const k of ["free", "featured", "full", "area"]) o[k] = /^(true|yes|1|y|✓)$/i.test(o[k] || "");
      if (o.lat === "") delete o.lat; else if (o.lat != null) o.lat = parseFloat(o.lat);
      if (o.lng === "") delete o.lng; else if (o.lng != null) o.lng = parseFloat(o.lng);
      if (!o.id) o.id = uid();
      return o;
    });
  }

  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3500); }

  const FILE_HEADER = `/*
 * YOUR MAP — made with the ✎ Edit button. Edit by hand or with the editor again.
 * Positions: lat/lng numbers, or a full Google Maps link in mapLink.
 */
`;

  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && picking) stopPick(); else if (e.key === "Escape" && !editor.hidden && !pd.open) { editor.hidden = true; $("#edit-btn").focus(); } });
  render({ rebuild: true });
})();
