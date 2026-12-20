-- Programas de asignatura: planes de estudio de 13 programas, cargados el 2026-12-20 desde los archivos
-- «Planes_de_estudio_MD/*.md». Ya aplicado; no volver a ejecutar (cada bloque se salta si el programa ya tiene filas).
-- Sin filas en pa_revisiones: el estado se deduce del documento («falta» mientras no haya programa cargado).

-- Doctorado en Artes y Humanidades (cf_programas.id = 1) · Doctorado_en_Artes_y_Humanidades.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 1, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Investigación y práctica inter y transdisciplinaria'),
 ('1', 2, 'Laboratorio I'),
 ('1', 3, 'Laboratorio II'),
 ('2', 4, 'Epistemología crítica y escrituras'),
 ('2', 5, 'Laboratorio III'),
 ('2', 6, 'Laboratorio IV'),
 ('3', 7, 'Seminario de Investigación/Creación'),
 ('3', 8, 'Electivo I'),
 ('4', 9, 'Proyecto de Tesis'),
 ('4', 10, 'Electivo II'),
 ('5', 11, 'Tesis I'),
 ('5', 12, 'Coloquio I'),
 ('6', 13, 'Tesis II'),
 ('6', 14, 'Coloquio II'),
 ('7', 15, 'Tesis III'),
 ('7', 16, 'Coloquio III'),
 ('8', 17, 'Tesis IV'),
 ('8', 18, 'Coloquio IV')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 1);

-- Doctorado en Estudios Americanos (cf_programas.id = 2) · Doctorado_en_Estudios_Americanos.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 2, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Epistemología'),
 ('1', 2, 'Seminario de Especialidad'),
 ('2', 3, 'Seminario de Investigación'),
 ('2', 4, 'Curso de Especialidad I'),
 ('3', 5, 'Curso de Especialidad II'),
 ('3', 6, 'Curso de Especialidad III'),
 ('4', 7, 'Examen de Calificación'),
 ('5', 8, 'Tesis I'),
 ('6', 9, 'Seminario Internacional'),
 ('6', 10, 'Tesis II'),
 ('7', 11, 'Tesis III'),
 ('8', 12, 'Tesis IV')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 2);

-- Magíster en Pensamiento, Arte y Cultura Latinoamericanos (cf_programas.id = 4) · Magister_en_Pensamiento_Arte_y_Cultura_Latinoamericanos.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 4, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Laboratorio de Investigación I'),
 ('1', 2, 'Laboratorio de Investigación II'),
 ('1', 3, 'Seminario de Área I'),
 ('2', 4, 'Laboratorio de Investigación III'),
 ('2', 5, 'Laboratorio de Investigación IV'),
 ('2', 6, 'Seminario de Área II'),
 ('3', 7, 'Seminario de Área III'),
 ('3', 8, 'Seminario de Área IV'),
 ('3', 9, 'Seminario de Investigación'),
 ('4', 10, 'Seminario de Área V'),
 ('4', 11, 'Tesis')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 4);

-- Magíster en Ciencias de la Comunicación (cf_programas.id = 5) · Magister_en_Ciencias_de_la_Comunicacion.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 5, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Comunicación Pública I'),
 ('1', 2, 'Teorías de la Comunicación de las Ciencias y la Tecnología'),
 ('1', 3, 'Epistemología y problemas de la Investigación en Comunicación'),
 ('1', 4, 'Electivo I'),
 ('2', 5, 'Comunicación Pública II'),
 ('2', 6, 'Teorías de la Comunicación Política y Acción Pública'),
 ('2', 7, 'Métodos y Técnicas de Investigación en Comunicación'),
 ('2', 8, 'Electivo II'),
 ('3', 9, 'Electivo III'),
 ('3', 10, 'Taller de escritura académica y ética de la investigación'),
 ('3', 11, 'Proyecto de Graduación (Seminario)'),
 ('4', 12, 'Trabajo de Graduación (Tesis)')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 5);

-- Magíster en Educación, mención Gestión y Liderazgo Educacional (cf_programas.id = 7) · Magister_en_Educacion_Gestion_y_Liderazgo.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 7, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Fundamentos de la investigación aplicada a la educación'),
 ('1', 2, 'Políticas Educacionales y Sistemas Educativos'),
 ('1', 3, 'Análisis de Problemas Educativos'),
 ('1', 4, 'Prácticum I: Diagnóstico'),
 ('2', 5, 'Investigación aplicada al Ejercicio Profesional I'),
 ('2', 6, 'Gestión y Liderazgo de Organizaciones Educativas'),
 ('2', 7, 'Gestión de Procesos y Recursos'),
 ('2', 8, 'Prácticum II: Formulación del Problema'),
 ('3', 9, 'Investigación aplicada al Ejercicio Profesional II'),
 ('3', 10, 'Dirección de Establecimientos Educativos'),
 ('3', 11, 'Diseño y Evaluación de Proyectos Educativos'),
 ('3', 12, 'Prácticum III: Innovación Educativa'),
 ('4', 13, 'Prácticum IV: Monitoreo y Evaluación'),
 ('4', 14, 'Trabajo de Graduación')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 7);

-- Magíster en Estudios Internacionales (cf_programas.id = 8) · Magister_en_Estudios_Internacionales.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 8, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Teoría de las Relaciones Internacionales'),
 ('1', 2, 'Especialización Regional I'),
 ('1', 3, 'Espacios y Culturas'),
 ('2', 4, 'Metodología de la Investigación I'),
 ('2', 5, 'Historia de las Relaciones Internacionales'),
 ('2', 6, 'Especialización Regional II'),
 ('2', 7, 'Derecho Internacional'),
 ('3', 8, 'Metodología de la Investigación II'),
 ('3', 9, 'Economía Internacional'),
 ('3', 10, 'Seguridad Internacional'),
 ('4', 11, 'Seminario de Tesis'),
 ('4', 12, 'Seminario Específico'),
 ('4', 13, 'Política Mundial'),
 ('5', 14, 'Tesis')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 8);

-- Magíster en Estudios Políticos Aplicados (cf_programas.id = 9) · Magister_en_Estudios_Politicos_Aplicados.md
-- Nota del archivo: Plan modificado por Resolución 4348 de 2026, aplicable a cohorte 2027; se utiliza el apartado DEBE DECIR.
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 9, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Introducción al Análisis Político'),
 ('1', 2, 'Gobernanza y Políticas Públicas'),
 ('1', 3, 'Metodología de la Investigación'),
 ('1', 4, 'Inglés Científico'),
 ('2', 5, 'Análisis Político Avanzado'),
 ('2', 6, 'Gestión Pública y Descentralización'),
 ('2', 7, 'Métodos Cuantitativos'),
 ('2', 8, 'Seminario de Investigación'),
 ('3', 9, 'Electivo Especialización I'),
 ('3', 10, 'Electivo Especialización II'),
 ('3', 11, 'Tesis I'),
 ('4', 12, 'Electivo de Profundización I'),
 ('4', 13, 'Electivo de Profundización II'),
 ('4', 14, 'Tesis II')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 9);

-- Magíster en Filosofía de las Ciencias (cf_programas.id = 10) · Magister_en_Filosofia_de_las_Ciencias.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 10, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Filosofía de las ciencias'),
 ('1', 2, 'Métodos formales'),
 ('2', 3, 'Problemas de epistemología y metafísica de las ciencias'),
 ('2', 4, 'Problemas normativos y agenciales en ciencias y técnicas'),
 ('3', 5, 'Electivo de profundización I'),
 ('3', 6, 'Electivo de profundización II'),
 ('3', 7, 'Tesis I'),
 ('4', 8, 'Tesis II')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 10);

-- Magíster en Historia (cf_programas.id = 11) · Magister_en_Historia.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 11, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Debates Historiográficos'),
 ('1', 2, 'Especialización Chile/América I'),
 ('2', 3, 'Metodología de la Historia'),
 ('2', 4, 'Especialización Chile/América II'),
 ('3', 5, 'Seminario de Tesis'),
 ('3', 6, 'Especialización Chile/América III'),
 ('4', 7, 'Tesis de Grado')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 11);

-- Magíster en Lingüística (cf_programas.id = 12) · Magister_en_Linguistica.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 12, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Fundamentos de Lingüística'),
 ('1', 2, 'Desarrollo del Discurso Académico'),
 ('2', 3, 'Electivo I'),
 ('2', 4, 'Electivo II'),
 ('3', 5, 'Seminario I'),
 ('3', 6, 'Seminario de Proyecto de Tesis'),
 ('4', 7, 'Tesis')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 12);

-- Magíster en Literatura Latinoamericana y Chilena (cf_programas.id = 13) · Magister_en_Literatura_Latinoamericana_y_Chilena.md
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 13, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Teoría de literatura y literatura comparada'),
 ('1', 2, 'Modernismo Latinoamericano'),
 ('1', 3, 'Electivo I'),
 ('2', 4, 'Perspectivas críticas de Latinoamérica'),
 ('2', 5, 'Vanguardia y Posvanguardia'),
 ('2', 6, 'Electivo II'),
 ('3', 7, 'Literatura Contemporánea Chilena y Latinoamericana'),
 ('3', 8, 'Electivo III'),
 ('3', 9, 'Seminario de Tesis'),
 ('4', 10, 'Tesis')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 13);

-- Magíster en Psicología Educacional (cf_programas.id = 14) · Magister_en_Psicologia_Educacional.md
-- Nota del archivo: En el semestre 4 se conserva el nombre de la tabla oficial de asignaturas (Laboratorio de prácticas situadas IV); la trayectoria gráfica lo denomina Co-laboratorio de prácticas situadas IV.
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 14, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Discusiones contemporáneas en Psicología educacional'),
 ('1', 2, 'Políticas educativas, curriculum y psicología'),
 ('1', 3, 'Co-laboratorio de prácticas situadas I: comprensión del contexto educativo'),
 ('2', 4, 'Metodologías de la intervención psicosocial en contextos educativos'),
 ('2', 5, 'Tecnologías e Innovación psicosocial en contextos educativos'),
 ('2', 6, 'Co-laboratorio de prácticas situadas II: proyecto de intervención y/o innovación psicosocial en contextos educativos (Proyecto de Graduación)'),
 ('3', 7, 'Electivo I'),
 ('3', 8, 'Electivo II'),
 ('3', 9, 'Co-laboratorio de prácticas situadas III: Intervención y/o innovación psicosocial en contextos educativos'),
 ('4', 10, 'Electivo de Facultad'),
 ('4', 11, 'Electivo III'),
 ('4', 12, 'Laboratorio de prácticas situadas IV: Sistematización, evaluación y reporte (Trabajo de Graduación)')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 14);

-- Magíster en Educación, mención en Currículum y Evaluación (cf_programas.id = 16) · Magister_en_Educacion_Curriculum_y_Evaluacion.md
-- Nota del archivo: La Resolución 7919 de 2022 no indica el semestre de las asignaturas. La distribución se reconstruyó a partir del orden del listado y la secuencia de los Practicum, contrastando con https://cye.usach.cl/es/trayectoria-formativa y https://uvirtual.usach.cl/moodle/course/index.php?categoryid=140. No equivale a una constatación directa en la resolución.
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 16, v.semestre, v.orden, v.nombre
from (values
 ('1', 1, 'Políticas Educacionales y Sistemas Educativos'),
 ('1', 2, 'Análisis de Problemas Educativos'),
 ('1', 3, 'Innovación e Investigación Educativa'),
 ('1', 4, 'Practicum I Diagnóstico'),
 ('2', 5, 'Investigación Aplicada al Ejercicio Profesional I'),
 ('2', 6, 'Desarrollo Curricular Centrado en los Aprendizajes'),
 ('2', 7, 'Evaluación y Certificación de Aprendizajes'),
 ('2', 8, 'Practicum II Problema'),
 ('3', 9, 'Investigación Aplicada al Ejercicio Profesional II'),
 ('3', 10, 'Asesoramiento Curricular y Desarrollo Docente'),
 ('3', 11, 'Evaluación de Programas e Instituciones Educativas'),
 ('3', 12, 'Practicum III Innovación Educativa'),
 ('4', 13, 'Trabajo de Graduación'),
 ('4', 14, 'Practicum IV Monitoreo y Evaluación')
) as v(semestre, orden, nombre)
where not exists (select 1 from public.pa_asignaturas where programa = 16);

-- Doctorado en Historia (id 3): nombres de los avances según el archivo. Se mantiene «Estadía…» con semestre «3 ó 4».
update public.pa_asignaturas set nombre = 'Avance de Tesis I'   where id = 9  and programa = 3;
update public.pa_asignaturas set nombre = 'Avance de Tesis II'  where id = 10 and programa = 3;
update public.pa_asignaturas set nombre = 'Avance de Tesis III' where id = 11 and programa = 3;
update public.pa_asignaturas set nombre = 'Avance de Tesis IV (Tesis de Grado)' where id = 12 and programa = 3;
