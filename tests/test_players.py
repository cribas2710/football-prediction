import pytest

from futbol import players, teams

SCORER = {
    "player": {"id": 7, "name": "Erling Haaland", "lastName": "Haaland", "section": "Offence"},
    "team": {"name": "Manchester City FC"},
    "playedMatches": 16, "goals": 15, "assists": None, "penalties": 1,
}  # fmt: skip
TEAM = {"name": "Manchester City FC", "squad": [
    {"id": 7, "name": "Erling Haaland", "position": "Offence", "nationality": "Norway"},
    {"id": 8, "name": "Sin Posicion", "position": None},
]}  # fmt: skip


def test_une_nombres_de_club_y_deja_vacio_lo_que_falta():
    data = players.parse({"scorers": [SCORER]}, {"teams": [TEAM]})
    assert data["scorers"] == [{
        "id": 7, "name": "Erling Haaland", "team": "Manchester City", "position": "Offence",
        "played": 16, "goals": 15, "assists": None, "penalties": 1,
    }]  # fmt: skip


def test_plantilla_solo_con_posicion_conocida_y_sin_datos_personales():
    data = players.parse({"scorers": []}, {"teams": [TEAM]})
    assert data["squads"] == {
        "Manchester City": [{"id": 7, "name": "Erling Haaland", "position": "Offence"}]
    }


def test_club_desconocido_no_se_adivina():
    with pytest.raises(teams.UnknownTeams):
        players.parse({"scorers": []}, {"teams": [TEAM | {"name": "Club Nuevo"}]})
