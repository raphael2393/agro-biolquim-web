-- =====================================================================
-- Asistente Agrobiolquim — tabla de sincronización en Supabase.
-- Ejecutar en: SQL Editor → New query. Puede ser el mismo proyecto de la
-- app de facturación. Se puede ejecutar de nuevo sin borrar datos.
--
-- * Una fila por registro (agricultor, aplicación, seguimiento, producto).
-- * Row Level Security: cada cuenta solo ve y modifica sus propios datos.
--   Todos los celulares que entren con la misma cuenta comparten los datos.
-- * servidor_at lo pone el servidor en cada cambio: es la marca que usan
--   los dispositivos para bajar solo lo nuevo.
-- * Los borrados se guardan como borrado = true para que lleguen a todos.
-- =====================================================================

create table if not exists public.asistente_registros (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  coleccion   text not null check (coleccion in ('agricultores', 'aplicaciones', 'seguimientos', 'productos')),
  datos       jsonb not null default '{}'::jsonb,
  borrado     boolean not null default false,
  servidor_at timestamptz not null default now()
);
create index if not exists asistente_registros_sync on public.asistente_registros (user_id, servidor_at);

create or replace function public.asistente_marcar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.servidor_at := clock_timestamp();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
  else
    new.user_id := old.user_id;   -- nadie puede pasarse un registro a otra cuenta
  end if;
  return new;
end $$;

drop trigger if exists asistente_marcar on public.asistente_registros;
create trigger asistente_marcar before insert or update on public.asistente_registros
  for each row execute function public.asistente_marcar();

alter table public.asistente_registros enable row level security;
drop policy if exists asistente_propios on public.asistente_registros;
create policy asistente_propios on public.asistente_registros
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Sin borrado físico desde la app (los borrados son marcas).
revoke delete on public.asistente_registros from anon, authenticated;
