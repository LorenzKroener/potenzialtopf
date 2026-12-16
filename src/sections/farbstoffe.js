/* Modul 5 · Farbstoffe im Kastenmodell + wasserstoffähnliche Ionen */
(function () {
  'use strict';

  const P = window.Ph;
  const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

  const C = {
    text: '#e8eefc',
    muted: '#9aa8c0',
    dim: '#64748b',
    accent: '#38bdf8',
    amber: '#fbbf24',
    green: '#34d399',
    violet: '#a78bfa',
    pink: '#f472b6',
    red: '#f87171'
  };

  const VIS_MIN = 380;
  const VIS_MAX = 750;
  const E_ION = 13.6;          // eV · Z²  (Lehrbuchwert)

  /* ── Datenbasis Farbstoffe (Lehrbuch) ─────────────────────────── */
  const DYES = [
    {
      id: 'carotin', name: 'β-Carotin', k: 11,
      realColor: 'orange', realHex: '#f97316',
      realLo: 450, realHi: 480,
      realAbs: 'ca. 450–480 nm (blau)'
    },
    {
      id: 'bixin', name: 'Bixin', k: 9,
      realColor: 'gelborange', realHex: '#fbbf24',
      realLo: 430, realHi: 470,
      realAbs: 'ca. 430–470 nm (blau–grün)'
    },
    {
      id: 'crocetin', name: 'Crocetin', k: 7,
      realColor: 'gelb', realHex: '#fde047',
      realLo: 430, realHi: 470,
      realAbs: 'ca. 430–470 nm (blau)'
    },
    {
      id: 'cy7', name: 'Cyanin Cy7', k: 5,
      realColor: 'blau', realHex: '#3b82f6',
      realLo: 740, realHi: 750,
      realAbs: 'ca. 740–750 nm (rot)'
    }
  ];

  const $ = id => document.getElementById(id);

  function fmtEv(v, dec) {
    const a = Math.abs(v);
    const d = dec != null ? dec : (a < 0.1 ? 5 : a < 1 ? 4 : 3);
    return P.fmtNum(v, d);
  }
  function fmtEvSigned(v) {
    const a = Math.abs(v);
    const d = a < 0.1 ? 5 : a < 1 ? 4 : 3;
    return (v < 0 ? '−' : '') + P.fmtNum(a, d);
  }
  function fmtWl(nm) {
    // Über 1000 nm ohne Tausenderpunkt, damit „1084 nm“ nicht wie „1,084 nm“ wirkt
    return nm >= 1000 ? String(Math.round(nm)) : P.fmtNum(nm, 1);
  }
  function fmt1(v) {
    return v.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
  function isVisible(nm) {
    return nm >= VIS_MIN && nm <= VIS_MAX;
  }
  function paintSwatch(el, hex, label, isColor) {
    if (!el) return;
    el.classList.toggle('fs-swatch-dark', !isColor);
    el.classList.toggle('fs-swatch-color', !!isColor);
    el.style.background = isColor && hex ? hex : '';
    el.textContent = isColor ? '' : (label || '–');
  }

  /* ══════════════ TEIL A · Farbstoffe ══════════════ */

  const A = { k: 11, updK: null };

  function dyeForK(k) {
    for (let i = 0; i < DYES.length; i++) if (DYES[i].k === k) return DYES[i];
    return null;
  }

  function modelFor(k) {
    const L = k * 0.25;                 // nm
    const E1 = P.E1_eV(L);              // eV
    const Eh = E1 * k * k;              // HOMO
    const El = E1 * (k + 1) * (k + 1);  // LUMO
    const dE = El - Eh;                 // = E1 · (2k+1)
    const lam = P.wlFromE(dE);          // nm
    const range = P.spectralRange(lam);
    const visible = isVisible(lam);
    return {
      k, N: 2 * k, L, E1, Eh, El, dE, lam, range, visible,
      absHex: visible ? P.wlToHex(lam) : null,
      compHex: visible ? P.complementHex(lam) : null
    };
  }

  function colorPill(hex, text) {
    return '<span class="fs-color-pill"><span class="fs-color-dot" style="background:' +
      hex + '"></span>' + text + '</span>';
  }

  function renderDyeTable() {
    const tb = $('fs-a-dye-tbody');
    if (!tb) return;
    tb.innerHTML = DYES.map(d =>
      '<tr class="selectable" data-k="' + d.k + '" tabindex="0" role="button" aria-pressed="false">' +
        '<td><strong>' + d.name + '</strong></td>' +
        '<td class="num">' + d.k + '</td>' +
        '<td class="num">' + (2 * d.k) + '</td>' +
        '<td>' + colorPill(d.realHex, d.realColor) + '</td>' +
      '</tr>'
    ).join('');
  }

  function renderResultTable() {
    const tb = $('fs-a-result-tbody');
    if (!tb) return;
    tb.innerHTML = DYES.map(d => {
      const m = modelFor(d.k);
      return '<tr class="selectable" data-k="' + d.k + '" tabindex="0" role="button" aria-pressed="false">' +
        '<td><strong>' + d.name + '</strong></td>' +
        '<td class="num">' + d.k + '</td>' +
        '<td class="num">' + P.fmtNum(m.L, 2) + '</td>' +
        '<td class="num">' + P.fmtNum(m.Eh, 3) + '</td>' +
        '<td class="num">' + P.fmtNum(m.El, 3) + '</td>' +
        '<td class="num">' + P.fmtNum(m.dE, 3) + '</td>' +
        '<td class="num">' + fmtWl(m.lam) + '</td>' +
        '<td><span class="tag ' + m.range.cls + '">' + m.range.short + '</span></td>' +
        '<td>' + colorPill(d.realHex, d.realColor) + '</td>' +
      '</tr>';
    }).join('');
  }

  function renderRealTable() {
    const tb = $('fs-a-real-tbody');
    if (!tb) return;
    tb.innerHTML = DYES.map(d => {
      const m = modelFor(d.k);
      const mid = (d.realLo + d.realHi) / 2;
      const ratio = m.lam / mid;
      const ratioTxt = ratio >= 1
        ? P.fmtNum(ratio, 1) + '× zu lang'
        : P.fmtNum(ratio, 2) + '× zu kurz';
      const appear = m.visible
        ? colorPill(m.compHex, 'sichtbar → Komplementär')
        : '<span class="tag ' + m.range.cls + '">' + m.range.short + '</span> → farblos';
      return '<tr>' +
        '<td><strong>' + d.name + '</strong></td>' +
        '<td>' + d.realAbs + '</td>' +
        '<td>' + colorPill(d.realHex, d.realColor) + '</td>' +
        '<td class="num">' + fmtWl(m.lam) + '</td>' +
        '<td>' + appear + '</td>' +
        '<td class="num">' + ratioTxt + '</td>' +
      '</tr>';
    }).join('');
  }

  /* ── Rechenweg-Helfer ────────────────────────────────────────── */
  function setOut(id, txt) {
    const el = $(id);
    if (el) el.textContent = txt;
  }
  function setAttrs(id, attrs) {
    const el = $(id);
    if (!el) return;
    for (const key in attrs) el.setAttribute(key, attrs[key]);
  }
  function fmtSciC(v, d) { return P.fmtSci(v, d).replace('.', ','); }

  function renderCalcA(m, dye) {
    setOut('fs-a-k-k', String(m.k));
    setOut('fs-a-k-L', fmtWl(m.L) + ' nm');
    setOut('fs-a-k-dEchip', fmtEv(m.dE) + ' eV');
    setOut('fs-a-k-Lplug', m.k + ' · 0,25 nm');
    setOut('fs-a-k-L2', fmtWl(m.L) + ' nm');
    setOut('fs-a-k-E1plug', '0,376 / (' + fmtWl(m.L) + ')²');
    setOut('fs-a-k-E1', fmtEv(m.E1) + ' eV');
    setOut('fs-a-k-EhPlug', fmtEv(m.E1) + ' eV · ' + m.k + '²');
    setOut('fs-a-k-Eh', fmtEv(m.Eh) + ' eV');
    setOut('fs-a-k-ElPlug', fmtEv(m.E1) + ' eV · ' + (m.k + 1) + '²');
    setOut('fs-a-k-El', fmtEv(m.El) + ' eV');
    setOut('fs-a-k-dEplug', fmtEv(m.E1) + ' eV · ' + (2 * m.k + 1));
    setOut('fs-a-k-dE', fmtEv(m.dE) + ' eV');
    setOut('fs-a-k-wlPlug', '1239,8 eV·nm / ' + fmtEv(m.dE) + ' eV');
    setOut('fs-a-k-lam', fmtWl(m.lam) + ' nm');
    setOut('fs-a-k-rangeTxt', m.range.name + (m.visible ? ' · sichtbar' : ' · unsichtbar'));

    /* Skizze */
    const pts = [];
    const N = Math.max(120, m.k * 24);
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const x = 44 + t * 262;
      const y = 98 - 24 * Math.sin(m.k * Math.PI * t);
      pts.push(x.toFixed(1) + ',' + y.toFixed(1));
    }
    setAttrs('fs-a-fig-wave', { d: 'M' + pts.join(' L') });
    setOut('fs-a-fig-k', 'k = ' + m.k + ' Doppelbindungen');
    setOut('fs-a-fig-L', 'L = ' + fmtWl(m.L) + ' nm');
    const col = m.visible ? m.absHex : (m.range.cls === 'violet' ? '#a78bfa' : (m.range.cls === 'red' ? '#f87171' : '#94a3b8'));
    setAttrs('fs-a-fig-photon', { stroke: col });
    setAttrs('fs-a-fig-photonhead', { fill: col });
    setOut('fs-a-fig-lam', 'λ(Modell) = ' + fmtWl(m.lam) + ' nm');
    setOut('fs-a-fig-range', m.range.name + (m.visible ? ' · sichtbar' : ' · im Modell unsichtbar'));

    /* Swatches im Rechenweg */
    const absSw = $('fs-a-k-swatch-abs');
    if (m.visible) {
      paintSwatch(absSw, m.absHex, '', true);
      setOut('fs-a-k-abs-txt', 'λ = ' + fmtWl(m.lam) + ' nm im Sichtbaren');
    } else {
      paintSwatch(absSw, null, m.range.short, false);
      setOut('fs-a-k-abs-txt', 'λ = ' + fmtWl(m.lam) + ' nm · ' + m.range.name);
    }
    const realSw = $('fs-a-k-swatch-real');
    if (dye) {
      paintSwatch(realSw, dye.realHex, '', true);
      setOut('fs-a-k-real-txt', dye.realColor + ' · absorbiert ' + dye.realAbs);
    } else {
      paintSwatch(realSw, null, '–', false);
      setOut('fs-a-k-real-txt', 'kein realer Farbstoff zugeordnet');
    }
  }

  function updateA() {
    const k = A.k;
    const m = modelFor(k);
    const dye = dyeForK(k);

    const kVal = $('fs-a-k-val');
    if (kVal) kVal.textContent = String(k);
    const tag = $('fs-a-canvas-tag');
    if (tag) tag.textContent = dye ? dye.name : 'eigenes Modell';
    const mode = $('fs-a-mode-tag');
    if (mode) mode.textContent = dye ? 'Farbstoff' : 'eigenes Modell';
    const note = $('fs-a-k-note');
    if (note) {
      note.textContent = dye
        ? 'k = ' + k + ' entspricht ' + dye.name + '.'
        : 'k = ' + k + ': eigenes Modellmolekül · L = ' + P.fmtNum(m.L, 2) +
          ' nm · λ(Modell) = ' + fmtWl(m.lam) + ' nm (' + m.range.short +
          ') – kein realer Farbstoff zugeordnet.';
    }

    $('fs-a-L').textContent = P.fmtNum(m.L, 2) + ' nm';
    $('fs-a-E1').textContent = fmtEv(m.E1) + ' eV';
    $('fs-a-Ehomo').textContent = fmtEv(m.Eh) + ' eV';
    $('fs-a-Elumo').textContent = fmtEv(m.El) + ' eV';
    $('fs-a-Ehomo-s').textContent = 'n = ' + k + ' · E₁·k²';
    $('fs-a-Elumo-s').textContent = 'n = ' + (k + 1) + ' · E₁·(k+1)²';
    $('fs-a-dE').textContent = fmtEv(m.dE) + ' eV';
    $('fs-a-dE-s').textContent = 'E₁·(2k+1) = ' + P.fmtNum(m.E1, 4) + ' · ' + (2 * k + 1) + ' eV';
    $('fs-a-lam').textContent = fmtWl(m.lam) + ' nm';

    const rangeEl = $('fs-a-range');
    rangeEl.textContent = m.range.short;
    rangeEl.className = 'tag ' + m.range.cls;
    rangeEl.title = m.range.name;

    const absSw = $('fs-a-swatch-abs');
    const compSw = $('fs-a-swatch-comp');
    if (m.visible) {
      paintSwatch(absSw, m.absHex, '', true);
      $('fs-a-abs-txt').textContent = 'λ = ' + fmtWl(m.lam) + ' nm im Sichtbaren';
      paintSwatch(compSw, m.compHex, '', true);
      $('fs-a-comp-txt').textContent = 'Komplementärfarbe zur absorbierten Welle';
    } else {
      paintSwatch(absSw, null, m.range.short, false);
      $('fs-a-abs-txt').textContent = 'λ = ' + fmtWl(m.lam) + ' nm · ' + m.range.name + ' → außerhalb des Sichtbaren';
      paintSwatch(compSw, null, 'farblos', false);
      $('fs-a-comp-txt').textContent = 'kein sichtbarer Farbeindruck im Modell';
    }

    const realSw = $('fs-a-swatch-real');
    if (dye) {
      paintSwatch(realSw, dye.realHex, '', true);
      $('fs-a-real-txt').textContent = dye.realColor + ' · absorbiert ' + dye.realAbs;
    } else {
      paintSwatch(realSw, null, '–', false);
      $('fs-a-real-txt').textContent = 'kein realer Farbstoff – reines Modellmolekül';
    }

    document.querySelectorAll('#fs-a-dye-tbody tr, #fs-a-result-tbody tr').forEach(tr => {
      const on = Number(tr.getAttribute('data-k')) === k;
      tr.classList.toggle('selected', on);
      tr.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    renderCalcA(m, dye);
    drawA();
  }

  function selectK(k) {
    A.k = Math.max(3, Math.min(15, Math.round(k)));
    const inp = $('fs-a-k');
    if (inp) inp.value = String(A.k);
    if (A.updK) A.updK();
    updateA();
  }

  function drawA() {
    const cv = $('fs-a-canvas');
    if (!cv) return;
    const s = P.setupCanvas(cv);
    if (!s) return;
    const ctx = s.ctx, w = s.w, h = s.h;
    const k = A.k;
    const m = modelFor(k);
    ctx.textBaseline = 'middle';

    const axisX = 34;
    const xL = 58;
    const labelFont = '600 11.5px ' + MONO;
    ctx.font = labelFont;
    let labelW = 0;
    for (let n = 1; n <= k + 1; n++) {
      const txt = n === k ? 'n=' + n + ' HOMO' : n === k + 1 ? 'n=' + n + ' LUMO' : 'n=' + n;
      labelW = Math.max(labelW, ctx.measureText(txt).width);
    }
    labelW = Math.min(labelW + 26, w * 0.46);
    const xR = Math.max(xL + 90, w - labelW - 10);
    const xLbl = xR + 12;

    const topY = 40;
    const botY = h - 26;
    const extra = 0.85;
    const gap = (botY - topY) / (k + extra);
    const yOf = n => botY - (n - 1 + (n > k ? extra : 0)) * gap;

    /* Energieachse */
    P.arrow(ctx, axisX, botY + 6, axisX, topY - 18, 'rgba(148,163,184,0.6)', 1.4, 7);
    ctx.save();
    ctx.translate(13, (topY + botY) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = C.muted;
    ctx.font = '600 10.5px ' + SANS;
    ctx.textAlign = 'center';
    ctx.fillText('E (schematisch)', 0, 0);
    ctx.restore();

    /* Niveaus */
    for (let n = 1; n <= k + 1; n++) {
      const y = yOf(n);
      const homo = n === k;
      const lumo = n === k + 1;
      const occ = n <= k;

      ctx.save();
      ctx.setLineDash(lumo ? [7, 4] : []);
      ctx.strokeStyle = homo ? C.green : lumo ? C.amber : occ ? 'rgba(56,189,248,0.55)' : 'rgba(148,163,184,0.4)';
      ctx.lineWidth = homo || lumo ? 2.4 : 1.3;
      ctx.beginPath();
      ctx.moveTo(xL, y);
      ctx.lineTo(xR, y);
      ctx.stroke();
      ctx.restore();

      if (occ) {
        const r = Math.max(2.8, Math.min(4.4, gap * 0.16));
        const dotColor = homo ? C.green : C.accent;
        [xL + 20, xL + 36].forEach(x => {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = dotColor;
          ctx.fill();
          ctx.strokeStyle = 'rgba(7,12,24,0.85)';
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }

      const label = homo ? 'n=' + n + ' HOMO' : lumo ? 'n=' + n + ' LUMO' : 'n=' + n;
      ctx.font = labelFont;
      ctx.textAlign = 'left';
      ctx.fillStyle = homo ? C.green : lumo ? C.amber : occ ? 'rgba(232,238,252,0.78)' : C.muted;
      ctx.fillText(label, xLbl, y);
    }

    /* HOMO → LUMO */
    const yH = yOf(k);
    const yL = yOf(k + 1);
    const ann1 = 'ΔE = ' + fmtEv(m.dE) + ' eV';
    const ann2 = 'λ = ' + fmtWl(m.lam) + ' nm · ' + m.range.short;
    ctx.font = '600 11px ' + MONO;
    const annW = Math.max(ctx.measureText(ann1).width, ctx.measureText(ann2).width);
    let xArrow = xL + (xR - xL) * 0.5;
    const maxArrow = w - 12 - annW - 14;
    if (xArrow > maxArrow) xArrow = maxArrow;
    if (xArrow < xL + 48) xArrow = xL + 48;

    P.arrow(ctx, xArrow, yH - 4, xArrow, yL + 4, C.pink, 2.2, 8);

    const mid = (yH + yL) / 2;
    ctx.textAlign = 'left';
    ctx.font = '600 11px ' + MONO;
    ctx.fillStyle = C.text;
    ctx.fillText(ann1, xArrow + 12, mid - 7);
    ctx.fillStyle = m.visible ? C.green : C.muted;
    ctx.fillText(ann2, xArrow + 12, mid + 7);
  }

  function initA() {
    renderDyeTable();
    renderResultTable();
    renderRealTable();

    const inp = $('fs-a-k');
    if (inp) {
      inp.value = String(A.k);
      A.updK = P.bindRange(inp, v => {
        A.k = Math.round(v);
        updateA();
      });
    }

    const bindRows = tb => {
      if (!tb) return;
      tb.addEventListener('click', e => {
        const tr = e.target.closest('tr[data-k]');
        if (tr) selectK(Number(tr.getAttribute('data-k')));
      });
      tb.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const tr = e.target.closest('tr[data-k]');
        if (tr) {
          e.preventDefault();
          selectK(Number(tr.getAttribute('data-k')));
        }
      });
    };
    bindRows($('fs-a-dye-tbody'));
    bindRows($('fs-a-result-tbody'));
  }

  /* ══════════════ TEIL B · Wasserstoffähnliche Ionen ══════════════ */

  const IONS = [
    { Z: 1, ion: 'H', name: 'Wasserstoff', sub: 'neutrales H-Atom · 1 Elektron' },
    { Z: 2, ion: 'He⁺', name: 'Helium-Ion', sub: '1 Elektron · Kern Z = 2' },
    { Z: 3, ion: 'Li²⁺', name: 'Lithium-Ion', sub: '1 Elektron · Kern Z = 3' },
    { Z: 4, ion: 'Be³⁺', name: 'Beryllium-Ion', sub: '1 Elektron · Kern Z = 4' }
  ];

  const B = { Z: 2, m: 2, n: 3, updM: null, updN: null };

  function ionForZ(Z) {
    for (let i = 0; i < IONS.length; i++) if (IONS[i].Z === Z) return IONS[i];
    return IONS[0];
  }

  function ionCalc() {
    const Z = B.Z;
    const m = B.m;
    const n = B.n;
    const E1 = E_ION * Z * Z;          // |E_1| in eV
    const Em = -E1 / (m * m);
    const En = -E1 / (n * n);
    const dE = En - Em;                 // > 0 für n > m
    const lam = P.wlFromE(dE);          // nm
    const range = P.spectralRange(lam);
    const visible = isVisible(lam);
    const f = P.freqFromWl(lam);
    return { Z, m, n, E1, Em, En, dE, lam, range, visible, f };
  }

  function levelYB(n) {
    const Y = { 1: 240, 2: 150, 3: 105, 4: 80, 5: 64, 6: 56, 7: 50, 8: 45 };
    if (n === Infinity) return 26;
    return Y[n] != null ? Y[n] : 44;
  }

  function renderCalcB(x, ion) {
    const E1 = x.E1;
    setOut('fs-b-k-ion', ion.ion);
    setOut('fs-b-k-Z', String(x.Z));
    setOut('fs-b-k-m', String(x.m));
    setOut('fs-b-k-n', String(x.n));
    setOut('fs-b-k-Zsq', x.Z + '²');
    setOut('fs-b-k-E1', P.fmtNum(E1, 1) + ' eV');
    setOut('fs-b-k-EmPlug', P.fmtNum(E1, 1) + ' / ' + x.m + '²');
    setOut('fs-b-k-Em', fmtEvSigned(x.Em) + ' eV');
    setOut('fs-b-k-EnPlug', P.fmtNum(E1, 1) + ' / ' + x.n + '²');
    setOut('fs-b-k-En', fmtEvSigned(x.En) + ' eV');
    setOut('fs-b-k-dEplug', fmtEvSigned(x.En) + ' eV − (' + fmtEvSigned(x.Em) + ' eV)');
    setOut('fs-b-k-dE', fmtEv(x.dE) + ' eV');
    setOut('fs-b-k-wlPlug', '1239,8 eV·nm / ' + fmtEv(x.dE) + ' eV');
    setOut('fs-b-k-lam', fmtWl(x.lam) + ' nm');
    setOut('fs-b-k-fPlug', '2,998·10⁸ m/s / ' + fmtSciC(x.lam * 1e-9, 4) + ' m');
    setOut('fs-b-k-f', fmtSciC(x.f, 3) + ' Hz');

    const sw = $('fs-b-k-swatch');
    const hex = x.visible ? P.wlToHex(x.lam) : null;
    if (x.visible) {
      paintSwatch(sw, hex, '', true);
    } else {
      paintSwatch(sw, null, x.range.short, false);
    }
    const tag = $('fs-b-k-range');
    if (tag) {
      tag.className = 'tag ' + x.range.cls;
      tag.textContent = x.range.short;
    }
    setOut('fs-b-k-color', x.visible ? 'sichtbare Linie' : x.range.name);
    setOut('fs-b-k-range-sub', x.visible
      ? fmtWl(x.lam) + ' nm liegt im sichtbaren Bereich'
      : fmtWl(x.lam) + ' nm · außerhalb des sichtbaren Bereichs');

    /* Skizze: Niveaus, Pfeil m → n, Photon */
    const g = $('fs-b-fig-levels');
    if (g) {
      const yM = levelYB(x.m), yN = levelYB(x.n);
      let html = '';
      const levels = [1, 2, 3, 4, 5, 6, 7, 8, Infinity];
      if (levels.indexOf(x.n) < 0) levels.push(x.n);
      levels.forEach(k => {
        const y = levelYB(k);
        const isM = k === x.m;
        const isN = k === x.n;
        const stroke = isM ? '#34d399' : (isN ? '#fbbf24' : 'rgba(148,163,184,.45)');
        const w = (isM || isN) ? 2.8 : 1.5;
        html += '<line x1="70" y1="' + y + '" x2="150" y2="' + y + '" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round"/>';
        const lbl = k === Infinity ? '∞' : String(k);
        const fill = isM ? '#6ee7b7' : (isN ? '#fde68a' : '#9aa8c0');
        html += '<text x="158" y="' + (y + 3.5) + '" style="fill:' + fill + ';font-weight:700">' + lbl + '</text>';
        if (isM || isN) {
          const En = -E1 / (k * k);
          html += '<text x="64" y="' + (y + 3.5) + '" text-anchor="end" style="fill:' +
            (isM ? '#6ee7b7' : '#fde68a') + '">' + fmtEvSigned(En) + ' eV</text>';
        }
      });
      g.innerHTML = html;

      setAttrs('fs-b-fig-arrow', { x1: 194, y1: yM - 4, x2: 194, y2: yN + 10 });
      setAttrs('fs-b-fig-arrowhead', { points: '194,' + (yN - 2) + ' 188,' + (yN + 10) + ' 200,' + (yN + 10) });
      setOut('fs-b-fig-de', 'ΔE = ' + fmtEv(x.dE) + ' eV');
      setAttrs('fs-b-fig-de', { x: 206, y: (yN + yM) / 2 + 4 });
    }
    const col = hex || (x.range.cls === 'violet' ? '#a78bfa' : (x.range.cls === 'red' ? '#f87171' : '#94a3b8'));
    setAttrs('fs-b-fig-photon', { stroke: col });
    setAttrs('fs-b-fig-photonhead', { fill: col });
    setOut('fs-b-fig-lam', 'λ = ' + fmtWl(x.lam) + ' nm');
    setOut('fs-b-fig-range', x.range.name + (x.visible ? ' · sichtbar' : ''));
  }

  function updateB() {
    const ion = ionForZ(B.Z);
    const x = ionCalc();

    const mInp = $('fs-b-m');
    const nInp = $('fs-b-n');
    if (mInp) mInp.value = String(B.m);
    if (nInp) nInp.value = String(B.n);
    $('fs-b-m-val').textContent = String(B.m);
    $('fs-b-n-val').textContent = String(B.n);

    document.querySelectorAll('#fs-b-seg .seg-btn').forEach(btn => {
      const on = Number(btn.getAttribute('data-z')) === B.Z;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    $('fs-b-canvas-tag').textContent = ion.ion + ' · ' + B.m + ' → ' + B.n;
    $('fs-b-ion').textContent = ion.ion;
    $('fs-b-Z').textContent = String(B.Z);
    $('fs-b-Z-s').textContent = ion.name;
    $('fs-b-Em').textContent = fmtEvSigned(x.Em) + ' eV';
    $('fs-b-En').textContent = fmtEvSigned(x.En) + ' eV';
    $('fs-b-Em-s').textContent = 'm = ' + B.m;
    $('fs-b-En-s').textContent = 'n = ' + B.n;
    $('fs-b-dE').textContent = fmtEv(x.dE) + ' eV';
    $('fs-b-dE-s').textContent = B.m + ' → ' + B.n + ' (Absorption)';
    $('fs-b-lam').textContent = fmtWl(x.lam) + ' nm';
    $('fs-b-f').textContent = fmtSciC(x.f, 3) + ' Hz';
    $('fs-b-Eion').textContent = P.fmtNum(x.E1, 1) + ' eV';

    const rangeEl = $('fs-b-range');
    rangeEl.textContent = x.range.short;
    rangeEl.className = 'tag ' + x.range.cls;
    rangeEl.title = x.range.name;

    const sw = $('fs-b-swatch');
    if (x.visible) {
      paintSwatch(sw, P.wlToHex(x.lam), '', true);
      $('fs-b-swatch-txt').textContent = 'sichtbare Linie bei ' + fmtWl(x.lam) + ' nm';
    } else {
      paintSwatch(sw, null, x.range.short, false);
      $('fs-b-swatch-txt').textContent = fmtWl(x.lam) + ' nm · ' + x.range.name + ' – keine sichtbare Linie';
    }

    $('fs-b-control-note').textContent =
      'Übergang ' + B.m + ' → ' + B.n + ' bei ' + ion.ion +
      ' · Ionisationsenergie ' + P.fmtNum(x.E1, 1) + ' eV';

    renderCalcB(x, ion);
    renderVisLines();
    drawB();
  }

  function renderVisLines() {
    const host = $('fs-b-vis');
    if (!host) return;
    const Z = B.Z;
    const ion = ionForZ(Z);
    const lines = [];
    for (let m = 1; m <= 7; m++) {
      for (let n = m + 1; n <= 8; n++) {
        const dE = E_ION * Z * Z * (1 / (m * m) - 1 / (n * n));
        const lam = P.wlFromE(dE);
        if (isVisible(lam)) {
          lines.push({ m, n, lam, hex: P.wlToHex(lam) });
        }
      }
    }
    lines.sort((a, b) => a.lam - b.lam);

    const countEl = $('fs-b-vis-count');
    if (countEl) {
      countEl.textContent = lines.length === 1
        ? '1 sichtbare Linie'
        : lines.length + ' sichtbare Linien';
    }

    if (!lines.length) {
      host.innerHTML = '<div class="fs-vis-empty">Für ' + ion.ion +
        ' liegt im Bereich 380–750 nm keine Linie mit n ≤ 8.</div>';
      return;
    }

    host.innerHTML =
      '<div class="fs-vis-list">' +
      lines.map(l =>
        '<span class="fs-vis-pill" title="Übergang ' + l.n + ' → ' + l.m + '">' +
          '<span class="fs-line-chip" style="background:' + l.hex + '"></span>' +
          '<b>' + l.n + ' → ' + l.m + '</b> ' + fmtWl(l.lam) + ' nm' +
        '</span>'
      ).join('') +
      '</div>' +
      '<div class="fs-vis-meta">' + ion.ion + ' · ' + lines.length +
      ' von 28 möglichen Übergängen (n ≤ 8) im Sichtbaren.</div>';
  }

  const HE_LINES = [
    { m: 2, n: 3, exp: 164.0 },
    { m: 2, n: 4, exp: 121.5 },
    { m: 2, n: 5, exp: 108.4 },
    { m: 3, n: 4, exp: 468.6 },
    { m: 3, n: 5, exp: 320.3 },
    { m: 4, n: 6, exp: 656.0 },
    { m: 4, n: 7, exp: 541.1 }
  ];

  function renderHeTable() {
    const tb = $('fs-b-he-tbody');
    if (!tb) return;
    tb.innerHTML = HE_LINES.map(l => {
      const dE = E_ION * 4 * (1 / (l.m * l.m) - 1 / (l.n * l.n));
      const th = P.wlFromE(dE);
      const diff = th - l.exp;
      return '<tr>' +
        '<td><strong>' + l.n + ' → ' + l.m + '</strong></td>' +
        '<td class="num">' + fmt1(th) + '</td>' +
        '<td class="num">' + fmt1(l.exp) + '</td>' +
        '<td class="num">' + (diff >= 0 ? '+' : '−') + fmt1(Math.abs(diff)) + '</td>' +
      '</tr>';
    }).join('');
  }

  function setIon(Z) {
    B.Z = Math.max(1, Math.min(4, Z));
    updateB();
  }

  function drawB() {
    const cv = $('fs-b-canvas');
    if (!cv) return;
    const s = P.setupCanvas(cv);
    if (!s) return;
    const ctx = s.ctx, w = s.w, h = s.h;
    const x = ionCalc();
    ctx.textBaseline = 'middle';

    /* Niveaus: n = 1 … 5, ∞ und ggf. das gewählte obere Niveau */
    const levelNs = [1, 2, 3, 4, 5];
    if (B.n > 5 && levelNs.indexOf(B.n) < 0) levelNs.push(B.n);
    levelNs.sort((a, b) => a - b);

    const labelFont = '600 11px ' + MONO;
    const levelLabel = (n, E) => n === Infinity ? '∞: 0 eV' : n + ': ' + fmtEvSigned(E) + ' eV';

    ctx.font = labelFont;
    let maxW = 0;
    levelNs.forEach(n => {
      maxW = Math.max(maxW, ctx.measureText(levelLabel(n, -x.E1 / (n * n))).width);
    });
    maxW = Math.max(maxW, ctx.measureText('∞: 0 eV').width);
    const labelW = Math.min(maxW + 22, w * 0.5);

    const axisX = 50;
    const xL = 66;
    const xR = Math.max(xL + 70, w - labelW - 8);
    const xLbl = xR + 20;

    const yTop = 52;
    const yBot = h - 30;
    const spanE = x.E1 * 1.1;
    const yE = E => yTop + (-E / spanE) * (yBot - yTop);

    /* Achse + Gitter */
    P.arrow(ctx, axisX, yBot + 4, axisX, yTop - 14, 'rgba(148,163,184,0.55)', 1.4, 7);
    ctx.fillStyle = C.muted;
    ctx.font = '600 10.5px ' + SANS;
    ctx.textAlign = 'left';
    ctx.fillText('E (eV)', 8, 24);

    [0, -x.E1 / 2, -x.E1].forEach(E => {
      const y = yE(E);
      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(axisX + 6, y);
      ctx.lineTo(xR, y);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = C.dim;
      ctx.font = '500 9px ' + MONO;
      ctx.textAlign = 'right';
      ctx.fillText(E === 0 ? '0' : '−' + P.fmtNum(Math.abs(E), 1), axisX - 5, y);
    });

    /* Einträge mit Label-Position (Kollisionen vermeiden) */
    const entries = levelNs.map(n => ({
      n,
      y: yE(-x.E1 / (n * n)),
      text: levelLabel(n, -x.E1 / (n * n))
    }));
    entries.push({ n: Infinity, y: yTop, text: '∞: 0 eV' });
    entries.sort((a, b) => a.y - b.y);
    let prev = -Infinity;
    entries.forEach(e => {
      e.yLabel = Math.max(e.y, prev + 15);
      prev = e.yLabel;
    });

    /* Niveaulinien */
    entries.forEach(e => {
      const isM = e.n === x.m;
      const isN = e.n === x.n;
      const isInf = e.n === Infinity;
      ctx.save();
      ctx.setLineDash(isInf ? [5, 4] : []);
      ctx.strokeStyle = isM ? C.green : isN ? C.amber : 'rgba(148,163,184,0.5)';
      ctx.lineWidth = isM || isN ? 2.6 : 1.3;
      ctx.beginPath();
      ctx.moveTo(xL, e.y);
      ctx.lineTo(xR, e.y);
      ctx.stroke();
      ctx.restore();
    });

    /* Übergangspfeil m → n */
    const yM = yE(x.Em);
    const yN = yE(x.En);
    const xArrow = xL + (xR - xL) * 0.30;
    P.arrow(ctx, xArrow, yM - 3, xArrow, yN + 3, C.pink, 2.4, 8);

    /* Readout-Box im großen freien Bereich zwischen n = 1 und n = 2 */
    const l1 = 'Übergang ' + x.m + ' → ' + x.n;
    const l2 = 'ΔE = ' + fmtEv(x.dE) + ' eV';
    const l3 = 'λ = ' + fmtWl(x.lam) + ' nm · ' + x.range.short;
    ctx.font = '600 10.5px ' + SANS;
    const w1 = ctx.measureText(l1).width;
    ctx.font = '600 10.5px ' + MONO;
    const w2 = Math.max(ctx.measureText(l2).width, ctx.measureText(l3).width);
    const boxW = Math.min(Math.max(w1, w2) + 18, w - 16);
    const boxH = 3 * 13.5 + 12;
    let boxX = xArrow + 22;
    if (boxX + boxW > w - 10) boxX = w - 10 - boxW;
    if (boxX < xL) boxX = xL;
    const y1 = yE(-x.E1);
    const y2 = yE(-x.E1 / 4);
    let boxY = (y1 + y2) / 2 - boxH / 2;
    boxY = Math.min(boxY, y1 - boxH - 10);
    boxY = Math.max(boxY, y2 + 10);

    ctx.fillStyle = 'rgba(8,14,28,0.92)';
    ctx.strokeStyle = 'rgba(148,163,184,0.32)';
    ctx.lineWidth = 1;
    P.roundedRect(ctx, boxX, boxY, boxW, boxH, 9);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '600 10.5px ' + SANS;
    ctx.fillStyle = C.text;
    ctx.fillText(l1, boxX + 9, boxY + 15);
    ctx.font = '600 10.5px ' + MONO;
    ctx.fillStyle = C.text;
    ctx.fillText(l2, boxX + 9, boxY + 28.5);
    ctx.fillStyle = x.visible ? C.green : C.muted;
    ctx.fillText(l3, boxX + 9, boxY + 42);

    /* Labels mit Führungslinien */
    entries.forEach(e => {
      const isM = e.n === x.m;
      const isN = e.n === x.n;
      const isInf = e.n === Infinity;
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xR, e.y);
      ctx.lineTo(xR + 7, e.y);
      ctx.lineTo(xR + 7, e.yLabel);
      ctx.lineTo(xLbl - 5, e.yLabel);
      ctx.stroke();
      ctx.restore();

      ctx.font = labelFont;
      ctx.textAlign = 'left';
      ctx.fillStyle = isM ? C.green : isN ? C.amber : isInf ? C.muted : 'rgba(232,238,252,0.82)';
      ctx.fillText(e.text, xLbl, e.yLabel);
    });
  }

  function initB() {
    const seg = $('fs-b-seg');
    if (seg) {
      seg.addEventListener('click', e => {
        const btn = e.target.closest('.seg-btn[data-z]');
        if (btn) setIon(Number(btn.getAttribute('data-z')));
      });
    }

    const mInp = $('fs-b-m');
    if (mInp) {
      B.updM = P.bindRange(mInp, v => {
        B.m = Math.round(v);
        if (B.n <= B.m) B.n = B.m + 1;
        const nInp = $('fs-b-n');
        if (nInp) {
          nInp.min = String(B.m + 1);
          nInp.value = String(B.n);
        }
        if (B.updN) B.updN();
        updateB();
      });
    }

    const nInp = $('fs-b-n');
    if (nInp) {
      B.updN = P.bindRange(nInp, v => {
        B.n = Math.round(v);
        if (B.n <= B.m) B.n = B.m + 1;
        updateB();
      });
    }

    renderHeTable();
  }

  let resizeBound = false;
  function bindGlobalRedraw() {
    if (resizeBound) return;
    resizeBound = true;
    let timer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => { drawA(); drawB(); }, 120);
    });
    if (typeof ResizeObserver !== 'undefined') {
      const panel = $('panel-farbstoffe');
      if (panel) {
        const ro = new ResizeObserver(() => { drawA(); drawB(); });
        ro.observe(panel);
      }
    }
  }

  window.BoxSections = window.BoxSections || {};
  window.BoxSections['farbstoffe'] = {
    init(root) {
      initA();
      initB();
      bindGlobalRedraw();
      updateA();
      updateB();
    },
    show(root) {
      updateA();
      updateB();
    }
  };
})();
