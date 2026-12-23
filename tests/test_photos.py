import json

import httpx

from futbol import photos

INFO = {
    "thumburl": "https://upload.wikimedia.org/a.jpg",
    "descriptionurl": "https://commons.wikimedia.org/wiki/File:A.jpg",
    "extmetadata": {
        "LicenseShortName": {"value": "CC BY-SA 4.0"},
        "LicenseUrl": {"value": "https://creativecommons.org/licenses/by-sa/4.0"},
        "Artist": {"value": '<a href="//x">Ana  Pérez</a>'},
    },
}


def with_meta(**values):
    return INFO | {
        "extmetadata": INFO["extmetadata"] | {k: {"value": v} for k, v in values.items()}
    }


def test_credito_sin_html():
    assert photos.credit(INFO) == {
        "author": "Ana Pérez", "license": "CC BY-SA 4.0",
        "license_url": "https://creativecommons.org/licenses/by-sa/4.0",
        "source": "https://commons.wikimedia.org/wiki/File:A.jpg",
    }  # fmt: skip


def test_solo_licencias_libres():
    for free in ("CC0", "Public domain", "CC BY 3.0", "CC BY-SA 2.0 de"):
        assert photos.credit(with_meta(LicenseShortName=free))
    for closed in ("CC BY-NC 4.0", "CC BY-ND 2.0", "Fair use", ""):
        assert photos.credit(with_meta(LicenseShortName=closed)) is None


def test_sin_autor_no_se_usa_si_la_licencia_exige_citarlo():
    assert photos.credit(with_meta(Artist="")) is None
    assert (
        photos.credit(with_meta(Artist="", LicenseShortName="CC0"))["author"] == "Autor desconocido"
    )


def test_solo_futbolistas():
    page = {"title": "X", "pageimage": "A.jpg", "description": "Brazilian footballer (born 2001)"}
    assert photos.is_player(page)
    assert not photos.is_player(page | {"description": "Topics referred to by the same term"})
    assert not photos.is_player({"title": "X", "description": "English footballer"})


def test_la_foto_elegida_a_mano_gana_a_la_de_wikipedia(monkeypatch, tmp_path):
    scorers = tmp_path / "players.json"
    scorers.write_text(
        json.dumps({"scorers": [{"id": 1, "name": "Ana"}, {"id": 2, "name": "Eva"}]})
    )
    monkeypatch.setattr(photos.players, "FILE", scorers)
    monkeypatch.setattr(photos, "FILE", tmp_path / "photos.json")
    monkeypatch.setattr(photos, "FOLDER", tmp_path / "players")
    monkeypatch.setattr(photos, "FILES", {"Ana": "Elegida.jpg"})
    monkeypatch.setattr(photos, "PAUSE", 0)

    def answer(request):
        if request.url.host == "upload.wikimedia.org":
            return httpx.Response(200, content=b"foto")
        titles = request.url.params["titles"].split("|")
        if request.url.host == "en.wikipedia.org":
            pages = [{"title": t, "pageimage": f"{t}.jpg", "description": "footballer"}
                     for t in titles]  # fmt: skip
        else:
            width = int(request.url.params["iiurlwidth"])
            pages = [{"title": t, "imageinfo": [INFO | {
                "descriptionurl": t, "thumbwidth": width, "thumbheight": 1000}]}
                for t in titles]  # fmt: skip
        return httpx.Response(200, json={"query": {"pages": pages}})

    with httpx.Client(transport=httpx.MockTransport(answer)) as client:
        assert photos.update(client) == (2, [])
    saved = json.loads((tmp_path / "photos.json").read_text(encoding="utf-8"))
    assert [(p["source"], p["ratio"]) for p in saved.values()] == [
        ("File:Elegida.jpg", 1.28), ("File:Eva.jpg", 0.5)]  # fmt: skip
