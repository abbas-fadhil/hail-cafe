"""Build everything in dist/ from src/ and wordpress/hail-site/.

    python tools/build.py

dist/index.html, dist/en.html   the two pages
dist/assets/                    their images and fonts
dist/hail-site.zip              the WordPress plugin
"""

import hashlib
import html
import json
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
DIST = ROOT / "dist"
PLUGIN = ROOT / "wordpress" / "hail-site"
ASSETS = PLUGIN / "assets"

FONTS = [
    ("Hail Amiri", "Amiri-Bold", 700),
    ("Hail Plex", "IBMPlexSansArabic-Regular", 400),
    ("Hail Plex", "IBMPlexSansArabic-SemiBold", 600),
]
FONT_LICENCES = ["amiri-OFL.txt", "ibmplexsansarabic-OFL.txt"]
PHOTOS = ["burst", "table", "pour"]
SPRITES = ["pod", "pod2", "open", "bean", "bean2", "seeds", "cup"]
SCRIPTS = ["vendor/gsap.min.js", "vendor/ScrollTrigger.min.js", "hail.js"]
PAGE_PHOTOS = {"table": "hall"}  # the pages show the main hall in "The place"
ROOMS = ["courtyard", "bar", "corner"]
# The full menu and the rooms are on the two pages only, not in the plugin.
PAGE_ONLY_STYLES = {"25-menu.css", "55-about.css"}


def read(path):
    return path.read_text(encoding="utf-8")


def write(path, text):
    path.write_text(text, encoding="utf-8", newline="\n")


def page_file(path):
    """Copy a file next to the pages and return its address. The tag changes with the file, so browsers refresh it."""
    shutil.copy(path, DIST / "assets" / path.name)
    return f"assets/{path.name}?{hashlib.md5(path.read_bytes()).hexdigest()[:8]}"


def image_uri(name):
    return page_file(SRC / "images" / f"{name}.webp")


def font_faces(url):
    return "".join(
        f'@font-face{{font-family:"{family}";font-weight:{weight};font-display:swap;'
        f'src:url({url(name)}) format("woff2")}}\n'
        for family, name, weight in FONTS
    )


def page_styles(skip=()):
    """The numbered stylesheets, in order."""
    return "\n".join(read(p) for p in sorted((SRC / "styles").glob("[0-9]*.css")) if p.name not in skip)


def taste_texts(c):
    return {
        "types": [c["d_t1"], c["d_t2"], c["d_t3"]],
        "levels": [c["d_l1"], c["d_l2"], c["d_l3"]],
        "rl": c["d_rl"].split("|"),
        "rs": c["d_rs"].split("|"),
        "brand": c["brand"],
        "copied": c["d_copied"],
        "fail": c["d_fail"],
    }


def headline(text):
    """Each word rises on its own; a word marked with * is highlighted."""
    words = []
    for i, word in enumerate(text.split("|")):
        key = " key" if word.startswith("*") else ""
        words.append(f'<span class="hw{key}"><i style="--n:{i}">{html.escape(word.lstrip("*"))}</i></span>')
    return '<span aria-hidden="true">' + " ".join(words) + "</span>"


def menu_html(menu, lang, c):
    """The category tabs and the lists of items. Item photos are named after their category and place."""
    other = "en" if lang == "ar" else "ar"
    unit = {"ar": ("مل", "غرام", "د.ع"), "en": ("ml", "g", "IQD")}[lang]
    serve = {"ar": {"both": "حار أو بارد", "hot": "حار", "cold": "بارد"}, "en": {"both": "Hot or iced", "hot": "Hot", "cold": "Cold"}}[lang]
    piece = {"ar": ("قطعة", "قطعة مع آيس كريم"), "en": ("One piece,", "One piece with ice cream")}[lang]
    tabs, panels = [], []
    for cat in menu["categories"]:
        tabs.append(f'<a href="#m-{cat["id"]}">{html.escape(cat[lang]["name"])}</a>')
        items = []
        for i, item in enumerate(cat["items"], 1):
            if "ml" in item:
                facts = [f'{item["ml"]} {unit[0]}']
            elif item.get("ice"):
                facts = [piece[1]]
            else:
                facts = [(piece[0] + " " if item.get("piece") else "") + f'{item["g"]} {unit[1]}']
            if "serve" in item:
                facts.insert(0, serve[item["serve"]])
            extras = " ".join(menu["groups"][item["extras"]]) if item["extras"] else ""
            tag = f'<span class="tag">{html.escape(menu["tags"][item["tag"]][lang])}</span>' if "tag" in item else ""
            name = html.escape(item[lang]["name"])
            photo = image_uri(f'menu-{cat["id"]}-{i}')
            items.append(
                f'<li class="item" style="--n:{i}" data-price="{item["price"]}" data-extras="{extras}"'
                f' data-other="{html.escape(item[other]["name"])}">'
                f'<span class="pic"><img src="{photo}" alt="" loading="lazy" width="502" height="502"></span>'
                f'<div>{tag}<div class="line"><h4><button type="button" class="open" aria-haspopup="dialog">{name}</button></h4>'
                f'<span class="price">{item["price"]:,} {unit[2]}</span></div>'
                f'<p class="about">{html.escape(item[lang]["text"])}</p><p class="facts">{" · ".join(facts)}</p></div></li>'
            )
        panels.append(
            f'<div class="panel" id="m-{cat["id"]}"><h3>{html.escape(cat[lang]["name"])}</h3><p>{html.escape(cat[lang]["line"])}</p>'
            f'<ul class="items">{"".join(items)}</ul></div>'
        )
    data = {"currency": unit[2], "extras": {k: [x[lang], x["price"]] for k, x in menu["extras"].items()}}
    return {
        "menu_tabs": f'<div class="tabs" aria-label="{html.escape(c["m_cats"])}">{"".join(tabs)}</div>',
        "menu_panels": "\n".join(panels),
        "menu_data": json.dumps(data, ensure_ascii=False).replace("</", "<\\/"),
    }


def build_pages(copy):
    shutil.rmtree(DIST / "assets", ignore_errors=True)  # only copies live here
    (DIST / "assets").mkdir()
    menu = json.loads(read(SRC / "menu.json"))
    site = json.loads(read(SRC / "site.json"))
    maps_url = site["maps_url"]
    if maps_url and not maps_url.startswith("https://"):
        raise SystemExit("site.json: maps_url must start with https://")

    css = re.sub(r"url\(\W*\{\{img_(\w+)\}\}\W*\)", r"var(--\1)", page_styles())
    photos = "".join(f"--{n}:url({image_uri(PAGE_PHOTOS.get(n, n))});" for n in PHOTOS)
    photos += f"--hall-phone:url({image_uri('hall-phone')});"  # used by 55-about.css
    css = font_faces(lambda n: page_file(SRC / "fonts" / f"{n}.woff2")) + f":root{{{photos}}}\n" + css
    sprites = {k: image_uri(f"sprite-{k}") for k in SPRITES}
    js = "\n".join(read(SRC / "scripts" / s) for s in [*SCRIPTS, "menu.js"]).replace("</script", "<\\/script")
    template = read(SRC / "template.html")

    for lang, c in copy.items():
        v = {k: html.escape(t) for k, t in c.items()}
        v.update({f"img_{k}": uri for k, uri in sprites.items()})
        v.update({f"img_{n}": image_uri(n) for n in ROOMS})
        v.update(menu_html(menu, lang, c))
        v["h1_words"] = headline(c["h1"])
        v["p_lines"] = "".join(f"<span>{html.escape(x)} </span>" for x in c["p_h"].split("|"))
        v["address"] = html.escape(site[f"address_{lang}"] or c["v_soon"])
        v["hours"] = html.escape(site[f"hours_{lang}"] or c["v_soon"])
        v["map"] = (
            f'<a class="btn" href="{html.escape(maps_url)}" target="_blank" rel="noopener">{v["v_map"]}</a>'
            if maps_url
            else f'<a class="btn" href="#menu">{v["v_menu"]}</a>'
        )
        v["taste"] = html.escape(json.dumps(taste_texts(c), ensure_ascii=False))
        v["data"] = json.dumps({"img": sprites}).replace("</", "<\\/")
        v["css"], v["js"] = css, js
        out = DIST / ("index.html" if lang == "ar" else "en.html")
        write(out, re.sub(r"\{\{\s*(\w+)\s*\}\}", lambda m: v[m[1]], template))
        print(out.name, out.stat().st_size // 1024, "KB")


def build_plugin(copy):
    ASSETS.mkdir(exist_ok=True)
    for name in PHOTOS + [f"sprite-{k}" for k in SPRITES]:
        shutil.copy(SRC / "images" / f"{name}.webp", ASSETS)
    for name in [f"{n}.woff2" for _, n, _ in FONTS] + FONT_LICENCES:
        shutil.copy(SRC / "fonts" / name, ASSETS)
    for name in SCRIPTS:
        shutil.copy(SRC / "scripts" / name, ASSETS)

    fonts = font_faces(lambda n: f"{n}.woff2")
    # The section photos are editable images in WordPress, so their CSS backgrounds are left out.
    css = re.sub(r"\.(burst|table|pour) \{\s*background-image: url\([^)]*\);[^}]*\}\n?", "", page_styles(PAGE_ONLY_STYLES))
    css = re.sub(r"url\(\W*\{\{img_burst\}\}\W*\)", "url(burst.webp)", css)
    if "{{" in css:
        raise SystemExit("A placeholder was left in the WordPress stylesheet.")
    styles = SRC / "styles"
    css = read(styles / "wordpress-reset.css") + css + read(styles / "wordpress-overrides.css")
    with tempfile.TemporaryDirectory() as tmp:
        source, scoped = Path(tmp) / "in.css", Path(tmp) / "out.css"
        write(source, css)
        subprocess.run(["node", "scope.mjs", str(source), str(scoped)], cwd=ROOT / "tools", check=True)
        write(ASSETS / "hail.css", fonts + read(scoped))
    write(ASSETS / "editor.css", fonts + read(styles / "wordpress-editor.css"))

    fields = re.findall(r"'(\w+)'\s*=>", re.search(r"function hail_taste_fields\(\).*?\n\}", read(PLUGIN / "inc" / "taste-block.php"), re.S)[0])
    texts = {
        lang: {
            "title": c["title"],
            "desc": c["desc"],
            "brand": c["brand"],
            "skip": c["skip"],
            "menu_label": c["menu"],
            "f_top": c["f_top"],
            "menu": [
                [c["n_drinks"], "#drinks"],
                [c["n_place"], "#place"],
                [c["n_story"], "#story"],
                [c["cta"], "#visit", c["cta_s"]],
            ],
            "taste": {k: c[k] for k in fields},
        }
        for lang, c in copy.items()
    }
    write(PLUGIN / "content" / "site.json", json.dumps(texts, ensure_ascii=False, indent=1))

    archive = DIST / "hail-site.zip"
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
        for path in sorted(PLUGIN.rglob("*")):
            if path.is_file():
                z.write(path, path.relative_to(PLUGIN.parent).as_posix())
    shutil.copy(archive, ROOT / "local" / "plugin" / archive.name)  # used by a fresh local site
    print(archive.name, archive.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    DIST.mkdir(exist_ok=True)
    texts = json.loads(read(SRC / "copy.json"))
    build_pages(texts)
    build_plugin(texts)
