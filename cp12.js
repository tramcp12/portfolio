/* ── 0. Language Switcher ─────────────────────────────────── */
(function () {
  const STORAGE_KEY = "cp12-lang";
  const DEFAULT_LANG = "vi";

  /* ── Parse string data injected by build.js ── */
  const stringsMap = {};
  try {
    const viEl = document.getElementById("lang-vi-data");
    const enEl = document.getElementById("lang-en-data");
    if (viEl) stringsMap["vi"] = JSON.parse(viEl.textContent);
    if (enEl) stringsMap["en"] = JSON.parse(enEl.textContent);
  } catch (e) {
    console.warn("[CP12] Language data parse error:", e);
  }

  /* ── Apply a language to the page ── */
  function applyLang(lang) {
    const strings = stringsMap[lang];
    if (!strings) return;

    /* data-i18n: replace textContent (no HTML child elements) */
    const textEls = document.querySelectorAll("[data-i18n]");
    for (let i = 0; i < textEls.length; i++) {
      const key = textEls[i].getAttribute("data-i18n");
      if (strings[key] !== undefined) textEls[i].textContent = strings[key];
    }

    /* data-i18n-html: replace innerHTML (headings with <br>/<em>) */
    const htmlEls = document.querySelectorAll("[data-i18n-html]");
    for (let j = 0; j < htmlEls.length; j++) {
      const hkey = htmlEls[j].getAttribute("data-i18n-html");
      if (strings[hkey] !== undefined) htmlEls[j].innerHTML = strings[hkey];
    }

    /* data-i18n-aria-label: translate aria-label attribute */
    const ariaEls = document.querySelectorAll("[data-i18n-aria-label]");
    for (let k = 0; k < ariaEls.length; k++) {
      const akey = ariaEls[k].getAttribute("data-i18n-aria-label");
      if (strings[akey] !== undefined) ariaEls[k].setAttribute("aria-label", strings[akey]);
    }

    /* Update <html lang="…"> */
    document.documentElement.lang = lang;

    /* Update lang toggle button state — sync both nav and mobile overlay buttons */
    const langBtns = [
      document.getElementById("cp12-lang-btn"),
      document.getElementById("cp12-lang-btn-mobile")
    ];
    const isEn = lang === "en";
    const langAction = strings["nav.lang.label"] || (isEn ? "Switch to Vietnamese" : "Switch to English");
    langBtns.forEach(function(btn) {
      if (!btn) return;
      btn.setAttribute("aria-pressed", isEn ? "true" : "false");
      btn.removeAttribute("aria-label");
      const actionEl = btn.querySelector(".lang-action");
      if (actionEl) actionEl.textContent = langAction;
      const langViChild = btn.querySelector(".lang-vi");
      const langEnChild = btn.querySelector(".lang-en");
      if (lang === "vi") {
        if (langViChild) langViChild.classList.add("lang-active");
        if (langEnChild) langEnChild.classList.remove("lang-active");
      } else {
        if (langViChild) langViChild.classList.remove("lang-active");
        if (langEnChild) langEnChild.classList.add("lang-active");
      }
    });

    /* Re-render room cards with the new language */
    if (window.cp12RenderRooms) window.cp12RenderRooms(lang);

    /* Refresh room detail modal if open (IIFE 2 exposes this) */
    if (window.cp12RefreshModalLang) window.cp12RefreshModalLang(lang);

    /* Re-render FAQ with the new language */
    if (window.cp12RenderFaq) window.cp12RenderFaq(lang);

    /* Refresh the open journal article, if any */
    if (window.cp12RenderArticle) window.cp12RenderArticle(lang);

    /* Persist preference */
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}

    /* Expose globally for other IIFEs */
    window.cp12Lang = lang;
  }

  /* ── Expose switch API (called by lang button and external code) ── */
  window.cp12SwitchLang = function (lang) {
    applyLang(lang);
  };

  /* ── Apply initial language + remove FOUC guard class ── */
  const initialLang = (function () {
    try { return localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG; } catch (e) { return DEFAULT_LANG; }
  }());
  window.cp12Lang = initialLang;
  applyLang(initialLang);
  document.documentElement.classList.remove("i18n-loading");

  /* ── Shared HTML escape utility — exposed for IIFEs 1, 2, 7 ── */
  window.cp12Esc = function (str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  /* ── Shared price formatter — exposed for IIFE 1 ──
   * rooms.json stores "585K"; the page shows 585.000đ or 585,000 VND. */
  window.cp12FormatPrice = function (price, lang) {
    const thousands = parseInt(price, 10);
    if (!Number.isFinite(thousands)) return String(price);
    return lang === "vi" ? thousands + ".000đ" : thousands + ",000 VND";
  };

  /* ── Shared line-icon helper — exposed for IIFE 1 ──
   * Icons are <symbol>s in layout/icons.html.partial. */
  window.cp12Icon = function (name) {
    return '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-' + name + '"></use></svg>';
  };

  /* ── Shared i18n string accessor — exposed for IIFEs 1, 2, 7 ──
   * Single source of truth: stringsMap is parsed once at IIFE-0 init.
   * Downstream IIFEs avoid re-parsing the same JSON.
   * ──────────────────────────────────────────────────────────── */
  window.cp12GetStrings = function (lang) {
    return stringsMap[lang] || {};
  };

  /* ── Shared CSS duration token reader — exposed for IIFEs 2, 4, 5 ──
   * Reads a --dur-* CSS custom property and returns the value in ms.
   * Falls back if the token is missing or malformed.
   * ──────────────────────────────────────────────────────────── */
  window.cp12CssDuration = function (token, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
    const match = /^([\d.]+)(ms|s)$/.exec(value);
    if (!match) return fallback;
    const amount = Number(match[1]);
    if (!Number.isFinite(amount)) return fallback;
    return match[2] === "s" ? amount * 1000 : amount;
  };

  /* ── Wire lang toggle button clicks — nav + mobile overlay ── */
  const allLangBtns = [
    document.getElementById("cp12-lang-btn"),
    document.getElementById("cp12-lang-btn-mobile")
  ];
  allLangBtns.forEach(function(btn) {
    if (!btn) return;
    btn.addEventListener("click", function () {
      applyLang(window.cp12Lang === "en" ? "vi" : "en");
    });
  });
})();


/* ── 8. Policies: fold the detail lines on phones ─────────────
 * about.css folds .rule-desc only on narrow screens. Every title and key
 * fact stays visible; without JS nothing is folded. */
(function () {
  const section = document.getElementById("policies");
  const toggle  = section && section.querySelector(".rules-toggle");
  if (!toggle) return;

  section.classList.add("is-folded");
  toggle.hidden = false;
  toggle.addEventListener("click", function () {
    const folded = section.classList.toggle("is-folded");
    toggle.setAttribute("aria-expanded", folded ? "false" : "true");
  });
})();


/* ── 4. Travel filter tabs ────────────────────────────────── */
(function () {
  try {
  const wrap = document.getElementById("cp12-wrap");
  const tabs = wrap ? Array.from(wrap.querySelectorAll(".filter-tabs .tab")) : [];
  const cards = wrap ? Array.from(wrap.querySelectorAll(".explore-card")) : [];
  const grid = wrap ? wrap.querySelector(".travel-grid") : null;
  const status = document.getElementById("travel-filter-status");
  const emptyState = wrap ? wrap.querySelector(".explore-empty") : null;

  /* CRIT-3: Initialise tabpanel aria-labelledby to the default active tab */
  if (grid) grid.setAttribute("aria-labelledby", "tab-all");

  /* data-category holds one or more filters, e.g. "running nature" */
  function matches(card, f) {
    return f === "all" || card.getAttribute("data-category").split(" ").includes(f);
  }

  /* The lead card spans the row. The rest pair up, and an odd last one spans
   * the row too, so no filter leaves half a row empty. */
  function layOut(shown) {
    const hasLead = shown.length > 0 && shown[0].hasAttribute("data-lead");
    const oddOut = (shown.length - (hasLead ? 1 : 0)) % 2 === 1;
    shown.forEach(function (card, i) {
      const isLast = oddOut && i === shown.length - 1;
      card.classList.toggle("is-wide", (hasLead && i === 0) || isLast);
      card.classList.toggle("is-flipped", isLast && i > 0);
    });
  }

  tabs.forEach(function (tab) {
    const count = tab.querySelector(".tab-count");
    if (!count) return;
    count.textContent = cards.filter(function (card) {
      return matches(card, tab.getAttribute("data-filter"));
    }).length;
  });

  function filterCards(f, activeTabId) {
    const shown = cards.filter(function (card) { return matches(card, f); });
    const count = shown.length;
    cards.forEach(function (card) { card.hidden = !shown.includes(card); });
    layOut(shown);

    if (emptyState) {
      if (count === 0) {
        emptyState.classList.remove("sr-only");
        emptyState.removeAttribute("hidden");
      } else {
        emptyState.classList.add("sr-only");
        emptyState.setAttribute("hidden", "true");
      }
    }

    /* CRIT-3: Keep tabpanel label in sync with the active tab */
    if (grid && activeTabId) {
      grid.setAttribute("aria-labelledby", activeTabId);
    }
    /* CRIT-3: Announce result count via dedicated status element (not tabpanel) */
    if (status) {
      const isVi = window.cp12Lang === "vi";
      status.textContent = isVi
        ? count + " điểm đến được hiển thị"
        : count + " destination" + (count !== 1 ? "s" : "") + " shown";
    }
  }

  function activateTab(tab) {
    tabs.forEach(function (t) {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
      t.setAttribute("tabindex", "-1");
    });
    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");
    tab.setAttribute("tabindex", "0");
    filterCards(tab.getAttribute("data-filter"), tab.id);
  }

  tabs.forEach(function (tab, tabIndex) {
    tab.addEventListener("click", function () {
      activateTab(tab);
    });

    /* REC-1: Arrow key navigation for filter tabs (ARIA tabs pattern) */
    tab.addEventListener("keydown", function (e) {
      let idx = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        idx = (tabIndex + 1) % tabs.length;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        idx = (tabIndex - 1 + tabs.length) % tabs.length;
      } else if (e.key === "Home") {
        e.preventDefault();
        idx = 0;
      } else if (e.key === "End") {
        e.preventDefault();
        idx = tabs.length - 1;
      }
      if (idx >= 0) {
        tabs[idx].focus();
        activateTab(tabs[idx]);
      }
    });
  });
  } catch (e) { console.warn("[CP12] explore init error:", e); }
})();


/* ── 7. FAQ renderer ───────────────────────────────────── */
(function () {
  try {
    const dataEl = document.getElementById("faq-data");
    if (!dataEl) return;
    let faq;
    try {
      faq = JSON.parse(dataEl.textContent);
    } catch (e) {
      console.warn("[CP12] FAQ data parse error:", e);
      return;
    }
    const grid = document.querySelector(".faq-grid");
    if (!grid || !Array.isArray(faq)) return;

    const escHtml = window.cp12Esc;

    /* Answers mark their direct reply with <strong>; everything else stays escaped */
    function answerHtml(text) {
      return escHtml(text).replace(/&lt;(\/?)strong&gt;/g, "<$1strong>");
    }

    /* On wide screens the first question starts open, to show how the list works */
    const firstOpen = window.matchMedia("(min-width: 1000px)").matches;

    function renderFaq(lang) {
      const strings = window.cp12GetStrings(lang);
      const shown = grid.querySelectorAll(".faq-item");

      grid.innerHTML = faq.map(function (item, i) {
        /* A language change keeps the open questions open */
        const open = shown[i] ? shown[i].open : firstOpen && i === 0;

        return (
          '<details class="faq-item"' + (open ? " open" : "") + '>' +
            '<summary class="faq-question">' +
              '<h3>' + escHtml(strings[item.key + ".question"] || "") + '</h3>' +
            '</summary>' +
            '<p class="faq-answer">' + answerHtml(strings[item.key + ".answer"] || "") + '</p>' +
          '</details>'
        );
      }).join("\n");
    }

    /* Expose for lang-switcher to call on language change */
    window.cp12RenderFaq = renderFaq;

    /* Initial render */
    renderFaq(window.cp12Lang || "vi");
  } catch (e) { console.warn("[CP12] faq init error:", e); }
})();


/* ── 9. Journal reading panel ─────────────────────────────────
 * Opens the articles of #journal-data in one native <dialog>.
 *
 * The address is the state: a card links to #<article id>, so opening adds a
 * history entry, the back button closes the panel, and a shared link opens the
 * article straight away. <dialog> brings the focus trap, Escape and the inert page.
 * ──────────────────────────────────────────────────────────── */
(function () {
  const dialog = document.getElementById("cp12-article");
  const links  = Array.from(document.querySelectorAll("#cp12-wrap .blog-link"));
  if (!dialog || !dialog.showModal || !links.length) return;

  let articles = [];
  try {
    articles = JSON.parse(document.getElementById("journal-data").textContent);
  } catch (e) {
    console.warn("[CP12] journal: data parse error:", e);
    return; /* the cards keep their links hidden */
  }

  const escHtml = window.cp12Esc;
  const photo   = dialog.querySelector(".article-photo");
  const closeBtn = dialog.querySelector(".article-close");
  let current   = null;  /* the open article */
  let fromPage  = false; /* opened here, so closing can go back in history */

  /* ── Rendering ── */
  function runHtml(run) {
    return "<li><h4>" + escHtml(run.name) + "</h4><p class=\"article-run\">" +
      (run.level ? "<strong>" + escHtml(run.level) + "</strong>" : "") +
      "<span>" + escHtml(run.run) + "</span><span>" + escHtml(run.from) + "</span></p><p>" +
      escHtml(run.note) + "</p>" +
      (run.caution ? "<p class=\"article-caution\">" + window.cp12Icon("info") + "<span>" + escHtml(run.caution) + "</span></p>" : "") +
      "</li>";
  }

  function raceHtml(race) {
    return "<li><a href=\"" + escHtml(race.href) + "\" class=\"article-go\" target=\"_blank\" rel=\"noopener noreferrer\">" +
      escHtml(race.name) + "</a><p>" + escHtml(race.text) + "</p></li>";
  }

  function blockHtml(block) {
    if (block.type === "heading") return "<h3>" + escHtml(block.text) + "</h3>";
    if (block.type === "runs") return "<ul class=\"article-runs\">" + block.items.map(runHtml).join("") + "</ul>";
    if (block.type === "races") return "<ul class=\"article-races\">" + block.items.map(raceHtml).join("") + "</ul>";
    if (block.type === "list") {
      return "<ul class=\"article-list\">" + block.items.map(function (item) {
        return "<li>" + escHtml(item) + "</li>";
      }).join("") + "</ul>";
    }
    return "<p>" + escHtml(block.text) + "</p>";
  }

  function render(lang) {
    if (!current) return;
    const isVi    = lang !== "en";
    const strings = window.cp12GetStrings(isVi ? "vi" : "en");
    const card    = "journal.card" + (articles.indexOf(current) + 1);
    const actions = current.actions;

    dialog.querySelector(".article-cat").textContent   = strings[card + ".cat"];
    dialog.querySelector(".article-title").textContent = strings[card + ".title"];
    photo.setAttribute("aria-label", strings[card + ".photo"]);
    dialog.querySelector(".article-content").innerHTML = (isVi ? current.body_vi : current.body).map(blockHtml).join("");
    dialog.querySelector(".article-actions").innerHTML = actions.map(function (action) {
      return "<a href=\"" + escHtml(action.href) + "\" class=\"" + (actions.length > 1 ? "article-go" : "btn-primary") +
        "\" target=\"_blank\" rel=\"noopener noreferrer\">" + window.cp12Icon(action.icon) +
        "<span>" + escHtml(isVi ? action.label_vi : action.label) + "</span></a>";
    }).join("");
  }

  /* ── Open and close follow the address ── */
  function linkOf(article) {
    return links.find(function (link) { return link.hash === "#" + article.id; });
  }

  function sync() {
    const id   = window.location.hash.slice(1);
    const next = articles.find(function (article) { return article.id === id; });
    if (!next) {
      if (dialog.open) dialog.close();
      return;
    }
    if (dialog.open && next === current) return;
    current = next;
    const small = window.matchMedia("(width <= 480px)").matches;
    photo.style.backgroundImage = "url(" + JSON.stringify(small ? current.photoSmall : current.photo) + ")";
    dialog.dataset.article = current.id;
    render(window.cp12Lang);
    if (!dialog.open) {
      document.body.style.overflow = "hidden";
      dialog.showModal();
      closeBtn.focus();
    }
    dialog.scrollTop = 0;
  }

  dialog.addEventListener("close", function () {
    const link = linkOf(current);
    document.body.style.overflow = "";
    if (window.location.hash === "#" + current.id) {
      if (fromPage) window.history.back();
      else window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    /* A shared link opens at the top of the page: closing leaves you at its card */
    if (!fromPage) link.scrollIntoView({ block: "center", behavior: "instant" });
    link.focus({ preventScroll: true });
    current = null;
    fromPage = false;
  });

  closeBtn.addEventListener("click", function () { dialog.close(); });
  dialog.querySelector(".article-lang").addEventListener("click", function () {
    window.cp12SwitchLang(window.cp12Lang === "en" ? "vi" : "en");
  });

  /* Click on the backdrop: outside the panel's own box */
  dialog.addEventListener("click", function (e) {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  });

  /* Page Down belongs to the panel here, not to the page's next-section shortcut */
  dialog.addEventListener("keydown", function (e) { e.stopPropagation(); });

  links.forEach(function (link) {
    link.hidden = false;
    link.addEventListener("click", function () { fromPage = true; });
  });

  window.cp12RenderArticle = render;
  window.addEventListener("hashchange", sync);
  document.addEventListener("DOMContentLoaded", sync);
})();


/* ── 2. Room detail modal ────────────────────────────────────── */
(function () {
  const modal = document.getElementById("cp12-room-modal");
  if (!modal) return;

  const modalInner  = modal.querySelector(".room-modal-inner");
  const mainImg     = modal.querySelector(".room-modal-main-img");
  const caption     = modal.querySelector(".room-modal-caption");
  const counter     = modal.querySelector(".room-modal-counter");
  const thumbsCont  = modal.querySelector(".room-modal-thumbs");
  const prevBtn     = modal.querySelector(".room-modal-prev");
  const nextBtn     = modal.querySelector(".room-modal-next");
  const closeBtn    = modal.querySelector(".room-modal-close");
  const bookBtn     = modal.querySelector(".room-modal-book-btn");
  const modalName   = modal.querySelector(".room-modal-name");
  const modalType   = modal.querySelector(".room-modal-type");
  const modalPrices = modal.querySelector(".room-modal-prices");
  const modalDesc   = modal.querySelector(".room-modal-desc");
  const modalFacts  = modal.querySelector(".room-modal-facts");

  let rooms = [];
  try {
    const dataEl = document.getElementById("rooms-data");
    if (dataEl) rooms = JSON.parse(dataEl.textContent);
  } catch (e) { console.warn("[CP12] room-modal: rooms data parse error:", e); }

  let currentRoomIndex  = -1;
  let currentPhotoIndex = 0;
  let currentPhotos     = [];
  let currentLang       = "vi";
  let lastFocus         = null;
  let savedScrollY      = 0;
  let isOpen            = false;

  const modalSwitchMs = window.cp12CssDuration("--dur-3", 380);
  const modalFocusMs = window.cp12CssDuration("--dur-instant", 50);
  const modalCloseMs = window.cp12CssDuration("--dur-320", 320);
  const modalButtonFeedbackMs = window.cp12CssDuration("--dur-150", 150);

  function getString(key) {
    return window.cp12GetStrings(currentLang || "vi")[key] || key;
  }
  function formatPhotoCount(n, total) {
    return getString("panel.photoCount").replace("{n}", n).replace("{total}", total);
  }

  const escHtml = window.cp12Esc;

  /* CRIT-3: set aria-hidden via JS init — display:none alone is sufficient for AT
   * but we also need aria-hidden so removeAttribute("aria-hidden") signals open state */
  modal.setAttribute("aria-hidden", "true");

  /* The camera originals in photos[].src are 3–7 MB each, so the page only ever
   * loads the resized copies: static/img/rooms/details/jan-01/door.jpg becomes
   * …/catalog/photos/gallery/jan-01-door.webp (suffix "", "-thumb" or "-strip").
   * build.js Phase 8e checks that every one exists. */
  function galleryPath(src, suffix) {
    const match = /\/details\/([^/]+)\/([^/]+)\.jpg$/.exec(src);
    if (!match) return src;
    return "static/img/rooms/catalog/photos/gallery/" + match[1] + "-" + match[2] + suffix + ".webp";
  }
  function posterPath(src, width) {
    return src.replace(/([^/]+)\.jpg$/, "variants/$1-" + width + ".webp");
  }

  /* ── Photo display ──
   * Item 0 is the room's poster; the photos follow in rooms.json order. */
  function showPhoto(idx) {
    if (!currentPhotos.length) return;
    if (idx < 0) idx = currentPhotos.length - 1;
    if (idx >= currentPhotos.length) idx = 0;
    currentPhotoIndex = idx;

    const photo    = currentPhotos[idx];
    const altLabel = (currentLang === "vi" && photo.alt_vi) ? photo.alt_vi : (photo.alt || "");

    /* Set via DOM API — no innerHTML url() injection */
    mainImg.style.backgroundImage = "url(" + JSON.stringify(photo.full) + ")";
    mainImg.setAttribute("aria-label", altLabel);
    if (caption) caption.textContent = photo.caption || altLabel;
    if (counter) {
      counter.textContent = photo.isPoster
        ? getString("panel.poster")
        : formatPhotoCount(idx, currentPhotos.length - 1);
    }

    const thumbs = thumbsCont ? thumbsCont.querySelectorAll(".room-modal-thumb") : [];
    for (let i = 0; i < thumbs.length; i++) {
      thumbs[i].classList.toggle("active", i === idx);
      thumbs[i].setAttribute("aria-pressed", i === idx ? "true" : "false");
    }
    /* Keep the current thumbnail in view without scrolling the dialog itself */
    if (thumbs[idx]) {
      thumbsCont.scrollLeft = thumbs[idx].offsetLeft - (thumbsCont.clientWidth - thumbs[idx].offsetWidth) / 2;
    }
  }

  function buildThumbs() {
    if (!thumbsCont) return;
    thumbsCont.innerHTML = "";
    currentPhotos.forEach(function (photo, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "room-modal-thumb" + (idx === currentPhotoIndex ? " active" : "");
      /* IMPORTANT-9 pattern: aria-label on thumbs, not title */
      const label = (currentLang === "vi" && photo.alt_vi) ? photo.alt_vi : (photo.alt || ("Photo " + (idx + 1)));
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-pressed", idx === currentPhotoIndex ? "true" : "false");
      btn.style.backgroundImage = "url(" + JSON.stringify(photo.thumb) + ")";
      btn.addEventListener("click", function () { showPhoto(idx); });
      thumbsCont.appendChild(btn);
    });
  }

  /* ── Populate modal for a given room + language ── */
  function populateModal(roomIndex, lang, photoIndex) {
    const r = rooms[roomIndex];
    if (!r) return;
    currentLang = lang || "vi";

    const isVi     = currentLang === "vi";
    const name     = (isVi && r.name_vi) ? r.name_vi : r.name;
    const desc     = (isVi && r.desc_vi)     ? r.desc_vi     : r.desc;

    if (modalName)  modalName.textContent  = name;
    if (modalType)  modalType.textContent  = getString("rooms.type." + r.group);
    if (modalPrices) modalPrices.innerHTML = window.cp12RoomPrices(r, currentLang);
    if (modalFacts)  modalFacts.innerHTML  = window.cp12RoomFacts(r, currentLang);
    if (modalDesc)  modalDesc.textContent  = desc;

    currentPhotos = (r.photos || []).map(function (photo) {
      return {
        full: galleryPath(photo.src, ""),
        thumb: galleryPath(photo.src, "-thumb"),
        alt: photo.alt,
        alt_vi: photo.alt_vi
      };
    });
    if (r.coverPhoto) {
      const posterAlt = window.cp12RoomPosterAlt(r, currentLang);
      currentPhotos.unshift({
        isPoster: true,
        caption: getString("panel.posterCaption").replace("{name}", name),
        full: posterPath(r.coverPhoto, window.devicePixelRatio > 1 ? 1080 : 720),
        thumb: posterPath(r.coverPhoto, 360),
        alt: posterAlt,
        alt_vi: posterAlt
      });
    }
    currentPhotoIndex = Math.min(photoIndex || 0, Math.max(currentPhotos.length - 1, 0));
    buildThumbs();
    showPhoto(currentPhotoIndex);

    /* i18n labels; the room name stays in the booking link's accessible name */
    if (bookBtn) {
      bookBtn.innerHTML = escHtml(getString("panel.bookBtn")) +
        "<span class=\"sr-only\">: " + escHtml(name) + "</span>";
    }
    if (closeBtn) closeBtn.setAttribute("aria-label", getString("panel.close"));
    if (prevBtn)  prevBtn.setAttribute("aria-label", getString("panel.prevPhoto"));
    if (nextBtn)  nextBtn.setAttribute("aria-label", getString("panel.nextPhoto"));

    /* Set dialog accessible name (CRIT-4 pattern — static string via JS) */
    modal.setAttribute("aria-label", getString("panel.regionLabel") + " — " + name);
  }

  /* ── Open modal ──
   * photoIndex: 0 is the poster, 1 the first photo. */
  function openModal(roomIndex, lang, photoIndex) {
    if (isOpen && roomIndex === currentRoomIndex) return; /* same room, already open */

    currentRoomIndex = roomIndex;
    currentLang = lang || "vi";

    if (isOpen) {
      /* Cross-room swap: fade content, repopulate, fade back */
      modalInner.classList.add("room-modal-switching");
      setTimeout(function () {
        populateModal(roomIndex, lang, photoIndex);
        modalInner.classList.remove("room-modal-switching");
      }, modalSwitchMs);
      return;
    }

    /* First open */
    lastFocus    = document.activeElement;
    savedScrollY = window.pageYOffset || window.scrollY;

    populateModal(roomIndex, lang, photoIndex);
    modal.removeAttribute("aria-hidden");
    modal.style.display = "flex";
    document.body.style.overflow = "hidden";
    isOpen = true;

    /* Thumbnails can only be scrolled into view once the dialog is laid out */
    showPhoto(currentPhotoIndex);
    modalInner.scrollTop = 0;

    requestAnimationFrame(function () {
      modal.classList.add("open");
    });

    setTimeout(function () {
      if (closeBtn) closeBtn.focus();
    }, modalFocusMs);
  }

  /* ── Close modal ── */
  function closeModal() {
    if (!isOpen) return;
    isOpen = false;

    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";

    /* IMPORTANT-2: capture and clear lastFocus before async timeout to
     * prevent race condition where scrollTo triggers layout shift and
     * moves focus before restoration completes */
    const focusTarget = lastFocus;
    lastFocus = null;

    setTimeout(function () {
      modal.style.display = "none";
      /* Restore scroll position after display:none to avoid layout shift */
      window.scrollTo({ top: savedScrollY, behavior: "instant" });
      /* Focus restored after scroll to prevent scroll-to clobbering focus */
      if (focusTarget && focusTarget.focus) focusTarget.focus();
    }, modalCloseMs);
  }

  /* ── Refresh language (called by lang-switcher IIFE 0) ── */
  function refreshModalLang(lang) {
    currentLang = lang;
    if (isOpen && currentRoomIndex >= 0) {
      populateModal(currentRoomIndex, lang, currentPhotoIndex);
    }
  }

  /* ── Focus trap (WCAG 2.1 AA SC 2.4.3) ── */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Tab" || !isOpen) return;
    const focusable = modal.querySelectorAll(
      "button, [href], input, select, textarea, [tabindex]:not([tabindex=\"-1\"])"
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* ── Keyboard: Escape closes modal, Arrows navigate photos ── */
  document.addEventListener("keydown", function (e) {
    if (!isOpen) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft" && prevBtn) {
      showPhoto(currentPhotoIndex - 1);
      prevBtn.classList.add("btn-active");
      setTimeout(function() { prevBtn.classList.remove("btn-active"); }, modalButtonFeedbackMs);
    }
    if (e.key === "ArrowRight" && nextBtn) {
      showPhoto(currentPhotoIndex + 1);
      nextBtn.classList.add("btn-active");
      setTimeout(function() { nextBtn.classList.remove("btn-active"); }, modalButtonFeedbackMs);
    }
  });

  /* ── Backdrop click: close if click lands on overlay (not inner) ── */
  modal.addEventListener("click", function (e) {
    if (e.target === modal) closeModal();
  });

  /* ── Photo nav ── */
  if (prevBtn)  prevBtn.addEventListener("click", function () { showPhoto(currentPhotoIndex - 1); });
  if (nextBtn)  nextBtn.addEventListener("click", function () { showPhoto(currentPhotoIndex + 1); });
  if (closeBtn) closeBtn.addEventListener("click", closeModal);

  /* ── Expose globals ── */
  window.cp12OpenRoomModal    = openModal;
  window.cp12CloseRoomModal   = closeModal;
  window.cp12RefreshModalLang = refreshModalLang;
})();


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


/* ── 3. Opens the welcome-film modal (IIFE 5 owns the modal) ──
 * Dormant: the film is not published, so the page has no #heroPlayBtn yet.
 * Add a button with that id to bring it back. */
(function () {
  try {
    const heroPlay = document.getElementById("heroPlayBtn");
    if (heroPlay) {
      heroPlay.addEventListener("click", function () {
        if (window.cp12OpenModal) window.cp12OpenModal(heroPlay);
      });
    }
  } catch (e) { console.warn("[CP12] video init error:", e); }
})();


/* ── 5. Modal · Mobile nav · IO reveal · Scroll · Dots · Anchors ── */
(function () {
  try {
    const wrap = document.getElementById("cp12-wrap");
    /* CRIT-2: Cache reduced-motion preference once — used for all scrollTo calls */
    const prefersReducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const modal = document.getElementById("cp12Modal");
    const modalClose = document.getElementById("cp12ModalClose");
    let lastFocus = null;

    /* aria-hidden on modal is set by JS, not static HTML (avoids hidden-focusable validator false positive) */
    if (modal) modal.setAttribute("aria-hidden", "true");

    /* ── Modal ── */
    function openModal(trigger) {
      if (!modal) return;
      lastFocus = trigger || document.body;
      modal.style.display = "flex";
      requestAnimationFrame(function () {
        modal.classList.add("open");
      });
      modal.removeAttribute("aria-hidden");
      if (modalClose) modalClose.focus();
    }

    function closeModal() {
      if (!modal) return;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      const dur = window.cp12CssDuration("--dur-320", 320);
      setTimeout(function () {
        modal.style.display = "";
      }, dur);
      if (lastFocus) lastFocus.focus();
    }

    window.cp12OpenModal = openModal; // called by heroPlayBtn and videoFrame click handlers

    if (modalClose) modalClose.addEventListener("click", closeModal);
    /* Backdrop click — close if click lands on the overlay, not modal-inner */
    if (modal) modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal && modal.classList.contains("open"))
        closeModal();
    });

    /* ── Modal focus trap (WCAG 2.1 AA — SC 2.4.3) ── */
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || !modal || !modal.classList.contains("open"))
        return;
      const focusable = modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    /* ── Mobile nav ── */
    const hamburger = wrap ? wrap.querySelector(".nav-hamburger") : null;
    const mobileNav = document.getElementById("cp12MobileNav");
    /* CRIT-4: Set aria-hidden on mobile nav at init — mirrors modal pattern (line 10) */
    if (mobileNav) mobileNav.setAttribute("aria-hidden", "true");
    const mobileClose = mobileNav
      ? mobileNav.querySelector(".nav-mobile-close")
      : null;
    const mobileLinks = mobileNav ? mobileNav.querySelectorAll("a") : [];
    let mobileNavLastFocus = null;

    if (hamburger && mobileNav) {
      hamburger.addEventListener("click", function () {
        mobileNavLastFocus = document.activeElement;
        mobileNav.classList.add("open");
        hamburger.setAttribute("aria-expanded", "true");
        mobileNav.removeAttribute("aria-hidden");
        if (mobileClose) mobileClose.focus();
      });

      function closeMob() {
        mobileNav.classList.remove("open");
        hamburger.setAttribute("aria-expanded", "false");
        mobileNav.setAttribute("aria-hidden", "true");
        if (mobileNavLastFocus && mobileNavLastFocus.focus) {
          mobileNavLastFocus.focus();
        } else {
          hamburger.focus();
        }
      }

      if (mobileClose) mobileClose.addEventListener("click", closeMob);
      mobileLinks.forEach(function (l) {
        l.addEventListener("click", closeMob);
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && mobileNav.classList.contains("open"))
          closeMob();
      });

      /* ── Mobile nav focus trap (WCAG 2.1 AA — SC 2.4.3) ── */
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Tab" || !mobileNav.classList.contains("open"))
          return;
        const focusable = mobileNav.querySelectorAll(
          'button, [href], [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });
    }

    /* ── IntersectionObserver reveal (.cp12-reveal elements) ── */
    const revealEls = document.querySelectorAll(".cp12-reveal");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              en.target.classList.add("visible");
              io.unobserve(en.target);
            }
          });
        },
        { threshold: 0.15 },
      );
      revealEls.forEach(function (el) {
        io.observe(el);
      });
    } else {
      revealEls.forEach(function (el) {
        el.classList.add("visible");
      });
    }

    /* ── Per-section animation signatures ── */
    const sections = Array.from(document.querySelectorAll("[data-section]"));
    if ("IntersectionObserver" in window) {
      const sio = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (
              en.isIntersecting &&
              !en.target.classList.contains("animated")
            ) {
              en.target.classList.add("animated");
              sio.unobserve(en.target);
            }
          });
        },
        { threshold: 0, rootMargin: "-10% 0px" },
      );
      sections.forEach(function (s) {
        sio.observe(s);
      });
    } else {
      sections.forEach(function (s) {
        s.classList.add("animated");
      });
    }

    /* ── Section progress dots ── */
    const dotsNav = document.getElementById("cp12-dots");
    const dots = dotsNav
      ? Array.from(dotsNav.querySelectorAll(".dot"))
      : [];
    const darkSects = { home: 1, explore: 1, book: 1 };

    let cachedNav = null;
    function getNav() {
      if (!cachedNav) {
        cachedNav = document.querySelector("#cp12-wrap .cp12-main-nav");
      }
      return cachedNav;
    }

    function updateDots() {
      const scrollY = window.pageYOffset;
      const midY = scrollY + window.innerHeight * 0.5;
      const navH = (getNav() || {}).offsetHeight || 70;
      if (dotsNav) {
        const show = scrollY > window.innerHeight * 0.4;
        dotsNav.classList.toggle("visible", show);
        dotsNav.setAttribute("aria-hidden", show ? "false" : "true");
        dots.forEach(function (d) {
          d.tabIndex = show ? 0 : -1;
        });
      }
      let current = sections[0];
      sections.forEach(function (s) {
        if (s.offsetHeight === 0) return; /* skip display:none sections */
        if (s.getBoundingClientRect().top + scrollY - navH <= midY)
          current = s;
      });
      dots.forEach(function (d) {
        if (d.dataset.target === current.id) {
          d.setAttribute("aria-current", "true");
        } else {
          d.removeAttribute("aria-current");
        }
      });
      if (dotsNav) {
        dotsNav.classList.toggle("on-dark", !!darkSects[current.id]);
        dotsNav.classList.toggle("on-light", !darkSects[current.id]);
      }
      /* ── Section-aware nav colorway ── */
      const navEl = getNav();
      if (navEl) {
        navEl.classList.toggle("nav-over-dark", !!darkSects[current.id]);
      }
    }

    dots.forEach(function (d) {
      d.addEventListener("click", function () {
        const el = document.getElementById(d.dataset.target);
        if (!el) return;
        const navH = (getNav() || {}).offsetHeight || 70;
        window.scrollTo({
          top: el.getBoundingClientRect().top + window.pageYOffset - navH,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      });
    });

    /* ── Next-section button ── */
    const nextBtn = document.getElementById("cp12-next-btn");

    function updateNextBtn() {
      if (!nextBtn) return;
      const scrollY = window.pageYOffset;
      const atBottom =
        scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - window.innerHeight * 0.2;
      const show = scrollY > window.innerHeight * 0.2 && !atBottom;
      nextBtn.classList.toggle("visible", show);
      nextBtn.setAttribute("aria-hidden", show ? "false" : "true");
      nextBtn.tabIndex = show ? 0 : -1;
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        const navH = (getNav() || {}).offsetHeight || 70;
        const scrollY = window.pageYOffset;
        let next = null;
        sections.forEach(function (s) {
          if (
            !next &&
            s.getBoundingClientRect().top + scrollY - navH > scrollY + 80
          )
            next = s;
        });
        if (next)
          window.scrollTo({
            top: next.getBoundingClientRect().top + scrollY - navH,
            behavior: prefersReducedMotion ? "auto" : "smooth",
          });
      });
    }

    /* PageDown / Shift+ArrowDown → next section */
    document.addEventListener("keydown", function (e) {
      const tag = (document.activeElement || {}).tagName || "";
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (e.key === "PageDown" || (e.key === "ArrowDown" && e.shiftKey)) {
        e.preventDefault();
        if (nextBtn) nextBtn.click();
      }
    });

    /* ── Nav transparency + scroll state updates ── */
    let nav = getNav();
    function updateNav() {
      nav = nav || getNav();
      if (!nav) return;
      const y = window.pageYOffset;
      nav.classList.toggle("scrolled", y > 60);
      nav.classList.toggle("scrolled-deep", y > 80);
      /* When returning to the top (not scrolled), we are definitively on
         the hero section which is always dark — force nav-over-dark on so
         the dark-pine gradient colorway is immediately correct.           */
      if (y <= 60) {
        nav.classList.add("nav-over-dark");
      }
    }

    let rafPending = false;
    window.addEventListener(
      "scroll",
      function () {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(function () {
          updateNav();
          updateDots();
          updateNextBtn();
          rafPending = false;
        });
      },
      { passive: true },
    );

    updateNav();
    updateDots();
    updateNextBtn();

    /* ── Smooth anchor scroll ── */
    const anchors = document.querySelectorAll('#cp12-wrap a[href^="#"]');
    anchors.forEach(function (a) {
      a.addEventListener("click", function (e) {
        const id = this.getAttribute("href").slice(1);
        if (!id) return;
        const target = document.getElementById(id);
        if (target) {
          e.preventDefault();
          /* Close room detail modal if open before scrolling (IIFE 2) */
          if (window.cp12CloseRoomModal) window.cp12CloseRoomModal();
          const navH = (getNav() || {}).offsetHeight || 0;
          const targetTop =
            target.getBoundingClientRect().top +
            window.pageYOffset -
            navH;
          window.scrollTo({ top: targetTop, behavior: prefersReducedMotion ? "auto" : "smooth" });
        }
      });
    });
  } catch (e) {
    console.warn("[CP12] Initialization error:", e);
  }
})();


/* ── 6. Image Lazy Loader ─────────────────────────────────────
 * src/shared/lazy-loader.js  (IIFE 6 — must run last)
 *
 * Watches all [data-bg] elements via IntersectionObserver.
 * On viewport entry (300px ahead): preloads image off-DOM,
 * then applies via style.backgroundImage using JSON.stringify
 * for safe URL escaping (matches data-cover pattern).
 *
 * P-1 safe: new Image() is never inserted into the DOM.
 * Covers: static travel cards and any future [data-bg] elements rendered later.
 *
 * Public API (set on window for IIFE 1 rooms.js):
 *   window.cp12ObserveLazy(container?)
 *     — re-observes [data-bg] inside container (or whole doc)
 *     — available to renderers that add [data-bg] elements after initial load
 * ──────────────────────────────────────────────────────────── */
(function () {
  let lazyObserver;

  /* Apply background-image for one element and mark it loaded */
  function loadBg(el) {
    /* data-bg-small: optional lighter copy for phones. dataset read — XSS safe */
    const small = window.matchMedia("(width <= 480px)").matches && el.dataset.bgSmall;
    const src = small || el.dataset.bg;
    if (!src) return;

    const preload = new Image(); /* off-DOM — never inserted (P-1 safe) */
    preload.onload = function () {
      /* JSON.stringify escapes quotes/special chars in the URL */
      el.style.backgroundImage = "url(" + JSON.stringify(src) + ")";
      el.classList.add("cp12-loaded");
      el.removeAttribute("data-bg");
    };
    preload.onerror = function () {
      /* On failure: clear shimmer so broken state isn't stuck */
      el.classList.add("cp12-loaded");
      el.removeAttribute("data-bg");
      console.warn("[CP12] Lazy image failed to load:", src);
    };
    preload.src = src;
    lazyObserver.unobserve(el);
  }

  /* Observe all [data-bg] elements within root (or document) */
  function observeAll(root) {
    const els = (root || document).querySelectorAll("[data-bg]");
    for (let i = 0; i < els.length; i++) {
      lazyObserver.observe(els[i]);
    }
  }

  try {
    lazyObserver = new IntersectionObserver(
      function (entries) {
        for (let i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) loadBg(entries[i].target);
        }
      },
      {
        rootMargin: "300px 0px", /* start loading 300px before viewport */
        threshold: 0
      }
    );

    /* Initial scan — picks up static travel cards and any server-rendered data-bg elements */
    observeAll(document);

    /* Expose for rooms.js (IIFE 1) to call after each re-render */
    window.cp12ObserveLazy = observeAll;

  } catch (e) {
    console.warn("[CP12] Lazy loader init error:", e);
    /* Graceful fallback: apply all deferred backgrounds immediately */
    try {
      const fallbacks = document.querySelectorAll("[data-bg]");
      for (let j = 0; j < fallbacks.length; j++) {
        const fbSrc = fallbacks[j].dataset.bg;
        if (fbSrc) {
          fallbacks[j].style.backgroundImage = "url(" + JSON.stringify(fbSrc) + ")";
          fallbacks[j].classList.add("cp12-loaded");
          fallbacks[j].removeAttribute("data-bg");
        }
      }
    } catch (fe) { /* silent — best effort */ }
  }
})();
