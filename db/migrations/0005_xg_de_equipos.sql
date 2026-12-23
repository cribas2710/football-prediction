-- xG por equipo y partido, solo para entrenar el modelo en prueba. La fuente no publica una
-- licencia: se queda en la zona privada y no se muestra en la web.

insert into internal.sources (code, license_note, attribution_text, may_store, may_publish) values
  ('ben-griffis',
   'Archivos publicos sin licencia declarada (github.com/griffisben/Post_Match_App). Uso interno;'
   ' pedir permiso antes de publicar sus cifras',
   'Ben Griffis (@BeGriffis)', true, false);

create table internal.team_match_stats (
  match_id  bigint not null references public.matches,
  team_id   bigint not null references public.teams,
  source_id bigint not null references internal.sources,
  xg        double precision not null check (xg >= 0),
  -- Fila original completa: PPDA, Field Tilt y demas.
  stats     jsonb not null,
  loaded_at timestamptz not null,
  primary key (match_id, team_id)
);
create index on internal.team_match_stats (team_id);
create index on internal.team_match_stats (source_id);
alter table internal.team_match_stats enable row level security;
revoke all on internal.team_match_stats from public, anon, authenticated;
