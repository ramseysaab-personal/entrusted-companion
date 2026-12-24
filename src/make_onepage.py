#!/usr/bin/env python3
"""The two one-page pictures, redrawn with "Collection" in place of "Family" (Ramsey, Dec 24 2026).
Writes an SVG (fonts embedded) and a PNG (2550x3300) for each, and the app's webp copies.
Names: the virtues from src/content/lessons.json, the diseases from PIC_D in src/build_appendix.py (typed from his picture)."""
import asyncio, base64, json, re, sys, html
from pathlib import Path
# Fonts: EB Garamond from npm, kept outside the repo:  mkdir -p /tmp/onepage && cd /tmp/onepage && npm init -y && npm install @fontsource/eb-garamond
# Run:  python3 src/make_onepage.py [--app]   (--app also rewrites public/appendix/forty-*.webp and their thumbnails). Needs Playwright and Pillow.
import os
REPO = Path(__file__).resolve().parent.parent; WORK = Path(os.environ.get("ONEPAGE_DIR", "/tmp/onepage")); OUT = WORK / "out"; OUT.mkdir(parents=True, exist_ok=True)
F = WORK / "node_modules/@fontsource/eb-garamond/files"
RANGE = {"latin": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
         "latin-ext": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"}
def faces():
    out = []
    for w, st in ((400, "italic"), (400, "normal"), (700, "normal")):
        for sub in ("latin", "latin-ext"):
            b = base64.b64encode((F / f"eb-garamond-{sub}-{w}-{st}.woff2").read_bytes()).decode()
            out.append(f"@font-face{{font-family:'EB Garamond';font-style:{st};font-weight:{w};src:url(data:font/woff2;base64,{b}) format('woff2');unicode-range:{RANGE[sub]}}}")
    return "".join(out)
ORD = ["One", "Two", "Three", "Four", "Five"]
e = html.escape

def page(title, sub, groups):
    """groups: [(kicker, name, tagline, [(n, en, ar)])]"""
    W, H, X0, CW = 850, 1100, 92, 666; bw, gap, bh, pitch = (666 - 2 * 4.6) / 3, 4.6, 44, 48.6
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><style>{faces()}text{{font-family:"EB Garamond",Garamond,Georgia,serif;fill:#111}}.b{{font-weight:700}}.i{{font-style:italic}}</style>',
         f'<rect width="{W}" height="{H}" fill="#fff"/>',
         f'<text x="{W/2}" y="34" text-anchor="middle" class="b" font-size="24.5" letter-spacing="0.6">{e(title)}</text>',
         f'<text x="{W/2}" y="53" text-anchor="middle" class="i" font-size="11">{e(sub)}</text>',
         f'<line x1="{W/2-63}" y1="62" x2="{W/2+63}" y2="62" stroke="#111" stroke-width="0.9"/>']
    y = 118
    for kick, name, tag, items in groups:
        o += [f'<text x="{X0}" y="{y-29.5}" font-size="7.6" letter-spacing="1.5">{e(kick.upper())}</text>',
              f'<text x="{X0}" y="{y-13.5}" class="b" font-size="15.6">{e(name)}</text>',
              f'<text x="{X0+CW}" y="{y-13.5}" text-anchor="end" class="i" font-size="11.2">{e(tag)}</text>',
              f'<line x1="{X0}" y1="{y-6.3}" x2="{X0+CW}" y2="{y-6.3}" stroke="#111" stroke-width="0.9"/>']
        for k, (n, en, ar) in enumerate(items):
            bx = X0 + (k % 3) * (bw + gap); by = y + (k // 3) * pitch
            o += [f'<rect x="{bx:.2f}" y="{by:.2f}" width="{bw:.2f}" height="{bh}" rx="2.2" fill="#fff" stroke="#8a8a8a" stroke-width="0.6"/>',
                  f'<text x="{bx+14.6:.2f}" y="{by+27.2:.2f}" text-anchor="middle" class="b" font-size="13">{n}</text>',
                  f'<line x1="{bx+24.4:.2f}" y1="{by+8:.2f}" x2="{bx+24.4:.2f}" y2="{by+36:.2f}" stroke="#8a8a8a" stroke-width="0.5"/>',
                  f'<text x="{bx+29.4:.2f}" y="{by+19.6:.2f}" class="b" font-size="11.3">{e(en)}</text>',
                  f'<text x="{bx+29.4:.2f}" y="{by+34.2:.2f}" class="i" font-size="10.3">{e(ar)}</text>']
        rows = -(-len(items) // 3); y += rows * pitch - gap + 54.4
    o += [f'<line x1="{X0}" y1="1066" x2="{X0+CW}" y2="1066" stroke="#111" stroke-width="0.9"/>',
          f'<text x="{W/2}" y="1081" text-anchor="middle" font-size="9.6">EntrustedLiving.org</text>', '</svg>']
    return "\n".join(o)

def data():
    L = json.load(open(REPO / "src/content/lessons.json", encoding="utf-8"))
    src = (REPO / "src/build_appendix.py").read_text(encoding="utf-8")
    tagv = eval(re.search(r"TAG_V = (\{.*?\})\n", src, re.S).group(1))
    fams = list(dict.fromkeys(l["family"] for l in L))
    # the picture is the book's: where its words differ from the app's lesson names, the picture's words stay
    EN = {12: "Openness of Heart and Receptivity", 27: "Racing to Do Good"}; AR = {17: "Ikhlāṣ / Ibtighāʾ Wajh Allāh"}
    V = [(f"Collection {ORD[i]}", f, tagv[f], [(l["n"], EN.get(l["n"], l["en"]), AR.get(l["n"], l["ar"])) for l in L if l["family"] == f]) for i, f in enumerate(fams)]
    picd = eval(re.search(r"PIC_D = (\[.*?\]\)\])\n", src, re.S).group(1)); D = []; n = 0
    for kick, name, tag, items in picd:
        rows = []
        for it in items: n += 1; en, ar = it.split("|"); rows.append((n, en, ar))
        D.append((kick, name, tag, rows))
    assert sum(len(g[3]) for g in V) == 40 and n == 40
    return V, D

async def main():
    from playwright.async_api import async_playwright
    from PIL import Image
    V, D = data()
    docs = [("Forty Entrusted Virtues - one page", "forty-virtues", page("THE FORTY ENTRUSTED VIRTUES", "Belief becoming character. Character becoming worship.", V), 1941),
            ("Forty Diseases of the Heart - one page", "forty-diseases", page("THE FORTY DISEASES OF THE HEART", "A mirror, not a verdict. Every disease names a virtue waiting to grow.", D), 1942)]
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 850, "height": 1100}, device_scale_factor=3)
        for name, key, svg, h in docs:
            (OUT / f"{name}.svg").write_text(svg, encoding="utf-8")
            await pg.set_content(f'<html><body style="margin:0">{svg}</body></html>'); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(400)
            over = await pg.evaluate("""[...document.querySelectorAll('rect[rx]')].map(r=>{const t=[r.nextElementSibling.nextElementSibling.nextElementSibling,r.nextElementSibling.nextElementSibling.nextElementSibling.nextElementSibling];const R=r.getBoundingClientRect();return t.filter(x=>x.getBoundingClientRect().right>R.right-4).map(x=>x.textContent)}).flat()""")
            print(key, "text past its box:", over)
            await pg.screenshot(path=str(OUT / f"{name}.png"), full_page=False)
            im = Image.open(OUT / f"{name}.png").convert("RGB"); print(key, im.size)
            if "--app" in sys.argv:
                im.resize((1500, h), Image.LANCZOS).save(REPO / f"public/appendix/{key}.webp", quality=88, method=6)
                t = im.crop((0, 0, im.size[0], int(im.size[0] * 160 / 200))).resize((200, 160), Image.LANCZOS); t.save(REPO / f"public/appendix/t-{key}.webp", quality=85, method=6)
        await b.close()
asyncio.run(main())
