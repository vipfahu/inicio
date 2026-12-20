# Gestión de Información VIP — FAHU USACH

Carpeta `vipfahu/` = raíz del sitio. Sitio estático publicado en Netlify: https://vipfahu.netlify.app (repo `vipfahu/inicio`; estos archivos van en la raíz del repo).

## Estructura
- `index.html` — portal de entrada (tarjetas de los tres subsistemas + accesos a los paneles del equipo).
- `normativa-postgrados/` — Normativa Postgrados: `index.html` público, `admin.html` panel, `data/`, `support.js`, `assets/`.
- `cursos-formacion/` — Cursos de Formación Multidisciplinar: `index.html` oferta pública por semestre + estadísticas, `admin.html` panel (programas, semestres, cuentas), `data/`, `support.js`, `assets/`.
- `trayectorias-academicas/` — Trayectorias Académicas: `index.html` (todo requiere cuenta; sin vista pública), `data/supabase/config.js`, `support.js`, `assets/`.
- `concesiones-excepcion/apps-script/` — Concesiones Académicas de Excepción: plataforma en Google Workspace (Apps Script sobre la planilla y el Formulario de la cuenta institucional). No se publica en el sitio; instalación en su `README.md`. En el portal, la tarjeta 05 y el acceso «Concesiones ↗» del encabezado enlazan al formulario (`URL?v=solicitud`) y al panel interno (Web App de Apps Script). **Esta tarjeta se editó directamente en el repositorio:** si el sitio se regenera desde el espacio de diseño, hay que llevar ahí el mismo cambio.
- `grupos-investigacion/` — Grupos y Programas Centro de Investigación: `index.html` catálogo **público** (instancias con sus resoluciones de creación, modificación, normativa interna e integrantes; reglamentos internos y modelos de resolución), `admin.html` panel (plataforma `grupos` en la matriz de accesos). Depósito público `grupos`.
- `comisiones-evaluacion/` — Comisiones de Evaluación Académica (Procesos de Jerarquización): `index.html` único. Lectura para cuentas **@usach.cl que entran con Google** y para el equipo; edición para quien tenga Edición/Administración en la plataforma `comisiones`. Composición vigente por unidad (por puntaje), de Facultad (por criterios) y especial, consulta a una fecha, historial y resumen de la norma (D.U. 26/1986, 123/1987, 848/1988). No guarda evaluaciones. Depósito privado `comisiones` (URL firmadas).
- `programas-asignatura/` — Programas de asignatura de los postgrados: plan de estudios de cada programa, programa (PDF o Word) de cada asignatura con historial de versiones y vigencia por año (vigente, por confirmar, falta). Lectura **pública**; edición para quien tenga Edición/Administración en la plataforma `asignaturas` (función `puede_editar('asignaturas')`). Se entra desde el botón «Programas de asignatura» de la cabecera de Normativa (vistas actual y original) o por `/asignaturas`. HTML y JS simples, fuera del espacio de diseño: `app.js` (todo el comportamiento, común a las dos vistas), `base.css` (estilos de la primera versión), `actual.css` (estética del portal sobre la base), `index.html` (actual) e `index-original.html` (primera versión). Ingreso con la cuenta del portal (correo y contraseña); la sesión es la misma del resto del sitio. Tablas `pa_asignaturas`, `pa_documentos`, `pa_revisiones`, depósito público `asignaturas`. Los correos de autoría no son legibles para visitantes: solo quien edita los obtiene, con `pa_autores()`. Importa la matriz de un programa desde Excel (columnas `Semestre`, `Asignatura` y una por año; «Ok» = vigente, «Confirmar…» = por confirmar, «Enviar…» = falta). Vino del repositorio `jcastillose/programas-asignatura-fahu` (dic 2026). Pendiente: probar el modo editor (cargar, reemplazar, recuperar y eliminar un PDF) y cargar las matrices de los 15 programas que faltan; hoy solo tiene plan el Doctorado en Historia.
- `comun/` — `vip.css` y `vip.js`, compartidos por Grupos y Comisiones. **Estos dos módulos son HTML y JS simples, no salen del espacio de diseño**: no se regeneran desde ahí ni dependen de `support.js`.
- `supabase/migraciones/` — SQL aplicado en el proyecto (registro; Netlify no lo publica). `2026-11-04-grupos-y-comisiones.sql`: tablas `gi_*` y `ce_*`, permisos, depósitos, plataformas `grupos` y `comisiones` en `accesos`, alta de cuentas @usach.cl con Google.
- `netlify.toml` — cabeceras, caché y rutas cortas: `/normativa`, `/admin`, `/cursos`, `/cursos/admin`, `/trayectorias`, `/grupos`, `/grupos/admin`, `/comisiones`, `/asignaturas`.
- `404.html` — página de error propia.

## Datos (Supabase, un solo proyecto para los tres subsistemas)
Los scripts SQL viven en el proyecto de diseño (no se publican). Orden de ejecución, una sola vez cada uno, en SQL Editor:
1. `normativa-postgrados/data/supabase/setup.sql` — perfiles, invitaciones, documentos, actividad, funciones `es_editor()` / `es_admin()`. Luego `migracion-mi-cuenta.sql` (sep 2026): cada persona edita su propio nombre, correo y contraseña desde «Mi cuenta» en los tres paneles. Al final de todo, `migracion-accesos.sql` (sep 2026): accesos diferenciados por plataforma (Sin acceso / Consulta / Edición / Administración por cuenta y plataforma; `perfiles.rol` queda como rol general). Después de accesos, `trayectorias-academicas/data/supabase/migracion-bajas.sql` (oct 2026): desactivación reversible de fichas y catálogo de motivos (Acogido a retiro, Destitución, Renuncia).
2. `cursos-formacion/data/supabase/setup-cursos.sql` → `seed-cursos.sql` → `migracion-programas-cuentas.sql`.
3. `trayectorias-academicas/data/supabase/setup-trayectorias.sql` → `seed-trayectorias.sql` → `migracion-encasillamiento.sql` → `migracion-archivos.sql`.

Los archivos con datos personales (`seed-trayectorias.sql`, `catalogo.js` de trayectorias) **nunca** se copian a esta carpeta.

## Cuentas y niveles
Una sola cuenta (correo + contraseña) para todo el sistema, con un **nivel por plataforma** que se fija en la matriz «Acceso por plataforma» de la pestaña Usuarios/Cuentas de cualquier panel: Sin acceso · Consulta · Edición · Administración. El **rol general** «Admin. general» (columna rol de la lista de cuentas) administra cuentas y accesos de las tres plataformas; solo otra administración general puede otorgarlo. Invitar desde un panel autoriza únicamente esa plataforma.
Una sola tabla `perfiles` para todo el sistema; el rol se interpreta por subsistema:

| rol            | Normativa                     | Cursos                                        | Trayectorias            |
|----------------|-------------------------------|-----------------------------------------------|-------------------------|
| administrador  | todo + cuentas                | todo: programas, semestres, cuentas, oferta   | todo + cuentas + sistema |
| editor         | carga y edita documentos      | cursos de sus programas asignados             | solo visión             |

Alta siempre por invitación (pestaña Cuentas/Usuarios de cualquier panel); la persona crea su contraseña con «Primera vez». La primera cuenta registrada queda administradora.

**Excepción (nov 2026):** una cuenta @usach.cl que entra **con Google** se crea sin invitación y sin perfil: solo puede leer Comisiones; no entra a ningún panel. Las cuentas con contraseña siguen exigiendo invitación, porque el proyecto no confirma correos (cualquiera podría registrar una dirección @usach.cl ajena). Para que el ingreso con Google funcione hay que habilitar el proveedor Google en Supabase (Authentication → Sign In / Providers → Google) con un cliente OAuth de Google Cloud y agregar `https://vipfahu.netlify.app/**` en Authentication → URL Configuration → Redirect URLs. Si se invita a alguien que ya entró con Google, su perfil se crea al invitarlo.

## Enlaces para compartir documentos (nov 2026)
Cada PDF tiene «Copiar enlace» en la lista y en el visor. El enlace apunta a la plataforma, no al archivo, y abre el documento en el visor:
- Normativa: `…/normativa-postgrados/index.html?doc=ID` (público).
- Grupos: `…/grupos-investigacion/index.html?i=SIGLA&doc=ID` y `?ref=ID` para normativa y modelos (público).
- Comisiones: `…/comisiones-evaluacion/index.html?res=ID`; exige iniciar sesión (depósito privado).
- Trayectorias: `…/trayectorias-academicas/index.html?archivo=ID`; solo cuentas con acceso a Trayectorias (depósito privado, datos personales).
Los depósitos privados nunca entregan un enlace directo al archivo: las URL firmadas vencen en una hora y no se copian. Cursos no tiene PDF y CAE queda fuera.
**Normativa y Trayectorias se editaron directamente en el repositorio:** si se regeneran desde el espacio de diseño, hay que llevar ahí el cambio. Lo mismo vale para el botón «Programas de asignatura» de la cabecera de Normativa (`index.html` e `index-original.html`) y para la plataforma `asignaturas` agregada a `PLATS` (dic 2026) en los paneles de Normativa, Cursos y Trayectorias (ambas vistas).

## Vistas original y actual (dic 2026)
Todo rediseño conserva la vista anterior, y quien visita el sitio elige cuál ver con el selector «Vista: Original / Actual» (abajo a la izquierda). La elección se guarda en su navegador (`vip_vista`) y vale para todo el portal; por omisión se muestra la actual.
- **Cómo funciona** (`comun/vista.js`, incluido en el `<head>` de cada página): las páginas rediseñadas existen en dos archivos, `x.html` (actual) y `x-original.html`, enlazados entre sí con `data-par`; si la preferencia no coincide con la página abierta, redirige conservando la consulta. En las páginas que solo recibieron la capa de detalles, la vista original desactiva `comun/oficio.css`.
- **Hoy tienen dos versiones:** portada (`index.html` / `index-original.html`), Grupos, Comisiones, Cursos, Normativa, Trayectorias y Programas de asignatura (esta última comparte `app.js`: una corrección funcional se hace una sola vez) (`index.html` / `index-original.html` en su carpeta; las originales de Grupos y Comisiones usan `comun/vip-original.css`). Grupos (actual) tiene tres vistas internas (`gi_vista`): Cronología, Directorio e Índice; los avisos de datos faltantes solo se ven con `?previa=1`. El selector «Vista» va en una franja fija de 34 px arriba a la derecha (`--vip-vista-alto`); la página baja ese alto. Grupos y Comisiones (actuales) usan la cabecera de una línea `.cabeza.una`.
- **Comisiones:** la composición vigente tiene cuatro vistas internas (`ce_vista`): planilla (por omisión), por persona, cuadro de cupos e índice. «Registrar designación» guarda la resolución y hasta tres integrantes en un paso. `comun/vista.js` marca `<html data-vista>`: los selectores internos deben buscar `button[data-vista]`, nunca `[data-vista]` a secas.
- **Trayectorias:** la matriz tiene tres vistas internas (`tr_vista` en `localStorage`): línea de tiempo (por omisión), tabla y fichas. En línea de tiempo y tabla, y siempre en pantallas de hasta 1120 px, la ficha se abre como panel lateral fijo; por eso la página anula la animación de entrada de `main` (un `transform` en `main` descoloca el panel).
- **Regla para cualquier rediseño futuro:** (1) simular y obtener autorización; (2) si la página aún no tiene `…-original.html`, copiar la vigente con ese nombre; **si ya existe, no se toca**: «Original» es siempre la primera versión, la anterior a todo rediseño (decisión del 2-12-2026), y las versiones intermedias quedan solo en el historial de git; (3) agregar la etiqueta de `comun/vista.js` con `data-par` en ambas; (4) anotar aquí la página.
- **Costo:** una corrección funcional (no de diseño) debe hacerse en las dos versiones de la página.

## Mantenimiento
- Trayectorias ▸ **Sistema**: estado de migraciones, registro de actividad y depuración de archivos huérfanos del depósito privado.
- Trayectorias ▸ **Respaldos**: migración manual de los enlaces de Drive al depósito (abrir → descargar → cargar).
- Regenerar esta carpeta desde el espacio de diseño tras cada cambio y hacer `git push`; Netlify despliega solo.
- **Copia en disco externo** (`copiar-sitio.command`, macOS): trae lo último de `main` y deja en `/Volumes/SanDisk Extreme/web` (el primer disco cuyo nombre empiece por «SanDisk») (u otro destino: `./copiar-sitio.command /Volumes/NOMBRE/web`) un espejo de lo que publica Netlify, con `COPIA.txt` (fecha y versión). No copia el código de Apps Script ni las migraciones (no se publican) ni los **datos** de Supabase: sin conexión, la copia muestra la estructura pero no el contenido. Solo borra dentro de una carpeta vacía o marcada como copia (`.copia-vipfahu`). Se puede programar como tarea local en Claude Code de escritorio (Code ▸ Scheduled ▸ New task ▸ «Only on this computer», carpeta local = el repositorio, instrucción: «Ejecuta ./copiar-sitio.command y dime la última línea»); solo corre con la app abierta y el computador despierto.

Última generación: ver `?v=` en los `<script>` de cada `index.html`.
