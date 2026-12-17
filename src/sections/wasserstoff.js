/* Modul 04: Wasserstoffatom – Coulombpotenzial, Energiestufen, Spektralserien */
(function () {
  'use strict';

  const E_ION = 13.6; // eV, Näherung des Lehrbuchs
  const ION_COLOR = '#fbbf24';
  const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  const SERIES = {
    lyman: {
      key: 'lyman', m: 1, minHigh: 2, name: 'Lyman-Serie', shortName: 'Lyman',
      color: '#a78bfa', segCls: 'violet', kind: 'uv',
      axis: [80, 132], ticks: [80, 90, 100, 110, 120, 130]
    },
    balmer: {
      key: 'balmer', m: 2, minHigh: 3, name: 'Balmer-Serie', shortName: 'Balmer',
      color: '#38bdf8', segCls: '', kind: 'visible',
      axis: [350, 760], ticks: [350, 400, 450, 500, 550, 600, 650, 700, 750]
    },
    paschen: {
      key: 'paschen', m: 3, minHigh: 4, name: 'Paschen-Serie', shortName: 'Paschen',
      color: '#f87171', segCls: 'red', kind: 'ir',
      axis: [800, 2000], ticks: [800, 1000, 1200, 1400, 1600, 1800, 2000]
    }
  };

  const BALMER_LIT = [656.28, 486.13, 434.05, 410.17, 397.01, 388.91];
  const KIND_LABEL = { uv: 'UV', visible: 'sichtbar', ir: 'IR' };

  const state = { series: 'balmer', nHigh: 3, ion: false };
  let els = null;
  const RYDBERG = 1.097e7;
  const A0 = 5.29177210903e-11;

  /* ── Zahlen- und Farbhelfer ─────────────────────────────────── */
  function fmtDec(v, d) {
    return v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
      .replace('-', '−');
  }
  function fmtEv(v, d) {
    return v.toLocaleString('de-DE', { maximumFractionDigits: d }).replace('-', '−');
  }
  function energyOf(n) {
    return n === Infinity ? 0 : -E_ION / (n * n);
  }
  function deltaE(n, m) {
    return E_ION * (1 / (m * m) - 1 / (n * n));
  }
  function lambdaOf(n, m) {
    return Ph.wlFromE(deltaE(n, m));
  }

  function withAlpha(hex, a) {
    if (!hex || hex[0] !== '#') return hex;
    let h = hex.slice(1);
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const num = parseInt(h, 16);
    const r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function lightenHex(hex, f) {
    if (!hex || hex[0] !== '#') return hex;
    let h = hex.slice(1);
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const num = parseInt(h, 16);
    const ch = [(num >> 16) & 255, (num >> 8) & 255, num & 255]
      .map(v => Math.round(v + (255 - v) * f));
    return '#' + ch.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function colorName(nm) {
    if (nm < 450) return 'Violett';
    if (nm < 495) return 'Blaugrün';
    if (nm < 570) return 'Grün';
    if (nm < 590) return 'Gelb';
    if (nm < 620) return 'Orange';
    return 'Rot';
  }
  /* Kapitel 2.1 ordnet die Lyman-Serie und die Ionisationsgrenze (91,2 nm) dem UV zu */
  function rangeOf(lam) {
    if (lam < 100) return { name: 'UV-Strahlung', short: 'UV', cls: 'violet' };
    return Ph.spectralRange(lam);
  }
  function lineColor(lam, series) {
    if (lam >= 380 && lam <= 780) {
      const hex = Ph.wlToHex(lam);
      if (hex) return hex;
    }
    return series.color;
  }

  function getModel() {
    if (state.ion) {
      return {
        ion: true, s: SERIES.lyman, m: 1, n: Infinity,
        dE: E_ION, lam: Ph.wlFromE(E_ION), color: ION_COLOR, selN: Infinity
      };
    }
    const s = SERIES[state.series];
    const n = state.nHigh;
    return {
      ion: false, s: s, m: s.m, n: n,
      dE: deltaE(n, s.m), lam: lambdaOf(n, s.m), color: s.color, selN: n
    };
  }

  function drawCoulombGraphs() {
      const potential = els.root.querySelector('#h-coulomb-potential');
      const probability = els.root.querySelector('#h-coulomb-probability');
      if (!potential || !probability) return;
      const W = 500, H = 260, left = 48, right = 18, top = 20, bottom = 40;
      const x = value => left + value / 20 * (W - left - right);
      const y = value => top + (1 - (value + 14) / 15) * (H - top - bottom);
      const levels = [1, 2, 3].map(n => ({ n, E: -13.6 / (n * n), turn: 2 * n * n }));
      let path = '';
      for (let i = 0; i <= 160; i++) {
        const r = 0.6 + i * (19.4 / 160);
        path += (i ? ' L' : 'M') + x(r).toFixed(1) + ' ' + y(-27.2 / r).toFixed(1);
      }
      let marks = '';
      levels.forEach(({ n, E, turn }) => {
        marks += '<line x1="' + x(0).toFixed(1) + '" y1="' + y(E).toFixed(1) +
          '" x2="' + x(20).toFixed(1) + '" y2="' + y(E).toFixed(1) +
          '" stroke="' + ['#38bdf8','#fbbf24','#a78bfa'][n - 1] + '" stroke-dasharray="5 4"/>' +
          '<line x1="' + x(turn).toFixed(1) + '" y1="' + y(E).toFixed(1) +
          '" x2="' + x(turn).toFixed(1) + '" y2="' + y(0).toFixed(1) +
          '" stroke="#94a3b8" stroke-dasharray="3 4"/>' +
          '<circle cx="' + x(turn).toFixed(1) + '" cy="' + y(E).toFixed(1) +
          '" r="4" fill="' + ['#38bdf8','#fbbf24','#a78bfa'][n - 1] + '"/>' +
          '<text x="' + x(turn).toFixed(1) + '" y="' + (y(0) + 17).toFixed(1) +
          '" text-anchor="middle">x=' + turn + '</text>' +
          '<text x="' + (x(20) - 3).toFixed(1) + '" y="' + (y(E) - 5).toFixed(1) +
          '" text-anchor="end">E' + n + '</text>';
      });
      let ticks = '';
      [0, 5, 10, 15, 20].forEach(t => {
        ticks += '<line x1="' + x(t) + '" y1="' + y(-14) + '" x2="' + x(t) +
          '" y2="' + (y(-14) + 4) + '" stroke="#94a3b8"/><text x="' + x(t) +
          '" y="' + (H - 12) + '" text-anchor="middle">' + t + '</text>';
      });
      potential.innerHTML = '<svg viewBox="0 0 500 260" role="img" aria-label="Coulombpotenzial, drei Energieniveaus und Umkehrpunkte">' +
        '<line x1="' + left + '" y1="' + y(-14) + '" x2="' + x(20) + '" y2="' + y(-14) + '" stroke="#64748b"/>' +
        '<line x1="' + left + '" y1="' + top + '" x2="' + left + '" y2="' + y(-14) + '" stroke="#64748b"/>' +
        '<text x="8" y="16">E / eV</text><text x="480" y="250" text-anchor="end">r/a₀</text>' +
        '<path d="' + path + '" fill="none" stroke="#34d399" stroke-width="2.5"/>' + marks + ticks + '</svg>';

      const PW = 500, PH = 220, pl = 42, pr = 14, pt = 18, pb = 36;
      const px = v => pl + v / 25 * (PW - pl - pr);
      const py = v => pt + (1 - v / 0.65) * (PH - pt - pb);
      const densities = [
        { n: 1, color: '#38bdf8', p: r => 4 * r * r * Math.exp(-2 * r) },
        { n: 2, color: '#fbbf24', p: r => r * r * (2 - r) * (2 - r) * Math.exp(-r) / 8 },
        { n: 3, color: '#a78bfa', p: r => 4 * r * r * Math.pow(27 - 18 * r + 2 * r * r, 2) * Math.exp(-2 * r / 3) / 19683 }
      ];
      let densityPaths = '';
      densities.forEach(d => {
        let dpath = '';
        for (let i = 0; i <= 250; i++) {
          const r = i / 10;
          dpath += (i ? ' L' : 'M') + px(r).toFixed(1) + ' ' + py(d.p(r)).toFixed(1);
        }
        densityPaths += '<path d="' + dpath + '" fill="none" stroke="' + d.color + '" stroke-width="2"/>';
      });
      probability.innerHTML = '<svg viewBox="0 0 500 220" role="img" aria-label="Radiale Wahrscheinlichkeitsdichten der 1s-, 2s- und 3s-Zustände mit radialen Knoten">' +
        '<line x1="' + pl + '" y1="' + py(0) + '" x2="' + px(25) + '" y2="' + py(0) + '" stroke="#64748b"/>' +
        '<line x1="' + pl + '" y1="' + pt + '" x2="' + pl + '" y2="' + py(0) + '" stroke="#64748b"/>' +
        '<text x="7" y="15">P(x)</text><text x="480" y="210" text-anchor="end">x = r/a₀</text>' +
        densityPaths +
        '<line x1="' + px(2) + '" y1="' + pt + '" x2="' + px(2) + '" y2="' + py(0) + '" stroke="#fbbf24" stroke-dasharray="3 4"/>' +
        '<line x1="' + px(1.90) + '" y1="' + pt + '" x2="' + px(1.90) + '" y2="' + py(0) + '" stroke="#a78bfa" stroke-dasharray="3 4"/>' +
        '<line x1="' + px(7.10) + '" y1="' + pt + '" x2="' + px(7.10) + '" y2="' + py(0) + '" stroke="#a78bfa" stroke-dasharray="3 4"/>' +
        '<text x="' + (pl + 64) + '" y="15" fill="#38bdf8">1s</text><text x="' + (pl + 94) + '" y="15" fill="#fbbf24">2s</text><text x="' + (pl + 124) + '" y="15" fill="#a78bfa">3s</text></svg>';
  }

  function checkWavelength() {
      const m = Number(els.root.querySelector('#h-check-series').value);
      const lambdaNm = Number(els.root.querySelector('#h-check-lambda').value);
      const result = els.root.querySelector('#h-check-result');
      if (!Number.isFinite(lambdaNm) || lambdaNm <= 0) {
        result.textContent = 'Bitte eine positive Wellenlänge in nm eingeben.';
        return;
      }
      const invN2 = 1 / (m * m) - 1 / (RYDBERG * lambdaNm * 1e-9);
      if (invN2 <= 0) {
        result.textContent = 'Diese Wellenlänge liegt außerhalb der möglichen Linien dieser Serie.';
        return;
      }
      const n = 1 / Math.sqrt(invN2);
      if (!Number.isFinite(n) || n <= m) {
        result.textContent = 'Diese Wellenlänge ergibt kein oberes Niveau n > m.';
        return;
      }
      const nearest = Math.round(n);
      const expected = 1 / (RYDBERG * (1 / (m * m) - 1 / (nearest * nearest))) * 1e9;
      const label = m === 1 ? 'Lyman' : m === 2 ? 'Balmer' : 'Paschen';
      result.textContent = label + ': n ≈ ' + fmtDec(n, 2) + ' (nächste ganze Zahl ' + nearest +
        ', Linie ' + nearest + ' → ' + m + ', λ ≈ ' + fmtDec(expected, 1) + ' nm).';
  }

  function updateRydbergExample() {
      const input = els.root.querySelector('#h-ryd-n');
      const n = Math.round(Number(input.value));
      els.root.querySelector('#h-ryd-n-value').textContent = String(n);
      const radius = A0 * n * n;
      const deltaEv = E_ION * (1 / (n * n) - 1 / ((n + 1) * (n + 1)));
      const frequency = deltaEv * 1.602176634e-19 / 6.62607015e-34;
      const radiusText = radius >= 0.01
        ? fmtDec(radius * 100, 2) + ' cm'
        : radius >= 1e-3 ? fmtDec(radius * 1e3, 2) + ' mm'
          : fmtDec(radius * 1e6, 2) + ' µm';
      els.root.querySelector('#h-ryd-radius').textContent = radiusText;
      els.root.querySelector('#h-ryd-frequency').textContent = fmtSciC(frequency, 3) + ' Hz';
  }

  /* ── Energieniveauschema ────────────────────────────────────── */
  function drawLevel(model) {
    const cv = Ph.setupCanvas(els.levelCanvas);
    if (!cv) return;
    const ctx = cv.ctx, w = cv.w, h = cv.h;
    const compact = w < 560;

    const left = compact ? 46 : 64;
    const right = compact ? 108 : 146;
    const top = compact ? 30 : 34;
    const bottom = compact ? 26 : 28;
    const xAxis = left - 12;
    const x0 = left, x1 = w - right;
    const plotTop = top, plotBottom = h - bottom;
    const E_TOP = 1.0, E_BOT = -14.5;
    const yOf = E => plotTop + (E_TOP - E) / (E_TOP - E_BOT) * (plotBottom - plotTop);

    const selColor = model.color;
    const selN = model.selN;
    const selM = model.m;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    /* Kontinuum oberhalb E = 0 */
    const y0 = yOf(0);
    ctx.fillStyle = 'rgba(167,139,250,0.08)';
    ctx.fillRect(x0, plotTop, x1 - x0, y0 - plotTop);
    ctx.font = '500 ' + (compact ? 9.5 : 11) + 'px ' + SANS;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(196,181,253,0.78)';
    ctx.fillText('frei (E > 0)', x1 - 6, (plotTop + y0) / 2 + 1);

    /* Gitter + y-Achse */
    const yTicks = [-14, -12, -10, -8, -6, -4, -2, 0];
    for (const e of yTicks) {
      const y = yOf(e);
      ctx.strokeStyle = 'rgba(148,163,184,0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();

      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.beginPath(); ctx.moveTo(xAxis, y); ctx.lineTo(xAxis + 4, y); ctx.stroke();

      ctx.font = '500 ' + (compact ? 10 : 11.5) + 'px ' + MONO;
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#8fa0ba';
      ctx.fillText(String(e).replace('-', '−'), xAxis - 5, y);
    }
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(xAxis, yOf(E_TOP)); ctx.lineTo(xAxis, plotBottom); ctx.stroke();
    ctx.font = '600 ' + (compact ? 10 : 11) + 'px ' + SANS;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#9aa8c0';
    ctx.fillText('E in eV', 8, compact ? 12 : 14);

    /* Niveaus: zuerst alle Grundlinien (n = 1…6, ggf. gewähltes n > 6, n = ∞) */
    const levels = [1, 2, 3, 4, 5, 6];
    if (!model.ion && model.n > 6) levels.push(model.n);
    levels.push(Infinity);
    levels.forEach(n => {
      const y = yOf(energyOf(n));
      ctx.save();
      if (n === Infinity) ctx.setLineDash([6, 5]);
      ctx.strokeStyle = n === Infinity ? 'rgba(148,163,184,0.62)' : 'rgba(148,163,184,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      ctx.restore();
    });
    /* danach die beteiligten Niveaus hervorgehoben */
    levels.forEach(n => {
      if (n === selN || n === selM) {
        const y = yOf(energyOf(n));
        ctx.save();
        if (n === Infinity) ctx.setLineDash([6, 5]);
        ctx.strokeStyle = selColor;
        ctx.lineWidth = 3.2;
        ctx.shadowColor = selColor;
        ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
        ctx.restore();
      }
    });

    /* Übergänge */
    if (model.ion) {
      const xs = (x0 + x1) / 2;
      const yUp = yOf(0), yLow = yOf(energyOf(1));
      const px = clamp((x1 - x0) * 0.05, 8, 22);
      ctx.fillStyle = withAlpha(ION_COLOR, 0.08);
      Ph.roundedRect(ctx, xs - px, yUp - 4, px * 2, yLow - yUp + 8, 8);
      ctx.fill();
      const gap = yLow - yUp;
      ctx.save();
      ctx.shadowColor = ION_COLOR; ctx.shadowBlur = 12;
      Ph.arrow(ctx, xs, yUp + 4, xs, yLow - 5, ION_COLOR, 4, Math.min(12, gap * 0.05));
      ctx.restore();
    } else {
      const s = model.s;
      const ns = [];
      for (let nt = s.m + 1; nt <= 10; nt++) ns.push(nt);
      const pad = compact ? 10 : Math.min(44, (x1 - x0) * 0.055);
      const xa = x0 + pad, xb = x1 - pad;
      const xAt = i => ns.length === 1 ? (xa + xb) / 2 : xa + (xb - xa) * i / (ns.length - 1);
      const yLow = yOf(energyOf(s.m));

      /* Auswahl-Band hinter dem aktiven Pfeil */
      const idxSel = ns.indexOf(model.n);
      if (idxSel >= 0) {
        const xs = xAt(idxSel);
        const spacing = ns.length > 1 ? (xb - xa) / (ns.length - 1) : 40;
        const half = clamp(spacing * 0.34, 8, 20);
        const yUp = yOf(energyOf(model.n));
        ctx.fillStyle = withAlpha(s.color, 0.085);
        Ph.roundedRect(ctx, xs - half, yUp - 3, half * 2, yLow - yUp + 6, 8);
        ctx.fill();
      }

      /* inaktive Pfeile */
      ns.forEach((nt, i) => {
        if (nt === model.n) return;
        const x = xAt(i);
        const yUp = yOf(energyOf(nt));
        const gap = yLow - yUp;
        const head = clamp(gap * 0.34, 4.5, 6.5);
        Ph.arrow(ctx, x, yUp + Math.min(3, gap * 0.14), x, yLow - Math.min(4, gap * 0.16),
          withAlpha(s.color, 0.48), 1.6, head);
      });

      /* aktiver Pfeil */
      if (idxSel >= 0) {
        const xs = xAt(idxSel);
        const yUp = yOf(energyOf(model.n));
        const gap = yLow - yUp;
        const head = clamp(gap * 0.36, 5.5, 11);
        ctx.save();
        ctx.shadowColor = s.color; ctx.shadowBlur = 12;
        Ph.arrow(ctx, xs, yUp + Math.min(3, gap * 0.14), xs, yLow - Math.min(5, gap * 0.16),
          s.color, 3.6, head);
        ctx.restore();
      }
    }

    /* Niveau-Beschriftungen rechts (mit Kollisionsvermeidung) */
    const fs = compact ? 10.5 : 12;
    const gapLabel = compact ? 13.5 : 16;
    const labels = levels.map(n => ({
      n: n, E: energyOf(n), y: yOf(energyOf(n)),
      sel: (n === selN || n === selM)
    })).sort((a, b) => b.y - a.y);

    let prev = Infinity;
    labels.forEach(lv => {
      lv.ly = Math.min(lv.y, prev - gapLabel);
      prev = lv.ly;
    });
    const minLy = labels.reduce((m, lv) => Math.min(m, lv.ly), Infinity);
    if (minLy < 15) {
      const shift = 15 - minLy;
      labels.forEach(lv => { lv.ly += shift; });
    }
    labels.forEach(lv => {
      const nTxt = lv.n === Infinity ? '∞' : String(lv.n);
      const dec = (isFinite(lv.n) && lv.n >= 7) ? 3 : 2;
      const txt = compact
        ? 'n=' + nTxt + '  ' + fmtDec(lv.E, dec) + ' eV'
        : 'n = ' + nTxt + ' · ' + fmtDec(lv.E, dec) + ' eV';
      ctx.strokeStyle = lv.sel ? withAlpha(selColor, 0.9) : 'rgba(154,168,192,0.42)';
      ctx.lineWidth = lv.sel ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(x1, lv.y); ctx.lineTo(x1 + 8, lv.ly); ctx.stroke();

      ctx.font = (lv.sel ? '700 ' : '500 ') + fs + 'px ' + SANS;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = lv.sel ? selColor : '#c3cfe2';
      ctx.fillText(txt, x1 + 12, lv.ly);
    });

    /* Kopf-Badge */
    const badgeTxt = model.ion
      ? 'Ionisation · ∞ → 1'
      : model.s.shortName + ' · ' + model.n + ' → ' + model.m;
    const bfs = compact ? 10.5 : 11.5;
    ctx.font = '700 ' + bfs + 'px ' + SANS;
    const tw = ctx.measureText(badgeTxt).width;
    const bw = tw + 30, bh = compact ? 19 : 21;
    const bx = x0 + (compact ? 8 : 10), by = compact ? 4 : 8;
    ctx.fillStyle = withAlpha(model.color, 0.14);
    ctx.strokeStyle = withAlpha(model.color, 0.45);
    ctx.lineWidth = 1;
    Ph.roundedRect(ctx, bx, by, bw, bh, 7);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx + 11, by + bh / 2, 3, 0, Math.PI * 2);
    ctx.fillStyle = model.color; ctx.fill();
    ctx.fillStyle = '#e8eefc';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(badgeTxt, bx + 19, by + bh / 2 + 0.5);
  }

  /* ── Emissionsspektrum ──────────────────────────────────────── */
  function drawSpectrum(model) {
    const cv = Ph.setupCanvas(els.specCanvas);
    if (!cv) return;
    const ctx = cv.ctx, w = cv.w, h = cv.h;
    const compact = w < 560;

    const s = model.ion ? SERIES.lyman : model.s;
    const axis = s.axis, ticks = s.ticks;
    const x0 = compact ? 42 : 58;
    const x1 = w - (compact ? 16 : 24);
    const xOf = lam => x0 + (lam - axis[0]) / (axis[1] - axis[0]) * (x1 - x0);

    const headerY = compact ? 17 : 19;
    const bandH = 36;
    const bandTop = Math.round(h * 0.47);
    const bandBot = bandTop + bandH;
    const axisY = h - 36;
    const axisTitleY = axisY - 10;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    /* Kopfzeile */
    ctx.textBaseline = 'middle';
    ctx.font = '700 ' + (compact ? 11.5 : 12.5) + 'px ' + SANS;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8eefc';
    ctx.fillText('Emissionsspektrum', x0, headerY);

    ctx.font = '600 ' + (compact ? 10.5 : 11.5) + 'px ' + SANS;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9aa8c0';
    const rightHead = model.ion
      ? 'Ionisation · UV'
      : s.name + ' · ' + KIND_LABEL[s.kind];
    ctx.fillText(rightHead, x1, headerY);

    /* Spektralband */
    ctx.save();
    ctx.beginPath();
    Ph.roundedRect(ctx, x0, bandTop, x1 - x0, bandH, 8);
    ctx.clip();
    ctx.fillStyle = '#0b1222';
    ctx.fillRect(x0, bandTop, x1 - x0, bandH);

    if (s.kind === 'visible') {
      const xv0 = xOf(380), xv1 = xOf(750);
      ctx.fillStyle = '#231048';
      ctx.fillRect(x0, bandTop, Math.max(0, xv0 - x0), bandH);
      ctx.fillStyle = '#3b1111';
      ctx.fillRect(xv1, bandTop, Math.max(0, x1 - xv1), bandH);
      const g0 = Math.max(x0, xv0), g1 = Math.min(x1, xv1);
      const g = ctx.createLinearGradient(g0, 0, g1, 0);
      for (let lam = 380; lam <= 750; lam += 4) {
        const rgb = Ph.wlToRGB(lam);
        if (rgb) g.addColorStop(clamp((lam - 380) / 370, 0, 1), 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')');
      }
      ctx.fillStyle = g;
      ctx.fillRect(g0, bandTop, g1 - g0, bandH);
    } else if (s.kind === 'uv') {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, '#2e1065');
      g.addColorStop(0.45, '#6d28d9');
      g.addColorStop(0.75, '#7c3aed');
      g.addColorStop(1, '#4c1d95');
      ctx.fillStyle = g;
      ctx.fillRect(x0, bandTop, x1 - x0, bandH);
    } else {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, '#450a0a');
      g.addColorStop(0.45, '#b91c1c');
      g.addColorStop(0.75, '#dc2626');
      g.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = g;
      ctx.fillRect(x0, bandTop, x1 - x0, bandH);
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(148,163,184,0.38)';
    ctx.lineWidth = 1;
    Ph.roundedRect(ctx, x0, bandTop, x1 - x0, bandH, 8);
    ctx.stroke();

    /* Linien und Beschriftungen bestimmen */
    const lines = [];
    const labelSpecs = [];

    if (model.ion) {
      for (let nt = 2; nt <= 10; nt++) {
        const lam = lambdaOf(nt, 1);
        lines.push({ lam: lam, color: withAlpha(SERIES.lyman.color, 0.42), width: 1.6, selected: false });
      }
      const lamIon = Ph.wlFromE(E_ION);
      lines.push({ lam: lamIon, color: ION_COLOR, width: 3.6, selected: true });
      labelSpecs.push({ lam: lamIon, text: fmtDec(lamIon, 1) + ' nm', color: ION_COLOR, selected: true });
    } else {
      const trans = [];
      for (let nt = s.m + 1; nt <= 10; nt++) {
        const lam = lambdaOf(nt, s.m);
        const sel = nt === model.n;
        const col = lineColor(lam, s);
        const t = { nt: nt, lam: lam, sel: sel, col: col };
        trans.push(t);
        lines.push({ lam: lam, color: col, width: sel ? 3.6 : 2.1, selected: sel });
      }
      if (s.key === 'balmer') {
        trans.forEach(t => {
          if (t.nt >= 3 && t.nt <= 8) {
            const isSel = t.sel;
            labelSpecs.push({
              lam: t.lam,
              text: isSel ? fmtDec(t.lam, 1) + ' nm' : Math.round(t.lam) + ' nm',
              color: t.col, selected: isSel
            });
          } else if (t.sel) {
            labelSpecs.push({
              lam: t.lam, text: fmtDec(t.lam, 1) + ' nm',
              color: t.col, selected: true
            });
          }
        });
      } else {
        const tsel = trans.find(t => t.sel);
        if (tsel) {
          labelSpecs.push({
            lam: tsel.lam, text: fmtDec(tsel.lam, 1) + ' nm',
            color: tsel.col, selected: true
          });
        }
      }
    }

    /* Linien zeichnen */
    lines.forEach(ln => {
      const x = xOf(ln.lam);
      const top = bandTop - (ln.selected ? 13 : 8);
      const bot = bandBot + (ln.selected ? 13 : 8);
      if (ln.selected) {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke();
        ctx.save();
        ctx.shadowColor = ln.color; ctx.shadowBlur = 14;
        ctx.strokeStyle = ln.color; ctx.lineWidth = ln.width;
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = ln.color; ctx.lineWidth = ln.width;
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke();
      }
    });

    /* Beschriftungen: Tiers ober- und unterhalb des Bandes */
    const tiers = [];
    for (let k = 0; k < 5; k++) tiers.push({ above: true, y: bandTop - 19 - 16 * k, used: [] });
    const belowBase = tiers.length;
    for (let k = 0; k < 2; k++) tiers.push({ above: false, y: bandBot + 19 + 16 * k, used: [] });
    const order = [0, belowBase, 1, belowBase + 1, 2, 3, 4];

    labelSpecs.sort((a, b) => xOf(a.lam) - xOf(b.lam));
    const placed = [];
    labelSpecs.forEach(spec => {
      const fs = spec.selected ? (compact ? 11.5 : 12.5) : (compact ? 10.5 : 11.5);
      ctx.font = (spec.selected ? '700 ' : '600 ') + fs + 'px ' + SANS;
      const tw = ctx.measureText(spec.text).width;
      const pw = tw + 14;
      const cx = clamp(xOf(spec.lam), x0 + pw / 2 + 2, x1 - pw / 2 - 2);
      const L = cx - pw / 2 - 4, R = cx + pw / 2 + 4;

      let tier = null;
      for (const ti of order) {
        const T = tiers[ti];
        const hit = T.used.some(iv => L < iv[1] && R > iv[0]);
        if (!hit) { tier = T; break; }
      }
      if (!tier) {
        tier = tiers[order[0]];
        for (const ti of order) {
          if (tiers[ti].used.length < tier.used.length) tier = tiers[ti];
        }
      }
      tier.used.push([L, R]);
      placed.push({ spec: spec, cx: cx, cy: tier.y, above: tier.above, pw: pw, fs: fs });
    });

    /* Verbindungslinien zu den Labels */
    placed.forEach(pl => {
      const lx = xOf(pl.spec.lam);
      const yStart = pl.above ? bandTop - 9 : bandBot + 9;
      const yEnd = pl.above ? pl.cy + 9 : pl.cy - 9;
      ctx.strokeStyle = withAlpha(pl.spec.color, pl.spec.selected ? 0.8 : 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx, yStart);
      ctx.lineTo(pl.spec.selected ? lx : pl.cx, pl.cy + (pl.above ? 9 : -9));
      ctx.lineTo(pl.cx, yEnd);
      ctx.stroke();
    });

    /* Label-Pills */
    placed.forEach(pl => {
      const spec = pl.spec;
      ctx.font = (spec.selected ? '700 ' : '600 ') + pl.fs + 'px ' + SANS;
      ctx.fillStyle = spec.selected ? withAlpha(spec.color, 0.24) : 'rgba(7,12,24,0.84)';
      ctx.strokeStyle = spec.selected ? spec.color : withAlpha(spec.color, 0.45);
      ctx.lineWidth = spec.selected ? 1.5 : 1;
      Ph.roundedRect(ctx, pl.cx - pl.pw / 2, pl.cy - 9, pl.pw, 18, 6);
      ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = spec.selected ? '#ffffff' : lightenHex(spec.color, 0.32);
      ctx.fillText(spec.text, pl.cx, pl.cy + 0.5);
    });

    /* Wellenlängenachse */
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x0, axisY); ctx.lineTo(x1, axisY); ctx.stroke();

    ticks.forEach(t => {
      const x = xOf(t);
      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, axisY); ctx.lineTo(x, axisY + 5); ctx.stroke();

      ctx.font = '500 ' + (compact ? 10 : 10.5) + 'px ' + MONO;
      ctx.fillStyle = '#9aa8c0';
      ctx.textBaseline = 'middle';
      if (x - x0 < 16) ctx.textAlign = 'left';
      else if (x1 - x < 16) ctx.textAlign = 'right';
      else ctx.textAlign = 'center';
      ctx.fillText(String(t), x, axisY + 17);
    });

    ctx.font = '600 ' + (compact ? 10.5 : 11) + 'px ' + SANS;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#9aa8c0';
    ctx.fillText('λ in nm', x1, axisTitleY);
  }

  /* ── Tabelle Balmer-Serie ───────────────────────────────────── */
  function buildBalmerTable() {
    els.balmerBody.innerHTML = '';
    els.balmerRows = [];
    for (let n = 3; n <= 8; n++) {
      const dE = deltaE(n, 2);
      const lam = Ph.wlFromE(dE);
      const lit = BALMER_LIT[n - 3];
      const diff = lam - lit;
      const tr = document.createElement('tr');
      tr.className = 'selectable';
      tr.dataset.n = String(n);
      tr.title = 'Übergang ' + n + ' → 2 auswählen';
      tr.innerHTML =
        '<td>' + n + ' → 2</td>' +
        '<td class="num">' + fmtDec(dE, 3) + '</td>' +
        '<td class="num">' + fmtDec(lam, 2) + '</td>' +
        '<td class="num">' + fmtDec(lit, 2) + '</td>' +
        '<td class="num">' + (diff >= 0 ? '+' : '−') + fmtDec(Math.abs(diff), 2) + '</td>';
      tr.addEventListener('click', () => {
        state.ion = false;
        state.series = 'balmer';
        state.nHigh = n;
        update();
      });
      els.balmerBody.appendChild(tr);
      els.balmerRows.push(tr);
    }
  }

  /* ── Rechenweg: Zahlen einsetzen und Skizze zeichnen ────────── */
  function setOut(id, txt) {
    const el = els.root.querySelector('#' + id);
    if (el) el.textContent = txt;
  }
  function setAttrs(id, attrs) {
    const el = els.root.querySelector('#' + id);
    if (!el) return;
    for (const k in attrs) el.setAttribute(k, attrs[k]);
  }
  function fmtInt(v, d) { return fmtDec(v, d); }

  function levelY(n) {
    const Y = { 1: 238, 2: 150, 3: 104, 4: 78, 5: 61, 6: 48 };
    if (n === Infinity) return 24;
    if (Y[n] != null) return Y[n];
    return 46 - (n - 6) * 2.4;
  }

  function drawCalcFig(model) {
    const g = els.root.querySelector('#h-fig-levels');
    if (!g) return;
    const nTop = model.ion ? Infinity : model.n;
    const mBot = model.m;
    const yN = levelY(nTop), yM = levelY(mBot);
    const E_LABEL = { 1: '−13,6', 2: '−3,40', 3: '−1,51' };
    let html = '';
    const levels = [1, 2, 3, 4, 5, 6, Infinity];
    if (isFinite(nTop) && nTop > 6) levels.push(nTop);
    levels.forEach(k => {
      const y = levelY(k);
      const isN = (k === nTop);
      const isM = (k === mBot) && !(isN && !model.ion && nTop === mBot);
      const stroke = isM ? '#38bdf8' : (isN ? '#fbbf24' : 'rgba(148,163,184,.45)');
      const w = (isN || isM) ? 2.8 : 1.6;
      html += '<line x1="70" y1="' + y + '" x2="150" y2="' + y + '" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round"/>';
      const lbl = k === Infinity ? '∞' : String(k);
      const fill = isM ? '#7dd3fc' : (isN ? '#fde68a' : '#9aa8c0');
      html += '<text x="158" y="' + (y + 3.5) + '" style="fill:' + fill + ';font-weight:700">' + lbl + '</text>';
      if (E_LABEL[k]) {
        html += '<text x="64" y="' + (y + 3.5) + '" text-anchor="end" style="fill:#64748b">' + E_LABEL[k] + ' eV</text>';
      }
    });
    if (model.ion) {
      html += '<text x="158" y="' + (levelY(Infinity) + 3.5) + '" style="fill:#fde68a;font-weight:700">frei</text>';
    }
    g.innerHTML = html;

    /* Pfeil vom oberen zum unteren Niveau */
    const y1 = yN + 4, y2 = yM - 12;
    setAttrs('h-fig-arrow', { x1: 194, y1: y1, x2: 194, y2: Math.max(y1 + 4, y2) });
    setAttrs('h-fig-arrowhead', {
      points: '194,' + (yM - 2) + ' 188,' + (yM - 14) + ' 200,' + (yM - 14)
    });
    setOut('h-fig-de', 'ΔE = ' + Ph.fmtNum(model.dE, 3) + ' eV');
    setAttrs('h-fig-de', { x: 206, y: (yN + yM) / 2 + 4 });

    /* Photon */
    const hex = (model.lam >= 380 && model.lam <= 780) ? Ph.wlToHex(model.lam) : null;
    const range = rangeOf(model.lam);
    const col = hex || (range.cls === 'violet' ? '#a78bfa' : (range.cls === 'red' ? '#f87171' : '#94a3b8'));
    setAttrs('h-fig-photon', { stroke: col });
    setAttrs('h-fig-photonhead', { fill: col });
    setOut('h-fig-lam', 'λ = ' + fmtDec(model.lam, 1) + ' nm');
    setOut('h-fig-range', range.name + (hex ? ' · ' + colorName(model.lam) : ''));
    setAttrs('h-fig-range', { fill: hex ? '#cbd5e1' : '#9aa8c0' });
  }

  function renderCalc(model) {
    if (!els || !els.root) return;
    const E_n = energyOf(model.n), E_m = energyOf(model.m);
    const nLabel = model.ion ? '∞' : String(model.n);
    const range = rangeOf(model.lam);
    const f = Ph.freqFromWl(model.lam);
    const hex = (model.lam >= 380 && model.lam <= 780) ? Ph.wlToHex(model.lam) : null;

    setOut('h-k-n', nLabel);
    setOut('h-k-m', String(model.m));
    setOut('h-k-trans', nLabel + ' → ' + model.m);
    setOut('h-k-nsq', model.ion ? '∞' : model.n + '²');
    setOut('h-k-En', model.ion ? '0 eV (frei)' : fmtDec(E_n, 3) + ' eV');
    setOut('h-k-msq', model.m + '²');
    setOut('h-k-Em', fmtDec(E_m, 3) + ' eV');
    setOut('h-k-dEplug', model.ion
      ? '0 eV − (' + fmtDec(E_m, 3) + ' eV)'
      : fmtDec(E_n, 3) + ' eV − (' + fmtDec(E_m, 3) + ' eV)');
    setOut('h-k-dE', fmtDec(model.dE, 3) + ' eV');
    setOut('h-k-dE-J', fmtSciC(model.dE * Ph.eV, 3) + ' J');
    setOut('h-k-wlPlug', '1239,8 eV·nm / ' + fmtDec(model.dE, 3) + ' eV');
    setOut('h-k-lam', fmtDec(model.lam, 1) + ' nm');
    setOut('h-k-fPlug', '2,998·10⁸ m/s / ' + fmtSciC(model.lam * 1e-9, 4) + ' m');
    setOut('h-k-f', fmtSciC(f, 3) + ' Hz');

    const sw = els.root.querySelector('#h-k-swatch');
    if (sw) {
      if (hex) {
        sw.style.background = hex;
        sw.style.color = '#061018';
        sw.textContent = colorName(model.lam);
      } else {
        sw.style.background = '#0b1020';
        sw.style.color = range.cls === 'violet' ? '#c4b5fd' : '#fca5a5';
        sw.textContent = range.short;
      }
    }
    const tag = els.root.querySelector('#h-k-range');
    if (tag) {
      tag.className = 'tag ' + range.cls;
      tag.textContent = range.short === 'sichtbar' ? 'sichtbar' : range.short;
    }
    const colEl = els.root.querySelector('#h-k-color');
    if (colEl) colEl.textContent = hex ? colorName(model.lam) : range.name;
    setOut('h-k-range-sub', hex
      ? fmtDec(model.lam, 1) + ' nm liegt im sichtbaren Bereich'
      : fmtDec(model.lam, 1) + ' nm · außerhalb des sichtbaren Bereichs');

    drawCalcFig(model);
  }

  function fmtSciC(v, d) { return Ph.fmtSci(v, d).replace('.', ','); }

  /* ── DOM aktualisieren ──────────────────────────────────────── */
  function update() {
    const model = getModel();
    const seriesMeta = state.ion ? SERIES.lyman : SERIES[state.series];

    /* Slider */
    const nInput = els.nHigh;
    nInput.min = String(seriesMeta.minHigh);
    nInput.max = '10';
    if (state.ion) {
      nInput.disabled = true;
      els.nHighVal.textContent = 'n = ∞';
    } else {
      if (state.nHigh < seriesMeta.minHigh) state.nHigh = seriesMeta.minHigh;
      if (state.nHigh > 10) state.nHigh = 10;
      nInput.disabled = false;
      nInput.value = String(state.nHigh);
      els.nHighVal.textContent = 'n = ' + state.nHigh;
    }
    if (els.rangeUpdate) els.rangeUpdate();

    /* Serien-Buttons */
    els.segBtns.forEach(btn => {
      const key = btn.dataset.series;
      const active = !state.ion && key === state.series;
      const cls = SERIES[key].segCls;
      btn.classList.toggle('active', active);
      if (cls) btn.classList.toggle(cls, active);
    });

    /* Preset-Buttons */
    const isHa = !state.ion && state.series === 'balmer' && state.nHigh === 3;
    els.presetHa.classList.toggle('primary', isHa);
    els.presetIon.classList.toggle('primary', state.ion);
    els.ionNote.hidden = !state.ion;

    /* Kennwerte */
    const E_n = energyOf(model.n), E_m = energyOf(model.m);
    const nLabel = model.ion ? '∞' : String(model.n);

    els.mTrans.textContent = nLabel + ' → ' + model.m;
    els.mTransSub.textContent = model.ion
      ? 'Ionisation: Grundzustand → Kontinuum (E = 0 eV)'
      : 'Emission: n = ' + model.n + ' → m = ' + model.m;
    els.mDE.textContent = Ph.fmtNum(model.dE, 4) + ' eV';
    els.mLam.textContent = fmtDec(model.lam, 1) + ' nm';
    els.mFreq.textContent = fmtSciC(Ph.freqFromWl(model.lam), 3) + ' Hz';

    const range = rangeOf(model.lam);
    els.mRange.className = 'tag ' + range.cls;
    els.mRange.textContent = range.name;
    els.mRangeSub.textContent = model.lam < 380
      ? 'λ < 380 nm · unsichtbar (UV' + (model.lam < 100 ? ', extremes UV' : '') + ')'
      : (model.lam > 750 ? 'λ > 750 nm · unsichtbar (IR)' : '380 nm ≤ λ ≤ 750 nm · sichtbar');

    const decN = (isFinite(model.n) && model.n >= 7) ? 3 : 2;
    const decM = (isFinite(model.m) && model.m >= 7) ? 3 : 2;
    els.mLevels.innerHTML = 'E<sub>' + nLabel + '</sub> = ' + fmtDec(E_n, decN) + ' eV';
    els.mLevels2.innerHTML = 'E<sub>' + model.m + '</sub> = ' + fmtDec(E_m, decM) + ' eV';

    /* Farb-Swatch */
    const hex = (model.lam >= 380 && model.lam <= 780) ? Ph.wlToHex(model.lam) : null;
    const visible = range.short === 'sichtbar' && !!hex;
    if (visible) {
      els.swatch.style.background = hex;
      els.swatch.textContent = '';
      els.swatchName.textContent = colorName(model.lam) + ' · ' + hex.toUpperCase();
      els.swatchSub.textContent = 'sichtbare Wellenlängenfarbe bei ' + fmtDec(model.lam, 1) + ' nm';
    } else {
      els.swatch.style.background = '#0b1020';
      els.swatch.textContent = range.short;
      els.swatch.style.color = range.cls === 'violet' ? '#c4b5fd' : '#fca5a5';
      els.swatchName.textContent = range.name;
      els.swatchSub.textContent = 'außerhalb des sichtbaren Bereichs – keine sichtbare Farbe';
    }

    /* Tabellen-Hervorhebung */
    if (els.balmerRows) {
      els.balmerRows.forEach(tr => {
        tr.classList.toggle('selected',
          !state.ion && state.series === 'balmer' && Number(tr.dataset.n) === state.nHigh);
      });
    }

    /* Hinweis unter dem Spektrum */
    if (model.ion) {
      els.specNote.innerHTML = 'Die <strong>Ionisationsgrenze</strong> liegt bei λ ≈ 91,2 nm im UV ' +
        '(ΔE = 13,6 eV). Die blassen Lyman-Linien zeigen die Übergänge in den Grundzustand n = 1 als Orientierung.';
    } else {
      els.specNote.innerHTML = els.specNoteDefault;
    }

    renderCalc(model);
    redraw();
  }

  function redraw() {
    if (!els) return;
    const model = getModel();
    drawLevel(model);
    drawSpectrum(model);
  }

  /* ── Initialisierung ────────────────────────────────────────── */
  function init(root) {
    els = {
      root: root,
      levelCanvas: root.querySelector('#h-level-canvas'),
      specCanvas: root.querySelector('#h-spec-canvas'),
      segBtns: Array.from(root.querySelectorAll('#h-series-seg .seg-btn')),
      nHigh: root.querySelector('#h-nhigh'),
      nHighVal: root.querySelector('#h-nhigh-val'),
      presetHa: root.querySelector('#h-preset-ha'),
      presetIon: root.querySelector('#h-preset-ion'),
      ionNote: root.querySelector('#h-ion-note'),
      mTrans: root.querySelector('#h-m-trans'),
      mTransSub: root.querySelector('#h-m-trans-sub'),
      mRange: root.querySelector('#h-m-range'),
      mRangeSub: root.querySelector('#h-m-range-sub'),
      mDE: root.querySelector('#h-m-de'),
      mLam: root.querySelector('#h-m-lam'),
      mFreq: root.querySelector('#h-m-freq'),
      mLevels: root.querySelector('#h-m-levels'),
      mLevels2: root.querySelector('#h-m-levels2'),
      swatch: root.querySelector('#h-swatch'),
      swatchName: root.querySelector('#h-swatch-name'),
      swatchSub: root.querySelector('#h-swatch-sub'),
      balmerBody: root.querySelector('#h-balmer-body'),
      balmerRows: [],
      specNote: root.querySelector('#h-spec-note'),
      specNoteDefault: ''
    };
    els.specNoteDefault = els.specNote.innerHTML;

    buildBalmerTable();
    drawCoulombGraphs();
    root.querySelector('#h-check-button').addEventListener('click', checkWavelength);
    root.querySelector('#h-check-series').addEventListener('change', checkWavelength);
    root.querySelector('#h-check-lambda').addEventListener('input', checkWavelength);
    root.querySelector('#h-ryd-n').addEventListener('input', updateRydbergExample);
    updateRydbergExample();

    els.segBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.series;
        if (!SERIES[key]) return;
        state.ion = false;
        state.series = key;
        if (state.nHigh < SERIES[key].minHigh) state.nHigh = SERIES[key].minHigh;
        update();
      });
    });

    els.rangeUpdate = Ph.bindRange(els.nHigh, v => {
      const minHigh = SERIES[state.series].minHigh;
      state.nHigh = clamp(Math.round(v), minHigh, 10);
      state.ion = false;
      update();
    });

    els.presetHa.addEventListener('click', () => {
      state.ion = false;
      state.series = 'balmer';
      state.nHigh = 3;
      update();
    });
    els.presetIon.addEventListener('click', () => {
      state.ion = true;
      update();
    });

    window.addEventListener('resize', redraw);
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(redraw);
      const lw = els.levelCanvas.closest('.canvas-wrap');
      const sw = els.specCanvas.closest('.canvas-wrap');
      if (lw) ro.observe(lw);
      if (sw) ro.observe(sw);
    }

    update();
  }

  window.BoxSections = window.BoxSections || {};
  window.BoxSections['wasserstoff'] = {
    init: init,
    show: function () { redraw(); }
  };
})();
