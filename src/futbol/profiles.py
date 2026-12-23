"""Edad, altura y pais de los goleadores, de Wikidata (CC0)."""

import json
import time

import httpx

from futbol import players
from futbol.db import ROOT
from futbol.photos import HEADERS, PAGES, PAUSE, _query

FILE = ROOT / "web" / "data" / "profiles.json"
API = "https://www.wikidata.org/w/api.php"
# Errores de Wikidata comprobados a mano. Kluivert juega con Paises Bajos (Q55), no con Francia.
FIXES = {"Q26934107": {"country": "Q55"}}


def best(entity: dict, prop: str):
    """Valor preferido o, si no hay, el unico vigente. Con dudas, nada."""
    claims = [
        c for c in entity.get("claims", {}).get(prop, [])
        if c["rank"] != "deprecated" and c["mainsnak"]["snaktype"] == "value"
        and "P582" not in c.get("qualifiers", {})  # P582: fecha de fin
    ]  # fmt: skip
    claims = [c for c in claims if c["rank"] == "preferred"] or claims
    values = [c["mainsnak"]["datavalue"]["value"] for c in claims]
    return values[0] if values and all(v == values[0] for v in values) else None


def profile(entity: dict) -> dict:
    birth, height = best(entity, "P569"), best(entity, "P2048")
    # P1532: seleccion que representa. P27: nacionalidad.
    country = best(entity, "P1532") or best(entity, "P27")
    cm = None
    if height:
        scale = {"Q174728": 1, "Q11573": 100}.get(height["unit"].rsplit("/", 1)[-1])
        cm = round(float(height["amount"]) * scale) if scale else None
    return {
        # Precision 11: dia exacto.
        "birth": birth["time"][1:11] if birth and birth["precision"] == 11 else None,
        "height": cm if cm and 150 <= cm <= 215 else None,
        "country": country and country["id"],
    }


def entities(client: httpx.Client, ids: list[str], props: str) -> dict:
    found = {}
    for i in range(0, len(ids), 50):
        params = {
            "action": "wbgetentities", "ids": "|".join(ids[i : i + 50]), "props": props,
            "languages": "es", "format": "json", "maxlag": 5,
        }  # fmt: skip
        response = client.get(API, params=params, headers=HEADERS)
        time.sleep(PAUSE)
        response.raise_for_status()
        data = response.json()
        if "error" in data:
            raise RuntimeError(f"Wikidata: {data['error']['code']}")
        found |= data["entities"]
    return found


def update(client: httpx.Client) -> tuple[int, list[str]]:
    scorers = json.loads(players.FILE.read_text(encoding="utf-8"))["scorers"]
    titles = {s["id"]: PAGES.get(s["name"], s["name"]) for s in scorers}
    wiki = {"redirects": 1, "prop": "pageprops|description", "ppprop": "wikibase_item"}
    pages = _query(client, "en.wikipedia.org", list(dict.fromkeys(titles.values())), **wiki)
    vague = [t for t, p in pages.items() if "footballer" not in p.get("description", "")]
    if vague:
        second = _query(client, "en.wikipedia.org", [f"{t} (footballer)" for t in vague], **wiki)
        pages |= {t: second[f"{t} (footballer)"] for t in vague}
    items = {
        i: pages[t]["pageprops"]["wikibase_item"] for i, t in titles.items()
        if "footballer" in pages[t].get("description", "") and "pageprops" in pages[t]
    }  # fmt: skip
    data = entities(client, list(dict.fromkeys(items.values())), "claims")
    result = {
        str(i): profile(data[item]) | FIXES.get(item, {}) | {"item": item}
        for i, item in items.items()
    }
    countries = sorted({p["country"] for p in result.values() if p["country"]})
    labels = entities(client, countries, "labels")
    for p in result.values():
        if p["country"]:
            p["country"] = labels[p["country"]]["labels"].get("es", {}).get("value")
    FILE.write_text(
        json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"
    )
    return len(result), [s["name"] for s in scorers if str(s["id"]) not in result]
