-- Programas de asignatura: plan de estudios del Magíster en Ciencias Sociales, mención Estudios de la Sociedad Civil
-- (cf_programas.id = 6). Carga de datos ya aplicada el 2026-12-20, a partir de «Magister_en_Ciencias_Sociales_Sociedad_Civil.md».
-- No crea revisiones: sin fila en pa_revisiones el estado se deduce del documento (hoy «falta» en todas).
-- Los nombres de «Métodos de investigación cualitativa y mixta» y «… cuantitativa» siguen la tabla de asignaturas del plan,
-- no la malla (que dice «Metodología de investigación»).
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 6, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Teoría Política y Sociedad Civil'),
 ('1', 2, 'Teoría Sociológica'),
 ('1', 3, 'Métodos de investigación cualitativa y mixta'),
 ('1', 4, 'Taller Temático I'),
 ('2', 5, 'Acción Colectiva y Movimientos Sociales'),
 ('2', 6, 'Seminario de Especialización I'),
 ('2', 7, 'Métodos de investigación cuantitativa'),
 ('2', 8, 'Taller Temático II'),
 ('3', 9, 'Seminario de Especialización II'),
 ('3', 10, 'Seminario de Especialización III'),
 ('3', 11, 'Taller Temático III'),
 ('3', 12, 'Tesis I'),
 ('4', 13, 'Tesis II')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 6);
