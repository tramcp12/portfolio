#!/usr/bin/env node
/**
 * build.js — Trạm CP12 source assembler
 *
 * Phase 1 (complete): CSS split
 *   CSS assembled from src/ source files in cascade order.
 *
 * Phase 2 (complete): HTML split
 *   HTML assembled from src/ partials in DOM order.
 *
 * Phase 3 (complete): JS split
 *   JS assembled from 7 IIFE source files in DOM order.
 *
 * Phase 4 (complete): Data layer
 *   src/data/rooms.json injected as <script id="rooms-data"> for IIFE 1.
 *   src/data/journal.json injected as <script id="journal-data"> for the
 *   reading panel (features/journal/journal.js).
 *   src/data/travel.json is a reference file
 *   kept aligned with i18n strings by test.js; static HTML partials retained
 *   for SEO and no-JS fallback; no runtime renderers yet.
 *
 * Phase 5 (complete): i18n layer
 *   src/data/strings.vi.json and strings.en.json injected as
 *   <script id="lang-vi-data"> / <script id="lang-en-data"> for IIFE 0.
 *   IIFE 0 (lang-switcher.js) applies [data-i18n] swaps and re-renders rooms.
 *
 * Phase 6 (complete): Static asset migration
 *   Travel images moved from img/ to static/img/travel/ (renamed, no travel- prefix).
 *   favicon.svg kept at repo root. Asset path guard validates all static/img/
 *   url() references in the assembled CSS against real files on disk.
 */

"use strict";

var fs   = require("fs");
var path = require("path");
var cp   = require("child_process");

var root = __dirname;
var t0   = Date.now();

/* ── Helpers ──────────────────────────────────────────────────────────────── */

function readSrc(relPath) {
  return fs.readFileSync(path.join(root, "src", relPath), "utf8");
}

function writeRoot(name, content) {
  fs.writeFileSync(path.join(root, name), content, "utf8");
  var lines = content.split("\n").length;
  var kb    = (Buffer.byteLength(content, "utf8") / 1024).toFixed(1);
  console.log("  wrote " + name + " (" + lines + " lines, " + kb + " KB)");
}

function getFiles(dir, ext) {
  var results = [];
  var list = fs.readdirSync(path.join(root, "src", dir));
  list.forEach(function (file) {
    var fullPath = path.join(root, "src", dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      var subFiles = getFiles(dir + "/" + file, ext);
      results = results.concat(subFiles);
    } else if (file.endsWith(ext)) {
      results.push(dir + "/" + file);
    }
  });
  return results.sort();
}

function assertMinSize(name, content, minKB) {

  var actual = Buffer.byteLength(content, "utf8") / 1024;
  if (actual < minKB) {
    throw new Error(
      "Build guard: " + name + " is " + actual.toFixed(1) +
      " KB — expected at least " + minKB + " KB. " +
      "Possible empty-file bug in concat."
    );
  }
}

function run(cmd) {
  cp.execSync(cmd, { stdio: "inherit", cwd: root });
}

/* ── Assembly ─────────────────────────────────────────────────────────────── */

/* ── Phase 8: --allow-draft flag bypasses empty name/price guard for local editing ── */
var allowDraft = process.argv.indexOf("--allow-draft") !== -1;

console.log("\nBuilding Trạm CP12...\n");

/* ── Data ── Phase 4 + 5: load src/data/ JSON files ──────────────────────── */

var roomsData  = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "rooms.json"),      "utf8"));
var faqData    = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "faq.json"),        "utf8"));
var journalData = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "journal.json"), "utf8"));
var stringsVi  = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "strings.vi.json"), "utf8"));
var stringsEn  = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "strings.en.json"), "utf8"));

/* ── Security: CRIT-1 — validate data-i18n-html values against tag allowlist ─── */
/* Only <br>, <em>, <strong> are permitted. Any other HTML tag in a translation
 * string would be an unguarded innerHTML injection vector (stored XSS risk).    */
var SAFE_I18N_HTML = /^(?:[^<]|<br\s*\/?>|<\/?em>|<\/?strong>)*$/;
function validateI18nHtmlStrings(filename, strings) {
  Object.keys(strings).forEach(function (key) {
    var val = strings[key];
    if (typeof val === "string" && val.indexOf("<") !== -1) {
      if (!SAFE_I18N_HTML.test(val)) {
        throw new Error(
          "Security guard (CRIT-1): " + filename + "[\"" + key + "\"] contains disallowed HTML tags.\n" +
          "  Value: " + val + "\n" +
          "  Only <br>, <em>, <strong> are permitted in i18n strings."
        );
      }
    }
  });
}
validateI18nHtmlStrings("strings.vi.json", stringsVi);
validateI18nHtmlStrings("strings.en.json", stringsEn);

function injectJson(id, data) {
  return '\n    <script id="' + id + '" type="application/json">\n    ' +
    JSON.stringify(data).replace(/<\//g, "<\\/").replace(/<!--/g, "<\\!--") +
    "\n    </script>";
}

/* ── HTML ── Phase 2+7+9+10: assemble from src/ partials
 * Order: shell-head → dots → chrome → main-open →
 *   home → rooms → testimonials → explore → about → location → journal → faq →
 *   main-close → cta → footer → modal → room-modal → shell-close → jsonld
 */
var htmlParts = [
  readSrc("shell-head.html"),
  readSrc("layout/icons.html.partial"),
  readSrc("layout/dots.html.partial"),
  readSrc("layout/chrome.html.partial"),
  "\n      <main id=\"cp12-main\">",
  readSrc("features/home/home.html.partial"),
  readSrc("features/rooms/rooms.html.partial"),
  readSrc("features/testimonials/testimonials.html.partial"),
  readSrc("features/explore/explore.html.partial"),
  readSrc("features/about/about.html.partial"),
  readSrc("features/faq/faq.html.partial"),
  readSrc("features/location/location.html.partial"),
  readSrc("features/journal/journal.html.partial"),
  "\n      </main>\n      <!-- /#cp12-main -->",
  readSrc("features/cta/cta.html.partial"),
  readSrc("layout/footer.html.partial"),
  readSrc("layout/modal.html.partial"),
  // Phase 9: room detail modal — outside <main>, inside #cp12-wrap (B-1 invariant)
  readSrc("layout/room-modal.html.partial"),
  "    </div>\n    <!-- /#cp12-wrap -->",
  // Phase 4+5: data injected before </body> so defer-loaded cp12.js can find them
  injectJson("lang-vi-data", stringsVi),
  injectJson("lang-en-data", stringsEn),
  injectJson("rooms-data",   roomsData),
  injectJson("faq-data",     faqData),
  injectJson("journal-data", journalData),
  readSrc("layout/jsonld.html.partial"),
];
var html = htmlParts.join("\n");

/* ── CSS  ── Phase 1+7+9+10: concat from src/ source files
 * Cascade order: tokens → reset → typography →
 *   nav → nav-mobile → dots → next-btn →
 *   buttons → accessibility → dividers → tags → section-labels → animations → lazy-loader →
 *   home → rooms → room-modal → testimonials → explore → about →
 *   location → journal → faq → cta →
 *   footer → modal → responsive-sentinel → supports
 */
var cssSources = [
  "core/tokens.css",
  "core/reset.css",
  "core/typography.css",
  "layout/nav.css",
  "layout/nav-mobile.css",
  "layout/dots.css",
  "layout/next-btn.css",
  "core/buttons.css",
  "core/accessibility.css",
  "core/dividers.css",
  "core/tags.css",
  "core/section-labels.css",
  "core/animations.css",
  "shared/lazy-loader.css",
].concat(getFiles("features", ".css")).concat([
  "layout/footer.css",
  "layout/modal.css",
  "core/responsive-sentinel.css",
  "core/supports.css"
]);
var css = cssSources.map(function(f) { return readSrc(f); }).join("\n");

// CSS-1 build-time pre-check
var cgCount = (css.match(/Cormorant Garamond/g) || []).length;
var bvCount = (css.match(/Be Vietnam Pro/g) || []).length;
if (cgCount !== 1) throw new Error("CSS-1a build guard: Cormorant Garamond appears " + cgCount + " times (expected 1)");
if (bvCount !== 1) throw new Error("CSS-1b build guard: Be Vietnam Pro appears " + bvCount + " times (expected 1)");

/* ── JS   ── Phase 3+5+7+9+10: concat from src/ IIFE source files
 * Order: lang-switcher (IIFE 0) → features (IIFE 1-5) →
 *        scroll-reveal (IIFE 6) → lazy-loader (IIFE 7, must be last)
 */
var jsSources = [
  "shared/lang-switcher.js",
].concat(getFiles("features", ".js")).concat([
  "shared/scroll-reveal.js",
  "shared/lazy-loader.js"
]);
var js = jsSources.map(function(f) { return readSrc(f); }).join("\n\n");

/* ── Size guards ── protect against silent empty-file bugs ── */
assertMinSize("index.html", html, 30);
assertMinSize("cp12.css",   css,  40);
assertMinSize("cp12.js",    js,   12);

/* ── Phase 6: Asset path guard — validate static/img/ CSS references ─────── */
/* Every url("static/img/...") in the assembled CSS must point to a file that
 * actually exists in the repo. Catches broken image references at build time. */
var assetGuardRe = /url\(["']?(static\/img\/[^"')]+)["']?\)/g;
var assetMatch;
while ((assetMatch = assetGuardRe.exec(css)) !== null) {
  var assetPath = path.join(root, assetMatch[1]);
  if (!fs.existsSync(assetPath)) {
    throw new Error(
      "Phase 6 asset guard: CSS references missing file:\n" +
      "  url(\"" + assetMatch[1] + "\")\n" +
      "  Full path: " + assetPath
    );
  }
}

/* ── Phase 7: Room photo asset guard — validate photos[] paths in rooms.json ─ */
/* Non-fatal for rooms without photos (photos field absent or empty = gradient-only room).
 * Only validates paths that are explicitly declared — prevents silent 404s at runtime. */
roomsData.forEach(function (room, idx) {
  if (!Array.isArray(room.photos) || room.photos.length === 0) return; /* no photos — skip */
  room.photos.forEach(function (photo, pi) {
    if (!photo.src) {
      throw new Error(
        "Phase 7 asset guard: rooms[" + idx + "].photos[" + pi + "] missing 'src' field."
      );
    }
    var photoPath = path.join(root, photo.src);
    if (!fs.existsSync(photoPath)) {
      throw new Error(
        "Phase 7 asset guard: Room photo missing on disk:\n" +
        "  room[" + idx + "] \"" + room.name + "\", photo " + (pi + 1) + "\n" +
        "  src: \"" + photo.src + "\"\n" +
        "  Full path: " + photoPath + "\n" +
        "  Add the image or remove it from rooms.json photos[]."
      );
    }
  });
});

/* ── Phase 8a: coverPhoto asset guard — validate coverPhoto paths in rooms.json ─ */
/* Catches broken cover image references at build time. */
roomsData.forEach(function (room, idx) {
  if (!room.coverPhoto) return; /* no coverPhoto — gradient fallback, skip */
  var coverPath = path.join(root, room.coverPhoto);
  if (!fs.existsSync(coverPath)) {
    throw new Error(
      "Phase 8 asset guard: coverPhoto missing for room[" + idx + "] (id: " + (room.id || room.name) + "):\n" +
      "  coverPhoto: \"" + room.coverPhoto + "\"\n" +
      "  Full path: " + coverPath + "\n" +
      "  Add the image or remove coverPhoto from rooms.json."
    );
  }
});

/* ── Phase 8e: resized photo guard ───────────────────────────────────────── */
/* rooms.js and room-modal.js derive these paths from coverPhoto, photos[].src
 * and strip[].photo, so a missing copy would be a silent 404 at runtime.      */
roomsData.forEach(function (room) {
  var derived = [];
  if (room.coverPhoto) {
    var coverStem = path.posix.dirname(room.coverPhoto) + "/variants/" + path.basename(room.coverPhoto, ".jpg");
    [360, 540, 720, 1080].forEach(function (w) {
      ["avif", "webp", "jpg"].forEach(function (format) { derived.push(coverStem + "-" + w + "." + format); });
    });
  }
  var galleryStem = "static/img/rooms/catalog/photos/gallery/" + room.id + "-";
  var photoNames = (room.photos || []).map(function (photo) { return path.basename(photo.src, ".jpg"); });
  photoNames.forEach(function (name) {
    derived.push(galleryStem + name + ".webp", galleryStem + name + "-thumb.webp");
  });
  (room.strip || []).forEach(function (item) {
    if (photoNames.indexOf(item.photo) === -1) {
      throw new Error("Phase 8e data guard: room \"" + room.id + "\" strip photo \"" + item.photo + "\" is not in its photos[].");
    }
    derived.push(galleryStem + item.photo + "-strip.webp");
  });
  derived.forEach(function (file) {
    if (!fs.existsSync(path.join(root, file))) {
      throw new Error(
        "Phase 8e asset guard: missing resized photo for room \"" + room.id + "\": " + file + "\n" +
        "  Strip photos are made by: node scripts/make-room-strip.js"
      );
    }
  });
});

/* ── Phase 8f: room group guard ──────────────────────────────────────────── */
/* Rooms of the same type share both prices, and every type needs its name. */
var groupPrices = {};
roomsData.forEach(function (room) {
  if (room.comingSoon) return;
  if (!room.group || !room.priceWeekend) {
    throw new Error("Phase 8f data guard: room \"" + room.id + "\" needs group and priceWeekend.");
  }
  var prices = room.price + " / " + room.priceWeekend;
  if (groupPrices[room.group] && groupPrices[room.group] !== prices) {
    throw new Error("Phase 8f data guard: rooms in group \"" + room.group + "\" have different prices.");
  }
  groupPrices[room.group] = prices;
  [stringsVi, stringsEn].forEach(function (strings) {
    if (!strings["rooms.type." + room.group]) {
      throw new Error("Phase 8f data guard: missing string rooms.type." + room.group);
    }
  });
});

/* ── Phase 10: data-bg HTML asset guard — validate lazy-loaded image paths ── */
/* Every data-bg="static/img/..." attribute in assembled HTML must point to a
 * file that exists on disk. Mirrors the Phase 6 CSS url() guard.             */
var dataBgRe = /data-bg(?:-small)?="(static\/img\/[^"]+)"/g;
var dataBgMatch;
while ((dataBgMatch = dataBgRe.exec(html)) !== null) {
  var dataBgPath = path.join(root, dataBgMatch[1]);
  if (!fs.existsSync(dataBgPath)) {
    throw new Error(
      "Phase 10 data-bg guard: HTML references missing file:\n" +
      "  " + dataBgMatch[0] + "\n" +
      "  Full path: " + dataBgPath
    );
  }
}

/* ── Phase 8b: Empty name/price guard — CRIT-3 from design review ─────────── */
/* Prevents deploying rooms with placeholder/empty content. Use --allow-draft
 * to bypass during local editing. CI never passes --allow-draft.               */
if (!allowDraft) {
  roomsData.forEach(function (room, idx) {
    if (!room.name || !room.price) {
      throw new Error(
        "Phase 8 data guard: rooms[" + idx + "] (id: " + (room.id || "?") + ") has empty name or price.\n" +
        "  Fill in rooms.json before building for production.\n" +
        "  To bypass during editing, run: node build.js --allow-draft"
      );
    }
  });
}

/* ── Phase 8c: room image scheduling ─────────────────────────────────────── */
/* Rooms are below the fold. Do not preload catalog images here; eager room
 * preloads compete with the hero image and hurt the Phase 2 LCP gate. */
html = html.replace("<!-- @ROOMS_COVER_PRELOAD@ -->", "");

/* ── Phase 8d: JSON-LD numberOfRooms injection — count of bookable rooms ── */
/* Drives schema.org/LodgingBusiness numberOfRooms; counts only non-comingSoon
 * rooms so structured data reflects what guests can actually book today.    */
var bookableRoomsCount = roomsData.filter(function (r) { return !r.comingSoon; }).length;
html = html.replace("@ROOMS_COUNT@", String(bookableRoomsCount));

writeRoot("index.html", html);
writeRoot("cp12.css",   css);
writeRoot("cp12.js",    js);

/* ── Validate ─────────────────────────────────────────────────────────────── */

console.log("\nRunning architectural invariants...");
run("node validate.js");

console.log("Running HTML lint...");
run("npx html-validate index.html");

console.log("Running test suite...");
run("node test.js");

var elapsed = ((Date.now() - t0) / 1000).toFixed(2);
console.log("\nBuild complete in " + elapsed + "s\n");
