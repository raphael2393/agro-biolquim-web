\set ON_ERROR_STOP 1
\set R '11111111-1111-1111-1111-111111111111'
\set A '22222222-2222-2222-2222-222222222222'
\set L '33333333-3333-3333-3333-333333333333'
create or replace function pg_temp.como(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', u, false); end $$;
set role authenticated;
-- Rafael y Ana registran datos por separado
select pg_temp.como(:'R');
insert into asistente_registros (id, coleccion, datos) values ('aaaaaaaa-0000-0000-0000-000000000001','agricultores','{"nombre":"José"}');
select pg_temp.como(:'A');
insert into asistente_registros (id, coleccion, datos) values ('aaaaaaaa-0000-0000-0000-000000000002','agricultores','{"nombre":"María"}');
select count(*) = 1 as ana_ve_solo_lo_suyo from asistente_registros;
-- Ana no puede apropiarse ni ver lo de Rafael
update asistente_registros set datos='{"x":1}' where id='aaaaaaaa-0000-0000-0000-000000000001';
select pg_temp.como(:'R');
select datos->>'nombre' = 'José' as rafael_intacto from asistente_registros where id='aaaaaaaa-0000-0000-0000-000000000001';
-- Colección inválida rechazada
do $$ begin insert into asistente_registros (id, coleccion) values (gen_random_uuid(),'otra'); raise exception 'debía fallar'; exception when check_violation then null; end $$;
-- Borrado físico prohibido
do $$ begin delete from asistente_registros; raise exception 'debía fallar'; exception when insufficient_privilege then null; end $$;
-- Rafael crea el equipo
select (asistente_crear_equipo('Agrobiolquim Norte','Ing. Rafael Patiño')->>'rol') = 'admin' as creo_equipo;
select codigo from asistente_equipos \gset
-- Ana se une con el código
select pg_temp.como(:'A');
select (asistente_unirse_equipo(lower(:'codigo'),'Ing. Ana Ruiz')->>'rol') = 'ingeniero' as ana_unida;
select count(*) = 2 as ana_ve_equipo from asistente_registros;
-- Ana edita el agricultor de Rafael (equipo), el dueño no cambia
update asistente_registros set datos='{"nombre":"José Pérez"}' where id='aaaaaaaa-0000-0000-0000-000000000001';
-- Upsert como lo hace la app
insert into asistente_registros (id, coleccion, datos, borrado) values ('aaaaaaaa-0000-0000-0000-000000000001','agricultores','{"nombre":"José P."}', false)
  on conflict (id) do update set datos = excluded.datos, borrado = excluded.borrado;
select pg_temp.como(:'R');
select user_id = :'R'::uuid and datos->>'nombre' = 'José P.' as edicion_en_equipo from asistente_registros where id='aaaaaaaa-0000-0000-0000-000000000001';
select count(*) = 2 as admin_ve_miembros from asistente_miembros;
-- Luis (sin equipo) no ve nada del equipo, ni equipos ni miembros
select pg_temp.como(:'L');
select (select count(*) from asistente_registros) = 0 and (select count(*) from asistente_miembros) = 0 and (select count(*) from asistente_equipos) = 0 as luis_aislado;
do $$ begin perform asistente_quitar_miembro('22222222-2222-2222-2222-222222222222'); raise exception 'debía fallar'; exception when raise_exception then if sqlerrm like 'debía%' then raise; end if; end $$;
do $$ begin perform asistente_unirse_equipo('ZZZZZZ','x'); raise exception 'debía fallar'; exception when raise_exception then if sqlerrm not like 'Código%' then raise; end if; end $$;
-- Insertar directo en miembros prohibido
do $$ begin insert into asistente_miembros (user_id, equipo_id, rol) select '33333333-3333-3333-3333-333333333333', id, 'admin' from asistente_equipos; raise exception 'debía fallar'; exception when insufficient_privilege then null; end $$;
-- Rafael no puede salir mientras Ana esté; la quita; Ana conserva lo suyo, el equipo también
select pg_temp.como(:'R');
do $$ begin perform asistente_salir_equipo(); raise exception 'debía fallar'; exception when raise_exception then if sqlerrm not like 'Es el administrador%' then raise; end if; end $$;
select asistente_quitar_miembro(:'A');
select count(*) = 2 as admin_conserva_datos from asistente_registros;
select pg_temp.como(:'A');
select count(*) = 1 as ana_solo_lo_suyo from asistente_registros;
select asistente_mi_membresia() is null as ana_sin_equipo;
-- servidor_at crece en cada cambio
select pg_temp.como(:'R');
select servidor_at as t1 from asistente_registros where id='aaaaaaaa-0000-0000-0000-000000000001' \gset
update asistente_registros set borrado = true where id='aaaaaaaa-0000-0000-0000-000000000001';
select servidor_at > :'t1'::timestamptz as servidor_at_avanza from asistente_registros where id='aaaaaaaa-0000-0000-0000-000000000001';
select asistente_salir_equipo();
select (select count(*) from asistente_equipos) = 0 as equipo_eliminado;
