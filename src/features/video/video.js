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
