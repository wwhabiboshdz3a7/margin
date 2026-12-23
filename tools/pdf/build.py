"""Transforme un document de docs/ en PDF A4, dans le style Tramontana.
Usage : python3 tools/pdf/build.py docs/10-missions-amine.md
Nécessite : Chrome, et pip install markdown"""
import html, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

import markdown

DEPOT = "https://github.com/wwhabiboshdz3a7/margin/blob/main"
CSS = """
@page{size:A4;margin:15mm 15mm 17mm;@bottom-right{content:counter(page) "/" counter(pages);font:8pt monospace}}
body{margin:0;color:#111;font:10pt/1.5 "IBM Plex Mono",ui-monospace,Menlo,Consolas,monospace}
.top{background:#0a0a0a;color:#fff;padding:7mm 8mm;margin-bottom:6mm;-webkit-print-color-adjust:exact}
.top p{margin:0;font-size:9pt;color:#bbb}
h1{font-size:19pt;line-height:1.2;margin:1.5mm 0 0}
h2{font-size:13pt;margin:7mm 0 2mm;padding-top:2.5mm;border-top:1px solid #111;break-after:avoid}
p,ul,ol{margin:0 0 2.5mm}ul,ol{padding-left:6mm}li{margin:.8mm 0;break-inside:avoid}
em{font-style:normal;color:#444}a{color:#111}
table{border-collapse:collapse;width:100%;font-size:9pt;margin:2mm 0 4mm}
th,td{text-align:left;vertical-align:top;padding:1.7mm 2mm;border-bottom:1px solid #ccc}
th{border-bottom:1.5px solid #111}tr{break-inside:avoid}
code{background:#eee;padding:0 1mm}
"""

src = Path(sys.argv[1])
titre, corps = src.read_text(encoding="utf-8").split("\n", 1)
titre = titre.lstrip("# ").strip()
corps = markdown.markdown(corps, extensions=["tables", "fenced_code", "sane_lists"])
# Dans un PDF, un lien vers un fichier du dépôt doit pointer vers GitHub.
racine = Path(__file__).resolve().parents[2]
def lien(m):
    cible = (src.resolve().parent / m[1]).resolve().relative_to(racine).as_posix()
    return f'href="{DEPOT}/{cible}"'
corps = re.sub(r'href="(?!https?:|#|mailto:)([^"]*)"', lien, corps)
page_html = (f'<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>{html.escape(titre)}</title><style>{CSS}</style>'
             f'<div class="top"><p>Tramontana</p><h1>{html.escape(titre)}</h1></div>{corps}</html>')

chrome = next((c for c in (os.environ.get("CHROME"), shutil.which("chromium"), shutil.which("google-chrome"),
                         "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome") if c and Path(c).exists()), None)
if not chrome:
    sys.exit("Chrome introuvable : indique son chemin dans la variable CHROME.")
pdf = src.with_suffix(".pdf").resolve()
with tempfile.TemporaryDirectory() as tmp:
    page = Path(tmp) / "page.html"
    page.write_text(page_html, encoding="utf-8")
    subprocess.run([chrome, "--headless", "--no-sandbox", "--no-pdf-header-footer", f"--print-to-pdf={pdf}", page.as_uri()],
                   check=True, capture_output=True)
print(pdf)
