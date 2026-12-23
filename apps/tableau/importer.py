#!/usr/bin/env python3
"""Reprend les pages d'Amine et de l'achat-revente depuis le dossier du projet,
et les branche au tableau (barre de retour, sauvegarde en ligne, noir et blanc).

    python3 apps/tableau/importer.py /mnt/project-files/dashboards

Se relance autant de fois que voulu : public/amine et public/vinted sont refaits.
"""
import re
import shutil
import sys
from pathlib import Path

SOURCE = Path(sys.argv[1])
PUBLIC = Path(__file__).parent / "public"

# Jamais publiés : le dépôt est public. À vider quand il sera privé.
RETENUS = ["100-idees-applications.pdf", "vibe-codeurs-par-pays.pdf"]


def remplace(texte, avant, apres, ou):
    if avant not in texte:
        sys.exit(f"{ou} a changé, introuvable : {avant[:70]}")
    return texte.replace(avant, apres)


def amine():
    dest = PUBLIC / "amine"
    shutil.rmtree(dest, ignore_errors=True)
    shutil.copytree(
        SOURCE / "amine", dest, copy_function=shutil.copyfile,
        ignore=shutil.ignore_patterns("*.command", "*.md", "icone.svg", "hanken.woff2", "bodoni.woff2", *RETENUS),
    )
    for page, cle, premier in [("index.html", "tramontana-amine", "etat.js"), ("da.html", "tramontana-da", "manche.js")]:
        t = (dest / page).read_text()
        t = remplace(t, 'href="icone.svg"', 'href="/icone.svg"', page)
        balise = f'<script src="{premier}">'
        t = remplace(t, balise, f'<script src="/synchro.js" data-cles="{cle}"></script>\n{balise}', page)
        (dest / page).write_text(t)

    p = dest / "polices-da.css"
    p.write_text(re.sub(r"fonts/(hanken|bodoni)\.woff2", r"/polices/\1.woff2", p.read_text()))

    p = dest / "contenu.js"
    t = p.read_text()
    for nom in RETENUS:
        t, n = re.subn(rf'^\s*\["{re.escape(nom)}".*\n', "", t, flags=re.M)
        if n != 1:
            sys.exit(f"contenu.js : la ligne de {nom} a changé")
    p.write_text(t)


def vinted():
    dest = PUBLIC / "vinted"
    shutil.rmtree(dest, ignore_errors=True)
    dest.mkdir(parents=True)
    ou = "vinted/index.html"
    t = (SOURCE / ou).read_text()
    t = re.sub(r'<meta name="[a-z]+:search"[^>]*>\n', "", t)
    polices = "".join(
        f'@font-face{{font-family:{nom};src:url(/polices/{f}.woff2) format("woff2");font-weight:{g};font-display:swap}}'
        for nom, f, g in [("Hanken", "hanken", "400 900"), ("Bodoni", "bodoni", "400 800")]
    )
    t = re.sub(r"@font-face\{font-family:Archivo.*?\}", polices, t, count=1)
    t = re.sub(r"\s*font-stretch:1\d\d%;?", "", t)
    for avant, apres in [
        ("Archivo", "Hanken"),
        ("--c:#74c5ff;--p:#d3ecff;--g:#4a5158", "--c:#dcdcdc;--p:#f2f2f2;--g:#555"),
        ("#74c5ff", "#dcdcdc"), ("#cfd6dc", "#ccc"), ("#6b747c", "#666"), ("#c4ccd2", "#ccc"),
        ("h1,h2,h3{", "h1,h2{font-family:Bodoni,Didot,serif;font-weight:500!important}h1,h2,h3{"),
        ("</style></head>", '</style><link rel="icon" href="/icone.svg"></head>'),
        ("<script>\n{", '<script src="/synchro.js" data-cles="tramontana-vinted-v1"></script>\n<script>\n{'),
        ("Tes vrais chiffres, enregistrés dans ce navigateur.", "Tes vrais chiffres, les mêmes sur ton téléphone et ton Mac."),
        ("Tes chiffres restent dans ce navigateur, sur cet appareil. Copie-les pour les garder ou les coller ailleurs.",
         "Tes chiffres sont enregistrés en ligne. Tu peux aussi les copier pour en garder une sauvegarde."),
    ]:
        t = remplace(t, avant, apres, ou)
    t = re.sub(
        r'<svg viewBox="0 0 48 48".*?</svg>Tramontana',
        '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle cx="33" cy="19" r="17" fill="var(--c)"/></svg>Tramontana',
        t, count=1,
    )
    (dest / "index.html").write_text(t)


amine()
vinted()
print("Pages reprises. Vérifie avec `git diff`, puis envoie.")
