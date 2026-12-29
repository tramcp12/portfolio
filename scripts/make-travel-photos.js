#!/usr/bin/env node
/**
 * scripts/make-travel-photos.js — page copies of the photos in the Explore section.
 *
 * Reads static/img/travel/{name}.jpg and writes, beside it,
 *   {name}-large.webp (up to 1280px) and {name}-small.webp (800px, phones), cropped to 3:2.
 * Run after changing a photo:
 *   node scripts/make-travel-photos.js
 */
"use strict";

const path  = require("path");
const sharp = require("sharp");
const dir   = path.join(__dirname, "..", "static/img/travel");

/* Which part of a photo taller than 3:2 to keep: 0 is the top, 1 the bottom */
const FOCUS = {
  "lake-run": 1,
  "flower-garden": 0.5,
  "night-market": 0.5,
  "zen-monastery": 0.6,
  "langbiang": 0.4,
  "hill-loop": 1,
};
/* Fine leaf and crowd detail costs bytes; these stay under 150 KB */
const QUALITY = { "flower-garden": 50, "night-market": 50, "zen-monastery": 46, "hill-loop": 66 };
const LARGE = { "flower-garden": 1200, "zen-monastery": 1160 };

(async function () {
  for (const name of Object.keys(FOCUS)) {
    const src = path.join(dir, name + ".jpg");
    const { width, height } = await sharp(src).metadata();
    const w = Math.min(width, Math.round(height * 1.5));
    const h = Math.min(height, Math.round(width / 1.5));
    const region = {
      left: Math.round((width - w) / 2),
      top: Math.round((height - h) * FOCUS[name]),
      width: w,
      height: h,
    };
    for (const [size, max] of [["large", LARGE[name] || 1280], ["small", 800]]) {
      const out = await sharp(src)
        .extract(region)
        .resize({ width: max, withoutEnlargement: true })
        .webp({ quality: QUALITY[name] || 74 })
        .toFile(path.join(dir, name + "-" + size + ".webp"));
      console.log(name + "-" + size, out.width + "x" + out.height, Math.round(out.size / 1024) + " KB");
    }
  }
})();
