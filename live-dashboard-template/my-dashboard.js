/*
 * ============================================================
 *  YOUR LIVE DASHBOARD — edit this file (or use the ✎ Edit button)
 * ============================================================
 *
 *  A full-screen live map in the style of Sanroo: a status bar, layer chips,
 *  pins you can tap, a news ticker, and tabs for Help, News, Data and Info.
 *  Every word, colour, layer and pin below is yours to change.
 *
 *  Easiest: open index.html, press "✎ Edit", change things on screen, then
 *  press "Download my-dashboard.js" and replace this file with the download.
 *
 *  Text can be one language ("Road closed") or two ({ en: "Road closed", th: "ถนนปิด" }).
 *  With two, the EN/TH button switches between them.
 *
 *  Live data (optional): publish a Google Sheet as CSV (File → Share → Publish to web → CSV)
 *  and paste the link into sheetCsvUrl. Columns: layer,title,lat,lng,level,note,time,source,link
 *  The dashboard reloads it every refreshMinutes.
 */
window.MY_DASHBOARD = {
  // ---- name and words
  name: { en: "Your Dashboard", th: "แดชบอร์ดของคุณ" },
  tagline: { en: "Live map for your area", th: "แผนที่สดในพื้นที่ของคุณ" },
  logo: "🗺️",                       // an emoji, or a link to a square image
  languages: ["en", "th"],          // first one is the default; use ["en"] for English only

  // ---- look (Sanroo's dark green by default)
  colors: {
    background: "#06140d",
    panel: "#0a2217",
    accent: "#34d399",
    action: "#15803d",
  },
  font: "Anuphan",                  // any Google Font name

  // ---- the map
  center: [13.7563, 100.5018],      // [latitude, longitude]
  zoom: 11,
  basemap: "dark",                  // "dark", "light" or "streets"

  // ---- the bar under the search: the situation right now
  status: {
    level: "watch",                 // "normal", "watch", "warning" or "severe"
    message: { en: "Example: heavy rain expected this evening", th: "ตัวอย่าง: คาดว่าฝนตกหนักเย็นนี้" },
  },

  // ---- layers: each is a chip that shows or hides its pins
  layers: [
    { id: "flood", name: { en: "Flooding", th: "น้ำท่วม" }, icon: "🌊", color: "#38bdf8" },
    { id: "road", name: { en: "Roads", th: "ถนน" }, icon: "🚧", color: "#fb923c" },
    { id: "help", name: { en: "Help points", th: "จุดช่วยเหลือ" }, icon: "🤝", color: "#22c55e" },
  ],

  // ---- pins (examples: delete them and add your own)
  //      level: "normal" | "watch" | "warning" | "severe" (colours the pin's ring)
  items: [
    { id: "i1", layer: "flood", title: { en: "Example: knee-deep water", th: "ตัวอย่าง: น้ำท่วมระดับเข่า" },
      lat: 13.7468, lng: 100.5346, level: "warning", note: "Use the side road.", time: "2026-12-14T08:30", source: "Resident report", link: "" },
    { id: "i2", layer: "road", title: { en: "Example: lane closed for works", th: "ตัวอย่าง: ปิดช่องจราจร" },
      lat: 13.7650, lng: 100.5380, level: "watch", note: "", time: "2026-12-14T07:00", source: "City office", link: "" },
    { id: "i3", layer: "help", title: { en: "Example: shelter at community hall", th: "ตัวอย่าง: ศูนย์พักพิง" },
      lat: 13.7230, lng: 100.5290, level: "normal", note: "Open 24 hours. Water and food.", time: "", source: "", link: "" },
  ],

  // ---- Help tab: phone numbers
  hotlines: [
    { name: { en: "Emergency", th: "เหตุฉุกเฉิน" }, phone: "191" },
    { name: { en: "Fire and rescue", th: "ดับเพลิงและกู้ภัย" }, phone: "199" },
    { name: { en: "Medical emergency", th: "เจ็บป่วยฉุกเฉิน" }, phone: "1669" },
  ],

  // ---- News tab and the ticker along the top
  news: [
    { title: { en: "Example: canal gates opened at 06:00", th: "ตัวอย่าง: เปิดประตูระบายน้ำ 06:00 น." }, time: "2026-12-14T06:00", link: "" },
  ],

  // ---- Info tab: questions and answers, plus your links
  faq: [
    { q: { en: "Where does this data come from?", th: "ข้อมูลมาจากไหน" }, a: { en: "Say where your data comes from here.", th: "บอกแหล่งข้อมูลของคุณที่นี่" } },
  ],
  links: [
    { label: { en: "Our website", th: "เว็บไซต์" }, url: "https://example.org" },
  ],

  // ---- optional live data from a published Google Sheet (CSV)
  sheetCsvUrl: "",
  refreshMinutes: 5,
};
