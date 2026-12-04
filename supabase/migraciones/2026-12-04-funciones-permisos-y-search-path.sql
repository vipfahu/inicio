-- Endurece permisos de funciones señaladas por el asesor de seguridad de Supabase (simulado y aprobado el 2026-12-04).
-- Postgres concede EXECUTE a PUBLIC por omisión: por eso se revoca de public además de anon/authenticated.

-- A) Funciones de disparador: se activan solas; nadie necesita llamarlas por la API.
--    (Postgres no verifica EXECUTE al disparar; probado editando un curso con sesión: cf_touch siguió actualizando la fecha.)
revoke execute on function
  public.accesos_perfil_nuevo(), public.accesos_protege(), public.cf_perfil_nuevo(), public.cf_programa_borrado(),
  public.cf_programa_renombrado(), public.nuevo_usuario(), public.perfil_protege_privilegios(), public.sincronizar_correo(),
  public.tr_motivo_borrado(), public.tr_motivo_renombrado(), public.tr_unidad_borrada(), public.tr_unidad_renombrada(),
  public.cf_touch(), public.cf_un_vigente(), public.tr_touch()
from public, anon, authenticated;

-- B) Funciones de permisos usadas en políticas: fuera de anon; authenticated las conserva (las políticas las necesitan).
--    Excepción: es_editor(text) sigue para anon porque la usan las políticas públicas de Cursos y Grupos.
revoke execute on function
  public.administra_alguna(), public.cf_periodo_abierto(text), public.cf_puede(text), public.es_admin(), public.es_admin(text),
  public.es_admin_general(), public.es_editor(), public.es_editor(text), public.es_usach_verificada(), public.nivel_en(text),
  public.puede_editar(text), public.tiene_alguna()
from public, anon;
grant execute on function
  public.administra_alguna(), public.cf_periodo_abierto(text), public.cf_puede(text), public.es_admin(), public.es_admin(text),
  public.es_admin_general(), public.es_editor(), public.es_editor(text), public.es_usach_verificada(), public.nivel_en(text),
  public.puede_editar(text), public.tiene_alguna()
to authenticated;
grant execute on function public.es_editor(text) to anon;

-- C) search_path fijo (solo usan objetos de public y de pg_catalog).
alter function public.cf_touch() set search_path = public;
alter function public.cf_un_vigente() set search_path = public;
alter function public.tr_touch() set search_path = public;
alter function public.txt_es_mayus(text) set search_path = public;
alter function public.txt_nombre(text) set search_path = public;
alter function public.txt_oracion(text) set search_path = public;
alter function public.txt_particulas() set search_path = public;
alter function public.txt_propios() set search_path = public;
alter function public.txt_siglas() set search_path = public;
