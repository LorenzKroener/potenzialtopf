# Projekt-Spezifikation: Interaktive HTML-Seite „Eindimensionales Potenzialtopfmodell“

Ziel: Eine **vollständig eigenständige HTML-Datei** (`index.html`), die aus Modulen zusammengebaut wird.
Keine externen Bibliotheken, Schriften oder CDNs. Vanilla HTML/CSS/JS, Canvas 2D. Sprache: Deutsch.

## Architektur

```
/home/varony/potenzialtopf/
  build.py                  # baut index.html aus src/
  src/shell.html            # Seitengerüst, Tabs, lädt Abschnitte
  src/base.css              # Design-System (bereits fertig – nicht ändern!)
  src/utils.js              # window.Ph: Konstanten, Farben, Canvas-Helfer (nicht ändern!)
  src/sections/<name>.html  # Markup-Fragment für Tab-Panel
  src/sections/<name>.js    # Logik, registriert window.BoxSections['<name>']
  src/sections/<name>.css   # optional, modulspezifisches CSS
```

Module (`name`): `unendlich`, `endlich`, `tunnel`, `wasserstoff`, `farbstoffe`.

Jedes Modul-JS registriert:

```js
window.BoxSections = window.BoxSections || {};
window.BoxSections['unendlich'] = {
  init(root) { /* einmal beim ersten Anzeigen: Listener, Canvas-Refs */ },
  show(root) { /* jedes Mal beim Anzeigen: redraw() */ }
};
```

- `root` ist das `<section class="tab-panel" id="panel-unendlich">`.
- **Nur die eigene `<name>.html` / `<name>.js` / optionale `<name>.css` schreiben.** Andere Dateien nicht anfassen.
- HTML-Fragment: `<section class="tab-panel" id="panel-<name>"> ... </section>` (ohne `<script>`-Tag, ohne CSS).
- Haupt-Container-Klassen aus `base.css` verwenden: `.panel-head`, `.grid-2`, `.grid-2.reverse`, `.grid-3`, `.stack`, `.card`, `.card-title` (+ `.dot.green/.amber/.violet/.pink`), `.canvas-wrap` (optional `.tall`, `.short`), `.controls`, `.control`, `.metric-grid`, `.metric` (`.k`, `.v`, `.s`), `.formula`, `.note` (`.warn`, `.ok`), `.tag` (`.amber/.green/.violet/.red/.gray`), `.seg`/`.seg-btn` (`.active`), `.row`, `.table-wrap`, `table.data`, `.swatch`, `.color-line`, `.legend`, `.pill`, `.list-clean`.
- **Kein Inline-Styling für Farben** nötig; Canvas-Farben an die Palette anlehnen:
  bg `#070c18`, text `#e8eefc`, muted `#9aa8c0`, accent `#38bdf8`, amber `#fbbf24`, green `#34d399`, violet `#a78bfa`, pink `#f472b6`, red `#f87171`.
- Responsiv: Grids kollabieren unter 980px automatisch. Canvas-Höhe per `.canvas-wrap` (`.short` 300px, default 460px, `.tall` 540px). Auf schmalen Screens nicht überlaufen.
- `Ph.setupCanvas(canvas)` liefert `{ctx, w, h}` in CSS-Pixeln oder `null`, wenn das Panel unsichtbar ist. Immer bei jedem Zeichnen neu aufrufen (DPR/Resize). `window.addEventListener('resize', ...)` und ggf. `ResizeObserver` nutzen; bei verstecktem Panel einfach nichts tun.
- `requestAnimationFrame` nur für die Tunnel-Animation; sonst nur bei Änderungen zeichnen. `prefers-reduced-motion` respektieren.
- Slider: `Ph.bindRange(input, cb)` setzt Track-Füllung und Callback. Werteanzeige in `label .val` aktualisieren.
- Zahlenformatierung: `Ph.fmtNum`, `Ph.fmtSci`, `Ph.sup`.
- Keine `alert`, keine `prompt`, keine externen Requests. Keine `question`-Dialoge.
- IDs pro Modul mit Präfix (z. B. `un-…`) oder eindeutig, damit nichts kollidiert.
- JS muss mit `node --check` fehlerfrei sein.

## Physik & Konstanten

`Ph` stellt bereit:
`h, me, e, c, eps0, eV, hcEvNm (=1239.84 eV·nm), Ry_eV (=13.6057 eV)`,
`Ph.E1_eV(L_nm)`, `Ph.En_eV(L_nm,n)`, `Ph.wlFromE(eV)`, `Ph.eFromWl(nm)`, `Ph.freqFromWl(nm)`,
`Ph.spectralRange(nm)` → `{name, short, cls}`, `Ph.wlToRGB(nm)`, `Ph.wlToHex(nm)`, `Ph.complementHex(nm)`.

Kernformeln Kapitel 2.1:
- Unendlich hoher linearer Topf: `E_n = h²/(8·m_e·L²)·n²`; `Ψ_n(x)=A_n·sin(nπx/L)`; `λ_n=2L/n`; `E_n = E_1·n²`.
- Photon bei Übergang: `E_ph = |E_n − E_m| = h·f = h·c/λ`.
- Endlicher Topf: numerisch; Bindungszustände `0 < E_n < V_0`.
- Tunneleffekt (Rechteckbarriere, E<V0): `κ = sqrt(2m_e(V0−E))/ħ`,
  `T = [1 + V0²·sinh²(κa) / (4E(V0−E))]⁻¹` (E, V0 in eV, a in nm; `ħ²/(2m_e)=0.0380998 eV·nm²`).
- Wasserstoff: `E_n = −13,6 eV / n²`; `ΔE = 13,6 eV·(1/n² − 1/m²)`; `λ = h·c/ΔE`; Serien Lyman (n→1), Balmer (n→2), Paschen (n→3).
- Wasserstoffähnlich: `E_n = −13,6 eV·Z²/n²`.
- Farbstoffe: `L = k·250 pm` (k = Anzahl konjugierter Doppelbindungen), `N = 2k` π-Elektronen,
  `E_n = E_1·n²`, besetzt sind `n=1..k` (HOMO `n=k`, LUMO `n=k+1`),
  `ΔE = E_1·((k+1)²−k²) = E_1·(2k+1)`. Modellwerte ehrlich mit Realität vergleichen (Grenzen des Modells!).

## Didaktik / Stil

- Klar, präzise, deutschsprachig; Fachbegriffe korrekt (Hauptquantenzahl, Knoten, Bäuche, Nachweiswahrscheinlichkeit, HOMO/LUMO, Ionisierungsenergie).
- Interaktivität steht im Vordergrund: Slider/Buttons müssen sofort sichtbare Änderung bewirken; sinnvolle Defaults; Werte live.
- Diagramme sauber beschriften (Achsen, Einheiten), Legenden, dunkler Hintergrund, gute Kontraste.
- Keine Überladung: nicht mehr als nötig; Fokus auf Verständlichkeit.
- Keine erfundenen Messwerte. Bei Farbstoffen das Modell-Ergebnis klar von realen Absorptionswerten unterscheiden.
