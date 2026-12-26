# Draws public/og-image.png, the picture a link to the app shows in WhatsApp, Messages and the like (1200 x 630).
# Run: python3 src/make_og.py   (needs Playwright's Chromium, DM Sans on the machine, and EB Garamond from npm as for make_onepage.py:
#      mkdir -p /tmp/onepage && cd /tmp/onepage && npm init -y && npm install @fontsource/eb-garamond ; or set ONEPAGE_DIR)
# Dec 25 2026: the three lines say what the app now is ("A God-centered AI life companion").
import asyncio, os, pathlib
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; PUB = HERE.parent / "public"
FONT = pathlib.Path(os.environ.get("ONEPAGE_DIR", "/tmp/onepage")) / "node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-500-normal.woff2"
LINES = ["A God-centered AI life companion", "Rooted in the Qur’an", "Organize your life around God"]
HTML = f"""<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:'EB Garamond';font-weight:500;src:url('{FONT.as_uri()}') format('woff2')}}
html,body{{margin:0}}body{{width:1200px;height:630px;background:#F6F5EE;display:flex;align-items:center;font-family:'DM Sans',sans-serif;color:#33443B}}
img{{width:440px;height:440px;margin-left:80px;flex:none}}.t{{margin-left:70px}}
h1{{font-family:'EB Garamond',Garamond,serif;font-weight:500;font-size:76px;line-height:1.08;margin:0;color:#2F5049}}
.r{{width:72px;height:3px;background:#B5893B;margin:26px 0 30px}}p{{margin:0;font-size:27px;line-height:1.55;color:#3C4A2E}}
</style><img src="{(PUB / 'logo.svg').as_uri()}"><div class="t"><h1>Entrusted<br>Companion</h1><div class="r"></div>{''.join(f'<p>{l}</p>' for l in LINES)}</div>"""
async def main():
    tmp = pathlib.Path("/tmp/og.html"); tmp.write_text(HTML, encoding="utf-8")
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1200, "height": 630}); await pg.goto(tmp.as_uri()); await pg.wait_for_timeout(400)
        await pg.screenshot(path=str(PUB / "og-image.png")); await b.close()
asyncio.run(main())
