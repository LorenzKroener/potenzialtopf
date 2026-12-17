/* Modul 06: Übungsaufgaben und Ergebnisprüfer */
(function () {
  'use strict';
  const R = 1.097e7;
  const A0 = 5.29177210903e-11;
  const EION = 13.605693;
  const EV = 1.602176634e-19;
  const H = 6.62607015e-34;
  let root = null;

  function fmt(value, digits) {
    return value.toLocaleString('de-DE', { maximumFractionDigits: digits });
  }

  function updateTask2() {
    const m = Number(root.querySelector('#ex2-m').value);
    const lambda = Number(root.querySelector('#ex2-lambda').value);
    const output = root.querySelector('#ex2-result');
    if (!Number.isFinite(lambda) || lambda <= 0) {
      output.textContent = 'Bitte eine positive Wellenlänge in nm eingeben.';
      return;
    }
    const invN2 = 1 / (m * m) - 1 / (R * lambda * 1e-9);
    if (invN2 <= 0) {
      output.textContent = 'Diese Wellenlänge ist für die gewählte Serie nicht möglich.';
      return;
    }
    const n = 1 / Math.sqrt(invN2);
    if (!Number.isFinite(n) || n <= m) {
      output.textContent = 'Die Wellenlänge ergibt kein oberes Niveau n > m.';
      return;
    }
    const nearest = Math.round(n);
    output.textContent = (m === 1 ? 'Lyman' : m === 2 ? 'Balmer' : 'Paschen') +
      ': n ≈ ' + fmt(n, 2) + ', nächstes ganzzahliges Niveau ' + nearest +
      ' → ' + m + '.';
  }

  function updateTask6() {
    const radiusN = Number(root.querySelector('#ex6-radius-n').value);
    const frequencyN = Number(root.querySelector('#ex6-frequency-n').value);
    const radiusOut = root.querySelector('#ex6-radius-result');
    const frequencyOut = root.querySelector('#ex6-frequency-result');
    if (!Number.isInteger(radiusN) || radiusN < 1 || radiusN > 100000 ||
        !Number.isInteger(frequencyN) || frequencyN < 1 || frequencyN > 100000) {
      radiusOut.textContent = 'n muss 1 bis 100 000 sein';
      frequencyOut.textContent = 'n muss 1 bis 100 000 sein';
      return;
    }
    const radius = A0 * radiusN * radiusN;
    const deltaE = EION * (1 / (frequencyN * frequencyN) -
      1 / ((frequencyN + 1) * (frequencyN + 1)));
    const frequency = deltaE * EV / H;
    radiusOut.textContent = radius >= 0.01
      ? fmt(radius * 100, 2) + ' cm'
      : radius >= 0.001 ? fmt(radius * 1000, 2) + ' mm' : fmt(radius * 1e6, 2) + ' µm';
    frequencyOut.textContent = frequency >= 1e9
      ? fmt(frequency / 1e9 + 1e-10, 2) + ' GHz'
      : frequency >= 1e6 ? fmt(frequency / 1e6, 2) + ' MHz' : fmt(frequency / 1e3, 2) + ' kHz';
  }

  function init(panel) {
    root = panel;
    root.querySelector('#ex2-m').addEventListener('change', updateTask2);
    root.querySelector('#ex2-lambda').addEventListener('input', updateTask2);
    root.querySelector('#ex6-radius-n').addEventListener('input', updateTask6);
    root.querySelector('#ex6-frequency-n').addEventListener('input', updateTask6);
    updateTask2();
    updateTask6();
  }

  window.BoxSections = window.BoxSections || {};
  window.BoxSections.uebungen = { init, show: function () {} };
})();
