/* Modul: Überblick & Anwendungen (visuelle Startseite mit Kapitel-Navigation) */
(function () {
  'use strict';

  window.BoxSections = window.BoxSections || {};

  function goTo(target) {
    const btn = document.querySelector('.tab-btn[data-tab="' + target + '"]');
    if (btn) btn.click();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (e) { window.scrollTo(0, 0); }
  }

  function init(root) {
    root.querySelectorAll('[data-goto]').forEach(function (el) {
      const target = el.getAttribute('data-goto');
      if (!target) return;
      function activate() { goTo(target); }
      el.addEventListener('click', activate);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });
  }

  window.BoxSections['ueberblick'] = { init: init, show: function () {} };
})();
