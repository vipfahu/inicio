-- Trayectorias: fecha exacta de ingreso (opcional). Con fecha, la antigüedad se calcula en años cumplidos;
-- sin ella se mantiene la estimación por año. El año queda siempre coherente con la fecha.
alter table public.tr_personas add column if not exists fecha_ingreso date;
alter table public.tr_personas drop constraint if exists tr_personas_fecha_ingreso_anio;
alter table public.tr_personas add constraint tr_personas_fecha_ingreso_anio
  check (fecha_ingreso is null or anio_ingreso = extract(year from fecha_ingreso)::int);
