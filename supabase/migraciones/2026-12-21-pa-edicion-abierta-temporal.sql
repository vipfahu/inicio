-- Programas de asignatura: edición abierta sin sesión, TEMPORAL (aplicado el 21-12-2026).
-- Decisión del propietario: hasta el 23-12-2026 inclusive cualquiera puede AGREGAR y EDITAR ramos, documentos y estados
-- sin iniciar sesión. No se puede ELIMINAR sin sesión. Se cierra sola: pa_edicion_abierta() devuelve false desde
-- 2026-12-24 00:00 (hora de Chile, UTC-3). Quien edita sin sesión da su nombre; se guarda con el sufijo «(sin sesión)».
-- Respaldo previo dentro de la base, esquema no expuesto: respaldos.pa_*_20261221.

-- 1. Interruptor con fecha de término.
create or replace function public.pa_edicion_abierta()
returns boolean language sql stable set search_path = public as $$
  select now() < timestamptz '2026-12-24 00:00:00-03';
$$;
grant execute on function public.pa_edicion_abierta() to anon, authenticated;

-- 2. Nombre declarado por quien edita sin sesión: limpio, corto y marcado.
create or replace function public.pa_nombre_sin_sesion(t text)
returns text language sql immutable set search_path = public as $$
  select left(coalesce(nullif(btrim(regexp_replace(coalesce(t,''), '\s+', ' ', 'g')), ''), 'Sin nombre'), 80) || ' (sin sesión)';
$$;

-- 3. Autoría: con sesión la fija el servidor (como antes); desde la web sin sesión (JWT con rol anon), el nombre declarado
--    y nunca una cuenta. El SQL administrativo (sin JWT) queda como antes: respeta lo que se escribe.
create or replace function public.pa_es_anonimo()
returns boolean language sql stable set search_path = public as $$
  select coalesce(auth.jwt() ->> 'role', '') = 'anon';
$$;

create or replace function public.pa_autor_documento()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null then
    new.subido_por = auth.uid();
    new.subido_correo = auth.jwt() ->> 'email';
  elsif public.pa_es_anonimo() then
    new.subido_por = null;
    new.subido_correo = public.pa_nombre_sin_sesion(new.subido_correo);
  end if;
  return new;
end $$;

create or replace function public.pa_autor_revision()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null then
    new.actualizado_correo = auth.jwt() ->> 'email';
  elsif public.pa_es_anonimo() then
    new.actualizado_correo = public.pa_nombre_sin_sesion(new.actualizado_correo);
  end if;
  return new;
end $$;

-- Sin sesión, editar un documento existente solo puede cambiar «actual» y la nota: ni la autoría ni el archivo.
create or replace function public.pa_documento_proteger()
returns trigger language plpgsql set search_path = public as $$
begin
  if public.pa_es_anonimo() then
    new.asignatura = old.asignatura; new.version_anio = old.version_anio; new.ruta = old.ruta;
    new.archivo = old.archivo; new.tamano = old.tamano; new.subido_en = old.subido_en;
    new.subido_por = old.subido_por; new.subido_correo = old.subido_correo;
  end if;
  return new;
end $$;
drop trigger if exists pa_documentos_proteger on public.pa_documentos;
create trigger pa_documentos_proteger before update on public.pa_documentos
  for each row execute function public.pa_documento_proteger();

-- Nota: la página guarda los estados con insert y, si ya existen, update; no con upsert, porque con RLS el upsert exige leer
-- actualizado_correo, que los visitantes no pueden leer.

-- 4. Políticas adicionales (permisivas: se suman a las de edición por programa). Solo INSERT y UPDATE; nada de DELETE.
create policy "pa_asignaturas abierta agrega" on public.pa_asignaturas for insert to anon, authenticated
  with check (public.pa_edicion_abierta());
create policy "pa_asignaturas abierta edita" on public.pa_asignaturas for update to anon, authenticated
  using (public.pa_edicion_abierta()) with check (public.pa_edicion_abierta());
create policy "pa_documentos abierta agrega" on public.pa_documentos for insert to anon, authenticated
  with check (public.pa_edicion_abierta());
create policy "pa_documentos abierta edita" on public.pa_documentos for update to anon, authenticated
  using (public.pa_edicion_abierta()) with check (public.pa_edicion_abierta());
create policy "pa_revisiones abierta agrega" on public.pa_revisiones for insert to anon, authenticated
  with check (public.pa_edicion_abierta());
create policy "pa_revisiones abierta edita" on public.pa_revisiones for update to anon, authenticated
  using (public.pa_edicion_abierta()) with check (public.pa_edicion_abierta());
create policy "asignaturas abierta suben" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'asignaturas' and public.pa_edicion_abierta() and public.pa_programa_de_ruta(name) is not null);
-- La política del depósito la evalúa el rol anónimo: necesita ejecutar el lector de rutas (solo interpreta el texto).
grant execute on function public.pa_programa_de_ruta(text) to anon;

-- REVERSA (cerrar antes de la fecha o limpiar después):
-- drop policy "pa_asignaturas abierta agrega" on public.pa_asignaturas;
-- drop policy "pa_asignaturas abierta edita"  on public.pa_asignaturas;
-- drop policy "pa_documentos abierta agrega"  on public.pa_documentos;
-- drop policy "pa_documentos abierta edita"   on public.pa_documentos;
-- drop policy "pa_revisiones abierta agrega"  on public.pa_revisiones;
-- drop policy "pa_revisiones abierta edita"   on public.pa_revisiones;
-- drop policy "asignaturas abierta suben"     on storage.objects;
-- drop trigger pa_documentos_proteger on public.pa_documentos; drop function public.pa_documento_proteger();
-- create or replace function public.pa_edicion_abierta() returns boolean language sql stable set search_path = public as $$ select false $$;
-- (Los triggers de autoría pueden quedar: sin políticas abiertas, nadie sin sesión escribe.)
-- Restaurar datos desde el respaldo: tablas respaldos.pa_asignaturas_20261221, pa_documentos_20261221, pa_revisiones_20261221.
