-- Trayectorias: estadísticas públicas (vista tr_publico) sin cifras que correspondan a menos de 3 personas.
-- Antes: conteos por unidad × jerarquía, modo de ingreso y AÑO de ingreso, con 13 celdas de una sola persona.
-- Ahora (mismas columnas tipo, a, b, n):
--   jer      unidad × jerarquía; las jerarquías con < 3 personas en la unidad se agrupan en «Otras jerarquías»,
--            y ese grupo se omite si sigue teniendo < 3 (la suma por unidad puede quedar bajo el total real).
--   estado   unidad × Realizada/Pendiente, solo si ambas tienen ≥ 3 (si no, la unidad no se desglosa).
--   realizadas  total de la Facultad con jerarquización realizada (para el indicador general).
--   modo     modos con < 3 personas se agrupan en «Otros modos de ingreso» (y se omite si suma < 3).
--   lustro   año de ingreso por quinquenio (hasta 1994 y 2020 en adelante agrupados); quinquenios con < 3 se omiten.
--   antig    antigüedad promedio en años.  total  número de fichas.
create or replace view public.tr_publico as
with p as (
  select coalesce(nullif(trim(unidad), ''), 'Sin unidad') as u,
         coalesce(nullif(trim(jer_actual), ''), 'Sin jerarquía definida') as j,
         estado_jer,
         coalesce(nullif(trim(modo_ingreso), ''), 'Sin dato') as m,
         anio_ingreso
  from public.tr_personas
),
jer as (select u, j, count(*)::int as n from p group by u, j),
est as (select u, count(*) filter (where estado_jer = 'Realizada')::int as r,
                  count(*) filter (where estado_jer is distinct from 'Realizada')::int as pe
        from p group by u),
modo as (select case when count(*) >= 3 then m else 'Otros modos de ingreso' end as m2, count(*)::int as n from p group by m),
lus as (select least(greatest((anio_ingreso / 5) * 5, 1990), 2020) as l, count(*)::int as n
        from p where anio_ingreso is not null group by 1)
select 'jer'::text as tipo, u as a, b, sum(n)::int as n
  from (select u, case when n >= 3 then j else 'Otras jerarquías' end as b, n from jer) x group by u, b having sum(n) >= 3
union all select 'estado', u, 'Realizada', r from est where r >= 3 and pe >= 3
union all select 'estado', u, 'Pendiente', pe from est where r >= 3 and pe >= 3
union all select 'realizadas', 'total', '', (select count(*)::int from p where estado_jer = 'Realizada')
union all select 'modo', m2, '', sum(n)::int from modo group by m2 having sum(n) >= 3
union all select 'lustro', l::text, '', n from lus where n >= 3
union all select 'antig', 'promedio', '',
  coalesce((select round(avg(extract(year from now())::int - anio_ingreso))::int from p where anio_ingreso is not null), 0)
union all select 'total', 'total', '', (select count(*)::int from p);

-- Solo lectura para el público (la vista no es actualizable, pero se retiran los demás privilegios).
revoke all on public.tr_publico from anon, authenticated;
grant select on public.tr_publico to anon, authenticated;
