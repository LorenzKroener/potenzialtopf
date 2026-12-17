/* Modul: Unendlich hoher Potenzialtopf (Kapitel 2.1) */
(function () {
  'use strict';

  const DEFAULTS = { L: 1, n: 1, mode: 'psi', from: 5, to: 2 };
  const state = Object.assign({}, DEFAULTS);

  let rootEl = null;
  let refs = {};
  let bound = false;

  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

  function $(id) { return rootEl.querySelector('#' + id); }

  function setOut(id, txt) {
    const el = rootEl.querySelector('#' + id);
    if (el) el.textContent = txt;
  }

  function setAttrs(id, attrs) {
    const el = rootEl.querySelector('#' + id);
    if (!el) return;
    for (const k in attrs) el.setAttribute(k, attrs[k]);
  }

  function fmtSci(v, d) {
    return Ph.fmtSci(v, d).replace('.', ',');
  }

  function fmtL(v) {
    return v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtWl(v) {
    if (v >= 1000) return Ph.fmtNum(v, 0) + ' nm';
    if (v >= 100) return Ph.fmtNum(v, 1) + ' nm';
    if (v >= 10) return Ph.fmtNum(v, 2) + ' nm';
    if (v >= 1) return Ph.fmtNum(v, 3) + ' nm';
    return Ph.fmtNum(v, 4) + ' nm';
  }

  function niceStep(maxV, target) {
    const raw = maxV / target;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const cands = [1, 2, 2.5, 5, 10];
    for (const c of cands) {
      if (c * pow >= raw) return c * pow;
    }
    return 10 * pow;
  }

  function decimalsOf(step) {
    let d = 0;
    while (d < 4 && Math.abs(step * Math.pow(10, d) - Math.round(step * Math.pow(10, d))) > 1e-6) d++;
    return d;
  }

  function tickFmt(v, digits) {
    return v.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  /* ───────────────────────── Canvas ───────────────────────── */

  function draw() {
    if (!refs.canvas) return;
    const setup = Ph.setupCanvas(refs.canvas);
    if (!setup) return; // Panel unsichtbar
    const { ctx, w, h } = setup;

    const L = state.L;
    const E1 = Ph.E1_eV(L);
    const E = k => E1 * k * k;

    const narrow = w < 480;
    const plotL = narrow ? 42 : 58;
    const plotR = w - (narrow ? 8 : 16);
    const plotT = 30;
    const plotB = h - (narrow ? 46 : 50);
    const plotW = Math.max(80, plotR - plotL);
    const plotH = Math.max(80, plotB - plotT);
    const sideWanted = narrow ? 84 : 104;
    const wellW = Math.max(narrow ? 100 : 140, Math.min(plotW * 0.68, plotW - 2 * sideWanted));
    const wellL = plotL + (plotW - wellW) / 2;
    const wellR = wellL + wellW;
    const wellCX = (wellL + wellR) / 2;
    const sideW = wellL - plotL;

    const yMax = 29.3 * E1;
    const yOf = e => plotB - (e / yMax) * plotH;
    const y0 = plotB;

    ctx.save();

    /* Diagramm-Hintergrund */
    ctx.fillStyle = 'rgba(8, 14, 28, 0.55)';
    ctx.fillRect(plotL, plotT, plotW, plotH);

    /* Gitter + y-Achse */
    const step = niceStep(yMax, 6);
    const tickDigits = decimalsOf(step);
    ctx.font = '11px ' + FONT;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i * step <= yMax * 0.96 + 1e-9; i++) {
      const e = i * step;
      const y = yOf(e);
      ctx.strokeStyle = i === 0 ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.075)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotL, y);
      ctx.lineTo(plotR, y);
      ctx.stroke();
      ctx.fillStyle = '#7c8aa3';
      ctx.fillText(tickFmt(e, tickDigits), plotL - 8, y);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#9aa8c0';
    ctx.font = '600 11px ' + FONT;
    ctx.fillText('E in eV', 8, 18);

    /* Verbotene Bereiche: schraffieren */
    const hatch = (x1, x2) => {
      if (x2 - x1 < 1) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x1, plotT, x2 - x1, plotH);
      ctx.clip();
      ctx.fillStyle = 'rgba(51, 65, 85, 0.22)';
      ctx.fillRect(x1, plotT, x2 - x1, plotH);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let d = -plotH; d < (x2 - x1) + plotH; d += 12) {
        ctx.moveTo(x1 + d, plotT);
        ctx.lineTo(x1 + d + plotH, plotB);
      }
      ctx.stroke();
      ctx.restore();
    };
    hatch(plotL, wellL);
    hatch(wellR, plotR);

    /* Potenziallinie bei 0 eV */
    ctx.save();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = 'rgba(52,211,153,0.5)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(plotL, y0);
    ctx.lineTo(plotR, y0);
    ctx.stroke();
    ctx.restore();

    /* V = 0 eV Label */
    ctx.font = '600 10.5px ' + FONT;
    const vTxt = 'V = 0 eV';
    const vW = ctx.measureText(vTxt).width;
    ctx.fillStyle = 'rgba(7,12,24,0.74)';
    Ph.roundedRect(ctx, plotL + 5, y0 - 21, vW + 10, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(vTxt, plotL + 10, y0 - 13.5);

    /* Unendlich hohe Wände mit Pfeil nach oben */
    Ph.arrow(ctx, wellL, y0, wellL, plotT + 2, 'rgba(203,213,225,0.92)', 2, 10);
    Ph.arrow(ctx, wellR, y0, wellR, plotT + 2, 'rgba(203,213,225,0.92)', 2, 10);

    ctx.font = '600 11px ' + FONT;
    ctx.fillStyle = '#fbbf24';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillText('E_pot → ∞', wellL - 8, plotT + 16);
    ctx.textAlign = 'left';
    ctx.fillText('E_pot → ∞', wellR + 8, plotT + 16);

    /* Energieniveaus n = 1..5 */
    for (let k = 1; k <= 5; k++) {
      const yk = yOf(E(k));
      const sel = k === state.n;
      ctx.save();
      ctx.strokeStyle = sel ? '#38bdf8' : 'rgba(148,163,184,0.30)';
      ctx.lineWidth = sel ? 2 : 1.2;
      if (sel) {
        ctx.shadowColor = 'rgba(56,189,248,0.65)';
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      ctx.moveTo(wellL, yk);
      ctx.lineTo(wellR, yk);
      ctx.stroke();
      ctx.restore();
    }

    /* Niveau-Labels rechts neben dem Topf */
    const labelFont = '600 ' + (narrow ? '10.5px ' : '11.5px ') + FONT;
    ctx.font = labelFont;
    ctx.textBaseline = 'middle';
    for (let k = 1; k <= 5; k++) {
      const yk = yOf(E(k));
      const sel = k === state.n;
      const txt = 'n=' + k + ' · ' + Ph.fmtNum(E(k), 2) + ' eV';
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = sel ? '#7dd3fc' : '#8b9bb5';
      if (sideW - 9 >= tw) {
        ctx.textAlign = 'left';
        ctx.fillText(txt, wellR + 9, yk);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(txt, wellR - 5, yk - 7);
      }
    }

    /* Wellenfunktionen */
    const ampFor = k => {
      const gapBelow = E(k) - (k > 1 ? E(k - 1) : 0);
      const gapAbove = k < 5 ? E(k + 1) - E(k) : Infinity;
      return 0.42 * Math.min(gapBelow, gapAbove) * (plotH / yMax);
    };
    const N = Math.max(120, Math.round(wellW / 2));

    const drawState = (k, selected) => {
      const yBase = yOf(E(k));
      const amp = ampFor(k);
      const mode = state.mode;
      const needFill = mode === 'prob' || mode === 'both';
      const strokeIsProb = mode === 'prob';

      let stroke, fill, lw, glow = null;
      if (selected) {
        stroke = '#38bdf8';
        if (mode === 'psi') {
          fill = null; lw = 2.8; glow = 'rgba(56,189,248,0.85)';
        } else if (mode === 'prob') {
          fill = 'rgba(56,189,248,0.26)'; lw = 2.4; glow = 'rgba(56,189,248,0.7)';
        } else {
          fill = 'rgba(56,189,248,0.12)'; lw = 2.3; glow = 'rgba(56,189,248,0.55)';
        }
      } else {
        if (mode === 'psi') {
          stroke = 'rgba(154,168,192,0.48)'; fill = null; lw = 1.3;
        } else if (mode === 'prob') {
          stroke = 'rgba(154,168,192,0.45)'; fill = 'rgba(148,163,184,0.10)'; lw = 1.3;
        } else {
          stroke = 'rgba(154,168,192,0.42)'; fill = 'rgba(148,163,184,0.06)'; lw = 1.3;
        }
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotL, plotT, plotW, plotH);
      ctx.clip();

      /* Fläche unter |Ψ|² */
      if (needFill) {
        ctx.beginPath();
        ctx.moveTo(wellL, yBase);
        for (let i = 0; i <= N; i++) {
          const t = i / N;
          const s = Math.sin(k * Math.PI * t);
          ctx.lineTo(wellL + t * wellW, yBase - amp * s * s);
        }
        ctx.lineTo(wellR, yBase);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }

      /* Kurve */
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        let s = Math.sin(k * Math.PI * t);
        if (strokeIsProb) s = s * s;
        const x = wellL + t * wellW;
        const y = yBase - amp * s;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 10;
      }
      ctx.stroke();
      ctx.restore();

      /* Knoten des ausgewählten Zustands */
      if (selected && k > 1) {
        for (let j = 1; j < k; j++) {
          const x = wellL + (j / k) * wellW;
          ctx.beginPath();
          ctx.arc(x, yBase, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = '#070c18';
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }
    };

    for (let k = 1; k <= 5; k++) {
      if (k !== state.n) drawState(k, false);
    }
    drawState(state.n, true);

    /* Übergangspfeil (Absorption m → n) */
    if (state.from > state.to) {
      const nHi = state.from;
      const nLo = state.to;
      const dE = E(nHi) - E(nLo);
      const wl = Ph.wlFromE(dE);
      const hex = Ph.wlToHex(wl);
      const col = hex || '#38bdf8';
      const xA = wellL + wellW * 0.42;
      const yLo = yOf(E(nLo));
      const yHi = yOf(E(nHi));

      /* dunkler Saum für Kontrast */
      ctx.save();
      ctx.strokeStyle = 'rgba(7,12,24,0.72)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xA, yLo);
      ctx.lineTo(xA, yHi + 10);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      if (!hex) ctx.globalAlpha = 0.9;
      ctx.shadowColor = col;
      ctx.shadowBlur = 8;
      Ph.arrow(ctx, xA, yLo, xA, yHi, col, 2.6, 11);
      ctx.restore();

      const txt = 'ΔE_ph = ' + Ph.fmtNum(dE, 2) + ' eV';
      ctx.font = '600 11.5px ' + FONT;
      const tw = ctx.measureText(txt).width;
      const bw = tw + 16;
      const bh = 21;
      const midY = (yLo + yHi) / 2;
      let bx = xA + 10;
      if (bx + bw > wellR - 4) bx = xA - 10 - bw;
      if (bx < plotL + 4) bx = plotL + 4;
      const by = midY - bh / 2;

      ctx.save();
      ctx.fillStyle = 'rgba(7,12,24,0.86)';
      Ph.roundedRect(ctx, bx, by, bw, bh, 7);
      ctx.fill();
      ctx.strokeStyle = hex || 'rgba(56,189,248,0.8)';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1;
      Ph.roundedRect(ctx, bx, by, bw, bh, 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#e8eefc';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx + 8, midY + 0.5);
      ctx.restore();
    }

    /* x-Achse */
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1;
    for (const xx of [wellL, wellCX, wellR]) {
      ctx.beginPath();
      ctx.moveTo(xx, plotB);
      ctx.lineTo(xx, plotB + (xx === wellCX ? 4 : 6));
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '600 11.5px ' + FONT;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('0', wellL, plotB + 9);
    ctx.fillText('L = ' + fmtL(L) + ' nm', wellR, plotB + 9);
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = '#64748b';
    ctx.fillText('L/2', wellCX, plotB + 9);
    ctx.font = '600 11px ' + FONT;
    ctx.fillStyle = '#9aa8c0';
    ctx.fillText('x in nm', wellCX, plotB + (narrow ? 27 : 29));

    ctx.restore();
  }

  /* ───────────────────────── Bedienelemente ───────────────────────── */

  function rebuildTransitionSelects() {
    const fromSel = refs.from;
    const toSel = refs.to;

    fromSel.innerHTML = '';
    for (let k = 2; k <= 5; k++) {
      const o = document.createElement('option');
      o.value = String(k);
      o.textContent = 'n = ' + k;
      fromSel.appendChild(o);
    }
    fromSel.value = String(state.from);

    if (state.to >= state.from) state.to = state.from - 1;
    if (state.to < 1) state.to = 1;

    toSel.innerHTML = '';
    for (let k = 1; k < state.from; k++) {
      const o = document.createElement('option');
      o.value = String(k);
      o.textContent = 'm = ' + k;
      toSel.appendChild(o);
    }
    toSel.value = String(state.to);
  }

  function syncUI() {
    refs.L.value = String(state.L);
    refs.Lval.textContent = fmtL(state.L) + ' nm';
    if (refs.LUpdate) refs.LUpdate();

    refs.nSeg.querySelectorAll('[data-n]').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.n) === state.n);
    });
    refs.modeSeg.querySelectorAll('[data-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === state.mode);
    });

    rebuildTransitionSelects();
  }

  function update() {
    if (!refs.e1) return;

    const L = state.L;
    const E1 = Ph.E1_eV(L);
    const n = state.n;
    const En = E1 * n * n;

    refs.e1.textContent = Ph.fmtNum(E1, 3) + ' eV';
    refs.e1s.textContent = 'bei L = ' + fmtL(L) + ' nm';

    refs.en.textContent = Ph.fmtNum(En, 3) + ' eV';
    refs.ens.textContent = 'n = ' + n + ' · E₁·n²';

    refs.lambda.textContent = Ph.fmtNum(2 * L / n, 3) + ' nm';
    refs.nodes.textContent = String(n - 1);
    refs.bellies.textContent = String(n);

    const odd = n % 2 === 1;
    refs.sym.textContent = odd ? 'symmetrisch' : 'antisymmetrisch';
    refs.syms.textContent = odd ? 'n ungerade · um x = L/2' : 'n gerade · um x = L/2';

    /* Übergang */
    const dE = E1 * (state.from * state.from - state.to * state.to);
    const wl = Ph.wlFromE(dE);
    const f = Ph.freqFromWl(wl);
    const sr = Ph.spectralRange(wl);
    const hex = Ph.wlToHex(wl);

    refs.de.textContent = Ph.fmtSci(dE, 3) + ' eV';
    refs.des.textContent = Ph.fmtSci(dE * Ph.eV, 3) + ' J';
    refs.wl.textContent = fmtWl(wl);
    refs.freq.textContent = Ph.fmtSci(f, 3) + ' Hz';

    refs.tag.textContent = sr.short;
    refs.tag.className = 'tag ' + sr.cls;

    refs.swatch.style.background = hex || '#0b1224';
    refs.swatch.textContent = hex ? '' : 'dunkel';
    refs.swatch.setAttribute('aria-label', hex ? 'sichtbare Farbe bei ' + Ph.fmtNum(wl, 3) + ' nm' : 'nicht sichtbar');

    refs.transLabel.textContent = 'Absorption ' + state.to + ' → ' + state.from;
    refs.rangeName.textContent = hex ? (sr.name + ' · sichtbare Farbe') : (sr.name + ' · nicht sichtbar');

    /* ── Rechenweg: aktuelle Zahlen einsetzen ── */
    const Lm = fmtSci(L * 1e-9, 3) + ' m';
    const from = state.from;
    const to = state.to;
    const Efrom = E1 * from * from;
    const Eto = E1 * to * to;

    setOut('un-k-L', fmtL(L) + ' nm');
    setOut('un-k-L2', fmtL(L) + ' nm');
    setOut('un-k-Lm', Lm);
    setOut('un-k-E1L', Lm.replace(' m', ''));
    setOut('un-k-E1', Ph.fmtNum(E1, 3) + ' eV');
    setOut('un-k-n', String(n));
    setOut('un-k-EnPlug', Ph.fmtNum(E1, 3) + ' eV · ' + n + '²');
    setOut('un-k-En', Ph.fmtNum(En, 3) + ' eV');
    setOut('un-k-lamPlug', '2 · ' + fmtL(L) + ' nm / ' + n);
    setOut('un-k-lam', Ph.fmtNum(2 * L / n, 3) + ' nm');
    setOut('un-k-sym', odd ? 'symmetrisch um L/2' : 'antisymmetrisch um L/2');
    setOut('un-k-trans', to + ' → ' + from);
    setOut('un-k-dEplug', Ph.fmtNum(E1, 3) + ' eV · (' + from + '² − ' + to + '²)');
    setOut('un-k-EhiPlug', Ph.fmtNum(Efrom, 3) + ' eV');
    setOut('un-k-EloPlug', Ph.fmtNum(Eto, 3) + ' eV');
    setOut('un-de-s', fmtSci(dE * Ph.eV, 3) + ' J');
    setOut('un-k-wlPlug', '1239,8 eV·nm / ' + Ph.fmtNum(dE, 3) + ' eV');
    setOut('un-deriv-L', fmtL(L) + ' nm');
    setOut('un-deriv-E1', Ph.fmtNum(E1, 3) + ' eV');

    /* ── Skizze im Rechenweg ── */
    const LY = [0, 208, 189, 156, 110, 51];
    const yFrom = LY[from], yTo = LY[to];
    const wave = [];
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      const x = 56 + t * 140;
      const y = 140 - 40 * Math.sin(n * Math.PI * t);
      wave.push(x.toFixed(1) + ',' + y.toFixed(1));
    }
    setAttrs('un-fig-wave', { d: 'M' + wave.join(' L') });
    setOut('un-fig-n', 'n = ' + n);
    setOut('un-fig-L', 'L = ' + fmtL(L) + ' nm');
    setAttrs('un-fig-arrow', { y1: yTo, y2: yFrom + 10 });
    setAttrs('un-fig-arrowhead', { points: '336,' + yFrom + ' 330,' + (yFrom + 12) + ' 342,' + (yFrom + 12) });
    setOut('un-fig-de', 'ΔE = ' + Ph.fmtNum(dE, 3) + ' eV');
    const col = hex || '#94a3b8';
    setAttrs('un-fig-photon', { d: 'M 240 272' + ' q 9 -14 18 0'.repeat(10), stroke: col });
    setAttrs('un-fig-photonhead', { fill: col });
    setOut('un-fig-lam', 'Photon: λ = ' + fmtWl(wl) + (hex ? '' : ' · ' + sr.short));

    draw();
  }

  function applyDefaults() {
    state.L = DEFAULTS.L;
    state.n = DEFAULTS.n;
    state.mode = DEFAULTS.mode;
    state.from = DEFAULTS.from;
    state.to = DEFAULTS.to;
    syncUI();
    update();
  }

  /* ───────────────────────── Modul-API ───────────────────────── */

  window.BoxSections = window.BoxSections || {};
  window.BoxSections['unendlich'] = {
    init(root) {
      rootEl = root;
      if (bound) return;
      bound = true;

      refs = {
        canvas: $('un-canvas'),
        L: $('un-L'),
        Lval: $('un-L-val'),
        nSeg: $('un-n-seg'),
        modeSeg: $('un-mode-seg'),
        example: $('un-example'),
        reset: $('un-reset'),
        e1: $('un-e1'),
        e1s: $('un-e1-s'),
        en: $('un-en'),
        ens: $('un-en-s'),
        lambda: $('un-lambda'),
        nodes: $('un-nodes'),
        bellies: $('un-bellies'),
        sym: $('un-sym'),
        syms: $('un-sym-s'),
        from: $('un-from'),
        to: $('un-to'),
        de: $('un-de'),
        des: $('un-de-s'),
        wl: $('un-wl'),
        freq: $('un-freq'),
        swatch: $('un-swatch'),
        tag: $('un-range-tag'),
        transLabel: $('un-trans-label'),
        rangeName: $('un-range-name')
      };

      refs.LUpdate = Ph.bindRange(refs.L, v => {
        state.L = v;
        refs.Lval.textContent = fmtL(v) + ' nm';
        update();
      });

      refs.nSeg.addEventListener('click', ev => {
        const btn = ev.target.closest('[data-n]');
        if (!btn || !refs.nSeg.contains(btn)) return;
        state.n = Number(btn.dataset.n);
        syncUI();
        update();
      });

      refs.modeSeg.addEventListener('click', ev => {
        const btn = ev.target.closest('[data-mode]');
        if (!btn || !refs.modeSeg.contains(btn)) return;
        state.mode = btn.dataset.mode;
        syncUI();
        update();
      });

      refs.example.addEventListener('click', applyDefaults);
      refs.reset.addEventListener('click', applyDefaults);

      refs.from.addEventListener('change', () => {
        state.from = parseInt(refs.from.value, 10);
        if (state.to >= state.from) state.to = state.from - 1;
        rebuildTransitionSelects();
        update();
      });

      refs.to.addEventListener('change', () => {
        state.to = parseInt(refs.to.value, 10);
        update();
      });

      window.addEventListener('resize', draw);
      if (window.ResizeObserver) {
        const ro = new ResizeObserver(() => draw());
        ro.observe(refs.canvas);
      }

      syncUI();
      update();
    },

    show(root) {
      if (!rootEl) rootEl = root;
      draw();
    }
  };
})();
