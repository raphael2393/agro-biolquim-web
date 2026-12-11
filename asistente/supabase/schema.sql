-- =====================================================================
-- Asistente Agrobiolquim — base de datos en Supabase.
-- Ejecutar en: SQL Editor → New query. Puede ser el mismo proyecto de la
-- app de facturación. Se puede ejecutar de nuevo sin borrar datos.
--
-- * asistente_registros: una fila por registro (agricultor, aplicación,
--   seguimiento, producto, foto). servidor_at lo pone el servidor en cada
--   cambio: los dispositivos bajan solo lo nuevo. Los borrados son marcas.
-- * Equipos: un administrador crea el equipo y comparte un código; los
--   ingenieros que entran con ese código comparten agricultores, productos
--   y aplicaciones, y el administrador ve el trabajo de todos.
-- * Row Level Security: cada cuenta ve sus registros y los de su equipo.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Equipos ----------
create table if not exists public.asistente_equipos (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null check (length(trim(nombre)) between 2 and 80),
  codigo     text not null unique,
  creado_por uuid not null default auth.uid() references auth.users(id) on delete cascade,
  creado     timestamptz not null default now()
);

create table if not exists public.asistente_miembros (
  user_id   uuid primary key references auth.users(id) on delete cascade,  -- una persona, un equipo
  equipo_id uuid not null references public.asistente_equipos(id) on delete cascade,
  rol       text not null check (rol in ('admin', 'ingeniero')),
  nombre    text not null default '',
  correo    text not null default '',
  unido     timestamptz not null default now()
);
create index if not exists asistente_miembros_equipo on public.asistente_miembros (equipo_id);

create or replace function public.asistente_mi_equipo() returns uuid
language sql stable security definer set search_path = public as $$
  select equipo_id from public.asistente_miembros where user_id = auth.uid()
$$;

-- ---------- Registros ----------
create table if not exists public.asistente_registros (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  coleccion   text not null,
  datos       jsonb not null default '{}'::jsonb,
  borrado     boolean not null default false,
  servidor_at timestamptz not null default now()
);
alter table public.asistente_registros add column if not exists equipo_id uuid references public.asistente_equipos(id) on delete set null;
alter table public.asistente_registros drop constraint if exists asistente_registros_coleccion_check;
alter table public.asistente_registros add constraint asistente_registros_coleccion_check
  check (coleccion in ('agricultores', 'aplicaciones', 'seguimientos', 'productos', 'fotos'));
create index if not exists asistente_registros_sync on public.asistente_registros (user_id, servidor_at);
create index if not exists asistente_registros_equipo on public.asistente_registros (equipo_id, servidor_at);

create or replace function public.asistente_marcar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.servidor_at := clock_timestamp();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.equipo_id := public.asistente_mi_equipo();
  else
    new.user_id := old.user_id;                                         -- el dueño no cambia
    new.equipo_id := coalesce(old.equipo_id, public.asistente_mi_equipo()); -- ni se saca de su equipo
    new.coleccion := old.coleccion;
  end if;
  return new;
end $$;

drop trigger if exists asistente_marcar on public.asistente_registros;
create trigger asistente_marcar before insert or update on public.asistente_registros
  for each row execute function public.asistente_marcar();

-- ---------- Seguridad por filas ----------
alter table public.asistente_registros enable row level security;
alter table public.asistente_equipos enable row level security;
alter table public.asistente_miembros enable row level security;

drop policy if exists asistente_propios on public.asistente_registros;
drop policy if exists asistente_visibles on public.asistente_registros;
create policy asistente_visibles on public.asistente_registros
  for all to authenticated
  using (user_id = auth.uid() or (equipo_id is not null and equipo_id = public.asistente_mi_equipo()))
  with check (user_id = auth.uid() or (equipo_id is not null and equipo_id = public.asistente_mi_equipo()));

drop policy if exists asistente_equipo_ver on public.asistente_equipos;
create policy asistente_equipo_ver on public.asistente_equipos
  for select to authenticated using (id = public.asistente_mi_equipo());

drop policy if exists asistente_miembros_ver on public.asistente_miembros;
create policy asistente_miembros_ver on public.asistente_miembros
  for select to authenticated using (equipo_id = public.asistente_mi_equipo());

-- Equipos y miembros solo se cambian con las funciones de abajo; los registros no se borran (son marcas).
revoke insert, update, delete on public.asistente_equipos, public.asistente_miembros from anon, authenticated;
revoke delete on public.asistente_registros from anon, authenticated;
revoke all on public.asistente_registros, public.asistente_equipos, public.asistente_miembros from anon;
grant select, insert, update on public.asistente_registros to authenticated;
grant select on public.asistente_equipos, public.asistente_miembros to authenticated;

-- ---------- Funciones del equipo ----------
create or replace function public.asistente_crear_equipo(p_nombre text, p_mi_nombre text)
returns json language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_codigo text; v_correo text;
begin
  if auth.uid() is null then raise exception 'Inicie sesión primero'; end if;
  if exists (select 1 from asistente_miembros where user_id = auth.uid()) then
    raise exception 'Ya pertenece a un equipo: salga de él antes de crear otro';
  end if;
  loop
    v_codigo := upper(substr(translate(encode(gen_random_bytes(8), 'base64'), '+/=O0I1l', ''), 1, 6));
    exit when length(v_codigo) = 6 and not exists (select 1 from asistente_equipos where codigo = v_codigo);
  end loop;
  select email into v_correo from auth.users where id = auth.uid();
  insert into asistente_equipos (nombre, codigo, creado_por) values (trim(p_nombre), v_codigo, auth.uid()) returning id into v_id;
  insert into asistente_miembros (user_id, equipo_id, rol, nombre, correo) values (auth.uid(), v_id, 'admin', coalesce(p_mi_nombre, ''), coalesce(v_correo, ''));
  update asistente_registros set equipo_id = v_id where user_id = auth.uid() and equipo_id is null;
  return json_build_object('id', v_id, 'nombre', trim(p_nombre), 'codigo', v_codigo, 'rol', 'admin');
end $$;

create or replace function public.asistente_unirse_equipo(p_codigo text, p_mi_nombre text)
returns json language plpgsql security definer set search_path = public as $$
declare v_eq asistente_equipos; v_correo text;
begin
  if auth.uid() is null then raise exception 'Inicie sesión primero'; end if;
  if exists (select 1 from asistente_miembros where user_id = auth.uid()) then
    raise exception 'Ya pertenece a un equipo: salga de él antes de unirse a otro';
  end if;
  select * into v_eq from asistente_equipos where codigo = upper(trim(p_codigo));
  if v_eq.id is null then raise exception 'Código de equipo no encontrado'; end if;
  select email into v_correo from auth.users where id = auth.uid();
  insert into asistente_miembros (user_id, equipo_id, rol, nombre, correo) values (auth.uid(), v_eq.id, 'ingeniero', coalesce(p_mi_nombre, ''), coalesce(v_correo, ''));
  update asistente_registros set equipo_id = v_eq.id where user_id = auth.uid() and equipo_id is null;
  return json_build_object('id', v_eq.id, 'nombre', v_eq.nombre, 'codigo', v_eq.codigo, 'rol', 'ingeniero');
end $$;

create or replace function public.asistente_mi_membresia()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('id', e.id, 'nombre', e.nombre, 'codigo', e.codigo, 'rol', m.rol)
  from asistente_miembros m join asistente_equipos e on e.id = m.equipo_id where m.user_id = auth.uid()
$$;

create or replace function public.asistente_actualizar_nombre(p_mi_nombre text)
returns void language sql security definer set search_path = public as $$
  update asistente_miembros set nombre = coalesce(p_mi_nombre, '') where user_id = auth.uid()
$$;

create or replace function public.asistente_salir_equipo()
returns void language plpgsql security definer set search_path = public as $$
declare v_m asistente_miembros;
begin
  select * into v_m from asistente_miembros where user_id = auth.uid();
  if v_m.user_id is null then return; end if;
  if v_m.rol = 'admin' and exists (select 1 from asistente_miembros where equipo_id = v_m.equipo_id and user_id <> auth.uid()) then
    raise exception 'Es el administrador: quite primero a los demás miembros';
  end if;
  delete from asistente_miembros where user_id = auth.uid();
  if v_m.rol = 'admin' then delete from asistente_equipos where id = v_m.equipo_id; end if;
end $$;

create or replace function public.asistente_quitar_miembro(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_eq uuid;
begin
  select equipo_id into v_eq from asistente_miembros where user_id = auth.uid() and rol = 'admin';
  if v_eq is null then raise exception 'Solo el administrador puede quitar miembros'; end if;
  if p_user = auth.uid() then raise exception 'Use «Salir del equipo»'; end if;
  delete from asistente_miembros where user_id = p_user and equipo_id = v_eq;  -- sus registros quedan en el equipo
end $$;

revoke all on function public.asistente_crear_equipo(text, text), public.asistente_unirse_equipo(text, text), public.asistente_mi_membresia(),
  public.asistente_actualizar_nombre(text), public.asistente_salir_equipo(), public.asistente_quitar_miembro(uuid), public.asistente_mi_equipo() from public, anon;
grant execute on function public.asistente_crear_equipo(text, text), public.asistente_unirse_equipo(text, text), public.asistente_mi_membresia(),
  public.asistente_actualizar_nombre(text), public.asistente_salir_equipo(), public.asistente_quitar_miembro(uuid), public.asistente_mi_equipo() to authenticated;
