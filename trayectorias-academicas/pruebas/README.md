# Pruebas de Trayectorias Académicas

Todo lo de esta carpeta usa **datos inventados**. La base real contiene datos personales: no se consulta para probar.

| Qué | Cómo se ejecuta (desde la raíz del repositorio) | Qué cubre |
|---|---|---|
| `antiguedad.test.js` | `node --test trayectorias-academicas/pruebas/*.test.js` | Cálculo de antigüedad (aniversario, víspera, 29 de febrero), caso límite de 5 años y criterio (b). Lee las funciones desde `index.html`. |
| `simular.cjs` | `node trayectorias-academicas/pruebas/simular.cjs` (requiere Playwright) | La página completa en un navegador con `falso-supabase.js`: vista Actual con y sin la columna `fecha_ingreso`, formulario, lista de Encasillamiento, Completitud y vista Original. «Hoy» fijo en 04-12-2026. |
| `simular-regla-base.sql` | Pegar en el editor SQL de Supabase | La regla de la base (disparador `tr_fecha_ingreso`) con una ficha inventada, dentro de un bloque que **siempre se revierte** y devuelve el informe como mensaje de error. |

Ejecutar las dos primeras antes de publicar cualquier cambio en `trayectorias-academicas/index.html`.

## Fecha de ingreso (diciembre de 2026)

- Con `fecha_ingreso`, la antigüedad son los años cumplidos a hoy. Solo con `anio_ingreso`, es año actual − año de ingreso.
- Solo con año y diferencia exactamente 5, el criterio (b) queda «sin determinar»: la persona sigue en la lista de
  Encasillamiento con la marca «Falta fecha de ingreso» y cuenta en «con antigüedad por confirmar».
- La coherencia año–fecha la impone la base (migración `supabase/migraciones/2026-12-04-trayectorias-fecha-ingreso.sql`),
  porque la vista Original también guarda fichas y no conoce la fecha. Esa migración incluye el plan de reversa.
- La vista Original conserva el cálculo por año y lo dice en una nota (única excepción acordada a «Original no se toca»).
- La página detecta si la columna existe (`sinColFecha`): sin ella, oculta el campo y guarda como antes.
