`scriptId` (engranaje del editor; va en `.clasp.json`) ≠ `deploymentId` (`AKfycb…`, tramo de la URL entre /s/ y /exec; va en `desplegar.js`).

Tipo: técnico

En un clon nuevo `desplegar.js` falla con «Falta .clasp.json»: crearlo con `node configurar-clasp.js <scriptId>` o copiar el `.clasp.json` de la carpeta anterior. `clasp login` es global y sirve para cualquier carpeta.

**Por qué importa:** Confusión recurrente; dar siempre la tabla de cuál es cuál.

## Publicar desde una copia nueva del repositorio (2026-12-03)
- `.clasp.json` y `.despliegue.json` no van a GitHub: una copia nueva del repositorio no publica hasta crearlos. Los síntomas, en
  orden: «Falta .clasp.json» → «Falta el ID de la implementación».
- **Tercer ID que se confunde: el de la planilla** (44 caracteres, en la URL entre `/d/` y `/edit`). Puesto en `.clasp.json` da
  «Invalid script key» en `clasp push`. El `scriptId` se saca desde la planilla: Extensiones → Apps Script → engranaje.
- El `deploymentId` vigente no hay que buscarlo en el editor: es el del enlace del portal (`index.html` de la raíz), que es
  público. Se puede pasar así: `./actualizar.command "$(grep -o '/s/AKfycb[A-Za-z0-9_-]*/exec' ../../index.html | head -1 | sed 's#/s/##; s#/exec##')"`.
- Por qué importa: la persona dijo «ya publiqué y probé» cuando la publicación no había llegado (la copia local no tenía esos
  archivos) y se construyó una etapa encima. Antes de dar por publicada una versión, pedir una señal visible concreta
  (p. ej. «¿ve el enlace “Vista original” en la cabecera?») o la última línea de la terminal.
