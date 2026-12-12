/* ==========================================================================
   JobSentinel AI — Non-Destructive Responsive Table Wrapper Helper
   Ensures wide tables inside SPA routes scroll horizontally without clipping.
   ========================================================================== */
(function () {
  'use strict';

  function enhanceTables() {
    document.querySelectorAll('table').forEach(function (table) {
      if (table.parentElement && !table.parentElement.classList.contains('enh-table-wrap')) {
        table.parentElement.classList.add('enh-table-wrap');
      }
    });
  }

  function runPass() {
    enhanceTables();
  }

  function init() {
    runPass();
    var debounceTimer = null;
    var root = document.getElementById('root') || document.body;
    if (root && 'MutationObserver' in window) {
      var mo = new MutationObserver(function () {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(runPass, 90);
      });
      mo.observe(root, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
