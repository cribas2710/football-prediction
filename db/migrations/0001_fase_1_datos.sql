-- Fase 1: datos deportivos, trazabilidad de fuentes y cuotas.
-- `public` se puede leer desde la web; `internal` nunca.

create schema if not exists internal;
revoke all on schema internal from public, anon, authenticated;

-- Datos deportivos ---------------------------------------------------------

create table public.competitions (
  id      bigint generated always as identity primary key,
  code    text not null unique,
  name    text not null,
  country text not null,
  tier    int  not null check (tier > 0)
);

create table public.seasons (
  id             bigint generated always as identity primary key,
  competition_id bigint not null references public.competitions,
  label          text not null check (label ~ '^\d{4}-\d{2}$'),
  starts_on      date,
  ends_on        date,
  unique (competition_id, label)
);

create table public.teams (
  id         bigint generated always as identity primary key,
  name       text not null unique,
  short_name text,
  country    text
);

create table public.matches (
  id                  bigint generated always as identity primary key,
  season_id           bigint not null references public.seasons,
  matchday            int check (matchday > 0),
  home_team_id        bigint not null references public.teams,
  away_team_id        bigint not null references public.teams,
  kickoff_at          timestamptz not null,
  kickoff_precision   text not null check (kickoff_precision in ('day', 'time')),
  status              text not null check (status in
                        ('scheduled', 'live', 'finished', 'postponed', 'suspended', 'cancelled')),
  home_goals          int check (home_goals >= 0),
  away_goals          int check (away_goals >= 0),
  home_goals_ht       int check (home_goals_ht >= 0),
  away_goals_ht       int check (away_goals_ht >= 0),
  -- Desde cuando se puede usar el resultado sin mirar al futuro.
  result_available_at timestamptz,
  unique (season_id, home_team_id, away_team_id),
  check (home_team_id <> away_team_id),
  check (status <> 'finished' or
         (home_goals is not null and away_goals is not null and result_available_at is not null)),
  check (home_goals_ht <= home_goals and away_goals_ht <= away_goals)
);
create index on public.matches (kickoff_at);
create index on public.matches (home_team_id);
create index on public.matches (away_team_id);

-- Fuentes, equivalencias y calidad -----------------------------------------

create table internal.sources (
  id               bigint generated always as identity primary key,
  code             text not null unique,
  license_note     text not null,
  attribution_text text,
  may_store        boolean not null,
  may_publish      boolean not null
);

-- De que fuente salio cada marcador; permite detectar contradicciones.
create table internal.match_result_sources (
  match_id  bigint primary key references public.matches,
  source_id bigint not null references internal.sources
);
create index on internal.match_result_sources (source_id);

create table internal.match_changes (
  id          bigint generated always as identity primary key,
  match_id    bigint not null references public.matches,
  field       text not null,
  old_value   text,
  new_value   text,
  source_id   bigint not null references internal.sources,
  -- Falso cuando dos fuentes se contradicen: el dato no se cambio y hay que revisarlo.
  applied     boolean not null default true,
  detected_at timestamptz not null default now()
);
create index on internal.match_changes (match_id);
create index on internal.match_changes (source_id);

create table internal.raw_payloads (
  id         bigint generated always as identity primary key,
  source_id  bigint not null references internal.sources,
  endpoint   text not null,
  params     jsonb not null default '{}',
  payload    jsonb, -- vacio si la licencia no permite guardar la respuesta completa
  sha256     text not null,
  fetched_at timestamptz not null default now(),
  unique (source_id, endpoint, params, sha256)
);

create table internal.team_aliases (
  external_name text primary key,
  team_id       bigint not null references public.teams
);
create index on internal.team_aliases (team_id);

create table internal.alias_review_queue (
  id            bigint generated always as identity primary key,
  source_id     bigint not null references internal.sources,
  external_name text not null,
  status        text not null default 'pending' check (status in ('pending', 'resolved')),
  first_seen_at timestamptz not null default now(),
  unique (source_id, external_name)
);

create table internal.pipeline_runs (
  id          bigint generated always as identity primary key,
  job         text not null,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  status      text not null default 'running' check (status in ('running', 'ok', 'failed')),
  rows        int,
  error       text
);
create index on internal.pipeline_runs (job, started_at);

create table internal.quality_checks (
  id     bigint generated always as identity primary key,
  run_id bigint not null references internal.pipeline_runs,
  name   text not null,
  passed boolean not null,
  detail text
);
create index on internal.quality_checks (run_id);

create table internal.api_usage (
  source_id bigint not null references internal.sources,
  day       date not null,
  requests  int not null default 0,
  credits   int not null default 0,
  primary key (source_id, day)
);

-- Cuotas -------------------------------------------------------------------

-- Una fila por partido y ventana ya consultada: evita gastar creditos dos veces.
create table internal.odds_captures (
  match_id    bigint not null references public.matches,
  cutoff      text not null check (cutoff in ('T-24h', 'T-1h', 'manual')),
  market_set  text not null check (market_set in ('featured', 'btts')),
  captured_at timestamptz not null,
  prices      int not null,
  primary key (match_id, cutoff, market_set)
);

create table internal.odds_snapshots (
  id          bigint generated always as identity primary key,
  match_id    bigint not null references public.matches,
  bookmaker   text not null,
  market      text not null check (market in ('h2h', 'totals', 'btts')),
  line        numeric,
  outcome     text not null check (outcome in ('home', 'draw', 'away', 'over', 'under', 'yes', 'no')),
  price       numeric not null check (price > 1),
  captured_at timestamptz not null,
  source_id   bigint not null references internal.sources,
  unique nulls not distinct (match_id, bookmaker, market, line, outcome, captured_at)
);
create index on internal.odds_snapshots (source_id);

-- Permisos -----------------------------------------------------------------

do $$
declare t record;
begin
  for t in select schemaname, tablename from pg_tables where schemaname = 'internal'
           or (schemaname = 'public' and tablename in ('competitions', 'seasons', 'teams', 'matches'))
  loop
    execute format('alter table %I.%I enable row level security', t.schemaname, t.tablename);
    execute format('revoke all on %I.%I from public, anon, authenticated', t.schemaname, t.tablename);
    if t.schemaname = 'public' then
      execute format('grant select on public.%I to anon, authenticated', t.tablename);
      execute format('create policy lectura_publica on public.%I for select to anon, authenticated using (true)',
                     t.tablename);
    end if;
  end loop;
end $$;

-- Datos de referencia ------------------------------------------------------

insert into public.competitions (code, name, country, tier) values
  ('PL', 'Premier League', 'England', 1),
  ('ELC', 'Championship', 'England', 2);

insert into internal.sources (code, license_note, attribution_text, may_store, may_publish) values
  ('openfootball', 'CC0', null, true, true),
  ('football-data', 'Plan gratuito; exige atribucion visible. No se guarda la respuesta completa',
   'Football data provided by the Football-Data.org API', true, true),
  ('the-odds-api', 'Permite guardar y mostrar derivados; prohibe redistribuir las cuotas', null, true, false);
