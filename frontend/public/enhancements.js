/* ==========================================================================
   JobSentinel AI — Additive Scroll Reveal, Off-Canvas Drawer & Count-Up JS
   Non-destructive runtime enhancer for dynamically rendered React routes
   ========================================================================== */
(function () {
  'use strict';

  var REDUCED_MOTION =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Scroll Reveal with IntersectionObserver + SPA MutationObserver
     ------------------------------------------------------------------------ */
  var revealObserver = null;

  function ensureRevealObserver() {
    if (revealObserver || !('IntersectionObserver' in window)) return revealObserver;
    revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    return revealObserver;
  }

  function applyScrollReveals() {
    var targets = document.querySelectorAll(
      'main section, .landing-section, .card, .saas-card, div:has(> table)'
    );
    var obs = ensureRevealObserver();
    var viewportH = window.innerHeight || document.documentElement.clientHeight;

    var staggerIndex = 0;
    targets.forEach(function (el) {
      if (el.dataset.enhRevealBound === '1') return;
      el.dataset.enhRevealBound = '1';

      if (el.tagName === 'DIV' && el.querySelector(':scope > table')) {
        el.classList.add('enh-table-wrap');
      }

      if (el.id === 'home' || el.closest('#home')) {
        el.classList.add('is-visible');
        return;
      }

      if (REDUCED_MOTION) {
        el.classList.add('reveal', 'is-visible');
        return;
      }

      el.classList.add('reveal');
      var delayMs = Math.min(staggerIndex % 6, 5) * 65;
      el.style.transitionDelay = delayMs + 'ms';
      staggerIndex += 1;

      var rect = el.getBoundingClientRect();
      if (rect.top < viewportH * 0.95) {
        requestAnimationFrame(function () {
          el.classList.add('is-visible');
        });
      } else if (obs) {
        obs.observe(el);
      } else {
        el.classList.add('is-visible');
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Table Mobile Stacked Labels
     ------------------------------------------------------------------------ */
  function enhanceTables() {
    document.querySelectorAll('table').forEach(function (table) {
      if (table.parentElement && !table.parentElement.classList.contains('enh-table-wrap')) {
        table.parentElement.classList.add('enh-table-wrap');
      }
      var headers = Array.prototype.map.call(table.querySelectorAll('thead th'), function (th) {
        return (th.textContent || '').trim();
      });
      if (!headers.length) return;
      table.querySelectorAll('tbody tr').forEach(function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, idx) {
          if (td.tagName === 'TD' && headers[idx] && !td.getAttribute('data-label')) {
            td.setAttribute('data-label', headers[idx]);
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Numeric Stat Count-Up Animation
     ------------------------------------------------------------------------ */
  function animateStatValue(el, target) {
    if (REDUCED_MOTION || isNaN(target)) {
      el.textContent = String(target);
      return;
    }
    var duration = 600;
    var start = performance.now();
    function tick(now) {
      var progress = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = String(target);
      }
    }
    requestAnimationFrame(tick);
  }

  function bindCountUps() {
    var statEls = document.querySelectorAll('[data-count-up], p.font-display.text-3xl');
    statEls.forEach(function (el) {
      if (el.dataset.enhCountDone === '1' || el.children.length > 0) return;
      var raw = (el.textContent || '').trim();
      if (!/^\d+$/.test(raw)) return;
      var num = parseInt(raw, 10);
      el.dataset.enhCountDone = '1';
      el.dataset.enhCountTarget = String(num);
      animateStatValue(el, num);
    });
  }

  /* ------------------------------------------------------------------------
     4. Mobile Off-Canvas Sidebar Drawer Overlay + Toggle Fallback (<= 768px)
     ------------------------------------------------------------------------ */
  var overlayEl = null;

  function ensureOverlay() {
    if (overlayEl && document.body.contains(overlayEl)) return overlayEl;
    overlayEl = document.createElement('div');
    overlayEl.className = 'enh-drawer-overlay';
    overlayEl.setAttribute('aria-hidden', 'true');
    overlayEl.addEventListener('click', function () {
      closeDrawer();
    });
    document.body.appendChild(overlayEl);
    return overlayEl;
  }

  function closeDrawer() {
    var sidebar = document.querySelector('aside[aria-label="Workspace sidebar"]');
    if (sidebar) sidebar.classList.remove('is-drawer-open');
    if (overlayEl) overlayEl.classList.remove('is-open');
  }

  function toggleDrawer() {
    var sidebar = document.querySelector('aside[aria-label="Workspace sidebar"]');
    if (!sidebar) return;
    var ov = ensureOverlay();
    var opening = !sidebar.classList.contains('is-drawer-open');
    sidebar.classList.toggle('is-drawer-open', opening);
    ov.classList.toggle('is-open', opening);
  }

  function bindSidebarDrawer() {
    var sidebar = document.querySelector('aside[aria-label="Workspace sidebar"]');
    if (!sidebar) return;

    sidebar.querySelectorAll('a').forEach(function (link) {
      if (link.dataset.enhNavClose === '1') return;
      link.dataset.enhNavClose = '1';
      link.addEventListener('click', function () {
        if (window.innerWidth <= 768) closeDrawer();
      });
    });

    // Expose clean global toggle without interfering with React Sheet drawer
    window.__jobSentinelToggleDrawer = toggleDrawer;
  }

  /* ------------------------------------------------------------------------
     Initialize & Keep Synced Across React Router Navigations
     ------------------------------------------------------------------------ */
  function runAllEnhancements() {
    applyScrollReveals();
    enhanceTables();
    bindCountUps();
    bindSidebarDrawer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAllEnhancements);
  } else {
    runAllEnhancements();
  }

  window.addEventListener('resize', function () {
    if (window.innerWidth > 768) closeDrawer();
  });

  var rootNode = document.getElementById('root') || document.body;
  if (rootNode && 'MutationObserver' in window) {
    var scheduled = false;
    var mo = new MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(function () {
        scheduled = false;
        runAllEnhancements();
      });
    });
    mo.observe(rootNode, { childList: true, subtree: true });
  }
})();
