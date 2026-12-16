#!/usr/bin/env node
/* Kleines CDP-QA-Skript: lädt index.html in Chromium, prüft Konsolenfehler,
   wechselt alle Tabs, misst Canvas-Pixel und speichert Screenshots. */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = '/home/varony/potenzialtopf';
const OUT = `${ROOT}/qa`;
const PORT = 9377;
const URL = 'file://' + ROOT + '/index.html';
mkdirSync(OUT, { recursive: true });

const chrome = spawn('chromium', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--remote-debugging-port=' + PORT,
  '--user-data-dir=/tmp/opencode/chrome-qa',
  '--window-size=1440,1200',
  'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });
let stderr = '';
chrome.stderr.on('data', d => { stderr += d.toString(); });

async function getTarget() {
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json`);
      const list = await r.json();
      const page = list.find(t => t.type === 'page');
      if (page) return page;
    } catch (e) { /* noch nicht bereit */ }
    await sleep(150);
  }
  throw new Error('Chromium DevTools nicht erreichbar\n' + stderr);
}

const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const pending = new Map();
const events = [];
ws.onmessage = ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id) {
    const p = pending.get(msg.id);
    if (p) { pending.delete(msg.id); msg.error ? p.rej(new Error(JSON.stringify(msg.error))) : p.res(msg.result); }
  } else {
    events.push(msg);
  }
};
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((res, rej) => {
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evalJS(expression, awaitPromise = true) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
  if (r.exceptionDetails) throw new Error('JS-Exception: ' + JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
}

await send('Runtime.enable');
await send('Page.enable');
await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1200, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: URL });
await sleep(2200);

const errors = [];
for (const e of events) {
  if (e.method === 'Runtime.exceptionThrown') errors.push('EXCEPTION: ' + (e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text));
  if (e.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(e.params.type)) {
    errors.push('CONSOLE ' + e.params.type + ': ' + e.params.args.map(a => a.value ?? a.description).join(' '));
  }
  if (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') errors.push('LOG: ' + e.params.entry.text);
}

const tabs = ['unendlich', 'endlich', 'tunnel', 'wasserstoff', 'farbstoffe'];
const report = {};
for (const tab of tabs) {
  events.length = 0;
  await evalJS(`document.querySelector('.tab-btn[data-tab="${tab}"]').click(); window.scrollTo(0,0);`);
  await sleep(1200);
  const info = await evalJS(`(() => {
    const panel = document.getElementById('panel-${tab}');
    const canvases = [...panel.querySelectorAll('canvas')].map(c => {
      try {
        const ctx = c.getContext('2d');
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        let nonzero = 0;
        for (let i = 3; i < data.length; i += 4 * 97) if (data[i] > 0) nonzero++;
        return { id: c.id, w: c.width, h: c.height, nonzero };
      } catch (err) { return { id: c.id, error: String(err) }; }
    });
    return { active: panel.classList.contains('active'), text: panel.innerText.length, canvases };
  })()`);
  for (const e of events) {
    if (e.method === 'Runtime.exceptionThrown') errors.push(tab + ' EXCEPTION: ' + (e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text));
    if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') errors.push(tab + ' CONSOLE error: ' + e.params.args.map(a => a.value ?? a.description).join(' '));
    if (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') errors.push(tab + ' LOG: ' + e.params.entry.text);
  }
  await shot(tab + '-desktop');
  report[tab] = info;
}

// Mobile-Stichprobe
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await evalJS(`document.querySelector('.tab-btn[data-tab="unendlich"]').click(); window.scrollTo(0,0);`);
await sleep(700);
await shot('unendlich-mobile');
const mobileOverflow = await evalJS(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);

// Zusätzliche Funktionschecks pro Modul
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1200, deviceScaleFactor: 1, mobile: false });
await evalJS(`document.querySelector('.tab-btn[data-tab="unendlich"]').click();`);
await sleep(400);
const checks = await evalJS(`(() => {
  const out = {};
  const setRange = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
  // Unendlich: L=1 nm, Übergang 2->5
  const p1 = document.getElementById('panel-unendlich');
  const r1 = p1.querySelector('input[type=range]');
  if (r1) { setRange(r1, '1'); }
  out.unendlichText = p1.innerText.replace(/\\s+/g, ' ').slice(0, 900);
  document.querySelector('.tab-btn[data-tab="endlich"]').click();
  out.endlichText = document.getElementById('panel-endlich').innerText.replace(/\\s+/g, ' ').slice(0, 700);
  document.querySelector('.tab-btn[data-tab="wasserstoff"]').click();
  out.wasserstoffText = document.getElementById('panel-wasserstoff').innerText.replace(/\\s+/g, ' ').slice(0, 700);
  document.querySelector('.tab-btn[data-tab="farbstoffe"]').click();
  out.farbstoffeText = document.getElementById('panel-farbstoffe').innerText.replace(/\\s+/g, ' ').slice(0, 900);
  return out;
})()`);

console.log(JSON.stringify({ errors, report, mobileOverflow, checks }, null, 2));
ws.close();
chrome.kill();
process.exit(errors.length ? 1 : 0);
