-- Corrección tras contrastar con la matriz «Programas de asignatura postgrado»:
-- el «Taller de Escritura Académica» 2025 (Figueroa) es oferta de Taller Temático II (asignatura 21), no de III (24).
-- Respaldo previo: respaldo-pa-2026-12-20-antes-correccion-taller.json (fuera del repositorio).
begin;
update pa_documentos set asignatura = 21, nota = 'Oferta 2025 de Taller Temático II. El documento se titula «Taller de Escritura Académica» · P. Figueroa' where id = 68 and asignatura = 24 and version_anio = 2025;
update pa_revisiones set estado = 'falta', nota = 'Sin programa 2025 en los archivos recibidos.' where asignatura = 24 and anio = 2025 and estado = 'vigente';
commit;
-- Taller Temático III 2026: la matriz no registra oferta; el archivo queda por confirmar.
begin;
update pa_revisiones set estado = 'por_confirmar', nota = 'La matriz 2026 no registra oferta de este ramo; el archivo recibido queda por confirmar.' where asignatura = 24 and anio = 2026 and estado = 'vigente';
commit;
