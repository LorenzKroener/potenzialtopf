/* ══════════ Modul 03: Tunneleffekt ══════════ */
window.BoxSections = window.BoxSections || {};

(function () {
  'use strict';
  const P = window.Ph;
  const K2 = 0.0380998;              // ħ²/(2 m_e) in eV·nm²
  const MONO = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const MONO_S = '9.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  const num = (v, d = 2) => (isFinite(v)
    ? v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
    : '–');

  function fmtPct(v) {
    const p = v * 100;
    if (p >= 1) return num(p, 2) + ' %';
    if (p >= 1e-3) return num(p, 4) + ' %';
    return P.fmtSci(p, 2).replace('.', ',') + ' %';
  }

  function niceStep(range, target) {
    const raw = range / target;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const m = raw / p;
    const mult = m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10;
    return mult * p;
  }

  /* ── Zustand ─────────────────────────────────────────────── */
  let els = null;
  let a = 0.5, V0 = 2, E = 1;
  let tmp = null;                    // Physik-Ergebnis (T, κ, κa, …)
  let raf = null, reduced = false;
  let updA = null, updV = null, updE = null;

  /* ── Exakte Transmission der Rechteckbarriere (E < V0) ── */
  function compute() {
    const k = Math.sqrt(E / K2);                    // nm⁻¹
    const kap = Math.sqrt((V0 - E) / K2);           // nm⁻¹
    const ka = kap * a;
    const sh = Math.sinh(ka);
    const T = 1 / (1 + (V0 * V0 * sh * sh) / (4 * E * (V0 - E)));
    const R = 1 - T;
    const sqT = Math.sqrt(T);
    // Amplitude am linken Rand des Walls, stetig an die transmittierte Welle angesetzt
    const C = sqT * Math.exp(ka);
    const omega = Math.min(3.6, Math.max(0.9, 0.5 * k)); // Nur Darstellungstempo
    tmp = { k, kap, ka, T, R, sqT, C, omega };
  }

  /* ── Wellenfunktion zur Zeit t (Amplitude links: 1) ── */
  function psiAt(x, t) {
    const { k, kap, C, sqT, omega } = tmp;
    const wt = omega * t;
    if (x < 0) return Math.cos(k * x - wt);
    if (x <= a) return C * Math.exp(-kap * x) * Math.cos(wt);
    return sqT * Math.cos(k * (x - a) - wt);
  }

  /* ── Haupt-Canvas ────────────────────────────────────────── */
  function draw(t) {
    const sc = P.setupCanvas(els.canvas);
    if (!sc) return;
    const { ctx, w, h } = sc;
    const { T, C, omega } = tmp;

    const padL = 56, padR = 20, padT = 26, padB = 54;
    const plotW = Math.max(20, w - padL - padR);
    const plotH = Math.max(20, h - padT - padB);
    const plotBottom = padT + plotH;

    const A = 0.095 * V0;                                  // Wellenamplitude in eV
    const ymax = Math.max(1.18 * V0, E + 1.12 * Math.max(1, C) * A);
    const leftP = Math.max(0.9, 0.55 * a + 0.7);
    const rightP = Math.max(1.1, 0.75 * a + 0.8);
    const xmin = -leftP, xmax = a + rightP;
    const X = x => padL + (x - xmin) / (xmax - xmin) * plotW;
    const Y = e => plotBottom - (e / ymax) * plotH;

    const x0 = X(0), xa = X(a), y0 = Y(0), yV = Y(V0), yE = Y(E);

    /* 1 ─ Gitter + y-Beschriftung */
    const step = niceStep(ymax, 4);
    ctx.save();
    ctx.font = MONO;
    ctx.textBaseline = 'middle';
    for (let e = 0; e <= ymax + 1e-9; e += step) {
      const y = Y(e);
      if (e > 0) {
        ctx.strokeStyle = 'rgba(148,163,184,0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#9aa8c0';
      ctx.textAlign = 'right';
      ctx.fillText(step < 1 ? num(e, 1) : num(e, 0), padL - 8, y + 0.5);
    }
    ctx.restore();

    /* 2 ─ Barriere */
    ctx.save();
    ctx.fillStyle = 'rgba(251,191,36,0.11)';
    ctx.fillRect(x0, yV, xa - x0, y0 - yV);
    ctx.strokeStyle = 'rgba(251,191,36,0.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(x0 + 0.5, yV + 0.5, xa - x0 - 1, y0 - yV - 1);
    ctx.restore();

    /* 3 ─ Energie-Niveau E */
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.5)';
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, yE);
    ctx.lineTo(padL + plotW, yE);
    ctx.stroke();
    ctx.restore();

    /* 4 ─ Wellenfunktion (animiert) */
    const Apx = A / ymax * plotH;
    const nL = 240, nb = 140, nR = 240;

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();
    ctx.beginPath();

    // links: einlaufende Welle, Amplitude 1
    for (let i = 0; i <= nL; i++) {
      const x = xmin + (0 - xmin) * i / nL;
      const px = X(x), py = yE - psiAt(x, t) * Apx;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    // im Wall: exponentiell abfallende Einhüllende
    for (let i = 0; i <= nb; i++) {
      const x = a * i / nb;
      const px = X(x), py = yE - psiAt(x, t) * Apx;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    // rechts: transmittierte Welle, Amplitude √T
    for (let i = 0; i <= nR; i++) {
      const x = a + (xmax - a) * i / nR;
      const px = X(x), py = yE - psiAt(x, t) * Apx;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(56,189,248,0.65)';
    ctx.shadowBlur = 9;
    ctx.stroke();
    ctx.restore();

    /* 5 ─ Potenzialprofil */
    ctx.save();
    ctx.shadowColor = 'rgba(52,211,153,0.5)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(X(xmin), y0);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0, yV);
    ctx.lineTo(xa, yV);
    ctx.lineTo(xa, y0);
    ctx.lineTo(X(xmax), y0);
    ctx.stroke();
    ctx.restore();

    /* 6 ─ Beschriftung */
    ctx.save();
    ctx.textBaseline = 'middle';

    ctx.font = MONO;
    ctx.fillStyle = '#9aa8c0';
    ctx.textAlign = 'left';
    ctx.fillText('E in eV', 8, 12);
    ctx.textAlign = 'right';
    ctx.fillText('x in nm', padL + plotW, plotBottom + 17);

    // x-Achse + Marken
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y0);
    ctx.lineTo(padL + plotW, y0);
    ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + 5);
    ctx.moveTo(xa, y0); ctx.lineTo(xa, y0 + 5);
    ctx.stroke();

    // Maßlinie a
    const yD = plotBottom + 37;
    ctx.strokeStyle = 'rgba(148,163,184,0.55)';
    ctx.beginPath();
    ctx.moveTo(x0, yD - 5); ctx.lineTo(x0, yD + 5);
    ctx.moveTo(xa, yD - 5); ctx.lineTo(xa, yD + 5);
    ctx.moveTo(x0, yD); ctx.lineTo(xa, yD);
    ctx.stroke();
    ctx.font = MONO_S;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9aa8c0';
    ctx.fillText('a = ' + num(a, 2) + ' nm', (x0 + xa) / 2, yD - 8);

    // Barrierenhöhe
    ctx.font = MONO;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('V₀ = ' + num(V0, 1) + ' eV', (x0 + xa) / 2, yV - 12);

    // Energie E (mit dunklem Hintergrund für Lesbarkeit)
    const eTxt = 'E = ' + num(E, 2) + ' eV';
    const eW = ctx.measureText(eTxt).width;
    ctx.fillStyle = 'rgba(7,12,24,0.72)';
    P.roundedRect(ctx, padL + 3, yE - 17, eW + 6, 15, 4);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(232,238,252,0.88)';
    ctx.fillText(eTxt, padL + 6, yE - 9);

    // Wellen-Beschriftungen
    ctx.font = MONO;
    ctx.fillStyle = 'rgba(125,211,252,0.9)';
    ctx.textAlign = 'left';
    ctx.fillText('einlaufend', padL + 8, padT + 12);
    ctx.textAlign = 'right';
    ctx.fillText('transmittiert', padL + plotW - 8, padT + 12);
    ctx.restore();

    /* 7 ─ Inset: transmittierte Welle vergrößert */
    if (plotW > 280) {
      const iw = Math.min(230, Math.max(160, plotW * 0.36));
      const ih = 80;
      const ix = padL + plotW - iw - 10;
      const iy = plotBottom - ih - 10;

      ctx.save();
      ctx.fillStyle = 'rgba(7,12,24,0.84)';
      P.roundedRect(ctx, ix, iy, iw, ih, 9);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56,189,248,0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      P.roundedRect(ctx, ix, iy, iw, ih, 9);
      ctx.stroke();
      ctx.setLineDash([]);

      const trueAmp = Apx * Math.sqrt(T);
      const gain = 15 / Math.max(trueAmp, 1e-300);
      const gainTxt = isFinite(gain) && gain < 1e12 ? P.fmtSci(gain, 2).replace('.', ',') : '»10¹²';

      ctx.font = MONO_S;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#7dd3fc';
      const sqTpct = Math.sqrt(T) * 100;
      const sqTxt = sqTpct >= 10 ? P.fmtNum(sqTpct, 1) + ' %'
        : sqTpct >= 0.1 ? P.fmtNum(sqTpct, 2) + ' %'
        : P.fmtSci(sqTpct, 2) + ' %';
      ctx.fillText('Amplitude √T = ' + sqTxt, ix + 10, iy + 15);
      ctx.fillStyle = '#9aa8c0';
      ctx.fillText('transmittiert · ×' + gainTxt + ' vergrößert', ix + 10, iy + 29);

      const yb = iy + ih - 22;
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const u = i / 90;
        const px = ix + 10 + u * (iw - 20);
        const py = yb - Math.cos(u * 5 * Math.PI - omega * t) * 15;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ── Bond-Canvas (schematischer Doppeltopf) ─────────────── */
  function bondPsi(u) {
    const c1 = 0.27, c2 = 0.73, hw = 0.11, beta = 1.35;
    const wd = 2 * hw * beta;
    const edge = Math.cos(Math.PI * hw / wd);
    const kapS = 0.11;
    if (u <= c1) {
      if (u >= c1 - hw) return Math.cos(Math.PI * (u - c1) / wd);
      return edge * Math.exp(-((c1 - hw) - u) / kapS);
    }
    if (u <= c1 + hw) return Math.cos(Math.PI * (u - c1) / wd);
    if (u < c2 - hw) {
      const d = Math.min(u - (c1 + hw), (c2 - hw) - u);
      return edge * Math.exp(-d / kapS);
    }
    if (u <= c2 + hw) return Math.cos(Math.PI * (u - c2) / wd);
    return edge * Math.exp(-(u - (c2 + hw)) / kapS);
  }

  function drawBond() {
    if (!els.bond) return;
    const sc = P.setupCanvas(els.bond);
    if (!sc) return;
    const { ctx, w, h } = sc;
    const padL = 22, padR = 22, padT = 26, padB = 30;
    const plotW = Math.max(20, w - padL - padR);
    const plotH = Math.max(20, h - padT - padB);
    const X = u => padL + u * plotW;
    const Y = v => padT + (1 - v) * plotH;

    const top = 0.86, bot = 0.10;
    const w1 = [0.16, 0.38], w2 = [0.62, 0.84];

    // Töpfe leicht hinterlegen
    ctx.save();
    ctx.fillStyle = 'rgba(52,211,153,0.07)';
    ctx.fillRect(X(w1[0]), Y(top), X(w1[1]) - X(w1[0]), Y(bot) - Y(top));
    ctx.fillRect(X(w2[0]), Y(top), X(w2[1]) - X(w2[0]), Y(bot) - Y(top));
    ctx.restore();

    // Potenzialprofil
    ctx.save();
    ctx.shadowColor = 'rgba(52,211,153,0.45)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(X(0), Y(top));
    ctx.lineTo(X(w1[0]), Y(top));
    ctx.lineTo(X(w1[0]), Y(bot));
    ctx.lineTo(X(w1[1]), Y(bot));
    ctx.lineTo(X(w1[1]), Y(top));
    ctx.lineTo(X(w2[0]), Y(top));
    ctx.lineTo(X(w2[0]), Y(bot));
    ctx.lineTo(X(w2[1]), Y(bot));
    ctx.lineTo(X(w2[1]), Y(top));
    ctx.lineTo(X(1), Y(top));
    ctx.stroke();
    ctx.restore();

    // gemeinsame Wellenfunktion (symmetrisch, im Wall nicht null)
    const base = 0.46, amp = 0.27, uMin = 0.03, uMax = 0.97, N = 260;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const u = uMin + (uMax - uMin) * i / (N - 1);
      const py = Y(base) - bondPsi(u) * amp * plotH;
      const px = X(u);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(167,139,250,0.6)';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();

    // Beschriftung
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.font = MONO;
    ctx.fillStyle = '#9aa8c0';
    ctx.textAlign = 'left';
    ctx.fillText('zwei benachbarte Töpfe – gemeinsame Wellenfunktion', 10, 12);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#a78bfa';
    ctx.fillText('Ψ gemeinschaftlich', X(0.5), Y(base + 0.58));

    ctx.fillStyle = '#9aa8c0';
    ctx.font = MONO_S;
    ctx.fillText('Atom A', X(0.27), h - 13);
    ctx.fillText('Atom B', X(0.73), h - 13);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('Barriere', X(0.5), h - 13);
    ctx.restore();
  }

  /* ── Anzeige aktualisieren ──────────────────────────────── */
  function setOut(id, txt) {
    const el = els.root.querySelector('#' + id);
    if (el) el.textContent = txt;
  }

  function setFigAttr(id, attrs) {
    const el = els.root.querySelector('#' + id);
    if (!el) return;
    for (const k in attrs) el.setAttribute(k, attrs[k]);
  }

  function sciC(v, d) {
    return P.fmtSci(v, d).replace('.', ',');
  }

  function drawTunnelFig() {
    if (!els.figWave) return;
    const yE = 188 - (E / V0) * 140;
    const { ka } = tmp;
    const phase = x => 2 * Math.PI * (x - 30) / 40;
    let d = '';
    for (let x = 30; x <= 180; x += 2) {
      const y = yE - 14 * Math.sin(phase(x));
      d += (x === 30 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    for (let x = 180; x <= 256; x += 2) {
      const t = (x - 180) / 76;
      const amp = 14 * Math.exp(-ka * t);
      const y = yE - amp * Math.sin(phase(x));
      d += 'L' + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    for (let x = 256; x <= 408; x += 2) {
      const y = yE - 2.4 * Math.sin(phase(x));
      d += 'L' + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    els.figWave.innerHTML = '<path d="' + d + '"/>';
    setFigAttr('tu-fig-eline', { y1: yE, y2: yE });
    setFigAttr('tu-fig-E', { y: yE - 8 });
  }

  function updateDisplay() {
    const { T, R, kap, ka } = tmp;
    els.T.textContent = fmtPct(T);
    els.Ts.textContent = '= ' + P.fmtSci(T, 2).replace('.', ',');
    els.R.textContent = fmtPct(R);

    const lg = Math.log10(Math.max(T, 1e-13));
    const pct = Math.max(0, Math.min(100, (lg + 12) / 12 * 100));
    els.marker.style.left = pct.toFixed(2) + '%';

    els.aVal.textContent = num(a, 2) + ' nm';
    els.vVal.textContent = num(V0, 1) + ' eV';
    els.eVal.textContent = num(E, 2) + ' eV';

    /* ── Anteilsbalken T / R ── */
    if (els.splitT) els.splitT.style.width = (T * 100).toFixed(3) + '%';
    if (els.splitR) els.splitR.style.width = (R * 100).toFixed(2) + '%';

    /* ── Rechenweg: aktuelle Zahlen ── */
    const dv = V0 - E;
    const sh = Math.sinh(ka);
    const shTxt = sh >= 1000 ? sciC(sh, 3) : num(sh, 2);
    const pref = 16 * E * dv / (V0 * V0);
    const approx = pref * Math.exp(-2 * ka);

    setOut('tu-k-a', num(a, 2) + ' nm');
    setOut('tu-k-V0', num(V0, 1) + ' eV');
    setOut('tu-k-E', num(E, 2) + ' eV');
    setOut('tu-k-dvplug', num(V0, 1) + ' eV − ' + num(E, 2) + ' eV');
    setOut('tu-k-dv', num(dv, 2) + ' eV');
    setOut('tu-k-kapplug', num(dv, 2) + ' / 0,0381');
    setOut('tu-k-kap', num(kap, 2) + ' nm⁻¹');
    setOut('tu-k-kaplug', num(kap, 2) + ' nm⁻¹ · ' + num(a, 2) + ' nm');
    setOut('tu-k-ka', num(ka, 2));
    setOut('tu-k-sinharg', num(ka, 2));
    setOut('tu-k-sinh', shTxt);
    setOut('tu-k-Tplug', '(' + num(V0, 1) + ')² · (' + shTxt + ')² / (4 · ' + num(E, 2) + ' · ' + num(dv, 2) + ')');
    setOut('tu-k-Tpct', fmtPct(T));
    setOut('tu-k-R', fmtPct(R));
    setOut('tu-k-approx', num(pref, 2) + ' · e^(−' + num(2 * ka, 2) + ') ≈ ' + fmtPct(approx));
    setFigAttr('tu-fig-V0', {});
    setOut('tu-fig-V0', 'V₀ = ' + num(V0, 1) + ' eV');
    setOut('tu-fig-E', 'E = ' + num(E, 2) + ' eV');
    setOut('tu-fig-a', 'a = ' + num(a, 2) + ' nm');

    drawTunnelFig();
  }

  function clampE() {
    const maxE = Math.min(9.5, V0 - 0.05);
    const lim = maxE - 1e-9;
    if (E > lim) {
      E = Math.max(0.1, Math.floor(lim / 0.05) * 0.05);
      E = Math.round(E * 100) / 100;
      els.E.value = String(E);
      if (updE) updE();
    }
  }

  function refresh() {
    compute();
    updateDisplay();
    if (reduced) draw(0);
  }

  /* ── Animation ──────────────────────────────────────────── */
  function isVisible() {
    const r = els.root;
    return r.classList.contains('active') && r.offsetParent !== null;
  }

  function loop(now) {
    raf = null;
    if (!els || !isVisible()) return;
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (reduced) { draw(0); return; }
    if (raf === null) raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
  }

  /* ── Lebenszyklus ───────────────────────────────────────── */
  function init(root) {
    els = {
      root,
      canvas: root.querySelector('#tuCanvas'),
      bond: root.querySelector('#tuBond'),
      A: root.querySelector('#tuA'),
      V: root.querySelector('#tuV'),
      E: root.querySelector('#tuE'),
      aVal: root.querySelector('#tuAVal'),
      vVal: root.querySelector('#tuVVal'),
      eVal: root.querySelector('#tuEVal'),
      T: root.querySelector('#tuT'),
      Ts: root.querySelector('#tuTs'),
      R: root.querySelector('#tuR'),
      marker: root.querySelector('#tuMarker'),
      splitT: root.querySelector('#tuSplitT'),
      splitR: root.querySelector('#tuSplitR'),
      figWave: root.querySelector('#tu-fig-wave')
    };

    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      reduced = mq.matches;
      const onChange = ev => {
        reduced = ev.matches;
        if (reduced) { stop(); draw(0); }
        else if (isVisible()) start();
      };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
    }

    updA = P.bindRange(els.A, v => { a = v; refresh(); });
    updV = P.bindRange(els.V, v => { V0 = v; clampE(); refresh(); });
    updE = P.bindRange(els.E, v => { E = v; clampE(); refresh(); });

    window.addEventListener('tabchange', ev => {
      if (ev.detail && ev.detail.id !== 'tunnel') stop();
    });

    window.addEventListener('resize', () => drawBond());

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        drawBond();
        if (reduced) draw(0);
      });
      const wrap = els.canvas.parentElement;
      if (wrap) ro.observe(wrap);
      const bwrap = els.bond.parentElement;
      if (bwrap) ro.observe(bwrap);
    }

    compute();
    updateDisplay();
    drawBond();
  }

  function show() {
    if (!els) return;
    compute();
    updateDisplay();
    drawBond();
    stop();
    /* Sofort einmal zeichnen (setzt auch die Canvas-Größe), danach animieren */
    draw(performance.now() / 1000);
    if (!reduced) raf = requestAnimationFrame(loop);
  }

  window.BoxSections['tunnel'] = { init, show };
})();
