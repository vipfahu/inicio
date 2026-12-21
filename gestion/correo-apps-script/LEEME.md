# Envío de invitaciones desde viceinvestigacionfahu@usach.cl

Pequeña aplicación web de Apps Script que envía, desde la cuenta institucional, el correo de invitación que se pide en
`/gestion/cuentas` («Enviar invitación» / «Reenviar»). No se publica en el sitio (ver `netlify.toml`).

## Cómo decide quién puede enviar
La página manda la **sesión** de quien pulsa el botón y el correo invitado. El script consulta a la base con esa sesión
(`invitacion_para_envio`): solo administración de alguna plataforma, solo invitaciones pendientes, una vez cada 2 minutos por
invitación. El texto lo arman la base y `Codigo.gs`; nadie puede escribir el mensaje ni cambiar el destinatario. Tras enviar,
`invitacion_marcar_enviada` registra fecha, cantidad de envíos y quién envió. La clave del archivo es la **pública** del sitio.

## Instalación (una vez, ~10 minutos, con la sesión de viceinvestigacionfahu@usach.cl)
1. Abrir https://script.google.com → **Nuevo proyecto**. Nombre: «Invitaciones VIP». (Proyecto propio: no usar el de Concesiones.)
2. Pegar el contenido de `Codigo.gs` en el archivo `Código.gs` del proyecto (reemplazando lo que trae).
3. Engranaje (*Configuración del proyecto*) → marcar «Mostrar el archivo de manifiesto `appsscript.json`» → volver al editor
   y reemplazar su contenido por el de `appsscript.json` de esta carpeta.
4. Elegir la función **`autorizar`** y pulsar **Ejecutar**. Aceptar los permisos (enviar correo como usted, conectarse a un servicio
   externo, ver su correo). En el registro debe aparecer la cuenta y el cupo diario.
5. **Implementar → Nueva implementación → Tipo: Aplicación web.** Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**.
   Implementar y copiar la **URL de la aplicación web** (termina en `/exec`).
6. Entregar esa URL para dejarla en `gestion/correo-config.js` (`URL_CORREO`). Desde ese momento aparece el botón «Enviar invitación».
7. Comprobar: abrir la URL en el navegador; debe responder `{"ok":true,"servicio":"invitaciones-vip",…}`.

Si la administración de Google Workspace de la USACH no permite «Cualquier usuario» (solo «Cualquier usuario de USACH»), el
navegador no puede llamar al servicio desde el portal. En ese caso, avisar: la alternativa es una función del servidor de datos
que envíe por SMTP con una contraseña de aplicación de la cuenta institucional.

## Cambios posteriores
Editar `Codigo.gs` aquí, pegarlo en el proyecto y **Implementar → Gestionar implementaciones → Editar → Versión nueva**
(así la URL no cambia). Cupo: el de la cuenta de Workspace (del orden de 1.500 correos al día).
