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
  if (!grid || !Array.isArray(rooms)) return;

  const escHtml = window.cp12Esc;
  const bookableRooms = rooms.filter(function (r) { return !r.comingSoon; });

  /* Rooms grouped by kind, in the order the groups first appear in rooms.json.
   * A group states type, toilet and both prices once; build.js (Phase 8f)
   * checks that its rooms really share them. */
  const groups = [];
  bookableRooms.forEach(function (r) {
    let group = groups.filter(function (g) { return g.id === r.group; })[0];
    if (!group) {
      group = { id: r.group, rooms: [] };
      groups.push(group);
    }
    group.rooms.push(r);
  });

  function renderRooms(lang) {
    const isVi = lang === "vi";
    const strings = window.cp12GetStrings(lang);

    if (rooms.length === 0) {
      grid.innerHTML = '<p class="rooms-empty">' + (isVi ? "Thông tin phòng sẽ sớm cập nhật." : "Room details coming soon.") + "</p>";
      return;
    }

    function text(key) {
      return strings[key] || "";
    }

    function localized(room, field) {
      return (isVi && room[field + "_vi"]) ? room[field + "_vi"] : room[field];
    }

    /* Cards use the one-line summary; the full description is in the modal */
    function shortDesc(room) {
      return isVi ? (room.summary_vi || room.desc_vi) : (room.summary || room.desc);
    }

    function price(value) {
      return escHtml(window.cp12FormatPrice(value, lang));
    }

    function roomImagePicture(src, alt, isWide) {
      const slashIndex = src.lastIndexOf("/");
      const stem = src.slice(slashIndex + 1, src.lastIndexOf("."));
      const variantBase = src.slice(0, slashIndex + 1) + "variants/" + stem + "-";
      const sizes = isWide
        ? "(max-width: 900px) 100vw, 720px"
        : "(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 384px";

      function srcset(format) {
        return [360, 540, 720, 1080].map(function (w) {
          return variantBase + w + "." + format + " " + w + "w";
        }).join(", ");
      }

      return (
        '<picture class="room-photo">' +
        '<source type="image/avif" srcset="' + escHtml(srcset("avif")) + '" sizes="' + escHtml(sizes) + '">' +
        '<source type="image/webp" srcset="' + escHtml(srcset("webp")) + '" sizes="' + escHtml(sizes) + '">' +
        '<img src="' + escHtml(src) + '" srcset="' + escHtml(srcset("jpg")) + '" sizes="' + escHtml(sizes) + '" alt="' + escHtml(alt) + '" loading="lazy" decoding="async" width="1080" height="720">' +
        "</picture>"
      );
    }

    /* Not bookable yet: one text row, no modal and no booking link */
    function renderComingSoon(r) {
      return (
        '<div class="room-soon">' +
        '<h3 class="room-name">' + escHtml(localized(r, "name")) + "</h3>" +
        '<p class="room-soon-desc">' + escHtml(shortDesc(r)) + "</p>" +
        '<p class="room-soon-price"><strong class="num">' + price(r.price) + "</strong> " + escHtml(text("rooms.perNight")) +
        '<span class="room-soon-status">' + escHtml(text("rooms.comingSoon")) + "</span></p>" +
        "</div>"
      );
    }

    function renderRoomCard(r, isWide) {
      const name = localized(r, "name");
      const inRoomName = '<span class="sr-only">: ' + escHtml(name) + "</span>";
      const photoCount = (r.photos || []).length || 1;

      /* Pre-filled booking email with the room name in the subject */
      const bookHref = "mailto:cp12tramdungchill@gmail.com?subject=" +
        encodeURIComponent((isVi ? "Đặt phòng — " : "Booking — ") + name) +
        "&body=" + encodeURIComponent(isVi ? "Xin chào CP12," : "Hi CP12,");

      return (
        '<article class="room-card">' +
        roomImagePicture(r.coverPhoto, name, isWide) +
        '<div class="room-body">' +
        '<h4 class="room-name">' + escHtml(name) + "</h4>" +
        '<p class="room-desc">' + escHtml(shortDesc(r)) + "</p>" +
        '<div class="room-actions">' +
        '<a href="' + escHtml(bookHref) + '" class="btn-primary">' + escHtml(text("rooms.book")) + inRoomName + "</a>" +
        '<button type="button" class="text-link room-photo-btn" data-room-id="' + escHtml(r.id) + '">' +
        escHtml(text("rooms.viewPhotos").replace("{n}", photoCount)) + inRoomName + "</button>" +
        "</div>" +
        "</div>" +
        "</article>"
      );
    }

    function renderGroup(group) {
      const key = "rooms.group." + group.id;
      const headingId = "rooms-" + group.id;
      const isWide = group.id === "double";
      return (
        '<section class="room-group room-group--' + escHtml(group.id) + '" aria-labelledby="' + escHtml(headingId) + '">' +
        '<div class="room-group-head">' +
        '<h3 class="room-group-name" id="' + escHtml(headingId) + '">' + escHtml(text(key)) + "</h3>" +
        '<p class="room-facts">' + escHtml(text(key + ".facts")) + "</p>" +
        "</div>" +
        '<dl class="room-prices">' +
        "<div><dt>" + escHtml(text("rooms.weekday")) + '</dt><dd class="num">' + price(group.rooms[0].price) + "</dd></div>" +
        "<div><dt>" + escHtml(text("rooms.weekend")) + '</dt><dd class="num">' + price(group.rooms[0].priceWeekend) + "</dd></div>" +
        "</dl>" +
        '<div class="room-list">' +
        group.rooms.map(function (r) { return renderRoomCard(r, isWide); }).join("\n") +
        "</div>" +
        "</section>"
      );
    }

    grid.innerHTML = groups.map(renderGroup).join("\n") +
      rooms.filter(function (r) { return r.comingSoon; }).map(renderComingSoon).join("\n");

    /* Attach gallery click handlers after each innerHTML write (handlers are destroyed on re-render) */
    grid.querySelectorAll(".room-photo-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const roomId = btn.getAttribute("data-room-id");
        const dataIndex = rooms.findIndex(function (room) { return room.id === roomId; });
        if (dataIndex < 0) return;
        if (window.cp12OpenRoomModal) {
          window.cp12OpenRoomModal(dataIndex, window.cp12Lang || "vi");
        } else {
          console.warn("[CP12] room modal not ready");
        }
      });
    });
  }

  /* Expose for lang-switcher (IIFE 0) to call on language change */
  window.cp12RenderRooms = renderRooms;

  function renderInitialRooms() {
    renderRooms(window.cp12Lang || "vi");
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
