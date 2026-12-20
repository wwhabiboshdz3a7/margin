"""Génère index.html : une page pour lire les rapports de docs/ (rendu Markdown côté navigateur).
Usage : python3 tools/rapports-page/build.py  puis republier index.html."""
import json
from pathlib import Path

HERE = Path(__file__).parent
DOCS = HERE.parents[1] / "docs"
reports = [{"id": f"rapport-{i}", "file": f.name, "md": f.read_text()}
           for i, f in enumerate(sorted(DOCS.glob("*.md")), 1)]
assert reports, "aucun rapport trouvé dans docs/"
data = json.dumps(reports, ensure_ascii=False).replace("</", "<\\/")
html = (HERE / "template.html").read_text().replace("__DATA__", data)
(HERE / "index.html").write_text(html)
print(f"{len(reports)} rapports -> {HERE / 'index.html'}")
