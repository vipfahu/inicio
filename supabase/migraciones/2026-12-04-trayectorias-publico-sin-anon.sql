-- Trayectorias: la vista de conteos agregados deja de ser legible sin sesión (aplicada el 2026-12-04).
-- Ninguna página la consulta desde que el bloque público se retiró de Trayectorias; el acceso anónimo solo servía a quien
-- consultara la base con la clave pública. Las cuentas con sesión conservan la lectura.
revoke select on public.tr_publico from anon;
