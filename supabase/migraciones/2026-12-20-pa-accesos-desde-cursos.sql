-- Programas de asignatura: edición para las cuentas de Cursos de Formación Multidisciplinar (20-12-2026, a pedido del propietario).
-- Cuentas existentes con rol editor y edición en «cursos» reciben edición en «asignaturas».
-- Invitaciones pendientes con edición en «cursos» reciben también «asignaturas»; se aplican al crear la cuenta (accesos_perfil_nuevo).
-- Los administradores generales ya editan todas las plataformas. Respaldo previo fuera del repositorio.
begin;
insert into public.accesos (perfil, plataforma, nivel)
  select a.perfil, 'asignaturas', 'edicion' from public.accesos a join public.perfiles p on p.id = a.perfil
  where a.plataforma = 'cursos' and a.nivel = 'edicion' and p.rol = 'editor' and p.activo
  on conflict (perfil, plataforma) do nothing;
insert into public.invit_accesos (correo, plataforma, nivel)
  select i.correo, 'asignaturas', 'edicion' from public.invit_accesos i
  where i.plataforma = 'cursos' and i.nivel = 'edicion'
  on conflict (correo, plataforma) do nothing;
commit;
