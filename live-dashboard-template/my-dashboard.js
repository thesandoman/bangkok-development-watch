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
  name: "Bangkok Development Watch",
  tagline: "Rail, roads, megaprojects and the city plan",
  logo: "🏙️",                       // an emoji, or a link to a square image
  languages: ["en"],                // first one is the default; use ["en", "th"] for English and Thai

  // ---- look (Sanroo's dark green)
  colors: {
    background: "#06140d",
    panel: "#0a2217",
    accent: "#34d399",
    action: "#15803d",
  },
  font: "Anuphan",                  // any Google Font name

  // ---- the map
  //      mapboxToken: paste your own public Mapbox token here (it starts with "pk."; make one at
  //      account.mapbox.com and limit it to your website's address). Never use a secret "sk." token.
  //      While it is empty, the map uses a free background made from OpenStreetMap data instead.
  mapboxToken: "",
  center: [13.7362, 100.5430],      // [latitude, longitude]: opens on downtown, where the towers are
  zoom: 14.3,
  pitch: 60,                        // tilt in degrees: 0 = flat, 60 = 3D
  bearing: -18,                     // which way the map faces: 0 = north up
  basemap: "dark",                  // "dark", "light" or "streets" (the 🛰️ button switches to satellite)

  // ---- the bar under the search: the situation right now
  status: {
    level: "watch",                 // "normal", "watch", "warning" or "severe"
    message: "New city plan: public review closed 9 Nov with about 5,000 requests. In force in 2027 at the earliest.",
  },

  // ---- layers: each is a chip that shows or hides its pins
  layers: [
    { id: "rail", name: "Rail", icon: "🚇", color: "#c084fc" },
    { id: "road", name: "Roads", icon: "🛣️", color: "#fb923c" },
    { id: "dev", name: "Megaprojects", icon: "🏗️", color: "#38bdf8" },
    { id: "zoning", name: "City plan", icon: "🗺️", color: "#4ade80" },
    { id: "land", name: "Land prices", icon: "💰", color: "#facc15" },
  ],

  // ---- pins. Positions were checked against OpenStreetMap on 14 Dec 2026.
  //      A line, a road or a large site gets one pin: the note says where it sits.
  //      level: "normal" = open or moving along, "watch" = a decision or opening is near,
  //             "warning" = closed or disrupting traffic now
  //      time is the date of the source. T00:00 means "date only", so no hour is shown.
  //      stage: "planned", "construction", "closed" or "open" (leave it out if it isn't a project)
  //      progress: published figures only, e.g. "Civil works 40.66%, Train systems 7.89%"
  //      opens: the date in words. year: the year it is due to be open (the year slider uses it).
  //      value: e.g. "THB 83bn". km: length of new rail line.
  //      Building outlines and routes are in my-shapes.js, matched by id.
  items: [
    // Rail
    { id: "orange-east", layer: "rail", title: "MRT Orange Line East", lat: 13.7591, lng: 100.6179, level: "normal",
      stage: "construction", progress: "Civil works 100%, Train systems 76.56%", opens: "Free trials Dec 2027, paid service Jan 2028", year: 2028, km: 22.5,
      note: "Thailand Cultural Centre to Min Buri, 22.5 km, 17 stations. Civil works are finished. Pin: Ramkhamhaeng University station.",
      time: "2026-12-06T00:00", source: "The Nation", link: "https://www.nationthailand.com/news/general/40074320" },
    { id: "orange-west", layer: "rail", title: "MRT Orange Line West", lat: 13.7633, lng: 100.4733, level: "normal",
      stage: "construction", progress: "Overall 36.87%, Civil works 40.66%, Train systems 7.89%", opens: "Targeted for July 2030", year: 2030, km: 13.4,
      note: "Bang Khun Non to Thailand Cultural Centre, 13.4 km, all underground. Progress is as of the end of September 2026. Pin: Bang Khun Non, the western end.",
      time: "2026-10-19T00:00", source: "The Nation", link: "https://www.nationthailand.com/news/general/40072481" },
    { id: "purple-south", layer: "rail", title: "MRT Purple Line South", lat: 13.7325, lng: 100.4952, level: "normal",
      stage: "construction", progress: "Civil works 79.35%", opens: "Targeted for November 2030", year: 2030, km: 23.6,
      note: "Tao Poon to Rat Burana, 23.6 km, 17 stations. Progress is as of the end of September 2026. Pin: Memorial Bridge station, about halfway.",
      time: "2026-10-19T00:00", source: "The Nation", link: "https://www.nationthailand.com/news/general/40072481" },
    { id: "red-missing-link", layer: "rail", title: "Red Line \"Missing Link\"", lat: 13.7674, lng: 100.5267, level: "normal",
      stage: "planned", opens: "To Cabinet in 2028, finished around 2034", year: 2034,
      note: "Joins Krung Thep Aphiwat to Hua Lamphong, and to Hua Mak via Phaya Thai and Makkasan. The State Railway aims to take it to the Cabinet in 2028, seek bids in 2029 and finish around 2034. A revised design adds a station and skywalk for Ramathibodi Hospital. Pin: the hospital.",
      time: "2026-05-19T00:00", source: "Thairath English", link: "https://en.thairath.co.th/news/governmentpolicy/2933873" },

    // Roads
    { id: "pratunam-flyover", layer: "road", title: "Pratunam flyover closed", lat: 13.7501, lng: 100.5411, level: "warning",
      stage: "closed", opens: "Due to reopen after 11 February 2027", year: 2027,
      note: "Closed day and night from 24 April 2026 until 11 February 2027 for Orange Line works. Phetchaburi Road stays open at street level with fewer lanes.",
      time: "2026-04-09T00:00", source: "The Nation", link: "https://www.nationthailand.com/news/general/40064860" },
    { id: "rama3-expressway", layer: "road", title: "Rama III–Dao Khanong–Outer Ring Expressway", lat: 13.6400, lng: 100.4115, level: "watch",
      stage: "construction", opens: "First section 25 Dec 2026, the rest in 2027", year: 2027,
      note: "Contracts 1 and 2 are due to open toll-free on 25 December 2026, from the Bang Khun Thian interchange (where it meets the M82) to Bangpakok 9 International Hospital. The rest is due in 2027. Pin: Bang Khun Thian interchange.",
      time: "2026-12-03T00:00", source: "The Nation", link: "https://www.nationthailand.com/news/general/40074212" },
    { id: "m82", layer: "road", title: "M82 motorway over Rama II Road", lat: 13.5616, lng: 100.2699, level: "normal",
      stage: "open", progress: "Civil works 98%", opens: "Toll-free now, full service with tolls 2029",
      note: "The 16.4 km Ekkachai–Ban Phaeo stretch opened toll-free on 28 August 2026, making about 25 km of continuous elevated road. Pin: on the Ekkachai–Ban Phaeo stretch, in Samut Sakhon.",
      time: "2026-08-28T00:00", source: "The Nation", link: "https://www.nationthailand.com/news/40070379" },

    // Megaprojects
    { id: "bangkok-port", layer: "dev", title: "Bangkok Port, Khlong Toei", lat: 13.7072, lng: 100.5660, level: "watch",
      stage: "planned", opens: "No date published",
      note: "2,353 rai. The transport minister wants to end cargo operations if a feasibility study supports it. Ideas include casino-free entertainment, a cruise terminal and new homes. An early proposal kept 20% of the land for housing; about 12,600 households live around the port. Nothing is approved yet.",
      time: "2026-09-26T00:00", source: "The Nation", link: "https://www.nationthailand.com/news/40071506" },
    { id: "central-embassy", layer: "dev", title: "Central Embassy 2", lat: 13.7451, lng: 100.5468, level: "normal",
      stage: "planned", opens: "Completion targeted for 2029", year: 2029, value: "THB 83bn",
      note: "Central Group (51%) and Central Pattana (49%) plan to invest more than THB 83 billion. With the existing mall it would reach about 600,000 sq m. Reports do not say whether building work has started. No final design is published, so the site is drawn flat.",
      time: "2026-11-13T00:00", source: "The Nation", link: "https://www.nationthailand.com/business/corporate/40073484" },
    { id: "ten-bangkok", layer: "dev", title: "TEN Bangkok", lat: 13.7459, lng: 100.5428, level: "watch",
      stage: "planned", opens: "Ground-breaking targeted for 2027; opening date not published", value: "THB 170bn",
      note: "About THB 170 billion, by Eagle Hills: more than 500,000 sq m on a 40,056 sq m site beside Chit Lom BTS. The lease was expected to be signed in December 2026. The design is not final, so the site is drawn flat.",
      time: "2026-12-11T00:00", source: "The Nation", link: "https://www.nationthailand.com/business/property/40074505" },
    { id: "one-bangkok", layer: "dev", title: "One Bangkok", lat: 13.7271, lng: 100.5473, level: "normal",
      stage: "open", opens: "First phase opened October 2024", value: "THB 120bn",
      note: "On Rama IV Road. Offices, shops and hotels are operating, with more still to come. Reports value it at THB 120–128 billion.",
      time: "2026-11-18T00:00", source: "The Nation", link: "https://www.nationthailand.com/business/property/40073626" },
    { id: "dusit-central-park", layer: "dev", title: "Dusit Central Park", lat: 13.7283, lng: 100.5378, level: "normal",
      stage: "open", opens: "Open; homes being handed over",
      note: "At the corner of Rama IV and Silom: a hotel, offices, a mall and homes. Dusit Residences is about 299 m tall, with 69 floors.",
      time: "2026-11-18T00:00", source: "The Nation", link: "https://www.nationthailand.com/business/property/40073626" },
    { id: "forestias", layer: "dev", title: "The Forestias", lat: 13.6517, lng: 100.6628, level: "normal",
      stage: "open", opens: "Parts are open", value: "THB 125bn",
      note: "On Bang Na–Trat Road: homes, a mall, offices and a forest park on about 64 hectares. Building heights shown here are approximate.",
      time: "2026-11-18T00:00", source: "The Nation", link: "https://www.nationthailand.com/business/property/40073626" },

    // City plan
    { id: "city-plan", layer: "zoning", title: "Bangkok Comprehensive Plan, 4th revision", lat: 13.7540, lng: 100.5018, level: "watch",
      stage: "planned", opens: "In force between mid and late 2027", year: 2027,
      note: "Draft. The 90-day public review ran from 10 August to 9 November 2026 and drew about 5,000 requests. Reports expect it in force between mid and late 2027. It would follow the 2013 plan. Pin: Bangkok City Hall; the plan covers the whole city.",
      time: "2026-11-10T00:00", source: "The Nation", link: "https://www.nationthailand.com/business/property/40073336" },
    { id: "key-areas", layer: "zoning", title: "24 key areas under review, including Khlong Toei", lat: 13.7221, lng: 100.5544, level: "watch",
      stage: "planned", opens: "With the new city plan, in 2027", year: 2027,
      note: "Draft. The new plan reviews land use in 24 key areas, mostly tied to rail. Khlong Toei's zoning would change to allow the port redevelopment. Pin: Khlong Toei MRT; the areas are spread across the city.",
      time: "2026-09-25T00:00", source: "The Nation", link: "https://www.nationthailand.com/thailand/bangkok/40071451" },
    { id: "one-bangkok-zoning", layer: "zoning", title: "One Bangkok site: brown to red zoning", lat: 13.7285, lng: 100.5489, level: "watch",
      stage: "planned", opens: "With the new city plan, in 2027", year: 2027,
      note: "Draft. The site would change from very high-density residential (brown) to commercial (red).",
      time: "2026-06-03T00:00", source: "The Nation", link: "https://www.nationthailand.com/business/property/40066994" },

    // Land prices
    { id: "land-siam", layer: "land", title: "Siam–Chit Lom–Phloen Chit: THB 3.95m per sq wah", lat: 13.7456, lng: 100.5341, level: "normal",
      note: "Estimate for 2026 by the property researcher AREA, up 2.6% from THB 3.85 million in 2025. One square wah is 4 sq m. Pin is approximate: the figure covers the whole district.",
      time: "2026-12-11T00:00", source: "The Nation, citing AREA", link: "https://www.nationthailand.com/business/property/40074514" },
    { id: "land-ramkhamhaeng", layer: "land", title: "Ramkhamhaeng: THB 800,000–1m per sq wah", lat: 13.7560, lng: 100.6180, level: "normal",
      note: "Land near Ramkhamhaeng University, along the new Orange Line. One square wah is 4 sq m. Pin is approximate: the figure covers the area.",
      time: "2026-12-03T00:00", source: "The Nation", link: "https://www.nationthailand.com/business/property/40074205" },
  ],

  // ---- exact dates to count down to (the next one shows at the top). item = a pin's id
  dates: [
    { date: "2026-12-25", title: "First section of the new expressway due to open", item: "rama3-expressway" },
    { date: "2027-02-11", title: "Pratunam flyover closure due to end", item: "pratunam-flyover" },
  ],

  // ---- Help tab: phone numbers (checked 14 Dec 2026 on thailand.go.th and mot.go.th)
  hotlines: [
    { name: "Emergency (police)", phone: "191" },
    { name: "Bangkok city hall (BMA): complaints and city services", phone: "1555" },
    { name: "State Railway of Thailand (SRT)", phone: "1690" },
    { name: "Department of Highways", phone: "1586" },
    { name: "Expressway Authority (EXAT)", phone: "1543" },
  ],

  // ---- News tab and the ticker along the top
  news: [
    { title: "Eagle Hills plans THB 170bn TEN Bangkok as land nears THB 4m per sq wah", time: "2026-12-11T00:00", link: "https://www.nationthailand.com/business/property/40074514" },
    { title: "Orange Line East aims for public trials in 2027", time: "2026-12-06T00:00", link: "https://www.nationthailand.com/news/general/40074320" },
    { title: "Rama II: minister sets 25 December deadline to finish works, and a new expressway section is due to open", time: "2026-12-03T00:00", link: "https://www.nationthailand.com/news/general/40074212" },
    { title: "Developers secure sites along the Orange Line", time: "2026-12-03T00:00", link: "https://www.nationthailand.com/business/property/40074205" },
    { title: "Central Group and CPN announce Central Embassy 2 plan worth over THB 83bn", time: "2026-11-13T00:00", link: "https://www.nationthailand.com/business/corporate/40073484" },
    { title: "City plan draws about 5,000 requests for changes after 90-day review", time: "2026-11-10T00:00", link: "https://www.nationthailand.com/business/property/40073336" },
    { title: "Orange Line West and Purple Line South due to open by 2030", time: "2026-10-19T00:00", link: "https://www.nationthailand.com/news/general/40072481" },
    { title: "Transport minister backs ending cargo at Bangkok Port if a study supports it", time: "2026-09-26T00:00", link: "https://www.nationthailand.com/news/40071506" },
    { title: "Draft city plan reviews 24 key areas around rail", time: "2026-09-25T00:00", link: "https://www.nationthailand.com/thailand/bangkok/40071451" },
    { title: "M82 Ekkachai–Ban Phaeo stretch opens toll-free", time: "2026-08-28T00:00", link: "https://www.nationthailand.com/news/40070379" },
  ],

  // ---- Info tab: questions and answers, plus your links
  faq: [
    { q: "Where does this information come from?", a: "News reports from The Nation and Thairath English. Every project shows its source, the date of the report and a link. Line lengths and station counts were also checked on Wikipedia. Last checked on 14 December 2026." },
    { q: "How is building progress measured?", a: "Only published figures are shown, with the date they were reported. If nobody has published a figure, the card says so. We never estimate one." },
    { q: "How does the year slider work?", a: "It uses the opening dates that builders and agencies have published. Those are targets, and big projects often run late. Projects with no published date stay as they are." },
    { q: "Are the buildings real?", a: "The outlines are real, from OpenStreetMap. Tower heights are from the Council on Tall Buildings. Where no height was published, the building says \"height approximate\". Sites without a final design are drawn flat." },
    { q: "How exact are the pins?", a: "Positions were checked against OpenStreetMap. Land prices and city plan pins stand for a whole area. The Red Line Missing Link has a pin only, as its route is not drawn here." },
    { q: "Does the map update by itself?", a: "No. It shows what was reported on the date given on each card. Check the source before you rely on a date, price or closure." },
    { q: "Is the new city plan in force?", a: "No. It is a draft, so every zoning change shown here could still change." },
  ],
  links: [
    { label: "Tower heights: Council on Tall Buildings", url: "https://www.skyscrapercenter.com/" },
    { label: "Bangkok city planning department (Thai)", url: "https://webportal.bangkok.go.th/cpud" },
  ],

  // ---- optional live data from a published Google Sheet (CSV)
  sheetCsvUrl: "",
  refreshMinutes: 5,
};
