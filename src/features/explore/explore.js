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
