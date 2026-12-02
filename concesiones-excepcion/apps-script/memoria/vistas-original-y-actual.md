Todo rediseño del portal conserva la vista anterior y la deja seleccionable con el selector «Vista: Original / Actual» (`comun/vista.js`).

- **Decisión de la persona (2026-12-02):** tras autorizar varios rediseños pidió (a) recuperar las vistas originales, (b) un
  selector entre original y actual, y (c) que el criterio rija para todo rediseño futuro. Antes yo había entendido mal su
  pedido («que convivan ambas interfaces») como un selector entre dos alternativas de Comisiones: ante «ambas», preguntar cuáles.
- **Cómo aplicarlo:** página rediseñada = dos archivos (`x.html` actual, `x-original.html`), cada uno con
  `<script src="…/comun/vista.js" data-par="/ruta/absoluta/de/la/otra">` en el `<head>`. Las originales de Grupos y Comisiones
  usan `comun/vip-original.css`. La capa `oficio.css` se desactiva en vista original. Detalle y lista de páginas en el README.
- **Antes de rediseñar algo:** copiar primero la página vigente como `…-original.html` (reemplaza a la original previa).
- **Costo a recordar:** los arreglos funcionales van en las dos versiones (p. ej., la corrección de las nubes se aplicó a ambas portadas).
- **Por omisión** se muestra la actual; la preferencia vive en `localStorage` (`vip_vista`), por navegador.
