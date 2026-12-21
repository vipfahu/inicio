// Invitaciones del portal VIP · envío de correo desde la cuenta institucional.
// Se instala como aplicación web en un proyecto de Apps Script PROPIO de viceinvestigacionfahu@usach.cl
// (no en el de Concesiones). Instrucciones en LEEME.md de esta carpeta.
//
// Seguridad: este servicio no decide nada por sí mismo. Recibe la sesión (token) de quien pulsa «Enviar» en
// /gestion/cuentas y le pregunta a la base, CON ESA SESIÓN, si puede enviar (función invitacion_para_envio:
// solo administración, solo invitaciones pendientes, una vez cada 2 minutos). El destinatario y el texto los
// fija la base y este archivo; quien llama no puede escribir el mensaje ni elegir otro destinatario.

// Datos públicos del proyecto (los mismos que usa el sitio; la clave es la pública, no la de servicio).
var SUPABASE_URL = "https://kqtffqyqtzkderxxahls.supabase.co";
var SUPABASE_PUBLICA = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtxdGZmcXlxdHprZGVyeHhhaGxzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgzNzUwMzYsImV4cCI6MjEwMzk1MTAzNn0.jowGyYY1vvri0u8LtKB5u5vc1PkGHagQG6gK4qdx3HA";
var SITIO = "https://vipfahu.netlify.app";
var REMITENTE = "Vicedecanato de Investigación y Postgrado · FAHU USACH";
var NIVELES = { consulta: "Consulta", edicion: "Edición", administracion: "Administración" };

function doGet() {
  return json_({ ok: true, servicio: "invitaciones-vip", cuenta: Session.getEffectiveUser().getEmail(), cupo: MailApp.getRemainingDailyQuota() });
}

function doPost(e) {
  try {
    var p = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var token = String(p.token || ""), correo = String(p.correo || "").trim().toLowerCase();
    if (!token) return json_({ ok: false, error: "Falta la sesión. Vuelve a ingresar." });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return json_({ ok: false, error: "Correo no válido." });
    var datos = rpc_("invitacion_para_envio", { p_correo: correo }, token);
    if (MailApp.getRemainingDailyQuota() < 1) return json_({ ok: false, error: "Se agotó el cupo diario de correos de la cuenta institucional. Inténtalo mañana." });
    var m = mensaje_(datos);
    MailApp.sendEmail({ to: datos.correo, subject: m.asunto, body: m.texto, htmlBody: m.html, name: REMITENTE });
    rpc_("invitacion_marcar_enviada", { p_correo: correo }, token);
    return json_({ ok: true, correo: datos.correo });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function rpc_(fn, args, token) {
  var r = UrlFetchApp.fetch(SUPABASE_URL + "/rest/v1/rpc/" + fn, {
    method: "post", contentType: "application/json", payload: JSON.stringify(args), muteHttpExceptions: true,
    headers: { apikey: SUPABASE_PUBLICA, Authorization: "Bearer " + token }
  });
  var cuerpo = r.getContentText(), datos = cuerpo ? JSON.parse(cuerpo) : null;
  if (r.getResponseCode() >= 300) {
    var msg = (datos && (datos.message || datos.msg)) || ("Error " + r.getResponseCode());
    if (/JWT expired|invalid JWT|jwt/i.test(msg)) msg = "La sesión venció. Recarga la página e inténtalo de nuevo.";
    throw new Error(msg);
  }
  return datos;
}

function esc_(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

function mensaje_(d) {
  var nombre = (d.nombre || "").split(" ")[0];
  var plats = (d.plataformas || []).map(function (x) { return { n: x.nombre, v: NIVELES[x.nivel] || x.nivel }; });
  var reenvio = d.envios > 0;
  var asunto = (reenvio ? "Recordatorio: " : "") + "invitación a las plataformas de gestión VIP · FAHU USACH";
  var ingreso = SITIO + "/normativa-postgrados/admin.html";
  var lista = plats.map(function (x) { return "- " + x.n + " (" + x.v + ")"; }).join("\n");
  var texto = "Hola" + (nombre ? " " + nombre : "") + ":\n\n" +
    (d.invita ? d.invita + " te invitó" : "Te invitamos") + " a las plataformas de gestión del Vicedecanato de Investigación y Postgrado de la Facultad de Humanidades (USACH)." +
    (lista ? "\n\nTendrás acceso a:\n" + lista : "") +
    "\n\nPara crear tu cuenta:\n1. Abre " + ingreso + "\n2. Pulsa «Primera vez: crear mi contraseña».\n3. Escribe " + d.correo + " (este mismo correo) y define una contraseña de al menos 8 caracteres." +
    "\n\nDesde entonces, entra por " + SITIO + "/gestion/ para ver tus plataformas.\n\nSi no esperabas este mensaje, puedes ignorarlo.\n\nVicedecanato de Investigación y Postgrado · FAHU USACH";
  var li = plats.map(function (x) { return "<li><b>" + esc_(x.n) + "</b> · " + esc_(x.v) + "</li>"; }).join("");
  var html = '<div style="font-family:Arial,Helvetica,sans-serif;color:#3A4450;max-width:560px;line-height:1.55;font-size:15px">' +
    '<p style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#EF7A00;font-weight:bold;margin:0 0 8px">Gestión de Información VIP · FAHU USACH</p>' +
    "<p>Hola" + (nombre ? " " + esc_(nombre) : "") + ":</p>" +
    "<p>" + (d.invita ? esc_(d.invita) + " te invitó" : "Te invitamos") + " a las plataformas de gestión del Vicedecanato de Investigación y Postgrado de la Facultad de Humanidades (USACH).</p>" +
    (li ? "<p style=\"margin-bottom:4px\">Tendrás acceso a:</p><ul style=\"margin-top:0\">" + li + "</ul>" : "") +
    "<p><b>Para crear tu cuenta</b></p><ol><li>Abre el <a href=\"" + ingreso + "\" style=\"color:#007E80\">panel de ingreso</a>.</li><li>Pulsa «Primera vez: crear mi contraseña».</li><li>Escribe <b>" + esc_(d.correo) + "</b> (este mismo correo) y define una contraseña de al menos 8 caracteres.</li></ol>" +
    '<p><a href="' + ingreso + '" style="display:inline-block;background:#007E80;color:#fff;text-decoration:none;font-weight:bold;padding:10px 18px;border-radius:8px">Crear mi contraseña</a></p>' +
    "<p>Desde entonces, entra por <a href=\"" + SITIO + "/gestion/\" style=\"color:#007E80\">" + SITIO.replace("https://", "") + "/gestion</a> para ver tus plataformas.</p>" +
    '<p style="color:#8A8272;font-size:13px">Si no esperabas este mensaje, puedes ignorarlo.<br>Vicedecanato de Investigación y Postgrado · FAHU USACH</p></div>';
  return { asunto: asunto, texto: texto, html: html };
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Ejecútela una vez desde el editor para autorizar el envío de correo y las llamadas externas.
function autorizar() {
  Logger.log("Cuenta: " + Session.getEffectiveUser().getEmail() + " · cupo diario restante: " + MailApp.getRemainingDailyQuota());
  UrlFetchApp.fetch(SUPABASE_URL + "/rest/v1/plataformas?select=clave", { headers: { apikey: SUPABASE_PUBLICA } });
}
