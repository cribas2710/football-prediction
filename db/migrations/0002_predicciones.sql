-- Fase 2: predicciones en vivo que no se pueden editar, borrar ni crear tarde.

create table public.model_versions (
  id         bigint generated always as identity primary key,
  name       text not null,
  version    text not null,
  params     jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (name, version)
);

create table public.match_predictions (
  id                    bigint generated always as identity primary key,
  match_id              bigint not null references public.matches,
  model_version_id      bigint not null references public.model_versions,
  cutoff                text not null check (cutoff in ('T-24h', 'T-1h')),
  kickoff_at_prediction timestamptz not null,
  created_at            timestamptz not null,
  -- Ultimo resultado que el modelo conocia.
  trained_until         timestamptz not null,
  git_commit            text,
  p_home                double precision not null check (p_home between 0 and 1),
  p_draw                double precision not null check (p_draw between 0 and 1),
  p_away                double precision not null check (p_away between 0 and 1),
  p_over25              double precision check (p_over25 between 0 and 1),
  p_btts                double precision check (p_btts between 0 and 1),
  lambda_home           double precision check (lambda_home > 0),
  lambda_away           double precision check (lambda_away > 0),
  score_matrix          jsonb,
  unique (match_id, model_version_id, cutoff, kickoff_at_prediction),
  check (abs(p_home + p_draw + p_away - 1) < 0.001),
  check (trained_until <= created_at)
);
create index on public.match_predictions (model_version_id);

-- La hora la pone la base, no el programa.
create function internal.check_prediction() returns trigger
language plpgsql set search_path = '' as $$
declare kickoff timestamptz;
begin
  new.created_at := clock_timestamp();
  select kickoff_at into kickoff from public.matches where id = new.match_id;
  if new.created_at >= kickoff then
    raise exception 'El partido % ya ha empezado', new.match_id;
  end if;
  if new.kickoff_at_prediction <> kickoff then
    raise exception 'La hora prevista del partido % no coincide', new.match_id;
  end if;
  return new;
end $$;
create trigger check_prediction before insert on public.match_predictions
  for each row execute function internal.check_prediction();

create function internal.reject_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'El historial de predicciones es inalterable';
end $$;
create trigger immutable before update or delete or truncate on public.match_predictions
  for each statement execute function internal.reject_change();
create trigger immutable before update or delete or truncate on public.model_versions
  for each statement execute function internal.reject_change();

revoke all on function internal.check_prediction(), internal.reject_change() from public;

do $$
declare t text;
begin
  foreach t in array array['model_versions', 'match_predictions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy lectura_publica on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;
