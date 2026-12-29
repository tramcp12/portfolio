#!/usr/bin/env node
/**
 * scripts/make-room-strip.js — 3:2 crops for the photo strip on each room card.
 *
 * Reads rooms.json strip[] and writes
 *   static/img/rooms/catalog/photos/gallery/{id}-{photo}-strip.webp (600x400)
 * from static/img/rooms/details/{id}/{photo}.jpg. Run after changing strip[]:
 *   node scripts/make-room-strip.js
 */
"use strict";

const path  = require("path");
const sharp = require("sharp");
const root  = path.join(__dirname, "..");
const rooms = require("../src/data/rooms.json");

/* Upright photos lose most of their height in a 3:2 crop, so say where to look:
 * 0 keeps the top of the photo, 1 the bottom. Anything unlisted uses the middle. */
const FOCUS = {
  "feb-02/toilet-1": 0.72,
  "feb-02/decord-1": 0.75,
  "aug-08/toilet-1": 0.75,
  "sep-09/toilet-2": 0.75,
  "sep-09/window-1": 0.7,
  "oct-10/1-bed-view-1": 0.75,
  "oct-10/1-bed-view-2": 0.32,
  "oct-10/toilet-1": 0.7,
  "oct-10/decord-1": 0.36,
  "nov-11/1-bed-view-2": 0.55,
};

/* Optional tighter 3:2 crop: left, top and width as fractions of the upright photo (height follows). Overrides FOCUS. */
const CROP = {
  "nov-11/1-bed-view-1": { left: 0, top: 0.18, width: 0.58 },
};

async function crop(id, photo) {
  const src = path.join(root, "static/img/rooms/details", id, photo + ".jpg");
  const upright = await sharp(src).rotate().toBuffer({ resolveWithObject: true });
  const width = upright.info.width;
  const height = upright.info.height;
  const w = Math.min(width, Math.round(height * 1.5));
  const h = Math.min(height, Math.round(width / 1.5));
  const focus = FOCUS[id + "/" + photo] ?? 0.5;
  const box = CROP[id + "/" + photo];
  const area = box
    ? { left: Math.round(width * box.left), top: Math.round(height * box.top), width: Math.round(width * box.width), height: Math.round(width * box.width / 1.5) }
    : { left: Math.round((width - w) / 2), top: Math.round((height - h) * focus), width: w, height: h };
  await sharp(upright.data)
    .extract(area)
    .resize(600, 400)
    .webp({ quality: 76 })
    .toFile(path.join(root, "static/img/rooms/catalog/photos/gallery", id + "-" + photo + "-strip.webp"));
}

(async function () {
  let count = 0;
  for (const room of rooms) {
    for (const item of room.strip || []) {
      await crop(room.id, item.photo);
      count++;
    }
  }
  console.log("wrote " + count + " strip photos");
})();
