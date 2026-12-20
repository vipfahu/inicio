-- Programas de asignatura: edición limitada por programa (20-12-2026, a pedido del propietario).
-- Antes bastaba puede_editar('asignaturas') para editar los 16 programas. Ahora hace falta, además, tener asignado el programa
-- en pa_editores (por correo, así vale también para invitaciones aún sin cuenta). Los administradores generales editan todo.
-- Las asignaciones se hacen desde la página («Editores por programa», solo administración general); no se guardan correos aquí.
-- Funciones compartidas (puede_editar, nivel_en, es_admin_general) y cf_programas no se modifican.
begin;

create table public.pa_editores (
  correo   text   not null check (correo = lower(correo)),
  programa bigint not null references public.cf_programas(id) on delete cascade,
  creado   timestamptz not null default now(),
  primary key (correo, programa)
);
alter table public.pa_editores enable row level security;
create policy "pa_editores administracion" on public.pa_editores for all to authenticated
  using (public.es_admin_general()) with check (public.es_admin_general());

create or replace function public.pa_programa_de(aid bigint) returns bigint
  language sql stable security definer set search_path = public
  as $$ select programa from public.pa_asignaturas where id = aid $$;

create or replace function public.pa_programa_de_ruta(ruta text) returns bigint
  language sql immutable set search_path = public
  as $$ select case when ruta ~ '^[0-9]{1,9}/' then split_part(ruta, '/', 1)::bigint end $$;

create or replace function public.pa_puede_editar_programa(pid bigint) returns boolean
  language sql stable security definer set search_path = public
  as $$
    select pid is not null and (
      public.es_admin_general()
      or (public.puede_editar('asignaturas') and exists (
            select 1 from public.perfiles p join public.pa_editores e on e.correo = lower(p.correo)
             where p.id = auth.uid() and p.activo and e.programa = pid)));
  $$;

-- Lo que la página necesita saber de quien ingresó.
create or replace function public.pa_mi_permiso() returns json
  language sql stable security definer set search_path = public
  as $$
    select json_build_object(
      'admin', public.es_admin_general(),
      'programas', coalesce((select json_agg(e.programa order by e.programa)
                               from public.perfiles p join public.pa_editores e on e.correo = lower(p.correo)
                              where p.id = auth.uid() and p.activo and public.puede_editar('asignaturas')), '[]'::json));
  $$;

-- Solo administración general: cuentas e invitaciones con acceso a «asignaturas» y sus programas.
create or replace function public.pa_editores_listado()
  returns table(correo text, nombre text, estado text, programas bigint[])
  language sql stable security definer set search_path = public
  as $$
    with u as (
      select lower(p.correo) as c, p.nombre as n, 'cuenta'::text as est
        from public.accesos a join public.perfiles p on p.id = a.perfil
       where a.plataforma = 'asignaturas' and a.nivel in ('edicion','administracion') and p.activo and p.rol <> 'administrador'
      union all
      select lower(i.correo), null, 'invitación'
        from public.invit_accesos i
       where i.plataforma = 'asignaturas' and i.nivel in ('edicion','administracion'))
    select u.c, u.n, u.est,
           coalesce((select array_agg(e.programa order by e.programa) from public.pa_editores e where e.correo = u.c), '{}')
      from u where public.es_admin_general() order by u.n nulls last, u.c;
  $$;

create or replace function public.pa_editores_guardar(p_correo text, p_programas bigint[]) returns void
  language plpgsql security definer set search_path = public
  as $$
  begin
    if not public.es_admin_general() then raise exception 'Solo la administración general puede asignar programas.'; end if;
    delete from public.pa_editores where correo = lower(trim(p_correo));
    insert into public.pa_editores (correo, programa)
      select lower(trim(p_correo)), x from unnest(coalesce(p_programas, '{}')) x
       where exists (select 1 from public.cf_programas where id = x);
  end $$;

revoke all on function public.pa_programa_de(bigint), public.pa_programa_de_ruta(text), public.pa_puede_editar_programa(bigint),
  public.pa_mi_permiso(), public.pa_editores_listado(), public.pa_editores_guardar(text, bigint[]) from public, anon;
grant execute on function public.pa_programa_de(bigint), public.pa_programa_de_ruta(text), public.pa_puede_editar_programa(bigint),
  public.pa_mi_permiso(), public.pa_editores_listado(), public.pa_editores_guardar(text, bigint[]) to authenticated;

-- Escritura por programa en las tres tablas y en el depósito (la ruta empieza con el id del programa).
drop policy "pa_asignaturas edicion" on public.pa_asignaturas;
create policy "pa_asignaturas edicion" on public.pa_asignaturas for all to authenticated
  using (public.pa_puede_editar_programa(programa)) with check (public.pa_puede_editar_programa(programa));

drop policy "pa_documentos edicion" on public.pa_documentos;
create policy "pa_documentos edicion" on public.pa_documentos for all to authenticated
  using (public.pa_puede_editar_programa(public.pa_programa_de(asignatura)))
  with check (public.pa_puede_editar_programa(public.pa_programa_de(asignatura)));

drop policy "pa_revisiones edicion" on public.pa_revisiones;
create policy "pa_revisiones edicion" on public.pa_revisiones for all to authenticated
  using (public.pa_puede_editar_programa(public.pa_programa_de(asignatura)))
  with check (public.pa_puede_editar_programa(public.pa_programa_de(asignatura)));

drop policy "asignaturas editores suben" on storage.objects;
create policy "asignaturas editores suben" on storage.objects for insert to authenticated
  with check (bucket_id = 'asignaturas' and public.pa_puede_editar_programa(public.pa_programa_de_ruta(name)));
drop policy "asignaturas editores actualizan" on storage.objects;
create policy "asignaturas editores actualizan" on storage.objects for update to authenticated
  using (bucket_id = 'asignaturas' and public.pa_puede_editar_programa(public.pa_programa_de_ruta(name)));
drop policy "asignaturas editores eliminan" on storage.objects;
create policy "asignaturas editores eliminan" on storage.objects for delete to authenticated
  using (bucket_id = 'asignaturas' and public.pa_puede_editar_programa(public.pa_programa_de_ruta(name)));

-- Los correos de autoría solo se ven en los programas que la persona puede editar.
create or replace function public.pa_autores() returns table(documento bigint, correo text)
  language sql stable security definer set search_path = public
  as $$ select d.id, d.subido_correo from public.pa_documentos d where public.pa_puede_editar_programa(public.pa_programa_de(d.asignatura)); $$;

commit;

/* Reversa (volver a «cualquier editor edita todo»):
begin;
drop policy "pa_asignaturas edicion" on public.pa_asignaturas;
create policy "pa_asignaturas edicion" on public.pa_asignaturas for all to authenticated using (puede_editar('asignaturas')) with check (puede_editar('asignaturas'));
drop policy "pa_documentos edicion" on public.pa_documentos;
create policy "pa_documentos edicion" on public.pa_documentos for all to authenticated using (puede_editar('asignaturas')) with check (puede_editar('asignaturas'));
drop policy "pa_revisiones edicion" on public.pa_revisiones;
create policy "pa_revisiones edicion" on public.pa_revisiones for all to authenticated using (puede_editar('asignaturas')) with check (puede_editar('asignaturas'));
drop policy "asignaturas editores suben" on storage.objects;
create policy "asignaturas editores suben" on storage.objects for insert to authenticated with check (bucket_id = 'asignaturas' and puede_editar('asignaturas'));
drop policy "asignaturas editores actualizan" on storage.objects;
create policy "asignaturas editores actualizan" on storage.objects for update to authenticated using (bucket_id = 'asignaturas' and puede_editar('asignaturas'));
drop policy "asignaturas editores eliminan" on storage.objects;
create policy "asignaturas editores eliminan" on storage.objects for delete to authenticated using (bucket_id = 'asignaturas' and puede_editar('asignaturas'));
create or replace function public.pa_autores() returns table(documento bigint, correo text) language sql stable security definer set search_path = public
  as $$ select id, subido_correo from public.pa_documentos where public.puede_editar('asignaturas'); $$;
drop table public.pa_editores cascade;  -- las funciones pa_* nuevas pueden quedar o borrarse
commit;
*/
