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
