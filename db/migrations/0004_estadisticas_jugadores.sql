-- Estadisticas avanzadas de jugador. El detalle por partido es privado: la fuente no aclara
-- los permisos de sus propias fuentes. La web solo lee los totales de la temporada.

insert into internal.sources (code, license_note, attribution_text, may_store, may_publish) values
  ('fpl-core-insights',
   'El autor permite usar los datos en webs y pide un enlace; no aclara los permisos de FPL y demas origenes.'
   ' Solo totales y graficas, sin redistribuir el original. Sustituir antes de cobrar',
   'FPL-Core-Insights (github.com/olbauday/FPL-Core-Insights)', true, false);

create table internal.player_match_stats (
  match_id    bigint not null references public.matches,
  -- Codigo de la Premier League: no cambia de una temporada a otra.
  player_code int    not null,
  -- Fila original sin los campos vacios.
  stats       jsonb  not null,
  loaded_at   timestamptz not null,
  primary key (match_id, player_code)
);
alter table internal.player_match_stats enable row level security;
revoke all on internal.player_match_stats from public, anon, authenticated;

create table public.player_stats (
  season_id        bigint not null references public.seasons,
  player_code      int    not null,
  -- Id de football-data.org, para la foto y la ficha. Nulo si no se pudo identificar.
  football_data_id bigint,
  name             text   not null,
  position         text   not null,
  team_id          bigint not null references public.teams,
  played           int    not null check (played > 0),
  minutes          int    not null check (minutes > 0),
  goals            int    not null check (goals >= 0),
  penalties        int    not null check (penalties between 0 and goals),
  assists          int    not null check (assists >= 0),
  shots            int    not null check (shots >= 0),
  shots_on_target  int    not null check (shots_on_target between 0 and shots),
  chances_created  int    not null check (chances_created >= 0),
  xg               double precision not null check (xg >= 0),
  xa               double precision not null check (xa >= 0),
  -- Inicio del ultimo partido incluido.
  through          timestamptz not null,
  primary key (season_id, player_code),
  unique (season_id, football_data_id)
);
create index on public.player_stats (team_id);
alter table public.player_stats enable row level security;
revoke all on public.player_stats from public, anon, authenticated;
grant select on public.player_stats to anon, authenticated;
create policy lectura_publica on public.player_stats for select to anon, authenticated using (true);
