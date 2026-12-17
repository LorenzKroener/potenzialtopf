#!/usr/bin/env python3
"""Baut die einzelne, vollständig eigenständige HTML-Datei aus den Modulen.

Noch nicht fertige Module werden als Platzhalter eingebaut, damit die Seite
jederzeit als Vorschau funktioniert (einfach erneut ausführen, sobald weitere
Module fertig sind).
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
SECTIONS = [
    ("ueberblick", "Überblick & Anwendungen"),
    ("unendlich", "Unendlicher Potenzialtopf"),
    ("endlich", "Endlicher Potenzialtopf"),
    ("tunnel", "Tunneleffekt"),
    ("wasserstoff", "Wasserstoffatom"),
    ("farbstoffe", "Farbstoffe & wasserstoffähnliche Ionen"),
    ("uebungen", "Übungsaufgaben"),
]

shell = (SRC / "shell.html").read_text(encoding="utf-8")
css = (SRC / "base.css").read_text(encoding="utf-8")
fragments = []
js_parts = [(SRC / "utils.js").read_text(encoding="utf-8")]
done, missing = [], []

for name, label in SECTIONS:
    hp = SRC / "sections" / f"{name}.html"
    jp = SRC / "sections" / f"{name}.js"
    cp = SRC / "sections" / f"{name}.css"
    if cp.exists():
        css += "\n/* ── " + name + " ── */\n" + cp.read_text(encoding="utf-8")
    if hp.exists() and jp.exists():
        done.append(name)
        fragments.append(f"<!-- ══════════ {name} ══════════ -->\n" + hp.read_text(encoding="utf-8"))
        js_parts.append(f"\n/* ══════════ {name}.js ══════════ */\n" + jp.read_text(encoding="utf-8"))
    else:
        missing.append(name)
        fragments.append(f"""<!-- ══════════ {name} (Platzhalter) ══════════ -->
<section class="tab-panel" id="panel-{name}">
  <div class="panel-head">
    <h2>{label}</h2>
    <p>Dieses Modul befindet sich noch in Arbeit und wird in Kürze ergänzt.</p>
  </div>
  <div class="card" style="max-width: 620px;">
    <div class="card-title"><span class="dot amber"></span>In Arbeit</div>
    <p style="margin:0;color:var(--muted);">
      Die interaktiven Diagramme für „{label}“ werden gerade erstellt.
      Sobald das Modul fertig ist, erscheint es hier automatisch.
    </p>
  </div>
</section>""")

out = shell.replace("/* @@STYLES@@ */", css)
out = out.replace("<!-- @@SECTIONS@@ -->", "\n\n".join(fragments))
out = out.replace("/* @@SCRIPTS@@ */", "\n\n".join(js_parts))
(ROOT / "index.html").write_text(out, encoding="utf-8")
print(f"OK: {ROOT / 'index.html'} ({len(out)/1024:.1f} KB)")
print("   fertig:", ", ".join(done) if done else "–")
print("   offen :", ", ".join(missing) if missing else "–")
