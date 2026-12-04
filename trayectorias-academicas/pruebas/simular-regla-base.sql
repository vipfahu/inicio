-- Verifica la regla de fecha de ingreso en la base (después de aplicar la migración 2026-12-04-trayectorias-fecha-ingreso.sql).
-- Usa UNA ficha inventada y termina siempre con un error deliberado: la transacción se revierte y no queda nada.
-- El informe llega como texto del error «VERIFICACION (todo se revierte)». No lee fichas reales.
do $ver$
declare r text := ''; pid bigint; a int; f date; msg text;
begin
  insert into public.tr_personas (ap1, ap2, nombres, unidad, anio_ingreso)
    values ('Simulación', 'Prueba', 'Ficha inventada', 'Departamento de Ejemplo', 2019) returning id into pid;
  r := r || '1 ficha sin fecha: se crea, año 2019' || E'\n';
  update public.tr_personas set anio_ingreso = 2018 where id = pid;
  r := r || '2 sin fecha, se cambia el año a 2018: permitido' || E'\n';
  update public.tr_personas set fecha_ingreso = '2021-12-20' where id = pid returning anio_ingreso into a;
  r := r || '3 fecha 20-12-2021 sin tocar el año: año = ' || a || ' (esperado 2021)' || E'\n';
  update public.tr_personas set observaciones = 'x', anio_ingreso = 2021 where id = pid;
  r := r || '4 otros campos con el mismo año (vista Original): permitido' || E'\n';
  begin update public.tr_personas set anio_ingreso = 2019 where id = pid; r := r || '5 FALLA: se permitió un año contradictorio' || E'\n';
  exception when raise_exception then get stacked diagnostics msg = message_text; r := r || '5 año contradictorio: rechazado → ' || msg || E'\n'; end;
  begin update public.tr_personas set fecha_ingreso = current_date + 30 where id = pid; r := r || '6 FALLA: se permitió una fecha futura' || E'\n';
  exception when raise_exception then get stacked diagnostics msg = message_text; r := r || '6 fecha futura: rechazado → ' || msg || E'\n'; end;
  begin update public.tr_personas set fecha_ingreso = '1921-12-20' where id = pid; r := r || '7 FALLA: se permitió una fecha anterior a 1950' || E'\n';
  exception when raise_exception then get stacked diagnostics msg = message_text; r := r || '7 fecha de 1921: rechazado → ' || msg || E'\n'; end;
  update public.tr_personas set fecha_ingreso = '2020-03-01', anio_ingreso = 2021 where id = pid returning anio_ingreso into a;
  r := r || '8 fecha nueva 01-03-2020 con año 2021: manda la fecha, año = ' || a || ' (esperado 2020)' || E'\n';
  update public.tr_personas set fecha_ingreso = null where id = pid returning anio_ingreso, fecha_ingreso into a, f;
  r := r || '9 se borra la fecha: año ' || a || ' (esperado 2020), fecha ' || coalesce(f::text, 'vacía') || E'\n';
  update public.tr_personas set anio_ingreso = 2017 where id = pid;
  r := r || '10 sin fecha, el año vuelve a ser editable: permitido' || E'\n';
  r := r || '11 función ejecutable por la API sin sesión: ' || has_function_privilege('anon', 'public.tr_fecha_ingreso()', 'execute')
         || ' / con sesión: ' || has_function_privilege('authenticated', 'public.tr_fecha_ingreso()', 'execute') || ' (esperado false / false)' || E'\n';
  raise exception 'VERIFICACION (todo se revierte)%', E'\n' || r;
end $ver$;
