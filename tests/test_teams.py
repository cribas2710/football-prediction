import json

import pytest

from futbol import openfootball as of
from futbol import teams


def test_variantes_del_mismo_club():
    aliases = teams.load_aliases()
    assert aliases["Manchester City"] == aliases["Manchester City FC"] == "Manchester City"
    assert aliases["AFC Bournemouth"] == "Bournemouth"


def test_nombre_desconocido_no_se_adivina(conn):
    teams.sync_aliases(conn)
    with pytest.raises(teams.UnknownTeams, match="Manchester Cty"):
        teams.resolve(conn, "openfootball", {"Arsenal FC", "Manchester Cty"})
    assert teams.pending(conn) == [("openfootball", "Manchester Cty")]


def test_resolver_devuelve_el_mismo_id_para_dos_variantes(conn):
    teams.sync_aliases(conn)
    ids = teams.resolve(conn, "openfootball", {"Everton FC", "Everton"})
    assert ids["Everton FC"] == ids["Everton"]


def test_sincronizar_dos_veces_no_duplica(conn):
    teams.sync_aliases(conn)
    first = conn.execute("select count(*) from teams").fetchone()
    teams.sync_aliases(conn)
    assert conn.execute("select count(*) from teams").fetchone() == first


def test_56_nombres_son_42_clubes(openfootball_dir):
    read = lambda path: json.loads((openfootball_dir / path).read_text(encoding="utf-8"))  # noqa: E731
    matches = [m for m in of.load_history(read) if m.competition == "PL"]
    matches += of.parse(read("2026-27/en.1.json"), "PL", "2026-27")
    names = {n for m in matches for n in (m.home, m.away)}
    aliases = teams.load_aliases()
    assert (len(names), len({aliases[n] for n in names})) == (56, 42)
