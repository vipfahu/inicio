El folio CAE es `NN/AAAA`, se reinicia solo cada año y puede pasar de 99; ningún código debe exigir exactamente dos dígitos.

Tipo: decisión

- **Qué pasó (2026-12-24):** la persona preguntó si desde 2027 las CAE podían llevar el año en su numeración. Ya lo llevan:
  `siguienteFolio` (Logica.gs) toma el mayor correlativo del año de recepción y suma uno; la primera de 2027 será `01/2027`.
  Se le ofreció un formato nuevo y decidió **mantener `NN/AAAA`**.
- **Corrección:** el enlace directo del panel (`?folio=`) y la migración solo aceptaban dos dígitos; desde la solicitud 100 del
  año el enlace no abría el expediente. Ahora aceptan dos o más (`\d{2,}`), y la clave de orden por folio usa año × 100000.
- **Cómo aplicar:** validar folios con `^\d{2,}\/\d{4}$`. Una prueba en `tests/logica.test.js` falla si un archivo vuelve
  a contener `\d{2}\/`. La persona autorizó aplicar la misma corrección en `PanelOriginal.html` (excepción puntual a
  «la Original no se toca»): solo esas dos líneas.
- **Sin probar:** el cambio de año en producción; el año es el de la fecha de recepción, no el del semestre solicitado.
