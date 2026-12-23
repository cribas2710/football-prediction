"""Fotos de jugadores con licencia libre, de Wikipedia y Wikimedia Commons."""

import json
import re
import time
from html import unescape

import httpx

from futbol import players
from futbol.db import ROOT

FILE = ROOT / "web" / "data" / "photos.json"
FOLDER = ROOT / "web" / "public" / "players"
# Wikimedia pide que cada programa se identifique con un contacto.
HEADERS = {
    "User-Agent": "football-prediction/1.0 (https://github.com/cribas2710/football-prediction)"
}
PAUSE = 0.6
FREE = re.compile(r"^(CC0|Public domain|CC BY(-SA)? \d\.\d( \w+)?$)", re.I)
# Paginas de Wikipedia de los nombres que comparten varias personas.
PAGES = {
    "Thiago": "Igor Thiago",
    "Thierno Barry": "Thierno Barry (footballer, born 2002)",
    "Evanilson": "Evanilson (footballer, born 1999)",
    "João Pedro": "João Pedro (footballer, born 2001)",
    "Kiernan Dewsbury Hall": "Kiernan Dewsbury-Hall",
    "Diego Gómez": "Diego Gómez (footballer, born 2003)",
    "Víctor Muñoz": "Víctor Muñoz (footballer, born 2003)",
    "Jack Clarke": "Jack Clarke (footballer, born 2000)",
    "Joshua King": "Josh King (footballer, born 2007)",
    "Igor Jesus": "Igor Jesus (footballer, born 2001)",
    "Fabio Carvalho": "Fábio Carvalho (footballer, born 2002)",
    "Julio Enciso": "Julio Enciso (footballer, born 2004)",
    "Florentino": "Florentino Luís",
    "João Gomes": "João Gomes (footballer, born 2001)",
    "Estevao": "Estêvão (footballer, born 2007)",
    "Gonzalo García": "Gonzalo García (footballer, born 2004)",
    "Alex Scott": "Alex Scott (footballer, born 2003)",
}

# Fotos de Commons elegidas a mano: mas nitidas, de frente o recientes que la de Wikipedia.
FILES = {
    "Erling Haaland": "Erling Haaland Morocco v Norway 7 June 2026-51 (cropped).jpg",
    "Harvey Barnes": "William Osula and Harvey Barnes 07112026 (1).jpg",
    "Evanilson": "Evanilson 27122025 (1).jpg",
    "Kevin Schade": "Mikkel Damsgaard, Kevin Schade and Granit Xhaka 05092026 (1).jpg",
    "Charalampos Kostoulas": "Charalampos Kostoulas 24012026 (4).jpg",
    "Kiernan Dewsbury Hall": "Kiernan Dewsbury-Hall 20042025 (1).jpg",
    "Rodrigo Muniz": "Rodrigo Muniz 17102026 (1).jpg",
    "James Maddison": "Rangers v Tottenham Hotspur (James Maddison).jpg",
    "Jack Hinshelwood": "Jack Hinshelwood 24012026 (1).jpg",
    "Wilson Isidor": "Brentford v Sunderland 05092026 (19).jpg",
    "Justin Kluivert": "Justin Kluivert and David Brooks 09052026 (1).jpg",
    "Dango Ouattara": "Dango Ouattara 05092026 (1).jpg",
    "Keane Lewis-Potter": "Keane Lewis-Potter 05092026 (2).jpg",
    "Bryan Mbeumo": "Bryan Mbeumo 00-02-31.18.png",
    "Dominik Szoboszlai": "Dominik Szoboszlai 00-02-24.28.png",
}
# Las elegidas pueden incluir a mas gente: se piden mas grandes para recortar la cara.
WIDTH, CHOSEN_WIDTH = 500, 1280

# Fotos que no se usan: en esta aparece un menor.
SKIP = {"Tatsuhiro Sakamoto"}


def is_player(page: dict) -> bool:
    return bool(page.get("pageimage")) and "footballer" in page.get("description", "")


def credit(info: dict) -> dict | None:
    """Autor y licencia, o nada si la foto no se puede reutilizar."""

    def text(key: str) -> str:
        value = info["extmetadata"].get(key, {}).get("value", "")
        return " ".join(unescape(re.sub(r"<[^>]+>", " ", value)).split())

    author, name = text("Artist"), text("LicenseShortName")
    if not FREE.match(name) or (not author and name.startswith("CC BY")):
        return None
    return {
        "author": author or "Autor desconocido", "license": name,
        "license_url": text("LicenseUrl") or None, "source": info["descriptionurl"],
    }  # fmt: skip


def _query(client: httpx.Client, host: str, titles: list[str], **params) -> dict[str, dict]:
    """Paginas por el titulo pedido, siguiendo las redirecciones."""
    found = {}
    for i in range(0, len(titles), 50):
        batch = titles[i : i + 50]
        base = {"action": "query", "format": "json", "formatversion": 2, "maxlag": 5}
        url = f"https://{host}/w/api.php"
        response = client.get(
            url, params=base | {"titles": "|".join(batch), **params}, headers=HEADERS
        )
        time.sleep(PAUSE)
        response.raise_for_status()
        data = response.json()
        if "error" in data:
            raise RuntimeError(f"{host}: {data['error']['code']}")
        moves = {
            m["from"]: m["to"]
            for k in ("normalized", "redirects")
            for m in data["query"].get(k, [])
        }
        pages = {p["title"]: p for p in data["query"]["pages"]}
        for title in batch:
            end = title
            while end in moves:
                end = moves.pop(end)
            found[title] = pages.get(end, {})
    return found


def update(client: httpx.Client) -> tuple[int, list[str]]:
    scorers = json.loads(players.FILE.read_text(encoding="utf-8"))["scorers"]
    old = json.loads(FILE.read_text(encoding="utf-8")) if FILE.exists() else {}
    wiki = {"redirects": 1, "prop": "pageimages|description", "piprop": "name", "pilimit": 50}
    titles = {s["id"]: PAGES.get(s["name"], s["name"]) for s in scorers}
    pages = _query(client, "en.wikipedia.org", list(dict.fromkeys(titles.values())), **wiki)
    vague = [t for t, p in pages.items() if "footballer" not in p.get("description", "")]
    if vague:
        second = _query(client, "en.wikipedia.org", [f"{t} (footballer)" for t in vague], **wiki)
        pages |= {t: second[f"{t} (footballer)"] for t in vague}
    files = {i: f"File:{pages[t]['pageimage']}" for i, t in titles.items() if is_player(pages[t])}
    chosen = {s["id"]: f"File:{FILES[s['name']]}" for s in scorers if s["name"] in FILES}
    files |= chosen
    details = {}
    for names, width in (
        ([f for i, f in files.items() if i not in chosen], WIDTH),
        (list(chosen.values()), CHOSEN_WIDTH),
    ):
        details |= _query(
            client, "commons.wikimedia.org", list(dict.fromkeys(names)),
            prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=width,
        )  # fmt: skip
    FOLDER.mkdir(parents=True, exist_ok=True)
    result, missing = {}, []
    for s in scorers:
        info = (details.get(files.get(s["id"], ""), {}).get("imageinfo") or [None])[0]
        rights = info and credit(info)
        if not rights or s["name"] in SKIP:
            missing.append(s["name"])
            continue
        key, path = str(s["id"]), FOLDER / f"{s['id']}.jpg"
        same = old.get(key, {}).get("source") == rights["source"]
        if not (same and path.exists()):
            image = client.get(info["thumburl"], headers=HEADERS)
            time.sleep(PAUSE)
            image.raise_for_status()
            path.write_bytes(image.content)
        # `focus`: centro de la cara y su tamano, en partes de la foto. Se conserva si no cambia.
        extra = {"focus": old[key]["focus"]} if same and "focus" in old[key] else {}
        result[key] = {
            "name": s["name"],
            "page": pages[titles[s["id"]]].get("title", s["name"]),
            **rights,
            "ratio": round(info["thumbwidth"] / info["thumbheight"], 4),
            **extra,
        }
    FILE.write_text(
        json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"
    )
    return len(result), missing
