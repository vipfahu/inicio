-- Plan de estudios del Doctorado en Estudios Pedagógicos (cf_programas.id = 15), desde Doctorado_en_Estudios_Pedagogicos.md.
-- 28 asignaturas en 8 semestres; carácter por defecto («obligatoria»), como en los demás planes. Solo inserta si el programa no tenía ramos.
insert into public.pa_asignaturas (programa, semestre, orden, nombre)
select 15, s, o, n from (values
 ('1',1,'Taller de Experimentación I'),('1',2,'Seminario Pedagógico I'),('1',3,'Electivo de Profundización de Líneas de Investigación I'),('1',4,'Taller de Reflexividad y Producción del Conocimiento Pedagógico I'),
 ('2',5,'Taller de Experimentación II'),('2',6,'Seminario Pedagógico II'),('2',7,'Electivo de Profundización de Líneas de Investigación II'),('2',8,'Taller de Reflexividad y Producción del Conocimiento Pedagógico II'),
 ('3',9,'Taller de Experimentación III'),('3',10,'Seminario Pedagógico III'),('3',11,'Diseño de Proyecto de Investigación'),('3',12,'Taller de Reflexividad y Producción del Conocimiento Pedagógico III'),
 ('4',13,'Taller de Experimentación IV'),('4',14,'Seminario Pedagógico IV'),('4',15,'Laboratorio de Encuentros y Relaciones Investigativas'),('4',16,'Taller de Reflexividad y Producción del Conocimiento Pedagógico IV'),
 ('5',17,'Taller de Experimentación V'),('5',18,'Tesis I'),('5',19,'Taller de Reflexividad y Producción del Conocimiento Pedagógico V'),
 ('6',20,'Coloquio Transdisciplinario de Avance Doctoral I'),('6',21,'Tesis II'),('6',22,'Taller de Reflexividad y Producción del Conocimiento Pedagógico VI'),
 ('7',23,'Coloquio Transdisciplinario de Avance Doctoral II'),('7',24,'Tesis III'),('7',25,'Taller de Reflexividad y Producción del Conocimiento Pedagógico VII'),
 ('8',26,'Coloquio Transdisciplinario de Avance Doctoral III'),('8',27,'Tesis IV'),('8',28,'Taller de Reflexividad y Producción del Conocimiento Pedagógico VIII')
) v(s,o,n)
where not exists (select 1 from public.pa_asignaturas where programa = 15);
