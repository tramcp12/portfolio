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
