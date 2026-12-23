-- Fuerza actual de cada equipo de la temporada, segun nuestro Elo. Se recalcula con `futbol publish`.
create table public.team_ratings (
  team_id     bigint primary key references public.teams,
  elo         double precision not null,
  computed_at timestamptz not null
);
alter table public.team_ratings enable row level security;
revoke all on public.team_ratings from public, anon, authenticated;
grant select on public.team_ratings to anon, authenticated;
create policy lectura_publica on public.team_ratings for select to anon, authenticated using (true);
