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
