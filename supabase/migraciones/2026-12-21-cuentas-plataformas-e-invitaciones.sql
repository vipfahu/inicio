-- Cuentas (21-12-2026), fase 2 de la propuesta B.
-- 1) Lista única de plataformas en la base: tabla `plataformas`. accesos e invit_accesos la referencian
--    (antes: una restricción CHECK con la lista escrita a mano). Agregar una plataforma = una fila aquí.
-- 2) Registro de envío de invitaciones por correo y dos funciones que usa el Apps Script institucional
--    (gestion/correo-apps-script/) para enviar desde viceinvestigacionfahu@usach.cl.
-- Respaldo previo: respaldos.invitaciones_20261221b, accesos_20261221b, invit_accesos_20261221b.

create table if not exists public.plataformas (
  clave text primary key check (clave ~ '^[a-z]+$'),
  nombre text not null,          -- corto, para matrices y etiquetas
  nombre_largo text not null,    -- para páginas y correos
  panel text not null,           -- ruta del panel desde la raíz del sitio
  descripcion text not null default '',
  orden int not null default 0
);
insert into public.plataformas (clave, nombre, nombre_largo, panel, descripcion, orden) values
  ('normativa',    'Normativa',    'Normativa de Postgrado',              '/normativa-postgrados/admin.html',   'Documentos normativos, clasificación y programas.', 1),
  ('cursos',       'Cursos',       'Cursos de Formación Multidisciplinar', '/cursos-formacion/admin.html',       'Oferta por semestre, programas y estadísticas.', 2),
  ('asignaturas',  'Asignaturas',  'Programas de asignatura',              '/programas-asignatura/index.html',   'Planes de estudio y programas de cada ramo.', 3),
  ('trayectorias', 'Trayectorias', 'Trayectorias Académicas',              '/trayectorias-academicas/index.html', 'Fichas del cuerpo académico (datos personales).', 4),
  ('grupos',       'Grupos',       'Grupos y Programas',                   '/grupos-investigacion/admin.html',   'Instancias, resoluciones e integrantes.', 5),
  ('comisiones',   'Comisiones',   'Comisiones de Evaluación',             '/comisiones-evaluacion/index.html',  'Composición de comisiones y designaciones.', 6)
on conflict (clave) do nothing;
alter table public.plataformas enable row level security;
drop policy if exists "plataformas lectura" on public.plataformas;
create policy "plataformas lectura" on public.plataformas for select to anon, authenticated using (true);
drop policy if exists "plataformas administra" on public.plataformas;
create policy "plataformas administra" on public.plataformas for all to authenticated using (public.es_admin_general()) with check (public.es_admin_general());
grant select on public.plataformas to anon, authenticated;
grant insert, update, delete on public.plataformas to authenticated;

alter table public.accesos drop constraint if exists accesos_plataforma_check;
alter table public.invit_accesos drop constraint if exists invit_accesos_plataforma_check;
alter table public.accesos add constraint accesos_plataforma_fkey foreign key (plataforma) references public.plataformas(clave) on update cascade;
alter table public.invit_accesos add constraint invit_accesos_plataforma_fkey foreign key (plataforma) references public.plataformas(clave) on update cascade;

-- Envío de invitaciones
alter table public.invitaciones add column if not exists envios int not null default 0;
alter table public.invitaciones add column if not exists ultimo_envio timestamptz;
alter table public.invitaciones add column if not exists enviada_por text;

-- Datos para armar el correo. Solo quien administra alguna plataforma; solo invitaciones pendientes;
-- no más de un envío cada 2 minutos por invitación.
create or replace function public.invitacion_para_envio(p_correo text)
returns json language plpgsql stable security definer set search_path = public as $$
declare inv public.invitaciones; r json;
begin
  if not public.administra_alguna() then raise exception 'Tu cuenta no puede enviar invitaciones.'; end if;
  select * into inv from public.invitaciones where lower(correo) = lower(trim(p_correo));
  if inv.correo is null then raise exception 'No hay una invitación pendiente para ese correo.'; end if;
  if inv.ultimo_envio is not null and inv.ultimo_envio > now() - interval '2 minutes' then
    raise exception 'Esta invitación se envió hace menos de 2 minutos. Espera un momento antes de reenviarla.';
  end if;
  select json_build_object(
    'correo', inv.correo, 'nombre', coalesce(inv.nombre, ''), 'envios', inv.envios,
    'invita', coalesce((select nullif(nombre, '') from public.perfiles where id = auth.uid()), ''),
    'plataformas', coalesce((select json_agg(json_build_object('nombre', p.nombre_largo, 'nivel', ia.nivel) order by p.orden)
                             from public.invit_accesos ia join public.plataformas p on p.clave = ia.plataforma
                             where lower(ia.correo) = lower(inv.correo)), '[]'::json)) into r;
  return r;
end $$;

create or replace function public.invitacion_marcar_enviada(p_correo text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.administra_alguna() then raise exception 'Tu cuenta no puede enviar invitaciones.'; end if;
  update public.invitaciones
     set envios = envios + 1, ultimo_envio = now(),
         enviada_por = (select correo from public.perfiles where id = auth.uid())
   where lower(correo) = lower(trim(p_correo));
end $$;

revoke all on function public.invitacion_para_envio(text) from public, anon;
revoke all on function public.invitacion_marcar_enviada(text) from public, anon;
grant execute on function public.invitacion_para_envio(text) to authenticated;
grant execute on function public.invitacion_marcar_enviada(text) to authenticated;

-- REVERSA:
-- drop function public.invitacion_para_envio(text); drop function public.invitacion_marcar_enviada(text);
-- alter table public.invitaciones drop column envios, drop column ultimo_envio, drop column enviada_por;
-- alter table public.accesos drop constraint accesos_plataforma_fkey; alter table public.invit_accesos drop constraint invit_accesos_plataforma_fkey;
-- alter table public.accesos add constraint accesos_plataforma_check check (plataforma = any (array['normativa','cursos','trayectorias','grupos','comisiones','asignaturas']));
-- alter table public.invit_accesos add constraint invit_accesos_plataforma_check check (plataforma = any (array['normativa','cursos','trayectorias','grupos','comisiones','asignaturas']));
-- drop table public.plataformas;
