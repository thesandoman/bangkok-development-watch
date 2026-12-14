/*
 * ============================================================
 *  YOUR MAP — edit this file (or use the ✎ Edit button on the page)
 * ============================================================
 *
 *  Everything the page shows comes from here. Change the words, colours,
 *  categories and places to your own, save, and refresh the page.
 *
 *  Easier: open index.html, press "✎ Edit", change things on screen, then
 *  press "Download my-places.js" and replace this file with the download.
 *
 *  A place needs a title and a position. For the position, either
 *    - fill lat and lng (numbers), or
 *    - paste a full Google Maps / OpenStreetMap / Apple Maps link into mapLink
 *      (a long link that contains "@lat,lng"; short maps.app.goo.gl links don't work).
 *  Places with no position are listed under the map instead of guessed.
 */
window.MY_MAP = {
  // ---- words at the top of the page
  title: "What's on near you",
  intro: "Replace this with one line about your map.",
  lang: "en",                      // "en" or "th" (the map's built-in words)

  // ---- look
  colors: {
    brand: "#0f6b5c",              // pins, buttons, active chip
    highlight: "#c08a1e",          // "featured" pins
    background: "#faf7f2",
  },
  font: "Anuphan",                 // any Google Font name

  // ---- where the map opens before places load: [latitude, longitude]
  center: [13.7563, 100.5018],
  zoom: 11,

  // ---- categories become the filter chips
  categories: [
    { id: "food", label: "Food", icon: "🍜" },
    { id: "walk", label: "Walks", icon: "🚶" },
    { id: "music", label: "Music", icon: "🎵" },
  ],
  showFreeChip: true,              // adds a "Free" chip for places marked free

  // ---- your places (these are examples: delete them and add your own)
  places: [
    {
      id: "p1", title: "Example: Sunday park walk", icon: "🚶", category: "walk",
      lat: 13.7314, lng: 100.5414,
      when: "Sun 07:00", where: "City park", price: "", free: true,
      link: "", image: "", note: "Meet at the main gate.", featured: true,
    },
    {
      id: "p2", title: "Example: Night market food crawl", icon: "🍜", category: "food",
      mapLink: "https://www.google.com/maps/place/@13.7400,100.5090,17z",
      when: "Sat 18:00", where: "Old town", price: "฿150", free: false,
      link: "", image: "", note: "",
    },
    {
      id: "p3", title: "Example: Open-mic night", icon: "🎵", category: "music",
      lat: 13.7800, lng: 100.5440,
      when: "Fri 20:00", where: "Corner café", price: "", free: true,
      link: "", image: "", note: "", full: true,
    },
  ],
};
