import os
import sys
from pathlib import Path
from urllib.parse import urlsplit
from uuid import uuid4

import psycopg
import pytest

from futbol import db


@pytest.fixture(scope="session")
def database_url():
    """Base vacia en un PostgreSQL real: el de CI, o uno local reutilizable."""
    server = None
    if not (admin := os.environ.get("TEST_DATABASE_URL")):
        import pgserver

        server = pgserver.get_server(Path(sys.prefix) / "pg-pruebas", cleanup_mode="stop")
        admin = server.get_uri()
    name = f"pruebas_{uuid4().hex[:12]}"
    with psycopg.connect(admin, autocommit=True) as conn:
        conn.execute(f"create database {name}")
        yield urlsplit(admin)._replace(path=f"/{name}").geturl()
        conn.execute(f"drop database {name} with (force)")
    if server:
        server.cleanup()


@pytest.fixture(scope="session")
def migrated_url(database_url):
    with psycopg.connect(database_url, autocommit=True) as conn:
        for role in ("anon", "authenticated"):  # Supabase ya los trae
            conn.execute(
                f"do $$ begin create role {role}; exception when duplicate_object then null; end $$"
            )
        # Supabase concede todo por defecto: la migracion debe revocarlo.
        conn.execute("alter default privileges in schema public grant all on tables to anon")
    with psycopg.connect(database_url) as conn:
        db.migrate(conn)
    return database_url


@pytest.fixture
def conn(migrated_url):
    """Cada prueba se deshace al terminar."""
    with psycopg.connect(migrated_url) as connection:
        yield connection
        connection.rollback()


@pytest.fixture(scope="session")
def openfootball_dir():
    path = os.environ.get("OPENFOOTBALL_DIR")
    if not path:
        pytest.skip("OPENFOOTBALL_DIR no definido")
    return Path(path)
