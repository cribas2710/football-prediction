-- Fase 3: probabilidades para la web. Se recalculan cada dia, por eso van aparte del
-- historial oficial (match_predictions), que es inalterable.

create table public.forecasts (
  match_id     bigint primary key references public.matches,
  -- preview: partido por jugar. replay: partido terminado, calculado despues con lo que
  -- se sabia 24 horas antes. Un replay nunca cuenta como prediccion en vivo.
  kind         text not null check (kind in ('preview', 'replay')),
  p_home       double precision not null,
  p_draw       double precision not null,
  p_away       double precision not null,
  p_over25     double precision not null,
  p_btts       double precision not null,
  lambda_home  double precision not null,
  lambda_away  double precision not null,
  score_matrix jsonb not null,
  computed_at  timestamptz not null default now()
);

alter table public.forecasts enable row level security;
revoke all on public.forecasts from public, anon, authenticated;
grant select on public.forecasts to anon, authenticated;
create policy lectura_publica on public.forecasts for select to anon, authenticated using (true);
