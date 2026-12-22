import psycopg
import pytest

from futbol import db


def test_migrar_dos_veces_no_repite_nada(conn):
    assert db.migrate(conn) == []


@pytest.mark.parametrize("table", ["competitions", "seasons", "teams", "matches"])
def test_anonimo_lee_public(conn, table):
    conn.execute("set local role anon")
    conn.execute(f"select * from public.{table}")


@pytest.mark.parametrize("table", ["odds_snapshots", "sources", "raw_payloads"])
def test_anonimo_no_lee_internal(conn, table):
    conn.execute("set local role anon")
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        conn.execute(f"select * from internal.{table}")


def test_anonimo_no_escribe_en_public(conn):
    conn.execute("set local role anon")
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        conn.execute("insert into public.teams (name) values ('Falso')")


def test_todas_las_tablas_tienen_rls(conn):
    rows = conn.execute(
        "select schemaname, tablename from pg_tables"
        " where schemaname in ('public', 'internal') and not rowsecurity"
    ).fetchall()
    assert rows == []


def test_run_registra_exito_y_fallo(migrated_url):
    with psycopg.connect(migrated_url, autocommit=True) as conn:
        with db.pipeline_run(conn, "prueba-ok") as run:
            run.rows = 3
        with pytest.raises(ValueError):
            with db.pipeline_run(conn, "prueba-mal"):
                raise ValueError("motivo")
        rows = conn.execute(
            "select job, status, rows, error from internal.pipeline_runs"
            " where job like 'prueba-%' order by id"
        ).fetchall()
        conn.execute("delete from internal.pipeline_runs where job like 'prueba-%'")
    assert rows == [
        ("prueba-ok", "ok", 3, None), ("prueba-mal", "failed", None, "ValueError: motivo")]
