# Plataforma CAE · Google Workspace (Apps Script)

Gestión de las Concesiones Académicas de Excepción (CAE) del Vicedecanato de Investigación y Postgrado FAHU,
montada sobre la planilla y el Formulario de Google que ya se usan, en la cuenta `viceinvestigacionfahu@usach.cl`.

- **Ingreso de solicitudes:** formulario propio con la estética VIP (`…/exec?v=solicitud`), con ingreso por cuenta USACH. Los antecedentes
  (hasta 3 archivos, 10 MB c/u, 20 MB en total) quedan en la carpeta del expediente. El Formulario de Google anterior sigue conectado
  mientras se mantenga abierto; ambos comparten el mismo correlativo de folios.
- **Base de datos:** pestañas nuevas en la misma planilla (privada; solo la cuenta institucional tiene acceso directo).
- **Panel del equipo:** aplicación web de Apps Script. La identidad la da la cuenta Google USACH; los privilegios, la pestaña «Cuentas».
- **Correos:** salen desde la cuenta institucional; las respuestas llegan a la analista del caso.
- **Archivos:** carpeta `Plataforma CAE · NO COMPARTIR / Expedientes / AAAA / NN-AAAA` en el Drive institucional.
- **Seguimiento del estudiante:** la misma aplicación web con `?v=seguimiento`; cada estudiante ve solo las solicitudes enviadas desde su cuenta.

Este directorio no contiene datos personales y no se publica en el sitio (ver `netlify.toml`).

## Archivos

| Archivo | Contenido |
|---|---|
| `Logica.gs` | Reglas puras: estados, transiciones, folios, migración, destinatarios, días hábiles, validación de cuentas |
| `Config.gs` | Pestañas, columnas, parámetros y textos iniciales de los 15 correos |
| `Datos.gs` | Lectura/escritura de pestañas como tablas; caché de lecturas por ejecución, borrado de filas y cerrojo (`conCerrojo_`) |
| `Cuentas.gs` | Identidad, niveles y pantalla «Cuentas» |
| `Correo.gs` | Plantillas, variables y envío |
| `Archivos.gs` | Carpetas por expediente, subida y descarga |
| `Flujo.gs` | Recepción del Formulario, bandeja, expediente, cambios de estado |
| `Web.gs` | Puntos de entrada web, configuración y seguimiento |
| `Formulario.gs`, `Solicitud.html` | Formulario web para estudiantes (validación, antecedentes, límite de 3 solicitudes por cuenta al día) |
| `Diario.gs` | Recordatorios (admisibilidad y plazo del programa) y control de compartición (08:00) |
| `Feriados.gs` | Feriados de Chile automáticos (calendario público de Google, caché mensual) para los días hábiles |
| `Instalar.gs` | Menú «CAE», instalación en dos pasos y diagnóstico |
| `Panel.html`, `Seguimiento.html` | Panel del equipo y seguimiento del estudiante |
| `appsscript.json` | Manifiesto (zona horaria, permisos, publicación web) |
| `tests/` | Pruebas en Node con un simulador de los servicios de Google |
| `.claspignore`, `configurar-clasp.js`, `desplegar.js` | Subida del código con `clasp` (lo que no se sube; creación de `.clasp.json`; subir y publicar en un comando) |

## Instalación (cuenta institucional, ~20 minutos)

Todo se hace **con la sesión de `viceinvestigacionfahu@usach.cl`**. La instalación no borra nada: crea un respaldo de valores,
agrega pestañas y oculta (no elimina) las columnas de gestión antiguas.

1. **Abrir el editor.** En la planilla «Concesión Académica de Excepción Postgrado (Respuestas)»: *Extensiones → Apps Script*.
2. **Subir el código con `clasp`** (requiere Node.js en el computador):
   - Una vez, con la sesión institucional: activar «Google Apps Script API» en https://script.google.com/home/usersettings
   - Copiar el «ID de la secuencia de comandos» desde *Configuración del proyecto* (engranaje) del editor.
   - En una terminal, dentro de esta carpeta:
     ```
     node configurar-clasp.js <ID>
     npx @google/clasp@3.4.1 login
     npx @google/clasp@3.4.1 status
     npx @google/clasp@3.4.1 push --force
     ```
     `status` debe listar 15 archivos (11 de código, 3 páginas y `appsscript.json`); `--force` reemplaza el manifiesto.
   - Al terminar la instalación: `npx @google/clasp@3.4.1 logout` (borra la credencial del computador).
   - Alternativa sin `clasp`: en *Configuración del proyecto* marque «Mostrar el archivo de manifiesto», cree un archivo por cada
     `.gs` y `.html` con el mismo nombre y pegue el contenido; reemplace `appsscript.json`.
3. **Paso 1.** Vuelva a la planilla y recárguela. Aparece el menú **CAE**. Ejecute *CAE → Instalación · paso 1* y autorice
   los permisos que Google solicita (Drive, Hojas, Formularios, envío de correo, disparadores).
4. **Completar a mano** en la planilla:
   - **Cuentas:** el correo `@usach.cl` de cada analista que aparece (se precargan por nombre desde la planilla antigua),
     y agregue al Vicedecano/a (`administracion`), a Registro Curricular (rol «Registro Curricular», nivel `sin_acceso`)
     y a quien corresponda. Debe haber al menos una persona con nivel `administracion`.
   - **Programas:** `correo_direccion` y `analista` (correo) de cada programa.
   - **Parámetros:** `enlace_rc` (plataforma de Registro Curricular).
5. **Publicar el panel (antes del paso 2).** En el editor: *Implementar → Nueva implementación → Aplicación web*.
   «Ejecutar como: **yo**» · «Quién tiene acceso: **cualquier usuario de usach.cl**». Copie la URL.
   Este orden importa: la dirección del panel es el enlace de seguimiento que llevan los correos al estudiante, y el paso 2 se niega
   a ejecutarse sin ella.
6. **Paso 2.** *CAE → Instalación · paso 2*: migra las solicitudes existentes (regla: vale el último estado registrado, de derecha
   a izquierda ESTADO ACTUAL → ESTADO → Estado de Presentación), corrige folios, crea los expedientes en Drive, oculta las columnas
   antiguas y activa los disparadores. **No envía correos.** Desde aquí, cada solicitud nueva recibe su correo de recepción.
7. **Probar la identidad (crítico).** Abra la URL con la cuenta USACH de una analista (no la institucional).
   Debe ver la bandeja con su nombre arriba a la derecha. Si ve «Google no entregó su correo», el dominio no está entregando
   la identidad a aplicaciones ejecutadas como la cuenta dueña: **no use el sistema** y avise (ver «Riesgos»).
8. **Diagnóstico.** *CAE → Diagnóstico* lista lo que falte (correos, disparadores, feriados automáticos, accesos no autorizados).
9. **Retirar accesos directos.** Quite de «Compartir» a quienes hoy editan la planilla: desde ahora trabajan en el panel.
   La tarea diaria avisará por correo si vuelve a aparecer un acceso no autorizado.
10. **Formulario para estudiantes.** Comparta `URL?v=solicitud` (y `URL?v=seguimiento`). Cuando el formulario web esté probado, cierre el
    Formulario de Google (*Respuestas → No aceptar respuestas*) con un mensaje que indique la nueva dirección.

**Actualizar el código más adelante:** en macOS, doble clic en `actualizar.command` (`git pull` + `node desplegar.js`); o bien `node desplegar.js` (la primera vez, `node desplegar.js <ID de la implementación>`): corre las pruebas, sube el código y publica una versión nueva en la misma URL. La planilla se pone al día sola en la primera visita al panel o al formulario (agrega lo nuevo sin tocar las plantillas que el equipo haya editado, renueva las listas desplegables de «Cuentas» y «Programas» con los roles y niveles vigentes, corrige folios guardados como fecha, protege la hoja de respuestas, y lo anota en la Bitácora); si esa actualización automática falla, el panel lo avisa a las cuentas de administración con el motivo, y se aplica con el botón **Aplicar actualización** (aviso superior o *Configuración*), que muestra qué cambió. *CAE → Actualizar* (menú de la planilla, solo con la cuenta institucional) queda como respaldo.

## Cómo opera

**Cuentas.** Una cuenta es una fila en «Cuentas» (correo, nombre, rol, nivel, programas, activo, correos que recibe). No hay contraseñas:
se ingresa con Google. Niveles: `sin_acceso` (solo recibe correos) · `consulta` (bandeja, panorama, indicadores y expedientes sin fundamentación, archivos, RUN ni teléfono; Configuración solo lectura; no ve Plantillas de correo)
· `edicion` (tramita, anota, sube archivos, edita plantillas, se asigna o asigna casos a otra analista, edita el correo de dirección de los programas) · `administracion` (además cuentas, programas y parámetros).
Cada llamada del panel vuelve a leer la matriz, así que un cambio rige en la siguiente acción de esa persona. Para suspender una
cuenta se desactiva; «Eliminar» borra su fila (`api_eliminarCuenta(correo, fila)`, pensado para registros duplicados, que la lista
marca) y lo anota en la bitácora. La cuenta institucional es administradora fija y no se puede dejar el sistema sin otra administración activa.
**Aviso de perfil.** Crear una cuenta o cambiar su perfil (rol, nivel, programas, activo o copias: `CAMPOS_PERFIL` en Cuentas.gs) envía
automáticamente a esa persona un correo con el perfil vigente y, si es un cambio, el detalle «antes → ahora» (`notificarCuenta_`);
desactivarla le avisa que ya no tiene acceso. Cambiar solo nombre o notas no avisa. El aviso sale después de guardar: si falla, la
cuenta queda guardada y el error se anota en la bitácora; «Enviar enlace» en «Editar cuenta» lo reenvía (`api_avisarCuenta`).

**Correo del estudiante.** Administración puede cambiarlo desde la ficha (botón «Cambiar» junto al correo;
`api_cambiarCorreoEstudiante`): se actualizan el correo de contacto y la cuenta con que el estudiante ingresa al seguimiento, la
bitácora registra «anterior → nuevo» y el estudiante recibe en la dirección nueva el aviso automático de que su solicitud está
registrada en la plataforma (plantilla `registro_estudiante`, con el estado actual y el enlace de seguimiento). Con una dirección que
no sea @usach.cl recibe los correos, pero no puede ingresar al seguimiento; el panel lo advierte antes de confirmar.

**Flujo.** Recibida → En revisión de admisibilidad → Admisible para análisis / Rechazada / No procede → Informe de Registro Curricular
→ Pronunciamiento del programa (solicitado vía STD; la plataforma solo registra el estado, sin correo) → V°B° a la respuesta del Comité.
Las salidas negativas de la admisibilidad (Rechazada y No procede, ambas con motivo obligatorio desde estos pasos) siguen disponibles desde Admisible para análisis,
Informe de Registro Curricular y Pronunciamiento del programa (desistimiento, antecedentes que invalidan la presentación, trámite que
corresponde a otra vía), con el mismo correo al estudiante; después del V°B° la salida negativa es la del Comité (CAE rechazada)
(o devolución al programa vía STD, con observación) → decisión del V°B°: CAE admisible o CAE rechazada (ambas siguen a Registro
Curricular por STD, que numera y distribuye la resolución; correo al estudiante con el estado y el aviso de que la resolución está en
elaboración) → **Proyecto de resolución enviado a Decanato (firma)** (el Vicedecanato redacta el proyecto de resolución y lo despacha
por STD a Decanato para la firma de la Decana: se registran fecha y N° STD del despacho, obligatorios; sin correo; ids `firma_decanato`
tras CAE admisible y `rechazo_firma_decanato` tras CAE rechazada; el estudiante ve «Resolución en trámite de firma») → **Resolución
numerada y despachada por Registro Curricular** (firmada por la Decana, Registro Curricular le pone número y fecha, la despacha al
estudiante por correo y finaliza el STD: número y fecha se registran como obligatorios en este paso, con el archivo opcional en la categoría «Resolución»; sin correo; ids `res_recibida` tras CAE admisible y
`res_rechazo_recibida` tras CAE rechazada) → Resuelto / Negado (sin correo; «Comentario para su registro» opcional). Al registrar el
V°B° en cualquiera de sus tres salidas, la analista del caso (o quien pueda asignarla) recibe el correo automático `vb_dado` con la
decisión, la propuesta del Comité, la observación si la hay y el paso siguiente; no se envía si quien registra el V°B° es la propia
analista («aprueba por otro medio»).

**Paso a Informe de Registro Curricular.** Exige el N° STD ya registrado (el botón queda bloqueado hasta guardarlo; el servidor también
lo valida). Antes del cambio se genera automáticamente el **PDF del formulario de solicitud** (lo que el estudiante envió: datos, programa,
requerimiento, fundamentación y lista de antecedentes), que queda en el expediente con la categoría «Formulario de solicitud (PDF)» y se
ofrece para ver o descargar; si no se puede generar, el estado no cambia. Analistas y administración también pueden pedirlo con
«PDF del formulario de solicitud» en «Archivos del expediente». Se genera **una sola vez** por solicitud: si ya existe, una ventana
informa cuándo y quién lo generó y ofrece verlo o descargarlo (solo si su archivo se borró de Drive se vuelve a generar). La
generación a pedido toma el cerrojo del script y vuelve a comprobar, para que dos pedidos simultáneos no produzcan dos PDF. Si un
expediente tiene más de un PDF del formulario (generados antes de esta regla), la plataforma usa siempre el **original** (el más
antiguo) y la misma ventana ofrece «Quitar copias» (`api_quitarPdfDuplicados`: las demás van a la papelera de Drive y salen de
«Archivos», con constancia en la bitácora); el Diagnóstico lista los folios con copias.

**V°B° exclusivo del Vicedecano/a.** Las tres salidas del V°B° (CAE admisible, CAE rechazada, devolución al programa) solo las registra
la cuenta con rol Vicedecano/a; el servidor rechaza a cualquier otra. Si el Vicedecano/a dio el V°B° por otro medio (correo, STD, en
persona), una analista elige la decisión en «Pasar a» e indica obligatoriamente en el diálogo el medio y la fecha (desde 2026-11-11 sin casilla previa, que se perdía al redibujar la ficha); la bitácora deja
constancia de ese medio y de quién lo registró. Si el caso sigue en V°B° tras `plazo_vb_dias` (2) días hábiles, sale un recordatorio
automático al Vicedecano/a con copia a la analista (luego cada `recordatorio_cada_dias`, hasta `recordatorios_max`). El nombre
del Vicedecano/a ({vicedecano} en los correos) es el de su cuenta activa con rol Vicedecano/a en «Cuentas». Configuración → «Vicedecano/a»
solo lo muestra, sin campos editables: para cambiarlo se edita esa cuenta, y el cambio queda registrado con el nombre de quien lo hizo.
Los correos dicen «por especial encargo {encargo_vicedecano}», que se arma según cómo esté escrito ese nombre: con grado académico,
«del Dr. …» / «del Mg. …» / «del Lic. …» (o «de la Dra. …» si el grado escrito es femenino); sin grado, «de …».

**Archivos del expediente.** Con «Ver» se abren en una ventana dentro del panel: PDF, imágenes (PNG, JPG, GIF, WebP), texto y
Word (.doc, .docx, .odt, .rtf, que el servidor convierte a PDF en una copia temporal de la carpeta «Temporal» y borra en el acto).
Un ZIP («Ver contenido») muestra la lista de sus documentos y cada uno se abre igual, sin descargar ni descomprimir (hasta 45 MB, el
límite de Apps Script). El resto se descarga. Los PDF se dibujan con pdf.js (cdnjs, versión fija 3.11.174, con
`isEvalSupported: false`), que se carga solo al abrir el primer PDF. La conversión de Word usa el servicio avanzado de Drive
(declarado en `appsscript.json`; el Diagnóstico avisa si no está activo).

**Verificar migración.** Configuración → «Migración» → «Verificar migración» (Administración; también CAE → Verificar migración en la
planilla) compara cada fila de la hoja de respuestas con su solicitud por `fila_respuesta`: datos del formulario (deben coincidir) y
datos de gestión (estado migrado, analista, N° STD, comentarios, observación, resolución; pueden haberse editado después). El detalle
queda en la hoja «Verificación migración». Si las diferencias se repiten fila tras fila (los datos coinciden con la fila siguiente o
anterior), en la hoja de respuestas se insertaron, borraron u ordenaron filas: «Realinear filas» (en el mismo diálogo, o CAE →
Realinear filas migradas) vuelve a enlazar cada solicitud con una fila del mismo estudiante (correo verificado o apellido y nombres);
si el estudiante envió más de una solicitud, desempata por fecha de envío, programa, año, semestre, tipo, RUN y teléfono, asignando
en conjunto (una fila por solicitud, de mayor a menor coincidencia), y deja constancia en la bitácora. Las filas que aun así quedan
sin solicitud (p. ej., segundos envíos de un mismo estudiante) se incorporan con «Importar filas» (`importarFilasSinSolicitud_`,
también en el menú CAE): una solicitud por fila con los mismos criterios de la migración (`solicitudDesdeFila_`), marcada
«Por revisar», sin correo; si el folio de la planilla ya está en uso se asigna el siguiente y se anota el original, y la nota indica
con qué folios comparte estudiante. El sistema conserva todas las solicitudes, también las repetidas: la decisión queda en la ficha.
La importación **realinea antes** y se niega si queda alguna solicitud sin fila resuelta o dos apuntando a la misma fila: importar en
ese estado crea copias de folios atascados. Si eso ya ocurrió, «Reparar importación» (`repararImportacion_`, también en el menú)
elimina las importadas que solo duplican un folio atascado (mismo estudiante, folio original fuera de su fila, sin trámite propio),
restaura el folio en la columna A y realinea; las importadas legítimas se conservan. El folio de «Solicitudes» se escribe siempre con
formato de texto (`anexarVarias_`/`actualizar_`): sin eso Sheets convierte «03/2025» en una fecha y la ficha deja de enlazar con su
bitácora; la actualización automática corrige los que hayan quedado así. La hoja de respuestas se protege en cada actualización automática
(`protegerHojaRespuestas_`: solo la cuenta dueña edita; sin edición por dominio) y el Diagnóstico avisa si dejó de estarlo. Las filas sin solicitud se informan y no se importan solas. Para cada una, la
verificación indica su fecha de envío y si pertenece al mismo estudiante que algún folio existente (posible envío repetido) o a nadie
conocido (respuesta llegada después de la migración o fila nunca importada). La fundamentación de los casos migrados se lee de su fila original y, antes de mostrarla o
ponerla en el PDF, se comprueba que la fila siga siendo de la misma persona; si no, se muestra una alerta en vez del texto.

**No notificar.** En la vista previa de cualquier cambio de estado con correo se puede marcar «No enviar notificación»: el cambio
queda hecho y registrado, sin correo ni copias; la bitácora anota quién lo decidió y, si se escribe, el motivo. Los datos obligatorios
del paso (p. ej., el motivo de un rechazo) se siguen exigiendo. Los correos automáticos (recepción, recordatorios) no tienen esta opción.

**Usuarios.** El panel es para el equipo del Vicedecanato (analistas y Vicedecano/a) y, en modo de solo lectura, para Registro
Curricular: rol «Registro Curricular» (registradora curricular) o «Analista de Registro Curricular», con nivel «Consulta» (ven el
Panorama y los expedientes sin fundamentación ni archivos) o «Sin acceso» (solo reciben copias); nunca Edición. «Programas que ve»
define también de qué programas recibe copias una cuenta. Un tercer tipo, «Cuenta de Registro Curricular del programa», es el correo de
RC propio de un programa. En Configuración cada programa tiene asignadas una **analista de Registro Curricular** y una **cuenta de
Registro Curricular del programa** (se eligen entre las existentes o se crean ahí mismo con «+ Añadir nueva…», nivel Sin acceso), que reciben copia de las comunicaciones de sus casos (parámetro `eventos_copia_rc`; por defecto
admisible para análisis, rechazada, no procede, CAE admisible, CAE rechazada y el recordatorio a la dirección de programa, tanto el
automático como el manual; la actualización automática agrega «recordatorio» a una planilla que no lo tenga, sin tocar el resto del
valor). Toda copia que recibe una analista de Registro Curricular
llega también a Registro Curricular (registradora). Las direcciones de programa no entran: solo reciben correos.

**CAE admisible → Registro Curricular → estudiante.** Tras el V°B° «CAE admisible», el caso pasa a «CAE admisible · notificar a
Registro Curricular»; la analista registra la notificación a Registro Curricular (fecha y medio, p. ej. N° STD) para que esa unidad
informe al estudiante los pasos a seguir y eventuales pagos («Registro Curricular notificado»), y solo después notifica al estudiante
que la resolución está en elaboración (correo `cae_admisible`).

**Seguimiento y Panorama.** El estudiante ve todos los pasos de su ruta agrupados por fase, con la fase actual y «paso k de N». La
pestaña «Panorama» muestra a todo nivel con acceso al panel el avance de cada caso de sus programas, con filtros por fase y programa;
«Todos» lista todo lo registrado (en curso primero, cerrados después) y la lista se pagina de a 25 con enlaces Anterior / Siguiente
(la paginación es en el navegador: el servidor entrega la lista completa una sola vez).

**Ingreso y cierre de sesión.** El panel abre con una página «Iniciar sesión» que muestra la cuenta de Google con que la persona está
conectada (nombre, rol y nivel) y el botón «Ingresar como …», o «Usar otra cuenta USACH» (selector de cuentas de Google). Si la cuenta
no tiene acceso, lo dice y ofrece cambiar de cuenta. Dentro, «Cerrar sesión» ofrece: *Salir del panel* (vuelve a la página de ingreso;
la cuenta de Google sigue abierta) o *Cerrar sesión de Google en este equipo* (cierra todas las cuentas de Google del navegador;
recomendado en equipos compartidos). La identidad la da siempre Google (`Session.getActiveUser()`); la página de ingreso no agrega
contraseñas ni seguridad adicional: es un paso explícito de entrada y salida. El ingreso se recuerda solo en esa pestaña.

**Nombres y apellidos.** Se guardan con solo la primera letra de cada palabra en mayúscula (`capitalizarNombre` en Logica.gs:
«María José», «De la Fuente», «Del Río», «Ana-María», «O'Higgins»; las partículas «de, del, la, y…» van en minúscula salvo al inicio),
en los tres puntos de entrada: formulario web (`validarSolicitud`), Formulario de Google (`alRecibirFormulario`) e importación o
migración (`solicitudDesdeFila_`). Los casos existentes se corrigieron una vez en la actualización automática (marca
`nombres-capitalizados-1`). La verificación de la migración compara sin distinguir mayúsculas, así que no lo reporta como diferencia.

**CAE rechazada tras el Comité.** El correo al estudiante (`cae_rechazada`) lo firma el Vicedecano/a (`{firmante_vicedecano}`: nombre de su
cuenta y cargo, «Vicedecana» si el nombre lleva un grado femenino) y va con copia a la analista del caso, a la dirección del programa y a
Registro Curricular, además de las copias de `eventos_copia_rc`. No dice «por especial encargo», porque escribe el propio Vicedecano/a.

**Rechazo propuesto (V°B° del Vicedecano/a antes del Comité).** Desde «En revisión de admisibilidad», «Admisible para análisis»,
«Informe de Registro Curricular» y «Pronunciamiento del programa», la analista puede, en vez de rechazar directamente, «Proponer
rechazo y solicitar V°B° al Vicedecano/a» (estado `vb_rechazo`, motivo obligatorio; correo `vb_rechazo` al Vicedecano/a con copia a la
analista; al estudiante no se le envía nada y su seguimiento muestra «En revisión por el Vicedecanato»). El Vicedecano/a (o la analista
con «aprueba por otro medio») decide: **V°B° · Rechazar la presentación** (correo de rechazo al estudiante con el motivo, precargado y
ajustable) o **No aprobar el rechazo** (observación obligatoria; vuelve, sin correo al estudiante, al paso desde el que se propuso:
`origenRechazoPropuesto`). Ambas decisiones avisan a la analista (`vb_rechazo_dado`). Cuenta en «Pendiente V°B°», tiene recordatorio
automático y manual (`recordatorio_vb_rechazo`, plazo `plazo_vb_dias`), y deshacer un rechazo con V°B° exige Vicedecano/a o
administración. El rechazo directo sigue disponible: la consulta al Vicedecano/a es opcional.

**Renuncia.** Si el tipo de la solicitud es «Renuncia» (catálogo o texto libre; `esRenuncia` en Logica.gs), al programa no se le
pide pronunciamiento del Comité, sino la toma de conocimiento y el registro de la situación, con devolución del STD para continuar la
tramitación. El panel lo indica en «Gestión del trámite» (Admisible, Informe RC y Pronunciamiento del programa) y en el diálogo del
envío al programa; el botón dice «Registrar solicitud de toma de conocimiento al programa (vía STD)» y la bitácora lo deja anotado.
Los correos que llegan al programa mientras se espera su respuesta lo explican: «Admisible para análisis» (en copia) con una «Nota
para la Dirección de Programa» (`{nota_renuncia_programa}`), y el recordatorio, automático o manual, cambia su asunto y su petición
(`{pendiente_programa}`, `{objeto_programa}`, `{peticion_programa}`). Si el equipo editó esas plantillas y no tienen las variables,
`asegurarIndicacionRenuncia` inserta la indicación antes de «Atentamente».

**Enlaces de los correos.** `{enlace_panel}` y `{enlace}` no apuntan directo a la Web App: pasan por la página del portal
`https://vipfahu.netlify.app/cae/abrir.html` (parámetro `url_puente`; vacío = enlace directo, como antes). Esa página pide elegir la
cuenta USACH (selector de cuentas de Google) y luego abre la ficha o el seguimiento; si Google igual muestra «No se pudo abrir el
archivo en este momento» (falla de Google con varias cuentas abiertas, que ocurre antes de que corra el script), explica cómo abrirlo en
incógnito y permite copiar el enlace. Solo acepta destinos de Apps Script del dominio usach.cl, así que no sirve para redirigir a otros
sitios. Cualquier enlace válido se lleva a la implementación vigente (constante `VIGENTE` de la página), de modo que los correos
antiguos que traían la URL de una implementación ya archivada siguen abriendo.

**URL del panel.** `urlPanel_()` usa `URL_IMPLEMENTACION`, que `desplegar.js` escribe en `Implementacion.gs` al subir (y borra
después; no va al repositorio). `ScriptApp.getService().getUrl()` queda solo de respaldo: con más de una implementación activa
devolvía la antigua. `desplegar.js` lista las demás implementaciones y las archiva con `--archivar-antiguas`.

**Solicitud sin cuenta @usach.cl (2026-11-20).** Quien no tiene cuenta institucional no puede abrir el formulario web (la Web App es
solo para usach.cl). El portal ofrece la página pública `cae/sin-cuenta.html` (enlazada desde la tarjeta de Concesiones y desde
`cae/abrir.html`): explica que debe escribir a viceinvestigacionfahu@usach.cl adjuntando el formulario `cae/formulario-solicitud-cae.pdf`
(PDF rellenable con los mismos campos del formulario web) para que la Unidad de Análisis registre el caso. El PDF se genera con
`herramientas/formulario_sin_cuenta.py` (reportlab); si cambia `TIPOS_CATALOGO`, actualizar la lista del script y regenerar. Registro por
el equipo: en la Bandeja, «＋ Registrar solicitud recibida por correo» (nivel Edición; `api_registrarPorCorreo` en `Formulario.gs`). La
analista transcribe el PDF, indica la fecha en que llegó el correo (los plazos corren desde ahí; máx. 30 días atrás) y adjunta el
formulario y los antecedentes (categoría «Recibido por correo»). Se asigna folio y analista y salen los avisos habituales; el origen
queda «Recibida por correo» y `correo_verificado` vacío. Si el correo de contacto no es @usach.cl no hay seguimiento en línea: en todos
los correos a esa persona, el párrafo con `{enlace}` se reemplaza por «responda a este correo indicando su número de folio»
(`sinSeguimientoEnLinea` y `quitarSeguimiento` en `Logica.gs`). Avisa si ya hay una solicitud en curso igual (misma persona, programa,
tipo y periodo) y pide confirmación.

**Plazos de analistas (solo administración).** La pestaña «Plazos de analistas» muestra, agrupados por analista, los casos en pasos a
su cargo con el plazo vencido o por vencer (`PLAZOS_ANALISTA` y `plazoAnalista` en `Logica.gs`): «Recibida» cuenta desde la recepción
con `plazo_admisibilidad_dias`; el pronunciamiento del programa, con `plazo_programa_dias`; los demás pasos, con `plazo_analista_dias`
(3) desde que el caso entró al paso; «por vencer» = quedan `aviso_plazo_dias` (1) días hábiles o menos. Los pasos de V°B° quedan fuera
(son del Vicedecano/a). Con «Enviar recordatorio» la administración envía a cada analista un correo con los casos marcados
(plantilla `recordatorio_analista`, vista previa editable, respuestas a quien envía) y queda en la bitácora de cada caso; la vista
muestra la fecha del último recordatorio. Los casos sin analista aparecen aparte. Código en `Plazos.gs`.

**Movimiento de la interfaz.** Tras una acción en la ficha (guardar, anotar, subir, cambiar de estado), la ficha se redibuja en su
lugar: sin pantalla intermedia y en la misma posición de lectura (`abrir` detecta que ya está abierta), y se resaltan por 1,8 s el
estado si cambió y las entradas nuevas de la bitácora y de archivos (`resaltarCambios`). Diálogos, visor y avisos entran con un fundido
breve (150–220 ms); el aviso tiene botón para cerrarlo; los cambios de color al pasar el cursor duran 120 ms. Con «reducir movimiento»
en el sistema no hay desplazamientos: solo fundidos de opacidad y el resaltado de color. No hay animaciones entre pantallas: Apps
Script ya tarda 1–2 s por respuesta y una animación que espera datos alarga la sensación de demora.

**Documento de identidad.** El formulario pide elegir RUN o pasaporte. El RUN se valida con su dígito verificador (módulo 11) en el
navegador y otra vez en el servidor, y se guarda como «12.345.678-5»; el pasaporte acepta letras y números (5 a 20). La columna
`tipo_documento` de «Solicitudes» indica cuál es. Las solicitudes del Formulario de Google antiguo no se validan.

**Bandeja.** Filtros por estado (grupo), programa y analista, y búsqueda por folio, nombre, RUN o tipo. Se ordena por cualquier
columna haciendo clic en su encabezado (segundo clic invierte); por omisión, por fecha de recepción descendente. Las analistas
parten en «En curso»; el Vicedecano/a parte con la planilla completa («Todos los estados»), con el conteo de pendientes de V°B° en
el resumen y el filtro «Pendiente V°B°» a mano.

**Eliminar registros: solo Administración.** Una sola regla para todo lo que borra: cuentas (`api_eliminarCuenta`), solicitudes
(`api_eliminarSolicitud`: borra la ficha y sus registros de archivos, manda la carpeta del expediente a la papelera de Drive y
conserva la bitácora del folio con una entrada final que resume lo eliminado; la fila de la hoja de respuestas no se toca y se
puede volver a importar), archivos de un expediente (`api_eliminarArchivo`: los del equipo y los PDF generados van a la papelera;
de los antecedentes del Formulario solo se quita el acceso directo y el registro, el archivo del estudiante no se toca; ese borrado
se deshace con «Restaurar antecedentes», `api_restaurarAntecedentes`, que vuelve a registrar los que falten a partir de la carpeta
del caso o de la hoja de respuestas, sin borrar ni mover nada), copias del PDF del formulario (`api_quitarPdfDuplicados`) y la
reparación de importaciones. Todas exigen motivo y quedan en la bitácora; la
eliminación de una solicitud pide además escribir el folio para confirmar. Edición no ve esos controles y el servidor los rechaza.

**Folios y rastros.** El correlativo (`siguienteFolio`) se calcula sobre los folios de «Solicitudes» **y** sobre los que aparecen en
«Bitácora» o «Archivos» sin solicitud (`foliosOcupados_`): un número con historial nunca se vuelve a asignar, para que un caso nuevo no
herede la bitácora de una prueba eliminada. Configuración → Migración → «Buscar rastros» (`api_rastrosFolios`, Administración) lista
los folios con bitácora, archivos o carpeta de expediente en Drive y sin solicitud, con su última entrada; «Purgar» (`api_purgarRastros`,
con motivo) borra esas filas, manda la carpeta a la papelera y deja constancia en la bitácora general; el número vuelve a estar
disponible. El Diagnóstico también los lista. Pensado para residuos de pruebas; un caso real eliminado conserva su bitácora a propósito.

**Recordatorio manual.** En los pasos en que se espera una respuesta ajena, la ficha ofrece «Enviar recordatorio» con vista
previa editable (`api_previsualizarRecordatorio` / `api_enviarRecordatorio`, nivel Edición). Usa la misma plantilla y los mismos
destinatarios que el recordatorio automático del paso (`RECORDATORIO_MANUAL` en Logica.gs): «Recibida» → recordatorio interno de
admisibilidad; «Pronunciamiento del programa» → dirección de programa, cc analista; «V°B°» → Vicedecano/a, cc analista; y dos
plantillas nuevas para la espera de Registro Curricular: «Informe de Registro Curricular» → `recordatorio_informe_rc` y
«Resolución en elaboración» → `recordatorio_resolucion` (para: rol Registro Curricular; cc: analista; variable `{fecha_estado}`).
Un envío manual cuenta como recordatorio: suma a `recordatorios`, fija `ultimo_recordatorio` (la tarea diaria espera
`recordatorio_cada_dias` desde ahí) y respeta `recordatorios_max` solo para los automáticos; el manual siempre se puede enviar.
Queda en la bitácora con quién lo envió y si editó el texto. En los demás pasos no hay botón: nadie debe nada.

**Bitácora de la gestión.** Al guardar cambios en la ficha, cada campo de texto modificado (comentarios de la analista, observación
del Vicedecano/a, propuesta del Comité, resolución, N° STD) genera su propia entrada de tipo `gestion`, con fecha, autor y contenido
(`describirCambioTexto` en Logica.gs): si solo se agregó al final, registra lo agregado; si se reescribió, «antes» → «después»; si se
vació, lo que había. Analista y «revisar» siguen en la línea resumen «Actualizado: …». El estudiante no ve estas entradas: su
seguimiento solo recibe las de tipo `estado`.

**Volver a un paso anterior.** En la ficha (Gestión del trámite → «Volver a un paso anterior») se puede devolver la solicitud a
cualquier paso por el que ya pasó (`api_retroceder(folio, hacia, motivo)`): exige motivo, no envía correo, conserva STD, comentarios,
observación y resolución, y queda en la bitácora como «Retroceso: A → B · Motivo». Si la solicitud ya tenía V°B° (pasó por «CAE
admisible» o «CAE rechazada»), volver a «V°B°» o a un paso anterior lo deshace, y eso solo lo puede hacer el Vicedecano/a o una
cuenta de administración. Los pasos siguientes vuelven a ser los del estado al que se volvió.

**Al llegar una solicitud**, una vez registrada nada impide los avisos: si falla guardar un antecedente o preparar la carpeta, el error queda en la bitácora del folio (`errorTrasRegistro_`), el estudiante no ve un error (no la reenvía) y el antecedente que no se pudo mover queda en «Temporal» marcado para que la limpieza diaria no lo borre. Salen tres correos automáticos: recepción al estudiante; «Nueva solicitud CAE» a **todas las cuentas activas con acceso al panel** (Vicedecano/a, analistas y consulta; no a las de nivel `sin_acceso`, como Registro Curricular); y, si el programa tiene analista en Configuración (y esa persona tiene cuenta activa con rol Analista), «Nueva solicitud CAE asignada» a esa analista. Si el programa no tiene analista, el caso queda «Sin asignar» (filtro en la bandeja) y se asigna desde el expediente; **cada asignación o reasignación envía el aviso a la analista asignada**. Solo se puede asignar a cuentas activas con rol Analista.

**Correos.** Automáticos solo: recepción (estudiante), nueva solicitud (equipo), asignación (analista) y recordatorios: de admisibilidad (interno), si el caso sigue «Recibida» al día hábil siguiente a la recepción (`primer_aviso_admisibilidad_dias` = 1; el plazo es `plazo_admisibilidad_dias` = 2), a la analista asignada o, si no hay, a las cuentas con nivel edición o administración, y del programa, cuando vencen los `plazo_programa_dias` (2) días hábiles desde que se registró la solicitud por STD (a la dirección de programa, con copia a la analista; pide responder por el STD)
(tras el plazo, cada `recordatorio_cada_dias`, hasta `recordatorios_max`). Si uno de ellos no sale, se avisa de inmediato
por correo a la analista del caso, a la administración y a la cuenta institucional (además de quedar en la bitácora).
Todo correo dirigido al estudiante (recepción, admisible para análisis, rechazada, no procede, CAE admisible, CAE rechazada) lleva el enlace de seguimiento
`URL?v=seguimiento`; el estudiante ve sus casos ingresando con la cuenta USACH con que envió el formulario. Todo otro correo sale al cambiar de estado
en el panel, tras una vista previa editable (el cuerpo editable conserva las marcas de los campos del diálogo, como `{motivo}`, y una vista
«Así se enviará» muestra el resultado; el servidor completa las marcas al enviar, así una edición del cuerpo no se pierde aunque el
motivo se escriba después); si falta el destinatario principal o una variable (por ejemplo `{std}`), no se envía
(excepción: las variables listadas en `VARIABLES_OPCIONALES`, como `{std_frase}`, pueden quedar vacías y desaparecen). Todo correo que
alude a un envío por STD integra el número si está registrado: `{std_ref}` vale «STD N° 1234» o, sin número, «STD» (recordatorios al
programa y a Registro Curricular); `{std_frase}` vale « (trámite STD N° 1234)» o nada (admisible para análisis, CAE admisible, CAE
rechazada). El número que se escriba en el mismo diálogo del cambio de estado tiene prioridad sobre el guardado; si falta uno en copia (por ejemplo, un programa sin correo de dirección), el correo sale igual y la vista previa lo advierte; si el envío
falla, el estado no cambia. Los destinatarios son roles que se traducen al enviar:

| Rol | Se convierte en |
|---|---|
| Estudiante | cuenta USACH con que inició sesión en el formulario (el campo «correo» se llena con ella y no se puede modificar; el servidor la impone). En casos migrados del Formulario de Google, también el correo escrito allí, sin repetir |
| Analista | analista asignada/o al caso |
| Vicedecano/a, Registro Curricular | cuentas activas con ese rol |
| Dirección de programa | `correo_direccion` del programa |
| (copias) | cuentas activas con el evento en `recibe_eventos` |

`resumenCuenta(cuenta, ctx)` (Logica.gs) deriva de estas mismas reglas qué programas ve una cuenta y qué correos recibe con su
motivo; el panel lo muestra en «Editar cuenta» (`api_cuentas` lo trae para todas; `api_resumenCuenta` lo calcula para el formulario
sin guardar) y advierte si una cuenta recibe copias de un programa que no tiene entre los que ve.

**Archivos.** Las analistas suben informe académico, acta del Comité, resolución, etc. (máx. `max_mb_archivo`, 20 MB) y pueden
adjuntarlos al correo de un cambio de estado (máx. 24 MB por correo). Los antecedentes del Formulario (hasta 100 MB) se vinculan con
un acceso directo; si superan el máximo de descarga por el panel, se concede acceso de lectura a ese archivo a quien lo pide, y queda en la bitácora.

## Riesgos y límites conocidos

- **Identidad en la aplicación web.** El diseño depende de que Google entregue el correo de quien usa el panel cuando la aplicación se
  ejecuta como la cuenta institucional. La documentación de Google indica que esto ocurre cuando ambas cuentas son del mismo dominio de
  Workspace, pero no lo garantiza para todas las configuraciones: por eso el paso 7. Si falla, el panel no muestra datos (falla cerrado).
- **Formulario de Google antiguo.** Debe permanecer cerrado («No aceptar respuestas»): si se reabriera, las respuestas entrarían por el
  activador antiguo. *CAE → Diagnóstico* comprueba su estado (`estadoFormulario_`) y la tarea diaria avisa una vez a la cuenta
  institucional y a la administración si lo encuentra abierto (`controlarFormulario_`). La hoja de respuestas se recuerda por su identificador interno
  (propiedad `HOJA_RESPUESTAS_ID`, guardada la primera vez que se localiza por vínculo o por nombre), así que sigue encontrándose aunque el
  Formulario se elimine o desvincule y aunque se renombre la pestaña. Los antecedentes migrados viven en la carpeta que creó Forms:
  antes de borrar el Formulario definitivamente, comprobar que esos archivos siguen abriendo desde una ficha migrada.
- **Cuotas de Gmail para Apps Script** (Workspace, según la documentación vigente al escribir esto): 1.500 destinatarios/día, 25 MB por
  correo. *CAE → Diagnóstico* muestra la cuota restante.
- **Feriados automáticos.** Vienen del calendario público de feriados de Chile de Google (`Feriados.gs`): si Google no publica un
  interferiado o lo publica tarde, ese día se cuenta como hábil. Si la consulta falla, se usa la última lista guardada; sin ninguna,
  se cuenta de lunes a viernes. Requiere el permiso `calendar.readonly` (autorización única de la cuenta institucional).
- **La planilla sigue siendo editable por la cuenta institucional.** Quien la abra directamente puede alterar datos sin pasar por las
  reglas del panel; el historial de versiones de Google Sheets es el respaldo.
- **Escrituras por número de fila.** Todo cambio apunta a la fila leída en la misma ejecución. Dos salvaguardas: toda escritura que
  borre filas o asigne folios toma el cerrojo del script (incluidas las herramientas de migración), y al escribir en «Solicitudes»
  se comprueba que la fila siga siendo la del folio esperado; si no, se rechaza sin escribir («la hoja cambió mientras tanto»).
- **Caché de lecturas.** `leer_` guarda cada hoja durante una ejecución (una llamada del panel o un activador) y la invalida en cada
  escritura. No sobrevive entre ejecuciones ni se comparte entre personas, así que un cambio de nivel o una desactivación rigen en
  la siguiente llamada, como antes. Lo que escriba quien abra la planilla a mano se ve en la llamada siguiente.

## Pruebas

```
node --test concesiones-excepcion/apps-script/tests/*.test.js
```

`tests/logica.test.js` cubre las reglas puras. `tests/solicitud.test.js` cubre el formulario web. `tests/flujo.test.js` ejecuta el código real contra un simulador de Sheets, Drive, Gmail,
sesiones y disparadores (`tests/simulador.js`), con un escenario sintético que reproduce los problemas de la planilla original
(folio guardado como fecha, folio duplicado, folio vacío, estados en conflicto, «En trámite», tipos en texto libre). El simulador no
reemplaza la prueba real del paso 7.


## Bandeja «Por acción» (dic 2026)
La bandeja del panel abre agrupada según a quién le toca mover cada solicitud («Le toca al equipo de análisis», «Esperan V°B° del
Vicedecano/a», «Esperan a otra unidad», y «Cerradas» plegadas), con la pista de pasos, el paso k de n, la tarea pendiente y los días
hábiles frente al plazo (vencidos primero). El selector «Por acción / Lista» conserva la tabla ordenable anterior; la elección se
recuerda en cada navegador. La clasificación de estados está en `grupoBandeja` (`Logica.gs`).

## Ficha guiada (dic 2026)
La ficha de una solicitud abre en modo «Guiada» para quien edita: la ruta de pasos, una tarjeta con la tarea pendiente, el plazo y
la salida que continúa el trámite (las demás quedan en «Otras salidas»; en el V°B° se muestran todas), y solo los campos del paso
(`CAMPOS_POR_PASO` en `Logica.gs`); el resto, la eliminación y los datos vacíos de otros pasos quedan plegados. El selector
«Guiada / Completa» conserva la ficha anterior y recuerda la elección en cada navegador.

## Vista original (dic 2026)

`…/exec?vista=original` (y `?v=solicitud&vista=original`, `?v=seguimiento&vista=original`) sirve la versión anterior al rediseño del 2 de diciembre de 2026 desde `PanelOriginal.html`, `SolicitudOriginal.html` y `SeguimientoOriginal.html`. Usa las mismas funciones `api_*` y los mismos permisos. Estos tres archivos no se reemplazan en rediseños posteriores.
