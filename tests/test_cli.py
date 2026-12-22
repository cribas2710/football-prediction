from datetime import UTC, datetime

import pytest

from futbol import cli


@pytest.mark.parametrize("month,year,expected", [
    (12, 2026, "2026-27"), (5, 2027, "2026-27"), (7, 2027, "2027-28"), (8, 2099, "2099-00")])
def test_temporada_actual(month, year, expected):
    assert cli.current_season(datetime(year, month, 1, tzinfo=UTC)) == expected


def test_las_claves_no_se_muestran(monkeypatch, capsys):
    monkeypatch.setenv("ODDS_API_KEY", "SECRETO")
    monkeypatch.setenv("DATABASE_URL", "")
    cli.run_command("keys")
    out = capsys.readouterr().out
    assert "ODDS_API_KEY: configurada" in out and "DATABASE_URL: FALTA" in out
    assert "SECRETO" not in out


@pytest.mark.parametrize("url", [
    "https://SECRETO.supabase.co", "SECRETO", "postgresql://u:SECRETO@h:x/db"])
def test_direccion_invalida_se_explica_sin_mostrarla(monkeypatch, url):
    monkeypatch.setenv("DATABASE_URL", url)
    with pytest.raises(cli.ConfigError, match="Session pooler") as error:
        cli.run_command("migrate")
    assert "SECRETO" not in str(error.value)
