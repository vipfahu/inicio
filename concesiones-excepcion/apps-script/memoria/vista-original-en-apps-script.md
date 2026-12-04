En Apps Script la «vista original» se sirve con `?vista=original` desde archivos `…Original.html`; no hay selector con memoria.

Tipo: diseño

- **Qué pasó (2026-12-02):** la persona autorizó rediseñar CAE en tres etapas, en este orden: (3) ajustes comunes, (1) bandeja por
  acción tras revisar juntos la tabla de estados, (2) ficha guiada al final «estando todo OK». La etapa 3 se aplicó ese día.
- **Mecanismo:** `PanelOriginal.html`, `SolicitudOriginal.html` y `SeguimientoOriginal.html` son copias de la primera versión;
  `doGet` agrega «Original» al nombre de la plantilla si `vista=original`. El panel actual enlaza «Vista original» en la cabecera
  y la original enlaza «Vista actual»; formulario y seguimiento lo llevan en el pie. No se recuerda la elección: los correos y
  enlaces abren siempre la actual. **No reemplazar los `…Original.html`** en rediseños posteriores.
- **Cuidado:** las originales comparten las `api_*` con la actual. Si un rediseño cambia la forma de una respuesta del servidor,
  hay que mantenerla compatible o la original se rompe.
- **Etapa 3:** todo en Archivo (sin Spectral), cabecera de una línea, la bandeja en teléfono muestra estado y días, y
  «Plantillas de correo» ya no se desborda en teléfono (`.grid-pl` a una columna).
- **Para la etapa 1:** `PLAZOS_ANALISTA` (Logica.gs) ya define la tarea de la analista en cada estado; usarla como base del
  agrupamiento «a quién le toca» en vez de inventar una tabla nueva.
- **Capturas del panel:** el arnés de `tests/escenario.js` + Playwright (ver scripts de sesiones anteriores) tarda unos 3 min
  por la carga de fuentes; correrlo en segundo plano y sin tubería (`| tail` deja el archivo vacío hasta el final).
- **Publicación:** la persona debe ejecutar `actualizar.command`; desde la nube solo se deja en `main`.

## Bandeja «Por acción» (2026-12-02)
- La bandeja abre agrupada por a quién le toca mover la solicitud: equipo de análisis · V°B° del Vicedecano/a · otra unidad
  (con el nombre de la unidad en cada fila) · cerradas plegadas. Convive con la «Lista» de siempre (selector en la bandeja;
  la elección se recuerda por navegador en `localStorage`, clave `cae_bandeja_vista`).
- La clasificación vive en el servidor (`grupoBandeja` en `Logica.gs`, con prueba que recorre todos los estados): un estado
  nuevo cae en «equipo» salvo que se agregue a `ESPERA_OTRA_UNIDAD`. «Informe de Registro Curricular» va en «otra unidad»
  (decisión de la persona): el equipo hace seguimiento, pero la respuesta no depende de él.
- `api_bandeja` solo **agrega** campos (`grupo`, `unidad`, `ruta`, `diasHabiles`, `plazo`): `PanelOriginal.html` usa la misma
  API y no debe romperse. Por qué importa: la vista original no tiene servidor propio.
- Con plazo de analista, los días que se muestran son los de ese plazo (`plazo.transcurridos`), no los días en el estado:
  mostrar ambos contadores daba «0 días · plazo vencido».

## Ficha guiada (2026-12-03)
- La ficha abre «Guiada»: ruta de pasos arriba, tarjeta «Paso siguiente» con la salida que continúa el trámite destacada y las
  demás en «Otras salidas», y solo los campos del paso. Convive con la «Completa» (selector en la ficha; `localStorage`, clave
  `cae_ficha_vista`). Solo para nivel Edición o superior; Consulta ve la ficha de siempre.
- Las reglas viven en `Logica.gs` y tienen prueba: `salidaPrincipal` (el paso que sigue en la ruta; vacío en los
  `PASOS_DE_DECISION`: `vb`, `vb_rechazo` y, por pedido de la persona el 2026-12-03, `revision`. Ahí el paso es un veredicto
  con consecuencias distintas para el estudiante: todas las salidas van a la vista con el mismo peso y la ruta dice «Sigue:
  según la decisión de este paso» en vez de anticipar un resultado. No destacar una salida en un paso de decisión) y `CAMPOS_POR_PASO`/`camposDelPaso`. Un estado nuevo abierto sin salida principal
  hace fallar la prueba.
- La tabla `CAMPOS_POR_PASO` fue validada por la persona el 2026-12-04, tras publicarla y verla en la plataforma real (antes era
  una inferencia a partir del flujo). No cambiarla sin consultar.
- Los campos plegados siguen en la página (dentro de `<details>`): `guardarGestion` lee los seis `g_*` siempre. No quitarlos del
  DOM o «Guardar cambios» los borraría. Un campo con contenido nunca se pliega; el Vicedecano/a siempre ve su observación.
- `panelGestion(e, edita, guiada)` sirve a ambas fichas: los botones, el V°B° «por otro medio» y los avisos se escriben una vez.
- `api_expediente` solo agrega campos (`ruta`, `grupo`, `unidad`, `plazo`, `principal`, `camposPaso`).
- En teléfono la tarjeta del paso va antes de los datos, **salvo en los pasos de V°B°** (`vb`, `vb_rechazo`): ahí los datos y
  la bitácora van primero, para que la decisión se tome después de leer (pedido de la persona, 2026-12-03).
  Para no obligar a recorrer la ficha, en esos pasos hay un botón «Ir a la decisión ↓» bajo la ruta (solo teléfono): salta con
  `scrollIntoView` (sin ancla `#`, que dentro del iframe de Apps Script no es confiable, y sin desplazamiento suave).
