/* Gemeinsame Physik-Konstanten, Farb-Helfer und Canvas-Utilities */
window.Ph = (() => {
  const h = 6.62607015e-34;        // J·s
  const me = 9.1093837015e-31;     // kg
  const e = 1.602176634e-19;       // C / J pro eV
  const c = 299792458;             // m/s
  const eps0 = 8.8541878128e-12;   // F/m
  const eV = e;
  const hcEvNm = (h * c / e) * 1e9; // 1239.841984 eV·nm
  const R_H = me * Math.pow(e, 4) / (8 * Math.pow(eps0, 2) * Math.pow(h, 3) * c); // 1/m
  const Ry_eV = 13.605693122994;   // R_H * h * c in eV

  /** E1 in eV für unendlich hohen Topf der Länge L (nm) */
  function E1_eV(L_nm) {
    const L = L_nm * 1e-9;
    return (h * h / (8 * me * L * L)) / e;
  }
  function En_eV(L_nm, n) { return E1_eV(L_nm) * n * n; }

  /** Wellenlänge (nm) zu Photonenenergie (eV) */
  function wlFromE(eV) { return hcEvNm / eV; }
  function eFromWl(nm) { return hcEvNm / nm; }
  function freqFromWl(nm) { return c / (nm * 1e-9); }

  /** Spektralbereich einordnen */
  function spectralRange(nm) {
    if (nm < 0.01) return { name: 'Gammastrahlung', short: 'γ', cls: 'violet' };
    if (nm < 10) return { name: 'Röntgenstrahlung', short: 'Röntgen', cls: 'violet' };
    if (nm < 380) return { name: 'UV-Strahlung', short: 'UV', cls: 'violet' };
    if (nm <= 750) return { name: 'sichtbares Licht', short: 'sichtbar', cls: 'green' };
    if (nm <= 1e6) return { name: 'Infrarotstrahlung', short: 'IR', cls: 'red' };
    return { name: 'Mikrowellen / Radio', short: 'Mikrowellen', cls: 'gray' };
  }

  /** Näherung Wellenlänge (nm) → [r,g,b] 0..255 */
  function wlToRGB(nm) {
    if (nm < 380 || nm > 780) return null;
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
    else { r = 1; }
    let f = 1;
    if (nm < 420) f = 0.3 + 0.7 * (nm - 380) / 40;
    else if (nm > 700) f = 0.3 + 0.7 * (780 - nm) / 80;
    const gamma = 0.8;
    const conv = v => Math.round(255 * Math.pow(Math.max(0, v) * f, gamma));
    return [conv(r), conv(g), conv(b)];
  }

  function wlToHex(nm) {
    const rgb = wlToRGB(nm);
    if (!rgb) return null;
    return '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
  }

  /** Komplementärfarbe (absorbierte Welle → erscheinende Körperfarbe) */
  function complementHex(nm) {
    const rgb = wlToRGB(nm);
    if (!rgb) return null;
    // Farbton um 180° drehen, Helligkeit/Sättigung humanfreundlich
    const [r, g, b] = rgb.map(v => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let hh = 0;
    const d = mx - mn;
    if (d > 1e-6) {
      if (mx === r) hh = ((g - b) / d) % 6;
      else if (mx === g) hh = (b - r) / d + 2;
      else hh = (r - g) / d + 4;
      hh *= 60; if (hh < 0) hh += 360;
    }
    const s = mx === 0 ? 0 : d / mx;
    hh = (hh + 180) % 360;
    const sat = Math.max(0.55, Math.min(0.92, s * 0.95));
    const val = 0.92;
    const cc = val * sat;
    const x = cc * (1 - Math.abs((hh / 60) % 2 - 1));
    const m = val - cc;
    let rr = 0, gg = 0, bb = 0;
    if (hh < 60) [rr, gg, bb] = [cc, x, 0];
    else if (hh < 120) [rr, gg, bb] = [x, cc, 0];
    else if (hh < 180) [rr, gg, bb] = [0, cc, x];
    else if (hh < 240) [rr, gg, bb] = [0, x, cc];
    else if (hh < 300) [rr, gg, bb] = [x, 0, cc];
    else [rr, gg, bb] = [cc, 0, x];
    const toHex = v => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return '#' + toHex(rr) + toHex(gg) + toHex(bb);
  }

  /** Canvas mit DPR scharf machen; gibt null zurück, wenn unsichtbar */
  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return null;
    const dpr = window.devicePixelRatio || 1;
    const W = Math.round(rect.width * dpr);
    const H = Math.round(rect.height * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W; canvas.height = H;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    return { ctx, w: rect.width, h: rect.height };
  }

  function roundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function arrow(ctx, x1, y1, x2, y2, color = '#e8eefc', width = 2, head = 8) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 1) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(ang) * head * 0.6, y2 - Math.sin(ang) * head * 0.6); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
  }

  function fmtNum(v, digits = 3) {
    if (!isFinite(v)) return '–';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a < 1e-3 || a >= 1e5) {
      const exp = Math.floor(Math.log10(a));
      const mant = v / Math.pow(10, exp);
      return mant.toFixed(digits - 1) + '·10' + sup(exp);
    }
    return v.toLocaleString('de-DE', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
  }
  function fmtSci(v, digits = 3) {
    if (!isFinite(v) || v === 0) return '0';
    const exp = Math.floor(Math.log10(Math.abs(v)));
    if (exp >= -2 && exp <= 4) return fmtNum(v, digits);
    const mant = v / Math.pow(10, exp);
    return mant.toFixed(digits - 1) + '·10' + sup(exp);
  }
  const supMap = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function sup(n) { return String(n).split('').map(ch => supMap[ch] || ch).join(''); }

  /** Slider-Fortschritt als CSS-Variable für die Track-Füllung setzen */
  function bindRange(input, onInput) {
    const update = () => {
      const min = parseFloat(input.min || '0'), max = parseFloat(input.max || '100');
      const v = parseFloat(input.value);
      const pct = max === min ? 0 : ((v - min) / (max - min)) * 100;
      input.style.setProperty('--fill', pct + '%');
    };
    input.addEventListener('input', () => { update(); onInput && onInput(parseFloat(input.value)); });
    update();
    return update;
  }

  return {
    h, me, e, c, eps0, eV, hcEvNm, R_H, Ry_eV,
    E1_eV, En_eV, wlFromE, eFromWl, freqFromWl,
    spectralRange, wlToRGB, wlToHex, complementHex,
    setupCanvas, roundedRect, arrow, fmtNum, fmtSci, sup, bindRange
  };
})();
