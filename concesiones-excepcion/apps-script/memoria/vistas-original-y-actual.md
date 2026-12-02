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

## Comisiones, segunda ronda (2 dic 2026)

- El usuario autorizó planilla y por persona «que convivan con el cuadro de cupos», contra mi recomendación de dejar fuera «por persona» mientras la base esté vacía. Quedaron cuatro vistas.
- Error mío que estuvo publicado unas horas: `comun/vista.js` pone `data-vista` en `<html>` y Comisiones delegaba los clics con `closest("[data-vista]")`, así que todo clic se tomaba por cambio de vista y los botones (ver resolución, agregar integrante) no hacían nada. No se notó porque la base estaba vacía y la prueba anterior no pulsaba esos botones tras añadir `vista.js`. Regla: selectores delegados con el elemento (`button[data-vista]`), y volver a probar los botones de una página cuando se le añade un script común.



## Grupos (2ª revisión, 2 dic 2026)
- Selector interno `gi_vista`: Cronología (por omisión), Directorio, Índice; botones `button[data-gv]`.
- Decisión del usuario: los avisos de datos faltantes («sin registrar», fecha en rojo ≥5 años sin resolución) se muestran solo en vista previa (`?previa=1`); el público ve la celda vacía. Por qué: la página es pública y un vacío de archivo no debe leerse como instancia inactiva. Aplicar el mismo criterio en otros catálogos públicos.

## Selector «Vista» al pie y cabecera de una línea (2 dic 2026)
- El selector de `comun/vista.js` va en una franja fija de 34 px en el borde superior, a la derecha (pedido del usuario: «siempre visibles en la sección superior derecha»); `body` baja 34 px. Antes probé ponerlo al pie y el usuario lo rechazó por quedar fuera de la vista. La píldora flotante abajo a la derecha Fijo tapaba botones y celdas (lo señalé tres veces antes de que el usuario autorizara moverlo).
- En páginas DC, `#dc-root` y `.sc-host` miden 100 % del alto y el contenido desborda: un elemento agregado a `body` cae a media página. `vista.js` les pone `height:auto;min-height:100%`. Verificar cualquier página DC nueva.
- Cabecera de una línea: clase `.cabeza.una` en `comun/vip.css` (Grupos y Comisiones actuales). Las originales usan `vip-original.css` y no cambian.
- La franja expone `--vip-vista-alto`; los paneles fijos con `top:0` deben usar `top:var(--vip-vista-alto,0px)` y los `sticky` quedan en `top:50px`. Los contenedores con `min-height:100vh` en línea se reducen 34 px (DC serializa el estilo con espacio: `min-height: 100vh`).
