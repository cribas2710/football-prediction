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
