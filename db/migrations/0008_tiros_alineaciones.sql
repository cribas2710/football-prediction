-- Tiros, alineaciones y jugadores de cada partido, de PitchAPI.

alter table internal.pitchapi_matches
  add column shots jsonb, add column lineups jsonb, add column players jsonb;

create table public.footballers (
  id          text primary key,
  name        text not null,
  -- Codigo en player_stats. Vacio si no esta claro quien es: nunca se adivina.
  player_code int
);

create table public.match_lineups (
  match_id  bigint not null references public.matches,
  team_id   bigint not null references public.teams,
  formation text not null,
  coach     text,
  primary key (match_id, team_id)
);

create table public.match_players (
  match_id      bigint not null references public.matches,
  team_id       bigint not null references public.teams,
  footballer_id text not null references public.footballers,
  number        int,
  starter       boolean not null,
  captain       boolean not null,
  -- De 0 a 1. x: de su porteria a la rival. y: de su izquierda a su derecha. Solo titulares.
  x             double precision check (x between 0 and 1),
  y             double precision check (y between 0 and 1),
  played        boolean not null,
  minutes       int check (minutes >= 0),
  assists       int check (assists >= 0),
  xa            double precision check (xa >= 0),
  goals         int not null check (goals >= 0),
  shots         int not null check (shots >= goals),
  xg            double precision not null check (xg >= 0),
  primary key (match_id, footballer_id),
  check (not starter or (x is not null and y is not null and played))
);
create index on public.match_players (team_id);
create index on public.match_players (footballer_id);

create table public.match_shots (
  match_id      bigint not null references public.matches,
  number        int not null,
  team_id       bigint not null references public.teams,
  footballer_id text not null references public.footballers,
  minute        int not null,
  added         int,
  -- En metros, con el equipo que tira atacando hacia x = 105. En propia puerta, x es cercana a 0.
  x             double precision not null check (x between 0 and 105),
  y             double precision not null check (y between 0 and 68),
  xg            double precision not null check (xg between 0 and 1),
  outcome       text not null check (outcome in ('goal', 'saved', 'blocked', 'missed', 'post')),
  body          text not null,
  situation     text not null,
  own_goal      boolean not null,
  primary key (match_id, number)
);
create index on public.match_shots (team_id);
create index on public.match_shots (footballer_id);

do $$
declare t text;
begin
  foreach t in array array['footballers', 'match_lineups', 'match_players', 'match_shots'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy lectura_publica on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;
