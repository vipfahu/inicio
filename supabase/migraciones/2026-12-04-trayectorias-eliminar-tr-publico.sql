-- Trayectorias: se elimina la vista de estadísticas agregadas tr_publico.
-- Ninguna página la consultaba (el bloque público de trayectorias-academicas/index.html no se llamaba) y, al ser
-- SECURITY DEFINER, el asesor de Supabase la marcaba como error de seguridad. Si se necesita de nuevo, su definición
-- está en 2026-12-02-trayectorias-publico-minimo-3.sql (omitir grupos menores a 3 y sin lectura anónima).
drop view if exists public.tr_publico;
