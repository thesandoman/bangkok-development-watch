/*
 * ============================================================
 *  YOUR LIVE DASHBOARD — edit this file (or use the ✎ Edit button)
 * ============================================================
 *
 *  An atlas of what is being built in Bangkok, and what was built, stalled or torn down
 *  since 1990: a ledger of projects with totals, a 3D map coloured by status, the city's
 *  zoning, and a year ruler that runs from the past to the published opening dates.
 *  Every word, colour, layer and pin below is yours to change.
 *
 *  Easiest: open index.html, press "✎ Edit", change things on screen, then
 *  press "Download my-dashboard.js" and replace this file with the download.
 *
 *  Text can be one language ("Road closed") or two ({ en: "Road closed", th: "ถนนปิด" }).
 *  With two, the EN/TH button switches between them.
 *
 *  Live data (optional): publish a Google Sheet as CSV (File → Share → Publish to web → CSV)
 *  and paste the link into sheetCsvUrl. Columns: layer,title,lat,lng,stage,progress,opens,start,year,end,value,impact,km,level,note,time,source,link
 *  The dashboard reloads it every refreshMinutes.
 */
window.MY_DASHBOARD = {
  // ---- name and words
  name: "Bangkok Development Watch",
  tagline: "What Bangkok is building, and what it built, stalled or tore down since 1990",
  logo: "logo.svg",                 // an emoji, or a link to a square image
  languages: ["en"],                // first one is the default; use ["en", "th"] for English and Thai

  // ---- look: survey paper, ink and a signal orange
  colors: {
    background: "#e8ece8",          // the paper behind everything
    panel: "#f7f8f5",               // the ledger
    accent: "#e4572e",              // highlights
    action: "#14201b",              // buttons
  },
  font: "IBM Plex Sans Thai",       // body text: any Google Font name (headings and numbers use Archivo)

  // ---- the map
  //      mapboxToken: paste your own public Mapbox token here (it starts with "pk."; make one at
  //      account.mapbox.com and limit it to your website's address). Never use a secret "sk." token.
  //      While it is empty, the map uses a free background made from OpenStreetMap data instead.
  mapboxToken: "",
  center: [13.7362, 100.5430],      // [latitude, longitude]: opens on downtown, where the towers are
  zoom: 14.3,
  pitch: 60,                        // tilt in degrees: 0 = flat, 60 = 3D
  bearing: -18,                     // which way the map faces: 0 = north up
  basemap: "light",                 // "light", "dark" or "streets" (the satellite button switches to satellite)

  // ---- the line at the top of the ledger: the situation right now
  status: {
    level: "watch",                 // "normal", "watch", "warning" or "severe"
    message: "New city plan: public review closed 9 Nov with about 5,000 requests. In force in 2027 at the earliest.",
  },

  // ---- layers: the ledger's category tabs. The colour is used in the cost breakdown.
  layers: [
    { id: "rail", name: "Rail", icon: "🚇", color: "#3d5a80" },
    { id: "road", name: "Roads", icon: "🛣️", color: "#a0673f" },
    { id: "dev", name: "Megaprojects", icon: "🏗️", color: "#2f6f6a" },
    { id: "public", name: "Public sector", icon: "🏛️", color: "#6b5b95" },
    { id: "zoning", name: "City plan", icon: "🗺️", color: "#5f8f3e" },
    { id: "land", name: "Land prices", icon: "💰", color: "#b08d2a" },
  ],

  // ---- pins. Positions were checked against OpenStreetMap on 14 Dec 2026.
  //      A line, a road or a large site gets one pin: the note says where it sits.
  //      level: "normal" = open or moving along, "watch" = a decision or opening is near,
  //             "warning" = closed or disrupting traffic now
  //      time is the date of the source. T00:00 means "date only", so no hour is shown.
  //      stage: "planned", "construction", "closed" (closed for works), "open" (finished),
  //             "stalled" (stopped or abandoned) or "demolished". Leave it out if it isn't a project.
  //      progress: published figures only, e.g. "Civil works 40.66%, Train systems 7.89%"
  //      opens: the date in words. year: the year it opened or is due to open (the year ruler uses it).
  //      start: the year work began. end: the year it stopped (stalled) or came down (demolished).
  //      value: published cost, e.g. "THB 83bn". impact: a published economic-impact estimate, e.g.
  //             "THB 40bn a year" (only if someone published one). km: length of new rail line.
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

    // Public sector
    { id: "parliament", layer: "public", title: "Sappaya-Sapasathan (Parliament House)", lat: 13.7970, lng: 100.5178, level: "normal",
      stage: "open", start: 2013, year: 2021, opens: "Officially opened 1 May 2021", value: "THB 23bn",
      note: "The new home of Thailand's parliament, beside the Chao Phraya at Kiak Kai. The contract was signed in 2013 with a budget of about THB 12bn; reported costs later rose to about THB 23bn after long delays.",
      time: "2021-05-01T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/Sappaya-Sapasathan" },
    { id: "krung-thep-aphiwat", layer: "public", title: "Krung Thep Aphiwat Central Terminal", lat: 13.8035, lng: 100.5424, level: "normal",
      stage: "open", year: 2021, opens: "Red Line service from August 2021; long-distance trains moved here in January 2023",
      note: "Bangkok's new main railway station at Bang Sue, the hub of the SRT Red Lines and the future high-speed lines. It took over most long-distance trains from Hua Lamphong.",
      time: "2023-01-19T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/Krung_Thep_Aphiwat_Central_Terminal" },
    { id: "govt-complex-c", layer: "public", title: "Chaeng Watthana Government Complex, Zone C", lat: 13.8802, lng: 100.5682, level: "normal",
      stage: "open", opens: "Building C completed; a public co-working space opened in March 2026", value: "THB 30bn",
      note: "Office buildings for government agencies, planned at about 660,000 sq m beside the original complex (opened 2008). The Cabinet approved about THB 30bn for Zone C in late 2018; Dhanarak Asset Development builds and runs it.",
      time: "2026-03-01T00:00", source: "Thairath English", link: "https://en.thairath.co.th/news/local/2919367" },

    // History: finished, stalled and demolished since 1990
    { id: "hopewell", layer: "rail", title: "Hopewell elevated road and railway (abandoned)", lat: 13.8836, lng: 100.5808, level: "normal",
      stage: "stalled", start: 1990, end: 1998, opens: "Contract ended 27 January 1998", value: "THB 80bn",
      note: "A 60 km elevated road and railway to Don Mueang by Hopewell of Hong Kong, signed in 1990 at about THB 80bn. Less than 14% was built before the government ended the contract. Its unused pillars, \"Thailand's Stonehenge\", stood along Vibhavadi Rangsit Road for years; the SRT Red Line now runs on the route. In 2019 a court ordered the SRT to pay Hopewell THB 11.88bn plus interest. Pin: Lak Si.",
      time: "2019-04-23T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/Bangkok_Elevated_Road_and_Train_System" },
    { id: "sathorn-unique", layer: "dev", title: "Sathorn Unique Tower, the \"Ghost Tower\"", lat: 13.7171, lng: 100.5151, level: "normal",
      stage: "stalled", start: 1990, end: 1997, opens: "Work stopped in 1997 at about 80% complete",
      note: "A luxury condominium tower of about 49 floors and 185 m by Charoen Krung Road. Work stopped in the 1997 Asian financial crisis and it has stood unfinished ever since.",
      time: "2016-12-26T00:00", source: "Bangkok Post", link: "https://bangkokpost.com/business/1208209/20-years-on-ghost-tower-haunts-city" },
    { id: "dusit-thani-1970", layer: "dev", title: "Dusit Thani hotel, 1970 building (demolished)", lat: 13.7281, lng: 100.5385, level: "normal",
      stage: "demolished", year: 1970, end: 2019, opens: "Opened 1970, closed January 2019",
      note: "One of Bangkok's first high-rise hotels, at the corner of Rama IV and Silom. It closed in 2019 and was taken down to make way for Dusit Central Park.",
      time: "2019-01-05T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/Dusit_Thani_Bangkok" },
    { id: "bts-1999", layer: "rail", title: "BTS Skytrain, first lines", lat: 13.7456, lng: 100.5342, level: "normal",
      stage: "open", year: 1999, opens: "Opened 5 December 1999",
      note: "Bangkok's first rapid-transit lines, the Sukhumvit and Silom lines, crossing at Siam. Pin: Siam station.",
      time: "1999-12-05T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/BTS_Skytrain" },
    { id: "mrt-blue-2004", layer: "rail", title: "MRT Blue Line, first section", lat: 13.7373, lng: 100.5180, level: "normal",
      stage: "open", year: 2004, opens: "Opened 3 July 2004",
      note: "Bangkok's first underground line, from Hua Lamphong to Bang Sue. Pin: Hua Lamphong station.",
      time: "2004-07-03T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/MRT_Blue_Line" },
    { id: "airport-rail-link", layer: "rail", title: "Airport Rail Link", lat: 13.7510, lng: 100.5612, level: "normal",
      stage: "open", year: 2010, opens: "Opened 23 August 2010",
      note: "Phaya Thai to Suvarnabhumi Airport, 28.6 km. Pin: Makkasan station.",
      time: "2010-08-23T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/Airport_Rail_Link_(Bangkok)" },
    { id: "mahanakhon", layer: "dev", title: "King Power MahaNakhon", lat: 13.7234, lng: 100.5282, level: "normal",
      stage: "open", year: 2016, opens: "Completed 2016",
      note: "A 314 m tower on Narathiwas Road by Silom, with its \"pixelated\" cut-away facade. It was Thailand's tallest building when finished.",
      time: "2016-11-29T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/King_Power_Mahanakhon" },
    { id: "iconsiam", layer: "dev", title: "ICONSIAM", lat: 13.7267, lng: 100.5102, level: "normal",
      stage: "open", year: 2018, opens: "Opened November 2018",
      note: "A riverside mall, residences and hotel on the Thonburi bank of the Chao Phraya.",
      time: "2018-11-09T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/Iconsiam" },
    { id: "suvarnabhumi", layer: "public", title: "Suvarnabhumi Airport", lat: 13.6900, lng: 100.7501, level: "normal",
      stage: "open", year: 2006, opens: "Opened 28 September 2006",
      note: "Bangkok's main international airport, east of the city in Samut Prakan. It replaced Don Mueang as the main airport.",
      time: "2006-09-28T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/Suvarnabhumi_Airport" },
    { id: "mrt-purple", layer: "rail", title: "MRT Purple Line", lat: 13.8063, lng: 100.5308, level: "normal",
      stage: "open", year: 2016, opens: "Opened 6 August 2016", km: 23,
      note: "Khlong Bang Phai to Tao Poon, about 23 km, into Nonthaburi. The Purple Line South extension is being built from here. Pin: Tao Poon station.",
      time: "2016-08-06T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/MRT_Purple_Line" },
    { id: "gold-line", layer: "rail", title: "BTS Gold Line", lat: 13.7210, lng: 100.5021, level: "normal",
      stage: "open", year: 2020, opens: "Opened 16 December 2020",
      note: "A short automated people mover from Krung Thon Buri station to ICONSIAM and Khlong San. Pin: Krung Thon Buri station.",
      time: "2020-12-16T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/Gold_Line_(Bangkok)" },
    { id: "srt-red", layer: "rail", title: "SRT Red Lines", lat: 13.9150, lng: 100.5980, level: "normal",
      stage: "open", year: 2021, opens: "Trial service from August 2021, official opening November 2021",
      note: "Commuter lines from Krung Thep Aphiwat: the Dark Red Line north to Rangsit past Don Mueang Airport, and the Light Red Line west to Taling Chan. Pin: Don Mueang station.",
      time: "2021-11-29T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/SRT_Red_Lines" },
    { id: "mrt-pink", layer: "rail", title: "MRT Pink Line", lat: 13.8601, lng: 100.5131, level: "normal",
      stage: "open", year: 2023, opens: "Opened in 2023", km: 34.5,
      note: "A monorail from Nonthaburi Civic Center to Min Buri, 34.5 km, along Chaeng Watthana and Ramintra roads. Pin: Nonthaburi Civic Center station.",
      time: "2023-11-21T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/MRT_Pink_Line" },
    { id: "mrt-yellow", layer: "rail", title: "MRT Yellow Line", lat: 13.8075, lng: 100.5709, level: "normal",
      stage: "open", year: 2023, opens: "Opened in 2023", km: 30.4,
      note: "A monorail from Lat Phrao to Samrong, 30.4 km. Pin: Lat Phrao station.",
      time: "2023-07-03T00:00", source: "Wikipedia", link: "https://en.wikipedia.org/wiki/MRT_Yellow_Line" },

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

  // ---- News tab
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
    { q: "How does the year ruler work?", a: "Left of today it shows the past: projects appear from the year work began (or opened, if the start isn't known), and buildings with a known completion year appear from that year. Right of today it uses the opening dates builders and agencies have published. Those are targets, and big projects often run late." },
    { q: "What is the zoning overlay?", a: "The Bangkok Comprehensive Plan of 2013 (B.E. 2556), the plan in force now: 607 zones with their land use, floor area ratio and open space ratio, from the BMA's planning GIS. The 4th revision (the new plan) has been through public review but its map has only been published as PDF documents, not as map data, so it can't be drawn yet. Confirm any plot with an official certificate from the BMA." },
    { q: "Which buildings are on the map?", a: "Every building in OpenStreetMap is drawn in 3D. Those mapped as under construction are orange, government and public buildings are blue, and our tracked projects take their status colour. Heights come from OpenStreetMap or the Council on Tall Buildings; where none is mapped, a stand-in height is used." },
    { q: "Where do total cost and economic impact come from?", a: "Total cost adds up the published value of each project in view (for example THB 83bn). Economic impact adds only estimates that someone has published for a project; if there are none, it says so. We never estimate either." },
    { q: "Are the buildings real?", a: "The outlines are real, from OpenStreetMap. Tower heights are from the Council on Tall Buildings. Where no height was published, the building says \"height approximate\". Sites without a final design are drawn flat." },
    { q: "How exact are the pins?", a: "Positions were checked against OpenStreetMap. Land prices and city plan pins stand for a whole area. The Red Line Missing Link has a pin only, as its route is not drawn here." },
    { q: "Does the map update by itself?", a: "No. It shows what was reported on the date given on each card. Check the source before you rely on a date, price or closure." },
    { q: "Is the new city plan in force?", a: "No. It is a draft, so every zoning change shown here could still change." },
  ],
  links: [
    { label: "New city plan (4th revision): official site, Thai", url: "https://plan4bangkok.com/" },
    { label: "Zoning data: bangkok-plot-envelope (MIT), from BMA GIS", url: "https://github.com/SparshKaushik/bangkok-plot-envelope" },
    { label: "Tower heights: Council on Tall Buildings", url: "https://www.skyscrapercenter.com/" },
    { label: "Bangkok city planning department (Thai)", url: "https://webportal.bangkok.go.th/cpud" },
  ],

  // ---- optional live data from a published Google Sheet (CSV)
  sheetCsvUrl: "",
  refreshMinutes: 5,
};
