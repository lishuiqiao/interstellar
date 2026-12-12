"""Stage the standalone web release for the gh-pages branch. No network access."""
import re
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "work" / "pages"
BASE = "https://lishuiqiao.github.io/interstellar/"


def build_pages():
    main = (ROOT / "outputs/Horizon.html").read_bytes()
    report = (ROOT / "outputs/Horizon-Performance.html").read_bytes()
    preview = (ROOT / "docs/images/horizon.jpg").read_bytes()
    backlink = b'href="Horizon.html"'
    if main.count(b"</title>") != 1 or report.count(backlink) != 1:
        raise ValueError("Unexpected page title or report link. Check the HTML templates.")
    # Reuse the flight HUD emblem as a self-contained browser icon.
    logo = re.search(rb'<div class="brand">(<svg .*?</svg>)', main)
    if not logo:
        raise ValueError("Missing HUD emblem")
    svg = logo[1].replace(b"<svg ", b'<svg xmlns="http://www.w3.org/2000/svg" ', 1)
    desc = "指挥九艘星舰穿越黑洞，切换舰桥视角，实时观察引力和潮汐。GPT 6.3 Astra 测试项目。"
    tags = f"""
<link rel="canonical" href="{BASE}">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,{quote(svg)}">
<meta name="description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{BASE}">
<meta property="og:title" content="视界远征 · Horizon Expedition">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{BASE}preview.jpg">
<meta property="og:image:alt" content="九艘星舰正驶向黑洞的金色吸积盘">
<meta name="twitter:card" content="summary_large_image">""".encode("utf-8")
    # Serve the simulation on the first request. Keep the offline builds intact.
    WEB.mkdir(parents=True, exist_ok=True)
    (WEB / "index.html").write_bytes(main.replace(b"</title>", b"</title>" + tags))
    (WEB / "Horizon-Performance.html").write_bytes(report.replace(backlink, b'href="./"'))
    (WEB / "preview.jpg").write_bytes(preview)
    (WEB / ".nojekyll").write_bytes(b"")
    print("Staged GitHub Pages files in work/pages/")


if __name__ == "__main__":
    build_pages()
