-- Metricas avanzadas por equipo y partido, de PitchAPI. La respuesta original es privada;
-- la web solo lee las cifras que muestra.

insert into internal.sources (code, license_note, attribution_text, may_store, may_publish) values
  ('pitchapi',
   'Sus terminos permiten cualquier uso, tambien comercial, sin exigir atribucion; no reclaman'
   ' propiedad sobre los datos ni dicen de donde salen. Revisar antes de cobrar',
   'PitchAPI (pitchapi.dev)', true, true);

create table internal.pitchapi_matches (
  match_id  bigint primary key references public.matches,
  advanced  jsonb not null,
  stats     jsonb not null,
  loaded_at timestamptz not null
);
alter table internal.pitchapi_matches enable row level security;
revoke all on internal.pitchapi_matches from public, anon, authenticated;

-- Un partido entra completo (los dos equipos y todas las cifras) o no entra.
create table public.team_match_metrics (
  match_id           bigint not null references public.matches,
  team_id            bigint not null references public.teams,
  xg                 double precision not null check (xg >= 0),
  xg_set_piece       double precision not null check (xg_set_piece >= 0),
  xg_on_target       double precision not null check (xg_on_target >= 0),
  possession         double precision not null check (possession between 0 and 100),
  field_tilt         double precision not null check (field_tilt between 0 and 100),
  -- PPDA = pases del rival / acciones defensivas. Por separado, para sumar la temporada.
  opponent_passes    int not null check (opponent_passes >= 0),
  defensive_actions  int not null check (defensive_actions > 0),
  progressive_passes int not null check (progressive_passes >= 0),
  direct_attacks     int not null check (direct_attacks >= 0),
  primary key (match_id, team_id)
);
create index on public.team_match_metrics (team_id);
alter table public.team_match_metrics enable row level security;
revoke all on public.team_match_metrics from public, anon, authenticated;
grant select on public.team_match_metrics to anon, authenticated;
create policy lectura_publica on public.team_match_metrics
  for select to anon, authenticated using (true);
