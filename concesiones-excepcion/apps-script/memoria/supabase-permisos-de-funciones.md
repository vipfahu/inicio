Al crear una función en Supabase, quitarle EXECUTE a `public` (y a anon/authenticated según corresponda): Postgres se lo da a todos por omisión.

- **Qué pasó (2026-12-04):** el asesor marcaba 24 funciones SECURITY DEFINER ejecutables sin sesión y 9 sin `search_path`. Se revisó
  cada una (disparadores, políticas que las usan, llamadas `.rpc` en el repo: ninguna) y se aplicó
  `supabase/migraciones/2026-12-04-funciones-permisos-y-search-path.sql` tras simularlo en una transacción revertida.
- **Reglas confirmadas:**
  - Funciones de disparador: se puede quitar EXECUTE a todos; Postgres no lo verifica al disparar (probado: `cf_touch` siguió
    actualizando la fecha al editar un curso con sesión).
  - Funciones usadas en políticas: el rol que consulta necesita EXECUTE. `authenticated` conserva las 12 de permisos;
    `anon` solo `es_editor(text)` (políticas públicas de Cursos y Grupos). Las llamadas internas entre funciones SECURITY DEFINER
    corren como el dueño y no requieren EXECUTE del rol.
  - Revocar solo de `anon` no basta si queda el permiso de `public`.
- **Lo que queda en el asesor, a propósito:** 12 avisos «authenticated puede ejecutar» y 1 «anon puede ejecutar `es_editor(text)`»;
  quitarlos rompe las políticas. La protección de contraseñas filtradas es un ajuste del panel (Authentication), no SQL; la persona decidió no activarla por ahora (2026-12-04): no volver a proponerla salvo que lo pida o cambie el contexto (p. ej., cuentas fuera del equipo).
- **Cómo verificar sin tocar datos:** un bloque `do $$ … raise exception … $$` con `set local role anon/authenticated` y
  `request.jwt.claims`; la excepción final revierte todo y devuelve el informe.
