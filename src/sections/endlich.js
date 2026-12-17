/* ══════════ Modul 02: Endlicher Potenzialtopf ══════════ */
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
  const fmtE = v => num(v, v < 1 ? 4 : 3);

  /* ── Wurzel per Bisektion (f wechselt am Intervallrand das Vorzeichen) ── */
  function bisect(f, a, b) {
    let fa = f(a), fb = f(b);
    if (!isFinite(fa) || !isFinite(fb) || fa * fb > 0) return null;
    if (fa === 0) return a;
    if (fb === 0) return b;
    for (let i = 0; i < 110; i++) {
      const m = 0.5 * (a + b);
      const fm = f(m);
      if (fm === 0) return m;
      if (fa * fm < 0) { b = m; fb = fm; } else { a = m; fa = fm; }
    }
    return 0.5 * (a + b);
  }

  /* ── Gebundene Zustände des endlichen quadratischen Topfs ── */
  function boundStates(L, V0) {
    const E1inf = P.E1_eV(L);
    const z0 = (Math.PI / 2) * Math.sqrt(V0 / E1inf);
    const eps = 1e-9;
    const states = [];

    // Gerade Parität: f = z·sin z − √(z0²−z²)·cos z  auf (jπ, min((j+½)π, z0))
    const fe = z => {
      const s = z0 * z0 - z * z;
      return z * Math.sin(z) - Math.sqrt(s > 0 ? s : 0) * Math.cos(z);
    };
    // Ungerade Parität: f = −z·cos z − √(z0²−z²)·sin z  auf ((j+½)π, min((j+1)π, z0))
    const fo = z => {
      const s = z0 * z0 - z * z;
      return -z * Math.cos(z) - Math.sqrt(s > 0 ? s : 0) * Math.sin(z);
    };

    for (let j = 0; j < 80; j++) {
      const a = j * Math.PI + eps;
      const b = Math.min((j + 0.5) * Math.PI, z0);
      if (b - a < 1e-9) break;
      const r = bisect(fe, a, b);
      if (r !== null) states.push({ z: r, parity: 1 });
    }
    for (let j = 0; j < 80; j++) {
      const a = (j + 0.5) * Math.PI + eps;
      const b = Math.min((j + 1) * Math.PI, z0);
      if (b - a < 1e-9) break;
      const r = bisect(fo, a, b);
      if (r !== null) states.push({ z: r, parity: -1 });
    }

    states.sort((p, q) => p.z - q.z);
    states.forEach((st, i) => {
      st.n = i + 1;
      st.E = V0 * Math.pow(st.z / z0, 2);
    });
    // Sicherheitsfilter: echte Bindungszustände 0 < E < V0
    const bound = states.filter(st => st.E > 1e-9 && st.E < V0 - 1e-9);
    bound.forEach((st, i) => { st.n = i + 1; });
    return { E1inf, z0, states: bound };
  }

  /* ── Wellenfunktion (unten 0, außen V0, Breite L) ──
     innen: cos(k(x−L/2)) bzw. sin(k(x−L/2)) mit k = 2z/L
     außen: exponentieller Abfall, stetig am Rand angesetzt (kein Sprung) */
  function makeShape(L, V0, st, xmin, xmax, N) {
    const half = L / 2;
    const k = 2 * st.z / L;
    const kap = Math.sqrt(Math.max(0, V0 - st.E) / K2);
    const arr = new Float64Array(N);
    let maxAbs = 0;
    for (let i = 0; i < N; i++) {
      const x = xmin + (xmax - xmin) * i / (N - 1);
      const d = x - half;
      const ad = Math.abs(d);
      let v;
      if (ad <= half) {
        v = st.parity > 0 ? Math.cos(k * d) : Math.sin(k * d);
      } else {
        const edge = st.parity > 0 ? Math.cos(st.z) : Math.sin(st.z) * (d < 0 ? -1 : 1);
        v = edge * Math.exp(-kap * (ad - half));
      }
      arr[i] = v;
      if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
    }
    return { arr, maxAbs: maxAbs || 1, kappa: kap };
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
  let L = 1, V0 = 10, mode = 'psi', basis = 'bottom', selected = 0;
  let data = null;
  let geo = null;
  let updL = null, updV = null;
  const N_SAMPLES = 420;

  /* ── Zeichnen ────────────────────────────────────────────── */
  function draw() {
    const s = P.setupCanvas(els.canvas);
    if (!s) return;
    const { ctx, w, h } = s;

    const padL = 62, padR = 22, padT = 26, padB = 56;
    const plotW = Math.max(20, w - padL - padR);
    const plotH = Math.max(20, h - padT - padB);
    const plotBottom = padT + plotH;
    const shift = basis === 'book' ? -V0 : 0;
    const emin = basis === 'book' ? -V0 * 1.12 : 0;
    const emax = basis === 'book' ? V0 * 0.12 : V0 * 1.12;
    const ymax = emax - emin;
    const xmin = -0.26 * L, xmax = 1.26 * L;
    const X = x => padL + (x - xmin) / (xmax - xmin) * plotW;
    const Y = e => plotBottom - ((e - emin) / ymax) * plotH;
    geo = { padL, padT, plotW, plotH, plotBottom, emin, emax, ymax, X, Y };

    const states = data.states;
    const x0 = X(0), xL = X(L), y0 = Y(shift), yV = Y(V0 + shift);

    /* 1 ─ Gitter */
    const step = niceStep(ymax, 5);
    ctx.save();
    ctx.font = MONO;
    ctx.textBaseline = 'middle';
    for (let e = Math.ceil(emin / step) * step; e <= emax + 1e-9; e += step) {
      const y = Y(e);
      if (Math.abs(e) > 1e-9) {
        ctx.strokeStyle = 'rgba(148,163,184,0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#9aa8c0';
      ctx.textAlign = 'right';
      const txt = step < 1 ? num(e, 1) : num(e, 0);
      ctx.fillText(txt, padL - 8, y + 0.5);
    }
    ctx.restore();

    /* 2 ─ klassisch verbotene Bereiche (außerhalb des Topfs, unterhalb V0) */
    ctx.save();
    ctx.beginPath();
    const shadeTop = Math.min(yV, y0), shadeHeight = Math.abs(y0 - yV);
    ctx.rect(X(xmin), shadeTop, x0 - X(xmin), shadeHeight);
    ctx.rect(xL, shadeTop, X(xmax) - xL, shadeHeight);
    ctx.fillStyle = 'rgba(251,191,36,0.05)';
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = 'rgba(148,163,184,0.085)';
    ctx.lineWidth = 1;
    for (let px = -plotH; px < plotW + plotH; px += 10) {
      ctx.beginPath();
      ctx.moveTo(padL + px, y0);
      ctx.lineTo(padL + px + plotH, y0 - plotH);
      ctx.stroke();
    }
    ctx.restore();

    /* 3 ─ Niveaus + Wellenfunktionen */
    let minGap = V0;
    for (let i = 1; i < states.length; i++) {
      minGap = Math.min(minGap, states[i].E - states[i - 1].E);
    }
    const pxPerEv = plotH / ymax;
    const ampPx = Math.max(9, Math.min(40, 0.75 * minGap * pxPerEv));

    const shapes = states.map(st => makeShape(L, V0, st, xmin, xmax, N_SAMPLES));

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    states.forEach((st, i) => {
      const yE = Y(st.E + shift);
      const sel = i === selected;

      // Niveau-Linie
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = sel ? 'rgba(251,191,36,0.95)' : 'rgba(251,191,36,0.42)';
      ctx.lineWidth = sel ? 1.7 : 1;
      ctx.beginPath();
      ctx.moveTo(x0, yE);
      ctx.lineTo(xL, yE);
      ctx.stroke();
      ctx.restore();

      // Wellenfunktion
      const { arr, maxAbs } = shapes[i];
      const base = yE;
      ctx.beginPath();
      for (let k = 0; k < N_SAMPLES; k++) {
        const px = padL + plotW * k / (N_SAMPLES - 1);
        let v = arr[k] / maxAbs;
        if (mode === 'psi2') v = v * v;
        const py = base - v * ampPx;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      if (mode === 'psi2') {
        ctx.lineTo(padL + plotW, base);
        ctx.lineTo(padL, base);
        ctx.closePath();
        ctx.fillStyle = sel ? 'rgba(52,211,153,0.30)' : 'rgba(52,211,153,0.15)';
        ctx.fill();
        ctx.strokeStyle = sel ? '#6ee7b7' : 'rgba(52,211,153,0.78)';
        ctx.lineWidth = sel ? 2.2 : 1.2;
        ctx.stroke();
      } else {
        ctx.strokeStyle = sel ? '#bae6fd' : 'rgba(56,189,248,0.66)';
        ctx.lineWidth = sel ? 2.5 : 1.3;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    });
    ctx.restore();

    /* 4 ─ Potenzialprofil (grün) */
    ctx.save();
    ctx.shadowColor = 'rgba(52,211,153,0.55)';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(X(xmin), yV);
    ctx.lineTo(x0, yV);
    ctx.lineTo(x0, y0);
    ctx.lineTo(xL, y0);
    ctx.lineTo(xL, yV);
    ctx.lineTo(X(xmax), yV);
    ctx.stroke();
    ctx.restore();

    /* 5 ─ Beschriftungen */
    ctx.save();
    ctx.textBaseline = 'middle';

    // Niveaus beschriften (rechts neben dem Topf), Kollisionen vermeiden
    let lastY = Infinity;
    states.forEach((st, i) => {
      const sel = i === selected;
      const txt = 'n=' + st.n + ' · ' + fmtE(st.E + shift) + ' eV';
      let y = Y(st.E + shift);
      if (lastY - y < 12.5 && !sel) return;
      if (lastY - y < 12.5) y = lastY - 12.5;
      lastY = y;
      ctx.font = MONO_S;
      ctx.textAlign = 'left';
      const tw = ctx.measureText(txt).width;
      const lx = Math.min(xL + 6, w - tw - 8);
      ctx.fillStyle = 'rgba(7,12,24,0.74)';
      P.roundedRect(ctx, lx - 2, y - 7, tw + 6, 14, 4);
      ctx.fill();
      ctx.fillStyle = sel ? '#fde68a' : '#fbbf24';
      ctx.fillText(txt, lx + 1, y + 0.5);
    });

    // V0-Beschriftung
    ctx.font = MONO;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#34d399';
    ctx.fillText(basis === 'book' ? 'außen: 0 eV' : 'V₀ = ' + num(V0, 1) + ' eV', padL + 6, yV - 12);

    // Achsentitel
    ctx.font = MONO;
    ctx.fillStyle = '#9aa8c0';
    ctx.textAlign = 'left';
    ctx.fillText('E in eV', 8, 12);

    // x-Achse
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y0);
    ctx.lineTo(padL + plotW, y0);
    ctx.stroke();

    ctx.fillStyle = '#9aa8c0';
    ctx.font = MONO;
    ctx.textAlign = 'center';
    ctx.fillText('0', x0, plotBottom + 17);
    ctx.fillText(num(L, 2), xL, plotBottom + 17);

    // Maßlinie für L
    const yD = plotBottom + 37;
    ctx.strokeStyle = 'rgba(148,163,184,0.55)';
    ctx.beginPath();
    ctx.moveTo(x0, yD - 5); ctx.lineTo(x0, yD + 5);
    ctx.moveTo(xL, yD - 5); ctx.lineTo(xL, yD + 5);
    ctx.moveTo(x0, yD); ctx.lineTo(xL, yD);
    ctx.stroke();
    ctx.fillStyle = '#9aa8c0';
    ctx.font = MONO_S;
    ctx.textAlign = 'center';
    ctx.fillText('L = ' + num(L, 2) + ' nm', (x0 + xL) / 2, yD - 8);
    ctx.textAlign = 'right';
    ctx.fillText('x in nm', padL + plotW, yD);

    ctx.restore();
  }

  /* ── Kennwerte, Tabelle ──────────────────────────────────── */
  function renderTable() {
    const rows = data.states.map((st, i) => (
      '<tr class="selectable' + (i === selected ? ' selected' : '') + '" data-i="' + i + '">' +
      '<td>' + st.n + '</td>' +
      '<td class="num">' + fmtE(st.E + (basis === 'book' ? -V0 : 0)) + '</td>' +
      '<td class="num">' + num(st.E / V0, 3) + '</td>' +
      '</tr>'
    )).join('');
    els.tbody.innerHTML = rows;
  }

  function renderMetrics() {
    const st = data.states;
    els.count.textContent = String(st.length);
    const shift = basis === 'book' ? -V0 : 0;
    els.E1.textContent = st.length ? fmtE(st[0].E + shift) : '–';
    els.E2.textContent = st.length > 1 ? fmtE(st[1].E + shift) : '–';
    els.V0m.textContent = num(V0, 1);
    els.basisNote.textContent = basis === 'book'
      ? 'E_Buch = E_Seite − V₀ · Außen = 0 eV'
      : '0 < Eₙ < V₀ · Topfboden = 0 eV';
    els.energyHeading.innerHTML = basis === 'book'
      ? 'E<sub>n</sub><sup>Buch</sup> in eV'
      : 'E<sub>n</sub> in eV';
    els.LVal.textContent = num(L, 2) + ' nm';
    els.VVal.textContent = num(V0, 1) + ' eV';
  }

  /* ── Rechenweg: Zahlen einsetzen und Schaubild zeichnen ──── */
  function setOut(id, txt) {
    const el = els.root.querySelector('#' + id);
    if (el) el.textContent = txt;
  }

  function drawCalcFig(z0, z1) {
    const box = els.calcFig;
    if (!box) return;
    const ZMAX = Math.PI / 2;
    const YMAX = z0 * 1.06;
    const X0 = 46, X1 = 418, Y0 = 224, Y1 = 22;
    const xOf = z => X0 + (z / ZMAX) * (X1 - X0);
    const yOf = v => Y0 - (v / YMAX) * (Y0 - Y1);

    const fPts = [];
    for (let i = 1; i <= 140; i++) {
      const z = (ZMAX * 0.995) * i / 140;
      const v = z * Math.tan(z);
      if (v > YMAX * 1.08) break;
      fPts.push(xOf(z).toFixed(1) + ',' + yOf(Math.min(v, YMAX * 1.08)).toFixed(1));
    }
    const gPts = [];
    for (let i = 0; i <= 140; i++) {
      const z = ZMAX * i / 140;
      const v = Math.sqrt(Math.max(0, z0 * z0 - z * z));
      gPts.push(xOf(z).toFixed(1) + ',' + yOf(v).toFixed(1));
    }

    let marker = '';
    if (isFinite(z1) && z1 > 0) {
      const ix = xOf(z1);
      const iy = yOf(z1 * Math.tan(z1));
      const lblX = ix > 392 ? 430 : ix;
      const anchor = ix > 392 ? 'end' : 'middle';
      marker =
        '<line x1="' + ix.toFixed(1) + '" y1="' + iy.toFixed(1) + '" x2="' + ix.toFixed(1) +
          '" y2="224" stroke="rgba(56,189,248,.55)" stroke-dasharray="4 4"/>' +
        '<line x1="46" y1="' + iy.toFixed(1) + '" x2="' + ix.toFixed(1) +
          '" y2="' + iy.toFixed(1) + '" stroke="rgba(56,189,248,.55)" stroke-dasharray="4 4"/>' +
        '<circle cx="' + ix.toFixed(1) + '" cy="' + iy.toFixed(1) + '" r="5" fill="#38bdf8" stroke="#061018" stroke-width="2"/>' +
        '<text x="' + lblX.toFixed(1) + '" y="240" text-anchor="' + anchor +
          '" style="fill:#7dd3fc;font-weight:700">z₁ = ' + num(z1, 2) + '</text>';
    }

    box.innerHTML =
      '<svg viewBox="0 0 440 290" role="img" aria-label="Schaubild: Schnittpunkt von z mal tan z und der Wurzel aus z0 Quadrat minus z Quadrat">' +
        '<line x1="46" y1="224" x2="426" y2="224" stroke="rgba(148,163,184,.45)" stroke-width="1.2"/>' +
        '<line x1="46" y1="224" x2="46" y2="18" stroke="rgba(148,163,184,.45)" stroke-width="1.2"/>' +
        '<text x="428" y="242" text-anchor="end">z</text>' +
        '<text x="40" y="24" text-anchor="end">Wert</text>' +
        '<polyline points="' + gPts.join(' ') + '" fill="none" stroke="#34d399" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<polyline points="' + fPts.join(' ') + '" fill="none" stroke="#fbbf24" stroke-width="2.4" stroke-linejoin="round"/>' +
        marker +
        '<g>' +
          '<line x1="54" y1="270" x2="70" y2="270" stroke="#fbbf24" stroke-width="2.4"/>' +
          '<text x="76" y="273">z · tan z</text>' +
          '<line x1="160" y1="270" x2="176" y2="270" stroke="#34d399" stroke-width="2.4"/>' +
          '<text x="182" y="273">√(z₀² − z²)</text>' +
          '<circle cx="286" cy="270" r="4" fill="#38bdf8"/>' +
          '<text x="296" y="273" style="fill:#7dd3fc">Lösung z₁</text>' +
        '</g>' +
      '</svg>';
  }

  function renderCalc() {
    if (!els || !els.calcFig || !data) return;
    const st = data.states;
    const E1inf = data.E1inf;
    const z0 = data.z0;
    const ratio = Math.sqrt(V0 / E1inf);
    const nMax = st.length;
    const z1 = st.length ? st[0].z : NaN;
    const E1 = st.length ? st[0].E : NaN;
    const kap1 = isFinite(E1) ? Math.sqrt(Math.max(0, V0 - E1) / K2) : NaN;
    const depth = isFinite(kap1) && kap1 > 0 ? 1 / kap1 : NaN;

    setOut('en-k-L', num(L, 2) + ' nm');
    setOut('en-k-V0', num(V0, 1) + ' eV');
    setOut('en-k-E1infplug', '0,376 eV·nm² / (' + num(L, 2) + ' nm)²');
    setOut('en-k-E1inf', fmtE(E1inf) + ' eV');
    setOut('en-k-ratiovals', num(V0, 1) + ' / ' + fmtE(E1inf));
    setOut('en-k-ratio', num(ratio, 2));
    setOut('en-k-nmax', String(nMax));
    setOut('en-k-sqrtv', num(ratio, 2));
    setOut('en-k-z0', num(z0, 2));
    setOut('en-k-z1plug', isFinite(z1) ? num(z1, 3) : '–');
    setOut('en-k-E1plug', isFinite(z1)
      ? num(V0, 1) + ' eV · (' + num(z1, 3) + ' / ' + num(z0, 2) + ')²'
      : '–');
    setOut('en-k-E1', isFinite(E1) ? fmtE(E1) + ' eV' : '–');
    setOut('en-k-kapplug', isFinite(E1) ? num(V0 - E1, 2) + ' / 0,0381' : '–');
    setOut('en-k-kap', isFinite(kap1) ? num(kap1, 2) + ' nm⁻¹' : '–');
    setOut('en-k-depth', isFinite(depth) ? num(depth, depth < 0.01 ? 4 : 3) + ' nm' : '–');

    if (els.calcFoot) {
      els.calcFoot.innerHTML = isFinite(E1)
        ? 'Ergebnis: Im endlichen Topf liegt E₁ mit <strong>' + fmtE(E1) + ' eV</strong> tiefer als bei ' +
          'unendlich hohen Wänden (' + fmtE(E1inf) + ' eV). Die Welle nutzt die Wand als „Auslaufzone“ von ' +
          'etwa ' + num(depth, 2) + ' nm Breite.'
        : '';
    }

    drawCalcFig(z0, z1);
  }

  function renderAll() {
    renderMetrics();
    renderCalc();
    renderTable();
    draw();
  }

  function compute() {
    data = boundStates(L, V0);
    if (data.states.length === 0) selected = -1;
    else if (selected >= data.states.length) selected = data.states.length - 1;
  }

  /* ── Lebenszyklus ────────────────────────────────────────── */
  function init(root) {
    els = {
      root,
      canvas: root.querySelector('#enCanvas'),
      L: root.querySelector('#enL'),
      V: root.querySelector('#enV'),
      LVal: root.querySelector('#enLVal'),
      VVal: root.querySelector('#enVVal'),
      mode: root.querySelector('#enMode'),
      basis: root.querySelector('#enBasis'),
      high: root.querySelector('#enHigh'),
      count: root.querySelector('#enCount'),
      E1: root.querySelector('#enE1'),
      E2: root.querySelector('#enE2'),
      V0m: root.querySelector('#enV0'),
      basisNote: root.querySelector('#en-basis-note'),
      energyHeading: root.querySelector('#en-energy-heading'),
      tbody: root.querySelector('#enTbody'),
      calcFig: root.querySelector('#en-calc-fig'),
      calcFoot: root.querySelector('#en-k-foot')
    };

    updL = P.bindRange(els.L, v => { L = v; onParam(); });
    updV = P.bindRange(els.V, v => { V0 = v; onParam(); });

    els.mode.addEventListener('click', ev => {
      const btn = ev.target.closest('.seg-btn');
      if (!btn) return;
      mode = btn.dataset.mode === 'psi2' ? 'psi2' : 'psi';
      els.mode.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      draw();
    });

    els.basis.addEventListener('click', ev => {
      const btn = ev.target.closest('.seg-btn');
      if (!btn) return;
      basis = btn.dataset.basis === 'book' ? 'book' : 'bottom';
      els.basis.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderAll();
    });

    els.high.addEventListener('click', () => {
      V0 = 20;
      els.V.value = '20';
      if (updV) updV();
      onParam();
    });

    els.tbody.addEventListener('click', ev => {
      const tr = ev.target.closest('tr[data-i]');
      if (!tr) return;
      const i = parseInt(tr.dataset.i, 10);
      selected = (selected === i) ? -1 : i;
      renderTable();
      draw();
    });

    els.canvas.addEventListener('click', ev => {
      if (!geo || !data || !data.states.length) return;
      const r = els.canvas.getBoundingClientRect();
      const y = ev.clientY - r.top;
      const shownE = geo.emin + (geo.plotBottom - y) / geo.plotH * geo.ymax;
      const e = shownE - (basis === 'book' ? -V0 : 0);
      if (e < -0.1 * V0 || e > 1.1 * V0) return;
      let best = -1, bd = Infinity;
      data.states.forEach((st, i) => {
        const d = Math.abs(st.E - e);
        if (d < bd) { bd = d; best = i; }
      });
      if (best < 0) return;
      selected = (selected === best) ? -1 : best;
      renderTable();
      draw();
    });

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => draw());
      const wrap = els.canvas.parentElement;
      if (wrap) ro.observe(wrap);
    }
    window.addEventListener('resize', draw);

    compute();
    renderAll();
  }

  function onParam() {
    compute();
    renderAll();
  }

  function show() {
    if (!els) return;
    compute();
    renderAll();
  }

  window.BoxSections['endlich'] = { init, show };
})();
