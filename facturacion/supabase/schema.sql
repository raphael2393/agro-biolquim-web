-- =====================================================================
-- Agrobiolquim — Facturación y Plantulación
-- Esquema para Supabase (PostgreSQL). Ejecutar en: SQL Editor → New query.
--
-- * Cada fila pertenece a una cuenta (user_id = auth.uid()).
-- * Row Level Security: cada cuenta solo ve y modifica sus propios datos.
-- * Los consecutivos se asignan en el servidor, dentro de una transacción
--   con bloqueo de fila, por lo que no se repiten aunque se trabaje desde
--   varios dispositivos a la vez.
-- * Los documentos no se pueden borrar ni cambiar de número: se anulan.
-- =====================================================================

create table if not exists public.configuracion (
  user_id     uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  datos       jsonb not null default '{}'::jsonb,
  actualizado timestamptz not null default now()
);

create table if not exists public.clientes (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  datos       jsonb not null,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists public.productos (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  datos       jsonb not null,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists public.consecutivos (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  serie     text not null check (serie in ('venta', 'anticipo')),
  siguiente integer not null default 10000 check (siguiente >= 10000),
  primary key (user_id, serie)
);

create table if not exists public.documentos (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  serie       text not null check (serie in ('venta', 'anticipo')),
  numero      integer not null check (numero >= 10000),
  datos       jsonb not null,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  unique (user_id, serie, numero)
);

create index if not exists clientes_user_idx   on public.clientes (user_id);
create index if not exists productos_user_idx  on public.productos (user_id);
create index if not exists documentos_user_idx on public.documentos (user_id, serie, numero);

-- ---------------------------------------------------------------------
-- Seguridad por filas
-- ---------------------------------------------------------------------
alter table public.configuracion enable row level security;
alter table public.clientes      enable row level security;
alter table public.productos     enable row level security;
alter table public.consecutivos  enable row level security;
alter table public.documentos    enable row level security;

drop policy if exists configuracion_propia on public.configuracion;
create policy configuracion_propia on public.configuracion
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists clientes_propios on public.clientes;
create policy clientes_propios on public.clientes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists productos_propios on public.productos;
create policy productos_propios on public.productos
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Consecutivos: solo lectura desde la aplicación; se modifican por funciones.
drop policy if exists consecutivos_lectura on public.consecutivos;
create policy consecutivos_lectura on public.consecutivos
  for select to authenticated using (user_id = auth.uid());

-- Documentos: leer y actualizar los propios. Sin INSERT ni DELETE directos:
-- se crean con crear_documento() y se restauran con restaurar_documentos().
drop policy if exists documentos_lectura on public.documentos;
create policy documentos_lectura on public.documentos
  for select to authenticated using (user_id = auth.uid());
drop policy if exists documentos_edicion on public.documentos;
create policy documentos_edicion on public.documentos
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Al editar un documento guardado, su serie, número y dueño no cambian.
create or replace function public.proteger_numero() returns trigger
language plpgsql as $$
begin
  new.user_id := old.user_id;
  new.serie   := old.serie;
  new.numero  := old.numero;
  new.datos   := jsonb_set(new.datos, '{numero}', to_jsonb(old.numero));
  new.actualizado := now();
  return new;
end $$;

drop trigger if exists documentos_proteger_numero on public.documentos;
create trigger documentos_proteger_numero before update on public.documentos
  for each row execute function public.proteger_numero();

-- ---------------------------------------------------------------------
-- Consecutivos
-- ---------------------------------------------------------------------
create or replace function public.ver_siguiente_consecutivo(p_serie text) returns integer
language sql stable security definer set search_path = public as $$
  select greatest(
    coalesce((select siguiente from consecutivos where user_id = auth.uid() and serie = p_serie), 10000),
    coalesce((select max(numero) + 1 from documentos where user_id = auth.uid() and serie = p_serie), 10000)
  );
$$;

create or replace function public.crear_documento(p_id uuid, p_serie text, p_datos jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_num  integer;
begin
  if v_user is null then raise exception 'Debe iniciar sesión.'; end if;
  if p_serie not in ('venta', 'anticipo') then raise exception 'Serie no válida: %', p_serie; end if;

  insert into consecutivos (user_id, serie) values (v_user, p_serie) on conflict do nothing;
  -- Bloqueo de fila: dos dispositivos que guardan al mismo tiempo esperan su turno.
  select siguiente into v_num from consecutivos where user_id = v_user and serie = p_serie for update;
  select greatest(v_num, coalesce(max(numero) + 1, 10000)) into v_num
    from documentos where user_id = v_user and serie = p_serie;

  insert into documentos (id, user_id, serie, numero, datos)
  values (p_id, v_user, p_serie, v_num, jsonb_set(p_datos, '{numero}', to_jsonb(v_num)));

  update consecutivos set siguiente = v_num + 1 where user_id = v_user and serie = p_serie;
  return v_num;
end $$;

-- Restaura documentos desde un respaldo, conservando su número.
-- Si un número ya pertenece a otro documento, la restauración falla completa.
create or replace function public.restaurar_documentos(p_docs jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  d jsonb;
  n integer := 0;
begin
  if v_user is null then raise exception 'Debe iniciar sesión.'; end if;
  for d in select * from jsonb_array_elements(p_docs) loop
    if exists (select 1 from documentos where id = (d->>'id')::uuid and user_id <> v_user) then
      raise exception 'El documento % pertenece a otra cuenta.', d->>'id';
    end if;
    insert into documentos (id, user_id, serie, numero, datos)
    values ((d->>'id')::uuid, v_user, d->>'serie', (d->>'numero')::integer, d->'datos')
    on conflict (id) do update set datos = excluded.datos;
    n := n + 1;
  end loop;
  insert into consecutivos (user_id, serie, siguiente)
    select v_user, serie, max(numero) + 1 from documentos where user_id = v_user group by serie
  on conflict (user_id, serie) do update set siguiente = greatest(consecutivos.siguiente, excluded.siguiente);
  return n;
end $$;

revoke all on function public.crear_documento(uuid, text, jsonb) from public, anon;
revoke all on function public.restaurar_documentos(jsonb) from public, anon;
revoke all on function public.ver_siguiente_consecutivo(text) from public, anon;
grant execute on function public.crear_documento(uuid, text, jsonb) to authenticated;
grant execute on function public.restaurar_documentos(jsonb) to authenticated;
grant execute on function public.ver_siguiente_consecutivo(text) to authenticated;
