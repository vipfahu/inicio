-- Trayectorias: fecha exacta de ingreso (opcional). Con fecha, la antigüedad se calcula en años cumplidos;
-- sin ella se mantiene la estimación por año.
--
-- La coherencia vive en la base (no en la página) porque dos vistas escriben en tr_personas: la «Actual» conoce la
-- fecha y la «Original» no. La regla vale para ambas y para cualquier carga futura:
--   · si se registra o cambia la fecha, el año de ingreso se fija desde ella;
--   · no se aceptan fechas futuras ni anteriores a 1950;
--   · si la ficha ya tiene fecha, no se puede cambiar el año a uno distinto (mensaje en español).
--
-- Es aditiva: la página anterior ignora la columna, así que puede aplicarse antes o después de publicar la página
-- (la página nueva detecta si la columna existe y, si falta, oculta el campo).
--
-- REVERSA: mientras no haya fechas cargadas, se deshace sin pérdida con
--   drop trigger tr_personas_fecha_ingreso on public.tr_personas;
--   drop function public.tr_fecha_ingreso();
--   alter table public.tr_personas drop column fecha_ingreso;
-- Si ya hay fechas, exportarlas antes (id, fecha_ingreso): eliminar la columna las borra.

alter table public.tr_personas add column if not exists fecha_ingreso date;

create or replace function public.tr_fecha_ingreso() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.fecha_ingreso is null then return new; end if;
  if new.fecha_ingreso > current_date then
    raise exception 'La fecha de ingreso (%) no puede ser futura.', to_char(new.fecha_ingreso, 'DD-MM-YYYY');
  end if;
  if new.fecha_ingreso < date '1950-01-01' then
    raise exception 'La fecha de ingreso (%) es anterior a 1950: revisa el año.', to_char(new.fecha_ingreso, 'DD-MM-YYYY');
  end if;
  if tg_op = 'UPDATE' and new.fecha_ingreso is not distinct from old.fecha_ingreso then
    -- La fecha no cambió: un año distinto contradice la fecha registrada (p. ej., edición desde la vista Original).
    if new.anio_ingreso is distinct from extract(year from new.fecha_ingreso)::int then
      raise exception 'El año de ingreso (%) no coincide con la fecha de ingreso registrada (%). Corrige o borra la fecha en la vista «Actual».',
        coalesce(new.anio_ingreso::text, 'vacío'), to_char(new.fecha_ingreso, 'DD-MM-YYYY');
    end if;
    return new;
  end if;
  -- Fecha nueva o modificada: el año se fija desde la fecha.
  new.anio_ingreso := extract(year from new.fecha_ingreso)::int;
  return new;
end $$;

-- Función de disparador: nadie necesita llamarla por la API (ver memoria/supabase-permisos-de-funciones.md).
revoke execute on function public.tr_fecha_ingreso() from public, anon, authenticated;

drop trigger if exists tr_personas_fecha_ingreso on public.tr_personas;
create trigger tr_personas_fecha_ingreso before insert or update on public.tr_personas
  for each row execute function public.tr_fecha_ingreso();
