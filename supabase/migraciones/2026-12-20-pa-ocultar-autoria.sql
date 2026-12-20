-- Plataforma "asignaturas": cierra la lectura de correos a visitantes (aplicada el 2026-12-20).
revoke select on public.pa_documentos from anon, authenticated;
grant select (id, asignatura, version_anio, ruta, archivo, tamano, actual, nota, subido_en)
  on public.pa_documentos to anon, authenticated;

revoke select on public.pa_revisiones from anon, authenticated;
grant select (asignatura, anio, estado, nota, actualizado)
  on public.pa_revisiones to anon, authenticated;
