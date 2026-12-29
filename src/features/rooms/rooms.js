/* ── 1. Rooms renderer ───────────────────────────────────── */
(function () {
  const dataEl = document.getElementById("rooms-data");
  if (!dataEl) return;
  let rooms;
  try {
    rooms = JSON.parse(dataEl.textContent);
  } catch (e) {
    console.warn("[CP12] Rooms data parse error:", e);
    return;
  }
  const grid = document.getElementById("rooms-grid");
  const indexList = document.getElementById("rooms-index-list");
  if (!grid || !Array.isArray(rooms)) return;

  const escHtml = window.cp12Esc;
  const BOOKING_URL = "https://zalo.me/84765679228";
  const FACT_ICONS = {
    guests: "bed",
    toilet: "toilet",
    balcony: "balcony",
    window: "window",
    furniture: "chair",
    bestFor: "users"
  };

  /* Vietnamese lives beside each English field: desc / desc_vi */
  function localized(item, key, lang) {
    return (lang === "vi" && item[key + "_vi"]) || item[key] || "";
  }

  function text(lang, key, values) {
    let str = window.cp12GetStrings(lang)[key] || key;
    Object.keys(values || {}).forEach(function (name) {
      str = str.replace("{" + name + "}", values[name]);
    });
    return str;
  }

  /* ── Pieces shared by the card and the room modal (IIFE 3) ── */

  function pricesHtml(room, lang) {
    const rows = [["rooms.weekday", room.price], ["rooms.weekend", room.priceWeekend]];
    return '<dl class="room-prices">' + rows.map(function (row) {
      return "<div><dt>" + escHtml(text(lang, row[0])) + "</dt>" +
        '<dd><span class="room-price num">' + escHtml(window.cp12FormatPrice(row[1], lang)) + "</span> " +
        escHtml(text(lang, "rooms.perNight")) + "</dd></div>";
    }).join("") + "</dl>";
  }

  function factsHtml(room, lang) {
    return '<dl class="room-facts">' + (room.facts || []).map(function (fact) {
      return '<div class="room-fact"><dt>' + window.cp12Icon(FACT_ICONS[fact.key] || "check") +
        escHtml(text(lang, "rooms.fact." + fact.key)) + "</dt>" +
        "<dd>" + escHtml(localized(fact, "value", lang)) + "</dd></div>";
    }).join("") + "</dl>";
  }

  function posterAlt(room, lang) {
    return text(lang, "rooms.posterAlt", {
      name: localized(room, "name", lang),
      type: text(lang, "rooms.type." + room.group),
      weekday: window.cp12FormatPrice(room.price, lang),
      weekend: window.cp12FormatPrice(room.priceWeekend, lang)
    });
  }

  /* ── Quick list: one link per open room, to its card ── */

  function cardId(room) {
    return "phong-" + room.id;
  }

  function indexItem(room, lang) {
    return (
      '<li><a href="#' + escHtml(cardId(room)) + '">' +
      '<span class="rooms-index-name">' + escHtml(localized(room, "name", lang)) + "</span> " +
      '<span class="rooms-index-type">' + escHtml(text(lang, "rooms.short." + room.group)) + "</span> " +
      '<span class="rooms-index-price num">' +
      escHtml(text(lang, "rooms.index.from", { price: window.cp12FormatPrice(room.price, lang) })) +
      "</span></a></li>"
    );
  }

  /* ── Card ── */

  function posterHtml(room, lang) {
    const base = room.coverPhoto.replace(/([^/]+)\.jpg$/, "variants/$1-");
    const sizes = "(width < 720px) min(100vw - 80px, 440px), (width <= 900px) 340px, (width < 1280px) 320px, 400px";
    function srcset(format) {
      return [360, 540, 720, 1080].map(function (w) {
        return base + w + "." + format + " " + w + "w";
      }).join(", ");
    }
    return (
      '<button type="button" class="room-poster" data-photo="0">' +
      "<picture>" +
      '<source type="image/avif" srcset="' + escHtml(srcset("avif")) + '" sizes="' + sizes + '">' +
      '<source type="image/webp" srcset="' + escHtml(srcset("webp")) + '" sizes="' + sizes + '">' +
      '<img src="' + escHtml(base + "720.jpg") + '" alt="' + escHtml(posterAlt(room, lang)) +
      '" loading="lazy" decoding="async" width="1080" height="1527">' +
      "</picture>" +
      '<span class="sr-only">. ' + escHtml(text(lang, "rooms.poster")) + "</span>" +
      "</button>"
    );
  }

  function stripHtml(room, lang) {
    const strip = room.strip || [];
    const more = room.photos.length - strip.length;
    return '<ul class="room-strip">' + strip.map(function (item, i) {
      const photoIndex = room.photos.findIndex(function (photo) {
        return photo.src.endsWith("/" + item.photo + ".jpg");
      });
      if (photoIndex < 0) return "";
      const isLast = i === strip.length - 1 && more > 0;
      return (
        '<li><button type="button" class="room-print" data-photo="' + (photoIndex + 1) + '">' +
        '<span class="room-print-img">' +
        '<img src="' + escHtml("static/img/rooms/catalog/photos/gallery/" + room.id + "-" + item.photo + "-strip.webp") +
        '" alt="' + escHtml(localized(room.photos[photoIndex], "alt", lang)) +
        '" loading="lazy" decoding="async" width="600" height="400">' +
        (isLast ? '<span class="room-print-more num" aria-hidden="true">+' + more + "</span>" : "") +
        "</span>" +
        '<span class="room-print-label" aria-hidden="true">' + escHtml(localized(item, "label", lang)) + "</span>" +
        (isLast ? '<span class="sr-only">, ' + escHtml(text(lang, "rooms.morePhotos", { n: more })) + "</span>" : "") +
        "</button></li>"
      );
    }).join("") + "</ul>";
  }

  function roomCard(room, lang) {
    const name = localized(room, "name", lang);
    return (
      '<article class="room-card" id="' + escHtml(cardId(room)) + '" tabindex="-1" aria-label="' + escHtml(name) +
      '" data-room-id="' + escHtml(room.id) + '">' +
      posterHtml(room, lang) +
      '<div class="room-info">' +
      '<div class="room-head">' +
      '<div><h3 class="room-name">' + escHtml(name) + "</h3>" +
      '<p class="room-type">' + escHtml(text(lang, "rooms.type." + room.group)) + "</p></div>" +
      pricesHtml(room, lang) +
      "</div>" +
      '<p class="room-desc">' + escHtml(localized(room, "desc", lang)) + "</p>" +
      factsHtml(room, lang) +
      "</div>" +
      '<div class="room-more">' +
      stripHtml(room, lang) +
      '<div class="room-actions">' +
      '<a href="' + BOOKING_URL + '" class="btn-primary" target="_blank" rel="noopener noreferrer">' +
      escHtml(text(lang, "panel.bookBtn")) + '<span class="sr-only">: ' + escHtml(name) + "</span></a>" +
      '<button type="button" class="btn-outline btn-outline--on-light room-photo-btn" data-photo="1">' +
      escHtml(text(lang, "rooms.viewPhotos", { n: room.photos.length })) +
      '<span class="sr-only">: ' + escHtml(name) + "</span></button>" +
      "</div></div></article>"
    );
  }

  /* Not open yet: one slim row, no modal and no booking link */
  function comingSoonRow(room, lang) {
    return (
      '<article class="room-soon">' +
      '<h3 class="room-name">' + escHtml(localized(room, "name", lang)) + "</h3>" +
      '<p class="room-soon-badge">' + escHtml(text(lang, "rooms.comingSoon")) + "</p>" +
      '<p class="room-desc">' + escHtml(localized(room, "desc", lang)) + "</p>" +
      '<p class="room-soon-price"><span class="room-price num">' + escHtml(window.cp12FormatPrice(room.price, lang)) +
      "</span> " + escHtml(text(lang, "rooms.perNight")) + "</p>" +
      "</article>"
    );
  }

  function renderRooms(lang) {
    if (rooms.length === 0) {
      const emptyMsg = (lang === "vi") ? "Thông tin phòng sẽ sớm cập nhật." : "Room details coming soon.";
      grid.innerHTML = '<p class="rooms-empty">' + emptyMsg + "</p>";
      return;
    }
    if (indexList) {
      indexList.innerHTML = rooms.filter(function (room) { return !room.comingSoon; })
        .map(function (room) { return indexItem(room, lang); }).join("");
    }
    grid.innerHTML = rooms.map(function (room) {
      return room.comingSoon ? comingSoonRow(room, lang) : roomCard(room, lang);
    }).join("\n");
  }

  /* The poster, each strip photo and the "see photos" button all carry
   * data-photo: the item the modal opens on (0 is the poster). */
  grid.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-photo]");
    if (!btn) return;
    const roomId = btn.closest(".room-card").getAttribute("data-room-id");
    const roomIndex = rooms.findIndex(function (room) { return room.id === roomId; });
    if (roomIndex < 0) return;
    if (window.cp12OpenRoomModal) {
      window.cp12OpenRoomModal(roomIndex, window.cp12Lang || "vi", Number(btn.getAttribute("data-photo")));
    } else {
      console.warn("[CP12] room modal not ready");
    }
  });

  /* Expose for the room modal (IIFE 3) */
  window.cp12RoomPrices    = pricesHtml;
  window.cp12RoomFacts     = factsHtml;
  window.cp12RoomPosterAlt = posterAlt;

  /* Expose for lang-switcher (IIFE 0) to call on language change */
  window.cp12RenderRooms = renderRooms;

  function renderInitialRooms() {
    renderRooms(window.cp12Lang || "vi");
    /* The cards did not exist when the browser looked for a #phong-… address */
    if (window.location.hash.indexOf("#phong-") === 0) {
      const card = document.getElementById(window.location.hash.slice(1));
      if (card) card.scrollIntoView();
    }
  }

  /* Rooms sit below the hero; defer the initial card work until after first paint. */
  if (window.requestAnimationFrame) {
    window.requestAnimationFrame(function () {
      setTimeout(renderInitialRooms, 0);
    });
  } else {
    setTimeout(renderInitialRooms, 0);
  }
})();
