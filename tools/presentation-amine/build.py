"""Fabrique index.html à partir de docs/08-presentation-amine.md.
Usage : python3 tools/presentation-amine/build.py  (nécessite : pip install markdown)"""
import html, re
from pathlib import Path
import markdown

HERE = Path(__file__).parent
SRC = HERE.parent.parent / "docs" / "08-presentation-amine.md"

text = SRC.read_text()
title = text.splitlines()[0].lstrip("# ").strip()
body = text.split("\n", 1)[1]
intro, *parts = re.split(r"^## ", body, flags=re.M)

def md(s):
    return markdown.markdown(s, extensions=["tables", "fenced_code"])

sections, nav = [], []
for i, part in enumerate(parts, 1):
    head, rest = part.split("\n", 1)
    name = re.sub(r"^\d+\.\s*", "", head).strip()
    sid = f"s{i}"
    nav.append(f'<a href="#{sid}"><b>{i:02d}</b><span>{html.escape(name)}</span></a>')
    sections.append(f'<section id="{sid}" aria-labelledby="{sid}h"><p class="num">[{i:02d}/{len(parts):02d}]</p>'
                    f'<h2 id="{sid}h">{html.escape(name)}</h2>{md(rest)}</section>')

page = (HERE / "template.html").read_text()
page = (page.replace("{{TITLE}}", html.escape(title)).replace("{{INTRO}}", md(intro))
            .replace("{{NAV}}", "\n".join(nav)).replace("{{SECTIONS}}", "\n".join(sections)))
(HERE / "index.html").write_text(page)
print("index.html :", len(parts), "sections")
