from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

import psycopg

ROOT = Path(__file__).resolve().parents[2]
MIGRATIONS = ROOT / "db" / "migrations"


def migrate(conn: psycopg.Connection) -> list[str]:
    """Aplica las migraciones pendientes, cada una completa o ninguna."""
    with conn.transaction():
        conn.execute("create schema if not exists internal")
        conn.execute(
            "create table if not exists internal.schema_migrations"
            " (name text primary key, applied_at timestamptz not null default now())"
        )
    done = {name for (name,) in conn.execute("select name from internal.schema_migrations")}
    applied = []
    for path in sorted(MIGRATIONS.glob("*.sql")):
        if path.name in done:
            continue
        with conn.transaction():
            conn.execute(path.read_text(encoding="utf-8"))
            conn.execute("insert into internal.schema_migrations (name) values (%s)", [path.name])
        applied.append(path.name)
    return applied


@dataclass
class Run:
    id: int
    rows: int | None = None


@contextmanager
def pipeline_run(conn: psycopg.Connection, job: str) -> Iterator[Run]:
    """Deja constancia de cada ejecucion. Exige autocommit: el registro sobrevive al fallo."""
    if not conn.autocommit:
        raise RuntimeError("pipeline_run necesita una conexion con autocommit")
    [run_id] = conn.execute(
        "insert into internal.pipeline_runs (job) values (%s) returning id", [job]
    ).fetchone()
    run = Run(run_id)
    try:
        yield run
    except BaseException as error:
        conn.execute(
            "update internal.pipeline_runs set status = 'failed', finished_at = now(), error = %s"
            " where id = %s",
            [f"{type(error).__name__}: {error}", run_id],
        )
        raise
    conn.execute(
        "update internal.pipeline_runs set status = 'ok', finished_at = now(), rows = %s"
        " where id = %s",
        [run.rows, run_id],
    )
