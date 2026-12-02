Todo rediseño del portal conserva la vista anterior y la deja seleccionable con el selector «Vista: Original / Actual» (`comun/vista.js`).

- **Decisión de la persona (2026-12-02):** tras autorizar varios rediseños pidió (a) recuperar las vistas originales, (b) un
  selector entre original y actual, y (c) que el criterio rija para todo rediseño futuro. Antes yo había entendido mal su
  pedido («que convivan ambas interfaces») como un selector entre dos alternativas de Comisiones: ante «ambas», preguntar cuáles.
- **Cómo aplicarlo:** página rediseñada = dos archivos (`x.html` actual, `x-original.html`), cada uno con
  `<script src="…/comun/vista.js" data-par="/ruta/absoluta/de/la/otra">` en el `<head>`. Las originales de Grupos y Comisiones
  usan `comun/vip-original.css`. La capa `oficio.css` se desactiva en vista original. Detalle y lista de páginas en el README.
- **Antes de rediseñar algo:** si la página no tiene `…-original.html`, copiar primero la vigente con ese nombre. Si ya lo
  tiene, no se toca: la persona decidió (2026-12-02) que «Original» sea siempre la primera versión, no la inmediatamente
  anterior. Las versiones intermedias quedan solo en git.
- **Costo a recordar:** los arreglos funcionales van en las dos versiones (p. ej., la corrección de las nubes se aplicó a ambas portadas).
- **Por omisión** se muestra la actual; la preferencia vive en `localStorage` (`vip_vista`), por navegador.

## Trayectorias (2 dic 2026)

- El usuario autorizó línea de tiempo y tabla «que convivan con las fichas»: selector interno `tr_vista`, línea de tiempo por omisión.
- Lección técnica: `comun/oficio.css` anima `main` con `transform`; cualquier hijo con `position:fixed` queda anclado a `main` y no a la ventana. Si una página necesita un panel fijo, debe anular esa animación en `main`.
- En páginas con datos personales (Trayectorias) las simulaciones y pruebas se hacen con Supabase simulado y personas inventadas; no se consulta la base real. Guion reutilizable: `cap.cjs`/`prob.cjs` del scratchpad de la sesión (no está en el repo).
- El arreglo funcional de la ficha en teléfono fue distinto en cada versión: panel lateral en la actual, desplazamiento hasta la ficha en la original.

