#!/usr/bin/env node
/**
 * test.js — Comprehensive validation suite for Trạm CP12
 * Run: node test.js
 * Exit 0 = all pass, Exit 1 = failures found
 */
"use strict";
var fs   = require("fs");
var path = require("path");
var errors = [];
var passes = [];
var SECTION_IDS = ["home","rooms","testimonials","explore","about","faq","location","journal","book"];

function ok(label, cond) {
  if (cond) passes.push("  \u2705 " + label);
  else      errors.push("  \u274C " + label);
}

function sameArray(a, b) {
  return a.length === b.length && a.every(function(item, idx) {
    return item === b[idx];
  });
}

function normalizeText(s) {
  return String(s)
    .replace(/<br\s*\/?>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&middot;/g, "\u00b7")
    .replace(/&rarr;/g, "\u2192")
    .replace(/&mdash;/g, "\u2014")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function attrValues(markup, attr) {
  var values = [];
  var re = new RegExp(attr + "=\"([^\"]+)\"", "g");
  var m;
  while ((m = re.exec(markup)) !== null) values.push(m[1]);
  return values;
}

function fallbackText(markup, i18nKey) {
  var key = i18nKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  var re = new RegExp("<[^>]+data-i18n=\"" + key + "\"[^>]*>([\\s\\S]*?)<\\/[^>]+>");
  var m = markup.match(re);
  return m ? normalizeText(m[1]) : null;
}

/* ── 1. Source file coverage ─────────────────────────────────────────────── */
console.log("\n\u2500\u2500 Source file coverage");
var expected = [
  // CSS source
  "src/core/tokens.css", "src/core/reset.css", "src/core/accessibility.css",
  "src/core/buttons.css", "src/core/section-labels.css", "src/core/animations.css",
  "src/shared/lazy-loader.css",
  "src/core/responsive-sentinel.css", "src/core/supports.css",
  "src/layout/nav.css", "src/layout/nav-mobile.css", "src/layout/dots.css",
  "src/layout/next-btn.css", "src/layout/footer.css", "src/layout/modal.css",
  "src/features/home/home.css",
  "src/features/rooms/rooms.css", "src/features/rooms/room-modal.css", "src/features/explore/explore.css",
  "src/features/about/about.css", "src/features/journal/journal.css",
  "src/features/cta/cta.css",
  // HTML partials
  "src/shell-head.html",
  "src/layout/chrome.html.partial", "src/layout/dots.html.partial",
  "src/layout/footer.html.partial", "src/layout/modal.html.partial",
  "src/layout/jsonld.html.partial",
  "src/features/home/home.html.partial",
  "src/features/rooms/rooms.html.partial",
  "src/features/testimonials/testimonials.html.partial", "src/features/testimonials/testimonials.css",
  "src/features/explore/explore.html.partial",
  "src/features/about/about.html.partial",
  "src/features/location/location.html.partial", "src/features/location/location.css",
  "src/features/journal/journal.html.partial",
  "src/features/faq/faq.html.partial", "src/features/faq/faq.css",
  "src/features/cta/cta.html.partial",
  // JS IIFEs
  "src/shared/lang-switcher.js",
  "src/features/rooms/rooms.js", "src/features/rooms/room-modal.js", "src/features/video/video.js",
  "src/features/explore/explore.js", "src/shared/scroll-reveal.js",
  "src/shared/lazy-loader.js",
  // Data (5 files)
  "src/data/rooms.json", "src/data/travel.json", "src/data/journal.json",
  "src/data/strings.vi.json", "src/data/strings.en.json"
];
expected.forEach(function(f) {
  ok(f, fs.existsSync(path.join(__dirname, f)));
});

/* ── 2. JSON data file validation ────────────────────────────────────────── */
console.log("\n\u2500\u2500 Data file schemas");

// rooms.json
var rooms = JSON.parse(fs.readFileSync("src/data/rooms.json", "utf8"));
ok("rooms.json — is array", Array.isArray(rooms));
ok("rooms.json — 7 entries", rooms.filter(function(r){ return !r.comingSoon; }).length === 7);
rooms.forEach(function(r, i) {
  /* Phase 8 schema: id + coverPhoto replace bgClass (comingSoon rooms exempt from coverPhoto) */
  var requiredKeys = r.comingSoon
    ? ["id","name","price","featured","meta","desc","amenities","desc_vi","meta_vi","amenities_vi"]
    : ["id","coverPhoto","name","price","featured","meta","desc","amenities","desc_vi","meta_vi","amenities_vi"];
  requiredKeys.forEach(function(k) {
    ok("rooms[" + i + "]." + k + " present", k in r);
  });
  ok("rooms[" + i + "].meta non-empty array",   Array.isArray(r.meta) && r.meta.length > 0);
  ok("rooms[" + i + "].amenities non-empty array", Array.isArray(r.amenities) && r.amenities.length > 0);
  r.meta.forEach(function(m, j) {
    ok("rooms[" + i + "].meta[" + j + "].icon", !!m.icon);
    ok("rooms[" + i + "].meta[" + j + "].text", !!m.text);
  });
  /* Phase 8: coverPhoto must point to catalog path (skipped for comingSoon rooms) */
  if (!r.comingSoon) {
    ok("rooms[" + i + "].coverPhoto valid path", /^static\/img\/rooms\/catalog\/.+\.jpg$/.test(r.coverPhoto));
  }
  /* Phase 8: photos must be an array (empty is allowed for draft rooms) */
  ok("rooms[" + i + "].photos is array", Array.isArray(r.photos));
});
rooms.filter(function(r) { return !r.comingSoon; }).forEach(function(r) {
  var tag = "rooms.json " + r.id;
  ok(tag + " — both prices like 585K", /^\d+K$/.test(r.price) && /^\d+K$/.test(r.priceWeekend));
  ok(tag + " — weekend price is higher", parseInt(r.priceWeekend, 10) > parseInt(r.price, 10));
  var keys = (r.facts || []).map(function(f) { return f.key; });
  ok(tag + " — five facts in order", /^guests,toilet,(balcony|window),furniture,bestFor$/.test(keys.join(",")));
  ok(tag + " — facts in both languages", (r.facts || []).every(function(f) { return f.value && f.value_vi; }));
  ok(tag + " — balcony fact matches group", (keys.indexOf("balcony") !== -1) === (r.group === "single-balcony" || r.group === "double"));
  var names = r.photos.map(function(p) { return path.basename(p.src, ".jpg"); });
  ok(tag + " — four strip photos from photos[]", r.strip.length === 4 && r.strip.every(function(s) { return names.indexOf(s.photo) !== -1; }));
  ok(tag + " — strip labels in both languages", r.strip.every(function(s) { return s.label && s.label_vi; }));
  ok(tag + " — strip shows the bathroom only if it is in the room",
    r.strip.some(function(s) { return /^toilet/.test(s.photo); }) === (r.group !== "single-outside"));
  ok(tag + " — photo alt text in both languages", r.photos.every(function(p) { return p.alt && p.alt_vi; }));
  names.forEach(function(name) {
    ["", "-thumb"].forEach(function(suffix) {
      var copy = "static/img/rooms/catalog/photos/gallery/" + r.id + "-" + name + suffix + ".webp";
      ok(copy + " exists", fs.existsSync(path.join(__dirname, copy)));
    });
  });
});
["guests","toilet","balcony","window","furniture","bestFor"].forEach(function(k) {
  ok("strings.vi/en — rooms.fact." + k, [ "vi", "en" ].every(function(l) {
    return !!JSON.parse(fs.readFileSync("src/data/strings." + l + ".json", "utf8"))["rooms.fact." + k];
  }));
});
ok("rooms.json — at least 1 featured", rooms.filter(function(r){ return r.featured; }).length >= 1);

// travel.json
var travel = JSON.parse(fs.readFileSync("src/data/travel.json", "utf8"));
ok("travel.json — is array", Array.isArray(travel));
ok("travel.json — 6 entries", travel.length === 6);
["bgClass","category","difficulty","cat","name","distance","duration","highlight"].forEach(function(k) {
  travel.forEach(function(t, i) { ok("travel[" + i + "]." + k, k in t); });
});
var cats = travel.map(function(t){ return t.category; });
["running","food","nature"].forEach(function(c) {
  ok("travel.json — category \"" + c + "\" represented", cats.indexOf(c) !== -1);
});

// journal.json
var journal = JSON.parse(fs.readFileSync("src/data/journal.json", "utf8"));
ok("journal.json — is array", Array.isArray(journal));
ok("journal.json — 3 entries", journal.length === 3);
["bgClass","large","imgLabel","cat","title","excerpt","linkLabel","href"].forEach(function(k) {
  journal.forEach(function(j, i) { ok("journal[" + i + "]." + k, k in j); });
});
ok("journal.json — exactly 1 large card", journal.filter(function(j){ return j.large; }).length === 1);

// strings.vi.json + strings.en.json
var stringsVi = JSON.parse(fs.readFileSync("src/data/strings.vi.json", "utf8"));
var stringsEn = JSON.parse(fs.readFileSync("src/data/strings.en.json", "utf8"));
ok("strings.vi.json — is object",      typeof stringsVi === "object");
ok("strings.en.json — is object",      typeof stringsEn === "object");
["nav.rooms","nav.explore","nav.about","nav.journal","nav.book",
 "hero.tag","hero.title","hero.subtitle","rooms.label","rooms.heading",
 "explore.label","about.label","journal.label","cta.label"
].forEach(function(k) {
  ok("strings.vi[" + k + "]", !!stringsVi[k]);
  ok("strings.en[" + k + "]", !!stringsEn[k]);
});

travel.forEach(function(t, i) {
  var n = i + 1;
  ok("travel[" + i + "] cat matches strings.en",       t.cat       === stringsEn["explore.card" + n + ".cat"]);
  ok("travel[" + i + "] name matches strings.en",      t.name      === stringsEn["explore.card" + n + ".name"]);
  ok("travel[" + i + "] distance matches strings.en",  t.distance  === stringsEn["explore.card" + n + ".dist"]);
  ok("travel[" + i + "] duration matches strings.en",  t.duration  === stringsEn["explore.card" + n + ".time"]);
  ok("travel[" + i + "] highlight matches strings.en", t.highlight === stringsEn["explore.card" + n + ".highlight"]);
});

journal.forEach(function(j, i) {
  var n = i + 1;
  ok("journal[" + i + "] cat matches strings.en",     j.cat     === stringsEn["journal.card" + n + ".cat"]);
  ok("journal[" + i + "] title matches strings.en",   j.title   === stringsEn["journal.card" + n + ".title"]);
  ok("journal[" + i + "] excerpt matches strings.en", j.excerpt === stringsEn["journal.card" + n + ".excerpt"]);
  ok("journal[" + i + "] href points to booking CTA", j.href === "#book");
});

var explorePartial = fs.readFileSync("src/features/explore/explore.html.partial", "utf8");
var journalPartial = fs.readFileSync("src/features/journal/journal.html.partial", "utf8");

travel.forEach(function(t, i) {
  var n = i + 1;
  ok("explore fallback card" + n + " cat matches strings.en",       fallbackText(explorePartial, "explore.card" + n + ".cat")       === normalizeText(stringsEn["explore.card" + n + ".cat"]));
  ok("explore fallback card" + n + " name matches strings.en",      fallbackText(explorePartial, "explore.card" + n + ".name")      === normalizeText(stringsEn["explore.card" + n + ".name"]));
  ok("explore fallback card" + n + " distance matches strings.en",  fallbackText(explorePartial, "explore.card" + n + ".dist")      === normalizeText(stringsEn["explore.card" + n + ".dist"]));
  ok("explore fallback card" + n + " duration matches strings.en",  fallbackText(explorePartial, "explore.card" + n + ".time")      === normalizeText(stringsEn["explore.card" + n + ".time"]));
  ok("explore fallback card" + n + " highlight matches strings.en", fallbackText(explorePartial, "explore.card" + n + ".highlight") === normalizeText(stringsEn["explore.card" + n + ".highlight"]));
});

// Each explore card: filters as in travel.json, and climb / difficulty only where there is a run
var exploreCards = explorePartial.split("<article ").slice(1);
ok("explore — 6 cards", exploreCards.length === 6);
travel.forEach(function(t, i) {
  var key = "explore.card" + (i + 1);
  var card = exploreCards.filter(function(c) { return c.indexOf('data-i18n="' + key + '.name"') !== -1; })[0] || "";
  var isRun = t.category.split(" ").indexOf("running") !== -1;
  ok(key + " data-category matches travel.json", card.indexOf('data-category="' + t.category + '"') !== -1);
  ok(key + " difficulty only on runs", isRun === !!t.difficulty && isRun === (card.indexOf("explore.fact.diff") !== -1));
  ok(key + " run length matches travel.json", isRun ? stringsEn[key + ".run"] === t.run_km + " km" : !("run_km" in t));
  ok(key + " climb matches travel.json", t.run_climb_m
    ? stringsEn[key + ".climb"] === t.run_climb_m.toLocaleString("en-US") + " m"
    : card.indexOf("explore.fact.climb") === -1);
  if (isRun) ok(key + " difficulty matches travel.json", fallbackText(card, Object.keys(stringsEn).filter(function(k) {
    return /^explore\.diff\./.test(k) && card.indexOf('data-i18n="' + k + '"') !== -1;
  })[0]) === t.difficulty);
});

journal.forEach(function(j, i) {
  var n = i + 1;
  ok("journal fallback card" + n + " cat matches strings.en",     fallbackText(journalPartial, "journal.card" + n + ".cat")     === normalizeText(stringsEn["journal.card" + n + ".cat"]));
  ok("journal fallback card" + n + " title matches strings.en",   fallbackText(journalPartial, "journal.card" + n + ".title")   === normalizeText(stringsEn["journal.card" + n + ".title"]));
  ok("journal fallback card" + n + " excerpt matches strings.en", fallbackText(journalPartial, "journal.card" + n + ".excerpt") === normalizeText(stringsEn["journal.card" + n + ".excerpt"]));
});

/* ── 3. Generated output checks ──────────────────────────────────────────── */
console.log("\n\u2500\u2500 Generated output checks");
var html = fs.readFileSync("index.html", "utf8");
var css  = fs.readFileSync("cp12.css",   "utf8");
var js   = fs.readFileSync("cp12.js",    "utf8");

// Output sizes
ok("index.html > 30 KB", Buffer.byteLength(html,"utf8") / 1024 > 30);
ok("cp12.css   > 40 KB", Buffer.byteLength(css,  "utf8") / 1024 > 40);
ok("cp12.js    > 12 KB", Buffer.byteLength(js,   "utf8") / 1024 > 12);

// rooms-data injection
ok("index.html contains #rooms-data script",  html.indexOf('id="rooms-data"') !== -1);
ok("index.html contains #rooms-grid target",  html.indexOf('id="rooms-grid"') !== -1);
ok("#rooms-data is valid JSON array",         function() {
  var m = html.match(/<script id="rooms-data"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return false;
  try { var d = JSON.parse(m[1].trim()); return Array.isArray(d) && d.filter(function(r){ return !r.comingSoon; }).length === 7; }
  catch(e) { return false; }
}());
ok("#rooms-data comes after #cp12-wrap close", function() {
  var wrapClose = html.indexOf("/#cp12-wrap");
  var dataStart = html.indexOf('id="rooms-data"');
  return wrapClose !== -1 && dataStart !== -1 && dataStart > wrapClose;
}());

// i18n data injection
ok("index.html contains #lang-vi-data script", html.indexOf('id="lang-vi-data"') !== -1);
ok("index.html contains #lang-en-data script", html.indexOf('id="lang-en-data"') !== -1);
ok("#lang-vi-data is valid JSON object",        function() {
  var m = html.match(/<script id="lang-vi-data"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return false;
  try { var d = JSON.parse(m[1].trim()); return typeof d === "object" && !!d["nav.rooms"]; }
  catch(e) { return false; }
}());
ok("#lang-en-data is valid JSON object",        function() {
  var m = html.match(/<script id="lang-en-data"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return false;
  try { var d = JSON.parse(m[1].trim()); return typeof d === "object" && !!d["nav.rooms"]; }
  catch(e) { return false; }
}());
ok("index.html — i18n FOUC inline script",     html.indexOf("i18n-loading") !== -1);
ok("index.html — data-i18n attributes present",html.indexOf('data-i18n=') !== -1);
ok("index.html — lang-btn in nav",             html.indexOf('id="cp12-lang-btn"') !== -1);

// HTML structure
ok("index.html — <main id=\"cp12-main\">",       html.indexOf('<main id="cp12-main">') !== -1);
ok("index.html — key sections present",          function() {
  return SECTION_IDS.every(function(id) {
    return html.indexOf('id="' + id + '"') !== -1;
  });
}());
var dataSectionIds = attrValues(html, "data-section");
var dotsNavMatch = html.match(/<nav id="cp12-dots"[\s\S]*?<\/nav>/);
var dotTargets = dotsNavMatch ? attrValues(dotsNavMatch[0], "data-target") : [];
ok("index.html — data-section order matches page sections", sameArray(dataSectionIds, SECTION_IDS));
ok("index.html — dot targets match data-section order", sameArray(dotTargets, dataSectionIds));
ok("index.html — at least 3 testimonial cards",  (html.match(/class="testimonial-card/g) || []).length >= 3);
ok("index.html — Nhân Ái Nguyễn review present", html.indexOf("Nhân Ái Nguyễn") !== -1 && html.indexOf("Homestay sạch sẽ, đầy đủ tiện nghi.") !== -1);
ok("index.html — skip-nav link",                 html.indexOf("skip-nav") !== -1);
ok("index.html — og:image meta",                 /property="og:image"/.test(html));
ok("index.html — twitter:card meta",             /name="twitter:card"/.test(html));
ok("index.html — canonical link",               /rel="canonical"/.test(html));
ok("index.html — JSON-LD LodgingBusiness",       html.indexOf('"@type": "LodgingBusiness"') !== -1);
var bookableRoomsCount = rooms.filter(function (r) { return !r.comingSoon; }).length;
ok("index.html — JSON-LD numberOfRooms matches bookable count", new RegExp('"numberOfRooms":\\s*' + bookableRoomsCount + '\\b').test(html));
ok("index.html — theme-color meta",              html.indexOf("theme-color") !== -1);
ok("index.html — cp12.js defer",                 html.indexOf('src="cp12.js" defer') !== -1);

// CSS invariants (quick)
ok("cp12.css — :root variables block",           /:root\s*\{[\s\S]*--pine\s*:/.test(css));
ok("cp12.css — @keyframes cp12fu",               /\@keyframes cp12fu/.test(css));
ok("cp12.css — .cp12-reveal class",              /\.cp12-reveal/.test(css));
ok("cp12.css — dot-nav styles",                  /#cp12-dots/.test(css));
ok("cp12.css — modal styles",                    /#cp12-wrap \.modal/.test(css));

// JS IIFE structure
ok("cp12.js — IIFE 0 lang-switcher",             js.indexOf("window.cp12SwitchLang") !== -1);
ok("cp12.js — IIFE 0 cp12Lang global",           js.indexOf("window.cp12Lang") !== -1);
ok("cp12.js — IIFE 0 localStorage",              js.indexOf("localStorage") !== -1);
ok("cp12.js — IIFE 1 rooms renderer",            js.indexOf("rooms-data") !== -1);
ok("cp12.js — IIFE 1 cp12RenderRooms global",    js.indexOf("window.cp12RenderRooms") !== -1);
ok("cp12.js — IIFE 3 heroPlayBtn",               js.indexOf("heroPlayBtn") !== -1);
ok("cp12.js — IIFE 4 filter-tabs",               js.indexOf("filter-tabs") !== -1);
ok("cp12.js — IIFE 5 cp12OpenModal global",      js.indexOf("window.cp12OpenModal") !== -1);
ok("cp12.js — IIFE 5 IntersectionObserver",      js.indexOf("IntersectionObserver") !== -1);
ok("cp12.js — IIFE 5 prefers-reduced-motion fallback", js.indexOf("classList.add(\"visible\")") !== -1);
ok("cp12.js — XSS cp12Esc shared utility",        js.indexOf("window.cp12Esc") !== -1);
ok("cp12.js — IIFE 6 cp12ObserveLazy global",   js.indexOf("window.cp12ObserveLazy") !== -1);
ok("cp12.js — IIFE 6 lazy shimmer cp12-loaded", js.indexOf("cp12-loaded") !== -1);

/* ── 4. IIFE source file content checks ─────────────────────────────────── */
console.log("\n\u2500\u2500 IIFE source files");
var switcherJs = fs.readFileSync("src/shared/lang-switcher.js",   "utf8");
var roomsJs    = fs.readFileSync("src/features/rooms/rooms.js",    "utf8");
var roomModalJs = fs.readFileSync("src/features/rooms/room-modal.js", "utf8");
var videoJs    = fs.readFileSync("src/features/video/video.js",    "utf8");
var exploreJs  = fs.readFileSync("src/features/explore/explore.js","utf8");
var revealJs   = fs.readFileSync("src/shared/scroll-reveal.js",    "utf8");

ok("lang-switcher.js — self-contained IIFE",  /\(function\s*\(\)/.test(switcherJs));
ok("lang-switcher.js — window.cp12SwitchLang", switcherJs.indexOf("window.cp12SwitchLang") !== -1);
ok("lang-switcher.js — window.cp12Lang",       switcherJs.indexOf("window.cp12Lang") !== -1);
ok("lang-switcher.js — data-i18n query",       switcherJs.indexOf("[data-i18n]") !== -1);
ok("lang-switcher.js — data-i18n-html query",  switcherJs.indexOf("[data-i18n-html]") !== -1);
ok("lang-switcher.js — FOUC class remove",     switcherJs.indexOf("i18n-loading") !== -1);
ok("rooms.js — self-contained IIFE",   /\(function\s*\(\)/.test(roomsJs));
ok("rooms.js — escHtml guard",         roomsJs.indexOf("escHtml") !== -1);
ok("lang-switcher.js — XSS &amp; replacement", switcherJs.indexOf("&amp;") !== -1);
ok("rooms.js — cp12RenderRooms export",roomsJs.indexOf("window.cp12RenderRooms") !== -1);
ok("rooms.js — lang-aware desc_vi",    roomsJs.indexOf("desc_vi") !== -1);
ok("rooms.js — native photo button",   roomsJs.indexOf("room-photo-btn") !== -1);
ok("rooms.js — never uses camera originals", roomsJs.indexOf("details/") === -1);
ok("room-modal.js — loads resized copies only", /galleryPath\(photo\.src, ""\)/.test(roomModalJs) && !/JSON\.stringify\(photo\.src\)/.test(roomModalJs));
ok("rooms.js — no card role button",   roomsJs.indexOf('setAttribute("role", "button")') === -1);
ok("video.js — self-contained IIFE",   /\(function\s*\(\)/.test(videoJs));
ok("video.js — cp12OpenModal guard",   videoJs.indexOf("window.cp12OpenModal") !== -1);
ok("explore.js — self-contained IIFE", /\(function\s*\(\)/.test(exploreJs));
ok("explore.js — aria-selected",       exploreJs.indexOf("aria-selected") !== -1);
ok("scroll-reveal.js — try/catch",     /try\s*\{/.test(revealJs) && /catch\s*\(e\)/.test(revealJs));
ok("scroll-reveal.js — cachedNav",     revealJs.indexOf("let cachedNav = null") !== -1);
ok("scroll-reveal.js — focus trap",    revealJs.indexOf("focus trap") !== -1);
ok("scroll-reveal.js — passive scroll",revealJs.indexOf("passive") !== -1);
ok("scroll-reveal.js — RAF batching",  revealJs.indexOf("rafPending") !== -1);
ok("scroll-reveal.js — uses data-section registry", revealJs.indexOf('querySelectorAll("[data-section]")') !== -1);
var lazyLoaderJs = fs.readFileSync("src/shared/lazy-loader.js", "utf8");
ok("lazy-loader.js — self-contained IIFE",      /\(function\s*\(\)/.test(lazyLoaderJs));
ok("lazy-loader.js — IntersectionObserver",     lazyLoaderJs.indexOf("IntersectionObserver") !== -1);
ok("lazy-loader.js — cp12ObserveLazy export",   lazyLoaderJs.indexOf("window.cp12ObserveLazy") !== -1);
ok("lazy-loader.js — JSON.stringify XSS guard", lazyLoaderJs.indexOf("JSON.stringify") !== -1);
ok("lazy-loader.js — try/catch fallback",       /try\s*\{/.test(lazyLoaderJs) && /catch\s*\(e\)/.test(lazyLoaderJs));

/* ── 5. Static asset checks ──────────────────────────────────────────────── */
console.log("\n\u2500\u2500 Static assets");

var staticImgs = [
  "static/img/hero/hero-cover-480.avif",
  "static/img/hero/hero-cover-480.webp",
  "static/img/hero/hero-cover-480.jpg",
  "static/img/hero/hero-cover-768.avif",
  "static/img/hero/hero-cover-768.webp",
  "static/img/hero/hero-cover-768.jpg",
  "static/img/hero/hero-cover-1200.avif",
  "static/img/hero/hero-cover-1200.webp",
  "static/img/hero/hero-cover-1200.jpg",
  "static/img/hero/hero-cover-1920.avif",
  "static/img/hero/hero-cover-1920.webp",
  "static/img/hero/hero-cover-1920.jpg",
  "static/img/travel/lake-run.jpg",
  "static/img/travel/flower-garden.jpg",
  "static/img/travel/langbiang.jpg",
  "static/img/travel/night-market.jpg",
  "static/img/travel/hill-loop.jpg",
  "static/img/travel/zen-monastery.jpg"
];
var travelPhotos = ["lake-run","flower-garden","langbiang","night-market","hill-loop","zen-monastery"];
travelPhotos.forEach(function(name) {
  staticImgs.push("static/img/travel/" + name + "-large.webp", "static/img/travel/" + name + "-small.webp");
});
staticImgs.forEach(function(f) {
  ok(f + " exists", fs.existsSync(path.join(__dirname, f)));
});
rooms.filter(function (r) { return !!r.coverPhoto; }).forEach(function (r) {
  var stem = path.basename(r.coverPhoto, ".jpg");
  [360, 540, 720, 1080].forEach(function (w) {
    ["avif", "webp", "jpg"].forEach(function (format) {
      var variant = "static/img/rooms/catalog/variants/" + stem + "-" + w + "." + format;
      ok(variant + " exists", fs.existsSync(path.join(__dirname, variant)));
    });
  });
});
ok("favicon.svg at root",                  fs.existsSync(path.join(__dirname, "favicon.svg")));
ok("robots.txt at root",                   fs.existsSync(path.join(__dirname, "robots.txt")));
ok("static/docs/.gitkeep placeholder",     fs.existsSync(path.join(__dirname, "static/docs/.gitkeep")));

var robotsTxt = fs.readFileSync("robots.txt", "utf8");
ok("robots.txt — allows crawlers",          /User-agent:\s*\*/.test(robotsTxt) && /Allow:\s*\//.test(robotsTxt));
ok("index.html — CSP allows same-origin connect", /connect-src 'self'/.test(html));

// A-2: No legacy img/ URL references in generated CSS
ok("cp12.css — A-2: no legacy url(img/...) paths", !/url\(["']?img\//.test(css));

// Phase 10: Travel images moved from CSS url() to HTML data-bg (lazy-loaded by IIFE 6)
travelPhotos.forEach(function(name) {
  var large = "static/img/travel/" + name + "-large.webp";
  var small = "static/img/travel/" + name + "-small.webp";
  ok("index.html — data-bg " + large,       html.indexOf('data-bg="' + large + '"') !== -1);
  ok("index.html — data-bg-small " + small, html.indexOf('data-bg-small="' + small + '"') !== -1);
  ok(large + " under 150 KB", fs.statSync(path.join(__dirname, large)).size < 150 * 1024);
});

// Hero preload must pick the same file as the hero <picture>, or phones download the photo twice
var heroPreloads = (html.match(/<link\b[^>]*>/g) || []).filter(function (tag) {
  return tag.indexOf('rel="preload"') !== -1 && tag.indexOf("hero-cover") !== -1;
});
var heroAvif = (html.match(/<source\b[^>]*>/g) || []).filter(function (tag) {
  return tag.indexOf('type="image/avif"') !== -1 && tag.indexOf("hero-cover") !== -1;
})[0] || "";
var heroPreload = heroPreloads[0] || "";
ok("index.html — one hero preload, AVIF with fetchpriority=high",
  heroPreloads.length === 1 && attrValues(heroPreload, "type")[0] === "image/avif" &&
  attrValues(heroPreload, "fetchpriority")[0] === "high");
[["imagesrcset", "srcset"], ["imagesizes", "sizes"]].forEach(function (pair) {
  var preloadValue = attrValues(heroPreload, pair[0])[0];
  ok("index.html — hero preload " + pair[0] + " equals the picture's AVIF " + pair[1],
    !!preloadValue && preloadValue === attrValues(heroAvif, " " + pair[1])[0]);
});

/* ── Report ──────────────────────────────────────────────────────────────── */
console.log("\n\u2500\u2500 Results");
passes.forEach(function(p){ console.log(p); });
if (errors.length) {
  console.log("");
  errors.forEach(function(e){ console.log(e); });
  console.log("\n" + errors.length + " check(s) failed out of " + (passes.length + errors.length) + ".\n");
  process.exit(1);
} else {
  console.log("\nAll " + passes.length + " checks passed.\n");
}
