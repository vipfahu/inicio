En las plataformas con vista «Original» y «Actual», ambas escriben en la misma tabla: las reglas de coherencia van en la base, y todo cambio se prueba con `pruebas/` antes de publicar.

- **Qué pasó (2026-12-04):** al agregar `fecha_ingreso` a Trayectorias propuse una restricción y validar solo en la página nueva,
  con un orden de publicación obligatorio. La persona pidió reanalizar la confiabilidad y aparecieron cuatro fallas: la vista
  Original también guarda fichas (y no conoce la fecha); el caso límite sacaba personas de la lista de Encasillamiento sin aviso;
  solo había probado un día; el simulador vivía en una carpeta temporal.
- **Enfoque confirmado (aplicado y verificado):**
  - Migraciones aditivas + página que detecta si la columna existe (`sinColFecha`, como `sinColEnc`): ningún orden rompe el guardado.
  - Coherencia en un disparador con mensajes en español (`tr_fecha_ingreso`): vale para las dos vistas y cargas futuras.
  - Un estado «sin determinar» nunca debe hacer desaparecer a alguien de una lista: marca visible + contador + aviso en la ficha.
  - Pruebas permanentes con datos inventados en `trayectorias-academicas/pruebas/` (cálculo, navegador con Supabase falso y «hoy»
    fijo, regla de la base en transacción revertida). Ejecutarlas antes de tocar `trayectorias-academicas/index.html`.
  - La vista Original recibió una nota de una frase: única excepción acordada a «Original no se toca».
- **Trampa al probar:** `comun/vista.js` redirige según `localStorage.vip_vista`; abrir `…-original.html` sin fijar la preferencia
  «original» muestra la vista Actual. Comprobar siempre la URL final (el simulador lo hace).
- **Cambios pendientes de autorización:** se guardan en una rama local (`wip-…`), nunca en `main` (Netlify publica); la rama
  `claude/github-claude-app-setup-hztxq1` tiene historia aparte y no sirve de respaldo.
- **Bucle de redirección (2026-12-04, corregido):** `data-par` de `trayectorias-academicas/index.html` apuntaba a `index-original` sin
  `.html` (desde el 2026-12-02). Netlify sirve esa ruta, pero `comun/vista.js` solo reconocía la Original con `.html` y rebotaba sin
  fin. Regla: `data-par` siempre con `.html`; `vista.js` acepta ambas formas y tiene un freno (4 redirecciones en 10 s). Un servidor
  local corriente no reproduce el fallo: el simulador imita a Netlify (parte D). Tras publicar, comprobar el sitio real con la
  preferencia «original», no solo el código.
