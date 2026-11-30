#!/usr/bin/env python3
"""Bundle RuneCrawl into a single standalone HTML file and a clean ZIP for sharing on Discord."""

from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
DIST.mkdir(exist_ok=True)

index_html = (ROOT / "index.html").read_text(encoding="utf-8")
styles_css = (ROOT / "styles.css").read_text(encoding="utf-8")

scripts = ["src/audio.js", "src/sprites.js", "src/combat.js", "src/game.js"]
inline_scripts = "\n".join(
    f"  <script>\n{(ROOT / rel).read_text(encoding='utf-8')}\n  </script>"
    for rel in scripts
)

bundled = index_html.replace(
    '  <link rel="stylesheet" href="styles.css" />',
    f"  <style>\n{styles_css}\n  </style>",
)
for rel in scripts:
    bundled = bundled.replace(f'  <script src="{rel}"></script>\n', "")
bundled = bundled.replace("</body>", f"{inline_scripts}\n</body>")

html_out = DIST / "RuneCrawl.html"
html_out.write_text(bundled, encoding="utf-8")

zip_out = DIST / "RuneCrawl.zip"
with zipfile.ZipFile(zip_out, "w", compression=zipfile.ZIP_DEFLATED) as zf:
    zf.write(ROOT / "index.html", arcname="RuneCrawl/index.html")
    zf.write(ROOT / "styles.css", arcname="RuneCrawl/styles.css")
    for rel in scripts:
        zf.write(ROOT / rel, arcname=f"RuneCrawl/{rel}")

print(f"Created {html_out} ({html_out.stat().st_size} bytes)")
print(f"Created {zip_out} ({zip_out.stat().st_size} bytes)")
