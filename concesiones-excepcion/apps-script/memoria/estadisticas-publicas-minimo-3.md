Toda cifra pública derivada de datos de personas (p. ej., la ex vista `tr_publico` de Trayectorias) debe omitir o agrupar grupos de menos de 3 personas.

- **Qué pasó (2026-12-02):** la revisión del sitio mostró que `tr_publico` (lectura anónima) tenía 13 conteos de una sola persona
  (unidad × jerarquía, modo de ingreso, año de ingreso). La persona aprobó ocultar los menores a 3.
- **Cómo quedó** (`supabase/migraciones/2026-12-02-trayectorias-publico-minimo-3.sql`, aplicada): jerarquías y modos con < 3 se
  agrupan («Otras jerarquías», «Otros modos de ingreso») y el grupo se omite si sigue < 3; estado por unidad solo si ambas
  categorías ≥ 3; año de ingreso → quinquenios con extremos agrupados; filas `realizadas`, `antig` y `total`. Solo SELECT para anon.
- **Dato a recordar:** la página de Trayectorias ya no muestra esas estadísticas (`publico()`/`cargarPublico()` no se llaman);
  la vista solo es accesible por la API. Si se reactiva el bloque público, adaptar el código a las filas `lustro`/`realizadas`/`antig`.
- **Por qué importa:** con unidades pequeñas, un conteo de 1 identifica a la persona aunque no se publique su nombre.

- 2026-12-04: `tr_publico` ya no es legible sin sesión (`revoke select … from anon`), a pedido de la persona: ninguna página la usa. Las cuentas con sesión conservan la lectura; el aviso ERROR «Security Definer View» del asesor de Supabase sigue mientras la vista exista con esa propiedad.
- 2026-12-04 (después): `tr_publico` **eliminada** a pedido de la persona (`2026-12-04-trayectorias-eliminar-tr-publico.sql`, aplicada), y también
  `publico()`/`cargarPublico()` de `trayectorias-academicas/index.html` (código muerto; `index-original.html` se conserva intacto). El asesor
  de Supabase quedó sin avisos ERROR. Si se quiere volver a publicar estadísticas, recrear la vista desde la migración del 2026-12-02 y
  reconectar el bloque; mantener el mínimo de 3.
