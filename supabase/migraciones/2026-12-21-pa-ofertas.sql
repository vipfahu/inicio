-- Programas de asignatura: ofertas paralelas dentro de un ramo (aplicado el 21-12-2026).
-- Algunos ramos (seminarios, electivos, cursos de especialidad) se dictan en paralelo con programas distintos. Cada
-- documento puede llevar el nombre de su oferta (profesor o título); «actual» pasa a ser uno por ramo y oferta, no uno por
-- ramo. oferta nula = el programa único del ramo, como hasta ahora. Un ramo cuenta «con programa» si tiene al menos un
-- documento actual; su vigencia por año sigue siendo una sola (pa_revisiones), decisión del propietario.
-- Respaldo previo en la base, esquema no expuesto: respaldos.pa_*_20261221b.

alter table public.pa_documentos add column if not exists oferta text;
alter table public.pa_documentos add constraint pa_documentos_oferta_largo check (oferta is null or (length(oferta) between 1 and 120));
grant select (oferta) on public.pa_documentos to anon, authenticated;   -- la lectura de pa_documentos es por columna

drop index if exists public.pa_documentos_un_actual;
create unique index pa_documentos_un_actual on public.pa_documentos (asignatura, coalesce(oferta, '')) where actual;

-- Limpia el nombre de la oferta y deja un solo «actual» por ramo y oferta.
create or replace function public.pa_documento_actual()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.oferta = nullif(btrim(regexp_replace(coalesce(new.oferta, ''), '\s+', ' ', 'g')), '');
  if new.actual then
    update public.pa_documentos set actual = false
      where asignatura = new.asignatura and id <> new.id and actual
        and coalesce(oferta, '') = coalesce(new.oferta, '');
  end if;
  return new;
end $$;
drop trigger if exists pa_documento_actual on public.pa_documentos;
create trigger pa_documento_actual before insert or update of actual, oferta on public.pa_documentos
  for each row execute function public.pa_documento_actual();

-- REVERSA (solo si ningún ramo tiene más de un actual; si no, primero dejar uno por ramo):
-- drop index public.pa_documentos_un_actual;
-- create unique index pa_documentos_un_actual on public.pa_documentos (asignatura) where actual;
-- (restaurar pa_documento_actual sin el filtro por oferta y el trigger «before insert or update of actual»)
-- alter table public.pa_documentos drop constraint pa_documentos_oferta_largo;
-- alter table public.pa_documentos drop column oferta;
