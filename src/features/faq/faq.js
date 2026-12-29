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
