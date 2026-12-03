/**
 * Logica.gs · Concesiones Académicas de Excepción (CAE)
 * Reglas puras del sistema: sin acceso a Sheets, Drive ni Gmail.
 * Se comparten entre el servidor (Apps Script) y las pruebas en Node (tests/).
 */

/** Máquina de estados. `correo` = plantilla que se envía al entrar al estado ('' = sin correo). */
const ESTADOS = [
  { id: 'recibida',   etiqueta: 'Recibida',                                  fase: 'Admisibilidad', correo: 'recepcion',  siguientes: ['revision'] },
  { id: 'revision',   etiqueta: 'En revisión de admisibilidad',              fase: 'Admisibilidad', correo: '',           siguientes: ['aceptada', 'rechazada', 'no_procede', 'vb_rechazo'] },
  // El id se conserva («aceptada») para no alterar los datos guardados; lo visible es «Admisible para análisis».
  // Las salidas negativas de la admisibilidad (rechazada, no procede) siguen disponibles en los tres pasos de tramitación previos al
  // V°B° (2026-10-27: desistimiento, antecedentes que invalidan la presentación, trámite que corresponde a otra vía). Después del V°B°
  // la decisión negativa es la del Comité (rechazo_vb).
  { id: 'aceptada',   etiqueta: 'Admisible para análisis',                   fase: 'Tramitación',   correo: 'aceptada',   siguientes: ['informe_rc', 'rechazada', 'no_procede', 'vb_rechazo'] },
  { id: 'informe_rc', etiqueta: 'Informe de Registro Curricular',            fase: 'Tramitación',   correo: '',           siguientes: ['programa', 'rechazada', 'no_procede', 'vb_rechazo'] },
  // El pronunciamiento se solicita al programa por STD (Sistema de Trazabilidad Documental): aquí solo se registra, sin correo.
  { id: 'programa',   etiqueta: 'Pronunciamiento del programa (solicitado vía STD)', fase: 'Tramitación', correo: '',     siguientes: ['vb', 'rechazada', 'no_procede', 'vb_rechazo'] },
  // Rechazo propuesto antes del Comité (2026-10-30, pedido de la persona): opcional; la analista propone el rechazo con su motivo y el
  // Vicedecano/a da el V°B° (se envía el correo de rechazo) o no lo aprueba (vuelve, sin correo, al paso en que estaba).
  { id: 'vb_rechazo', etiqueta: 'Rechazo propuesto · V°B° Vicedecano/a', fase: 'Admisibilidad', correo: 'vb_rechazo',
    siguientes: ['rechazada', 'revision', 'aceptada', 'informe_rc', 'programa'], estudiante: 'En revisión por el Vicedecanato' },
  // Decisión del V°B°: CAE admisible o CAE rechazada (el Vicedecanato elabora la resolución, la Decana la firma y Registro Curricular la numera y
  // distribuye) con correo al estudiante que informa el estado; o devolución al programa. El cierre no envía correo.
  { id: 'vb',         etiqueta: 'V°B° Vicedecano/a a respuesta del Comité',  fase: 'Tramitación',   correo: 'vb',         siguientes: ['aviso_rc', 'rechazo_vb', 'programa'] },
  // CAE admisible: antes de avisar al estudiante, se registra la notificación a Registro Curricular (pasos a seguir y pagos).
  { id: 'aviso_rc',   etiqueta: 'CAE admisible · notificar a Registro Curricular', fase: 'Resolución', correo: '',            siguientes: ['rc_notificado'],
    estudiante: 'CAE admisible · coordinación con Registro Curricular' },
  { id: 'rc_notificado', etiqueta: 'CAE admisible · Registro Curricular notificado', fase: 'Resolución', correo: '',          siguientes: ['resolucion'],
    estudiante: 'Registro Curricular le informará los pasos a seguir' },
  { id: 'resolucion', etiqueta: 'CAE admisible · resolución en tramitación', fase: 'Resolución', correo: 'cae_admisible', siguientes: ['firma_decanato'] },
  { id: 'rechazo_vb', etiqueta: 'CAE rechazada · resolución en tramitación', fase: 'Resolución', correo: 'cae_rechazada', siguientes: ['rechazo_firma_decanato'] },
  // El Vicedecanato redacta el proyecto de resolución y lo despacha por STD a Decanato para la firma de la Decana (2026-10-27,
  // pedido de una analista): se registra fecha y N° STD del despacho, sin correo. Luego Registro Curricular numera y devuelve.
  { id: 'firma_decanato', etiqueta: 'CAE admisible · proyecto de resolución enviado a Decanato (firma)', fase: 'Resolución', correo: '', siguientes: ['res_recibida'],
    estudiante: 'Resolución en trámite de firma' },
  { id: 'rechazo_firma_decanato', etiqueta: 'CAE rechazada · proyecto de resolución enviado a Decanato (firma)', fase: 'Resolución', correo: '', siguientes: ['res_rechazo_recibida'],
    estudiante: 'Resolución en trámite de firma' },
  // Firmada por la Decana, la resolución va a Registro Curricular, que le pone número y fecha, la despacha al estudiante por correo y
  // finaliza el STD: aquí se registran ese número y fecha (sin correo) antes de cerrar.
  { id: 'res_recibida', etiqueta: 'Resolución numerada y despachada por Registro Curricular', fase: 'Resolución', correo: '', siguientes: ['resuelto', 'negado'],
    estudiante: 'Resolución emitida · despachada por Registro Curricular a su correo' },
  { id: 'res_rechazo_recibida', etiqueta: 'CAE rechazada · resolución numerada y despachada por Registro Curricular', fase: 'Resolución', correo: '', siguientes: ['negado'],
    estudiante: 'Resolución emitida · despachada por Registro Curricular a su correo' },
  { id: 'resuelto',   etiqueta: 'Resuelto',                                  fase: 'Cierre',        correo: '',           siguientes: [] },
  { id: 'rechazada',  etiqueta: 'Presentación rechazada',                    fase: 'Cierre',        correo: 'rechazada',  siguientes: [] },
  { id: 'no_procede', etiqueta: 'No procede · vía Registro Curricular',      fase: 'Cierre',        correo: 'no_procede', siguientes: [] },
  { id: 'negado',     etiqueta: 'Negado',                                    fase: 'Cierre',        correo: '',           siguientes: [] }
];

/** Datos que la persona debe escribir en el diálogo: por correo (evento) o por transición sin correo ('desde>hacia'). */
const CAMPOS_REQUERIDOS = {
  rechazada: ['motivo'],
  // «No procede» después de la admisibilidad: el motivo es obligatorio (queda en el expediente y la bitácora; el correo al
  // estudiante es el mismo de siempre, que explica la vía de Registro Curricular).
  'aceptada>no_procede': ['motivo'],
  'informe_rc>no_procede': ['motivo'],
  'programa>no_procede': ['motivo'],
  'vb>programa': ['observacion'],
  vb: ['propuesta_comite'],
  // Propuesta de rechazo: el motivo va al Vicedecano/a; si no lo aprueba, debe indicar por qué (sin correo al estudiante).
  vb_rechazo: ['motivo'],
  'vb_rechazo>revision': ['observacion'], 'vb_rechazo>aceptada': ['observacion'], 'vb_rechazo>informe_rc': ['observacion'], 'vb_rechazo>programa': ['observacion'],
  'aviso_rc>rc_notificado': ['notificacion_rc'],
  // Despacho del proyecto de resolución a Decanato para firma (vía STD): fecha y N° STD obligatorios.
  'resolucion>firma_decanato': ['envio_decanato'],
  'rechazo_vb>rechazo_firma_decanato': ['envio_decanato'],
  // La resolución vuelve de Registro Curricular con su número y fecha: se exige al registrarla, antes del cierre.
  'firma_decanato>res_recibida': ['resolucion'],
  'rechazo_firma_decanato>res_rechazo_recibida': ['resolucion']
  // Cierre (Resuelto / Negado): sin campos obligatorios; admite un comentario opcional para el registro (bitácora).
};

const TIPOS_CATALOGO = [
  'Reincorporación Simple', 'Reincorporación para Requisito de Graduación', 'Prórroga de Periodo Lectivo',
  'Retiro Temporal sin expresión de causa', 'Retiro Temporal con expresión de causa', 'Convalidación de Asignaturas',
  'Cursar Asignatura Sin o Junto con el Requisito', 'Cursar Asignatura por Tutoría', 'Renuncia'
];

const NIVELES = ['sin_acceso', 'consulta', 'edicion', 'administracion'];
const ROLES = ['Analista', 'Vicedecano/a', 'Registro Curricular', 'Analista de Registro Curricular', 'Cuenta de Registro Curricular del programa', 'Consulta'];
/** Roles de Registro Curricular: ven el panorama (nivel Consulta) o solo reciben copias (Sin acceso); nunca tramitan. */
const ROLES_RC = ['Registro Curricular', 'Analista de Registro Curricular', 'Cuenta de Registro Curricular del programa'];
function esRolRC(rol) { return ROLES_RC.indexOf(rol) >= 0; }

/** Ruta del trámite tal como la ve quien consulta: camino principal o la variante de cierre que corresponda. */
const RUTA_PRINCIPAL = ['recibida', 'revision', 'aceptada', 'informe_rc', 'programa', 'vb', 'aviso_rc', 'rc_notificado', 'resolucion', 'firma_decanato', 'res_recibida', 'resuelto'];
/** Rama de la CAE rechazada tras el V°B°, en orden. */
const RAMA_RECHAZO = ['rechazo_vb', 'rechazo_firma_decanato', 'res_rechazo_recibida', 'negado'];
function rutaProceso(estado, visitados) {
  const hasta = id => RUTA_PRINCIPAL.slice(0, RUTA_PRINCIPAL.indexOf(id) + 1);
  let ruta;
  // Último paso principal recorrido antes de un cierre negativo o de una propuesta de rechazo (como mínimo, la revisión).
  const ultimoAntesDelComite = () => {
    const recorridos = RUTA_PRINCIPAL.filter(id => (visitados || []).indexOf(id) >= 0 && RUTA_PRINCIPAL.indexOf(id) <= RUTA_PRINCIPAL.indexOf('programa'));
    const u = recorridos.length ? recorridos[recorridos.length - 1] : 'revision';
    return RUTA_PRINCIPAL.indexOf(u) < RUTA_PRINCIPAL.indexOf('revision') ? 'revision' : u;
  };
  if (estado === 'rechazada' || estado === 'no_procede') {
    ruta = hasta(ultimoAntesDelComite()).concat(estado === 'rechazada' && (visitados || []).indexOf('vb_rechazo') >= 0 ? ['vb_rechazo', estado] : [estado]);
  } else if (estado === 'vb_rechazo') {
    // Mientras se decide, la ruta no anticipa el rechazo: el paso del Vicedecanato se intercala en el camino principal.
    const o = ultimoAntesDelComite();
    ruta = hasta(o).concat(['vb_rechazo'], RUTA_PRINCIPAL.slice(RUTA_PRINCIPAL.indexOf(o) + 1));
  }
  else if ((RAMA_RECHAZO.indexOf(estado) >= 0 && estado !== 'negado') || (estado === 'negado' && (visitados || []).indexOf('rechazo_vb') >= 0)) ruta = hasta('vb').concat(RAMA_RECHAZO);
  else if (estado === 'negado') ruta = hasta('res_recibida').concat(['negado']);
  else ruta = RUTA_PRINCIPAL.slice();
  const i = ruta.indexOf(estado);
  return ruta.map((id, k) => {
    const e = ESTADOS.find(x => x.id === id);
    return { id: id, etiqueta: e.etiqueta, estudiante: e.estudiante || e.etiqueta, fase: e.fase, situacion: k < i ? 'hecho' : k === i ? 'actual' : 'pendiente' };
  });
}

/**
 * Ficha guiada: qué campos de gestión corresponden a cada paso. El N° STD y los comentarios de la analista acompañan todo el
 * trámite; los demás se muestran en el paso en que se llenan (y siempre que ya tengan contenido, lo que decide el panel).
 */
const CAMPOS_POR_PASO = {
  obs_vicedecano: ['vb', 'vb_rechazo'],
  propuesta_comite: ['programa', 'vb'],
  resolucion: ['resolucion', 'rechazo_vb', 'firma_decanato', 'rechazo_firma_decanato', 'res_recibida', 'res_rechazo_recibida']
};
function camposDelPaso(estado) {
  return ['n_std', 'comentarios_analista'].concat(Object.keys(CAMPOS_POR_PASO).filter(k => CAMPOS_POR_PASO[k].indexOf(estado) >= 0));
}
/**
 * Ficha guiada: la salida que continúa el trámite (el paso que sigue en la ruta), para destacarla sobre las demás. En los pasos de
 * V°B° no hay salida principal: ahí todas las opciones son la decisión del Vicedecano/a y se muestran juntas. Tampoco en la revisión
 * de admisibilidad (2026-12-03, pedido de la persona): ese paso es un veredicto entre resultados con consecuencias distintas para el
 * estudiante, y destacar «Admisible» lo presentaría como la respuesta esperable.
 */
const PASOS_DE_DECISION = ['vb', 'vb_rechazo', 'revision'];
function salidaPrincipal(estado, visitados) {
  if (PASOS_DE_DECISION.indexOf(estado) >= 0) return '';
  const e = estadoPorId(estado);
  if (!e || !e.siguientes.length) return '';
  const ruta = rutaProceso(estado, visitados || []).map(x => x.id), sig = ruta[ruta.indexOf(estado) + 1];
  return sig && e.siguientes.indexOf(sig) >= 0 ? sig : '';
}

function estadoPorId(id) {
  return ESTADOS.find(e => e.id === id) || null;
}

function esCierre(id) {
  const e = estadoPorId(id);
  return !!e && e.siguientes.length === 0;
}

function transicionValida(desde, hacia) {
  const e = estadoPorId(desde);
  return !!e && e.siguientes.indexOf(hacia) >= 0;
}

/** Plantilla que dispara una transición. Devolver al programa desde el V°B° no reenvía la remisión inicial. */
function eventoTransicion(desde, hacia) {
  if (desde === 'vb' && hacia === 'programa') return ''; // devolución al programa: también vía STD, solo se registra
  // Rechazo no aprobado: vuelve al paso de origen sin repetir el correo de ese paso (p. ej., «Admisible para análisis» al estudiante).
  if (desde === 'vb_rechazo' && hacia !== 'rechazada') return '';
  const e = estadoPorId(hacia);
  return e ? e.correo : '';
}

/** Estados que el estudiante no ve en su seguimiento (se le mostraría el indicado). Hoy ninguno: ve también la CAE rechazada. */
const OCULTOS_AL_ESTUDIANTE = {};

function camposRequeridos(desde, hacia) {
  return CAMPOS_REQUERIDOS[eventoTransicion(desde, hacia)] || CAMPOS_REQUERIDOS[desde + '>' + hacia] || [];
}

/** Folio canónico NN/AAAA. Acepta '01 /2025', '8 / 2026' o una fecha (Sheets convierte '01/2026' en 1-ene-2026). */
function normalizarFolio(v) {
  if (v === null || v === undefined || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return pad2(v.getMonth() + 1) + '/' + v.getFullYear();
  }
  const m = String(v).match(/^\s*(\d+)\s*\/\s*(\d{4})\s*$/);
  return m ? pad2(Number(m[1])) + '/' + m[2] : String(v).trim();
}

function pad2(n) {
  return (n < 10 ? '0' : '') + n;
}

/** Siguiente correlativo del año, a partir de los folios existentes. */
function siguienteFolio(folios, anio) {
  let max = 0;
  folios.forEach(f => {
    const m = String(f || '').match(/^(\d+)\/(\d{4})$/);
    if (m && Number(m[2]) === Number(anio)) max = Math.max(max, Number(m[1]));
  });
  return pad2(max + 1) + '/' + anio;
}

/**
 * Regla de migración (decisión del Vicedecanato, 08.10.2026): vale el último estado registrado,
 * leyendo de derecha a izquierda ESTADO ACTUAL → ESTADO → Estado de Presentación.
 */
function estadoMigrado(presentacion, estado, actual, comentarios) {
  const crudo = [actual, estado, presentacion].map(x => String(x === null || x === undefined ? '' : x).trim()).find(x => x !== '') || '';
  const k = crudo.toLowerCase();
  const mapa = {
    'resuelto': 'resuelto', 'negado': 'negado', 'no procede': 'no_procede', 'rechazado': 'rechazada',
    'programa': 'programa', 'aprobado': 'aceptada', 'aprobado con observación': 'aceptada', 'en revisión': 'revision'
  };
  const notas = [];
  let id = crudo === '' ? 'recibida' : mapa[k];
  let revisar = false;
  if (!id) {
    // «En trámite» u otro valor que no dice en qué fase está.
    id = String(presentacion || '').trim().toLowerCase().indexOf('aprobado') === 0 ? 'aceptada' : 'revision';
    revisar = true;
    notas.push('«' + crudo + '» no distingue la fase; se asignó «' + id + '» provisoriamente.');
  }
  const txt = String(comentarios || '').toLowerCase();
  if (id === 'rechazada' && (txt.indexOf('registro') >= 0 || /\brc\b/.test(txt))) {
    revisar = true;
    notas.push('Por regla queda «rechazada», pero los comentarios indican derivación a Registro Curricular («no_procede»).');
  }
  return { estado: id, revisar: revisar, nota: notas.join(' ') };
}

/** Separa lo marcado en «Solicito autorización para» entre tipos del catálogo y texto libre. */
function separarTipos(texto, catalogo) {
  const cat = catalogo || TIPOS_CATALOGO;
  const partes = String(texto || '').split(',').map(t => t.trim()).filter(Boolean);
  return {
    catalogo: partes.filter(t => cat.indexOf(t) >= 0).join(', '),
    libre: partes.filter(t => cat.indexOf(t) < 0).join(', ')
  };
}

/** Reemplaza {variables}. Las variables sin valor quedan visibles para que nadie envíe un correo incompleto sin notarlo. */
/** Cómo se puede mostrar un archivo en el visor del panel, según su nombre. '' = solo descarga. */
const TIPOS_VISTA = [[/\.pdf$/i, 'pdf'], [/\.(png|jpe?g|gif|webp)$/i, 'imagen'], [/\.txt$/i, 'texto'], [/\.(docx?|odt|rtf)$/i, 'word'], [/\.zip$/i, 'zip']];
function tipoVista(nombre) {
  const n = String(nombre || '');
  for (let i = 0; i < TIPOS_VISTA.length; i++) if (TIPOS_VISTA[i][0].test(n)) return TIPOS_VISTA[i][1];
  return '';
}
const MIME_POR_EXT = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', txt: 'text/plain',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  odt: 'application/vnd.oasis.opendocument.text', rtf: 'application/rtf', zip: 'application/zip'
};
function mimePorNombre(nombre) {
  const e = (String(nombre || '').match(/\.([a-z0-9]+)$/i) || [])[1];
  return MIME_POR_EXT[String(e || '').toLowerCase()] || 'application/octet-stream';
}
/** Entradas de un ZIP que el visor lista: sin carpetas ni archivos de sistema (macOS, Windows). */
function entradaZipUtil(nombre) {
  const n = String(nombre || '');
  return !!n && !/\/$/.test(n) && !/(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|\._)/i.test(n);
}

/**
 * «por especial encargo …» según cómo esté escrito el nombre del Vicedecano/a en su cuenta:
 * con grado académico → «del Dr. X» (o «de la Dra. X» si el grado es femenino); sin grado → «de X».
 * El género solo se toma del grado escrito (Dra., Profa.), nunca del nombre.
 */
const GRADOS_FEMENINOS = /^(dra|profa|mgtra|mtra)\.?$/i;
const GRADOS = /^(dr|dra|prof|profa|mg|mgtr|mgtra|mtro|mtra|mag|lic|ph\.?\s?d|phd|ing)\.?$/i;
function encargoDe(nombre) {
  nombre = String(nombre || '').trim();
  if (!nombre) return '';
  const primera = nombre.split(/\s+/)[0].replace(/,$/, '');
  if (GRADOS_FEMENINOS.test(primera)) return 'de la ' + nombre;
  if (GRADOS.test(primera)) return 'del ' + nombre;
  return 'de ' + nombre;
}

/** Rótulos de los campos de gestión para la bitácora. */
const ROTULOS_GESTION = { comentarios_analista: 'Comentarios analista', obs_vicedecano: 'Observación Vicedecano/a', propuesta_comite: 'Propuesta del Comité', resolucion: 'Resolución', n_std: 'N° STD' };
/**
 * Describe en una línea el cambio de un campo de texto para la bitácora: si solo se agregó al final, registra lo agregado;
 * si se reescribió, antes y después; si se vació, lo que había.
 */
function describirCambioTexto(campo, antes, despues) {
  const rot = ROTULOS_GESTION[campo] || campo.replace(/_/g, ' ');
  const a = String(antes === null || antes === undefined ? '' : antes).trim(), d = String(despues === null || despues === undefined ? '' : despues).trim();
  if (!a) return rot + ': «' + d + '»';
  if (!d) return rot + ': vaciado (antes: «' + a + '»)';
  if (d.indexOf(a) === 0) return rot + ' · agregado: «' + d.slice(a.length).trim() + '»';
  return rot + ': «' + a + '» → «' + d + '»';
}

/** Variables que pueden valer «» sin bloquear el envío: frases accesorias que simplemente no aparecen (p. ej., la referencia al STD). */
const VARIABLES_OPCIONALES = { std_frase: true, observacion_frase: true, nota_renuncia_programa: true };

/**
 * Renuncia (2026-10-29, pedido de la persona): el STD al programa no pide pronunciamiento del Comité, sino que el programa tome
 * conocimiento, registre la situación y devuelva el STD para continuar la tramitación. Se detecta por el tipo del catálogo
 * («Renuncia») o por el texto libre.
 */
function esRenuncia(sol) {
  return /(^|[^a-záéíóúñ])renuncia([^a-záéíóúñ]|$)/i.test([(sol || {}).tipo_catalogo, (sol || {}).tipo_texto_libre].join(' '));
}
function textoRenunciaPrograma(stdRef) {
  return 'Por tratarse de una renuncia, no se requiere pronunciamiento del Comité del programa: se solicita la toma de conocimiento y el registro de la situación por parte del programa, devolviendo el ' + (stdRef || 'STD') + ' para continuar la tramitación.';
}
/** Correos que llegan al programa mientras se espera su respuesta: «Admisible para análisis» (en copia) y el recordatorio. */
const EVENTOS_PROGRAMA_RENUNCIA = ['aceptada', 'recordatorio'];
/**
 * Garantiza la indicación de renuncia en esos correos aunque el equipo haya editado la plantilla y no tenga la variable: si el texto
 * no la menciona, se inserta antes de «Atentamente» (o al final).
 */
function asegurarIndicacionRenuncia(evento, cuerpo, sol, stdRef) {
  cuerpo = String(cuerpo || '');
  if (!esRenuncia(sol) || EVENTOS_PROGRAMA_RENUNCIA.indexOf(evento) < 0 || /toma de conocimiento/i.test(cuerpo)) return cuerpo;
  let nota = textoRenunciaPrograma(stdRef);
  if (evento === 'aceptada') nota = 'Nota para la Dirección de Programa: ' + nota.charAt(0).toLowerCase() + nota.slice(1);
  const i = cuerpo.lastIndexOf('\n\nAtentamente');
  return i >= 0 ? cuerpo.slice(0, i) + '\n\n' + nota + cuerpo.slice(i) : cuerpo + '\n\n' + nota;
}
/**
 * Seguimiento en línea: solo con cuenta @usach.cl (la Web App es del dominio). Una solicitud registrada por el equipo a partir de un
 * correo, con un correo de contacto externo, no lo tiene: sus correos no deben invitar a «ingresar con su cuenta USACH».
 */
function sinSeguimientoEnLinea(sol) {
  const c = String((sol || {}).correo_verificado || (sol || {}).correo || '').trim().toLowerCase();
  return !!c && !/@usach\.cl$/.test(c);
}
const NOTA_SIN_SEGUIMIENTO = 'Para consultas sobre el avance de su solicitud, responda a este correo indicando su número de folio.';
/** Reemplaza los párrafos que llevan el enlace de seguimiento ({enlace}) por la nota de consulta por correo (una sola vez). */
function quitarSeguimiento(cuerpo) {
  let puesto = false;
  return String(cuerpo || '').split('\n\n').map(parr => {
    if (!/\{enlace\}/.test(parr)) return parr;
    if (puesto) return null;
    puesto = true;
    return NOTA_SIN_SEGUIMIENTO;
  }).filter(x => x !== null).join('\n\n');
}
function rellenar(texto, vars) {
  return String(texto || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null && (vars[k] !== '' || VARIABLES_OPCIONALES[k])) ? String(vars[k]) : m);
}

function variablesSinResolver(texto) {
  const out = [];
  String(texto || '').replace(/\{(\w+)\}/g, (m, k) => { if (out.indexOf(k) < 0) out.push(k); return m; });
  return out;
}

function listaRoles(s) {
  return String(s || '').split(',').map(x => x.trim()).filter(Boolean);
}

function esSi(v) {
  return String(v || '').trim().toUpperCase().replace('Í', 'I') === 'SI';
}

/**
 * Traduce roles a direcciones. ctx = { solicitud, cuentas, programas, evento }.
 * Devuelve { para, cc, faltantes, omitidos } con direcciones únicas y sin cuentas inactivas. Lo que falta en «Para» bloquea el
 * envío (faltantes); lo que falta en la copia, por ejemplo un programa sin correo de dirección, no lo bloquea (omitidos).
 */
function resolverDestinatarios(rolesPara, rolesCc, ctx) {
  const faltantes = [], omitidos = [];
  let registro = faltantes; // en la copia (CC) lo que falta no bloquea: se omite y se avisa
  const activas = (ctx.cuentas || []).filter(c => esSi(c.activo) && c.correo);
  const porRol = rol => {
    const s = ctx.solicitud || {};
    if (rol === 'Estudiante') {
      // La cuenta con que inició sesión (verificada por Google) y el correo que escribió en el formulario; si coinciden, una sola vez.
      const r = unicos([s.correo_verificado, s.correo].map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
      if (!r.length) registro.push('correo del estudiante');
      return r;
    }
    if (rol === 'Analista') return s.analista ? [s.analista] : (registro.push('analista asignada/o'), []);
    if (rol === 'Equipo') {
      // Toda cuenta activa con acceso al panel (consulta, edición o administración).
      const r = activas.filter(c => c.nivel && c.nivel !== 'sin_acceso' && !esRolRC(c.rol)).map(c => c.correo);
      if (!r.length) registro.push('cuentas activas con acceso al panel');
      return r;
    }
    if (rol === 'Analista o equipo') {
      // La analista asignada; si aún no hay, quienes pueden asignarla (cuentas activas con nivel edición o administración).
      if (s.analista) return [s.analista];
      const r = activas.filter(c => c.nivel === 'edicion' || c.nivel === 'administracion').map(c => c.correo);
      if (!r.length) registro.push('cuentas activas con nivel edición o administración');
      return r;
    }
    if (rol === 'Analistas') {
      const r = activas.filter(c => c.rol === 'Analista').map(c => c.correo);
      if (!r.length) registro.push('cuentas activas con rol «Analista»');
      return r;
    }
    if (rol === 'Dirección de programa') {
      const p = (ctx.programas || []).find(x => x.programa === s.programa);
      return p && p.correo_direccion && p.correo_direccion.indexOf('@') > 0 ? [p.correo_direccion] : (registro.push('correo de dirección de «' + s.programa + '»'), []);
    }
    // Cuentas por programa: solo las que cubren el programa de la solicitud.
    const r = activas.filter(c => c.rol === rol && (!s.programa || puedeVerSolicitud(c, s))).map(c => c.correo);
    if (!r.length) registro.push('cuenta activa con rol «' + rol + '»');
    return r;
  };
  const para = [], cc = [];
  listaRoles(rolesPara).forEach(r => porRol(r).forEach(x => para.push(x)));
  registro = omitidos;
  listaRoles(rolesCc).forEach(r => porRol(r).forEach(x => cc.push(x)));
  if (ctx.evento) {
    const s = ctx.solicitud || {};
    activas.filter(c => listaRoles(c.recibe_eventos).indexOf(ctx.evento) >= 0 && (!s.programa || puedeVerSolicitud(c, s))).forEach(c => cc.push(c.correo));
    // Copias a Registro Curricular asignadas al programa en Configuración (analista de RC y cuenta de RC del programa),
    // para los correos listados en el parámetro eventos_copia_rc.
    if ((ctx.eventosRC || []).indexOf(ctx.evento) >= 0) {
      const prog = (ctx.programas || []).find(x => x.programa === s.programa) || {};
      [['analista_rc', 'analista de Registro Curricular'], ['cuenta_rc', 'cuenta de Registro Curricular del programa']].forEach(([k, nombre]) => {
        const correo = String(prog[k] || '').trim().toLowerCase();
        if (!correo) return;
        if (activas.some(c => String(c.correo).trim().toLowerCase() === correo)) cc.push(correo);
        else omitidos.push(nombre + ' de «' + s.programa + '» (' + correo + ': sin cuenta activa)');
      });
    }
    // Lo que recibe en copia una analista de Registro Curricular también lo recibe Registro Curricular (registradora).
    const rolDe = x => (activas.find(c => String(c.correo).trim().toLowerCase() === String(x).trim().toLowerCase()) || {}).rol;
    if (cc.some(x => rolDe(x) === 'Analista de Registro Curricular')) {
      const rc = activas.filter(c => c.rol === 'Registro Curricular' && (!s.programa || puedeVerSolicitud(c, s))).map(c => c.correo);
      if (rc.length) rc.forEach(x => cc.push(x)); else omitidos.push('cuenta activa con rol «Registro Curricular» (copia de lo que recibe su analista)');
    }
  }
  const norm = x => String(x).trim().toLowerCase();
  const paraU = unicos(para.map(norm));
  const ccU = unicos(cc.map(norm)).filter(x => paraU.indexOf(x) < 0);
  return { para: paraU, cc: ccU, faltantes: unicos(faltantes), omitidos: unicos(omitidos) };
}

function unicos(a) {
  return a.filter((x, i) => x && a.indexOf(x) === i);
}

/**
 * Qué ve y qué recibe una cuenta, derivado de las mismas reglas que usa resolverDestinatarios (no de lo que se marcó a mano).
 * ctx = { programas: filas de «Programas», plantillas: filas de «Plantillas» (evento, descripcion, para, cc), eventosRC, cuentas }.
 * Devuelve { activa, acceso, programas: { todos, lista, asignaciones, sinVista }, copias: [{ evento, descripcion, origenes }] }.
 */
function resumenCuenta(cuenta, ctx) {
  const correo = String(cuenta.correo || '').trim().toLowerCase();
  const rol = cuenta.rol, nivel = cuenta.nivel;
  const activa = esSi(cuenta.activo);
  const progs = (ctx.programas || []).filter(p => p.programa);
  const todos = !String(cuenta.programas || '').trim() || String(cuenta.programas).trim().toLowerCase() === 'todos';
  const vistos = todos ? progs.map(p => p.programa) : String(cuenta.programas).split(';').map(x => x.trim()).filter(Boolean);
  const ve = p => todos || vistos.indexOf(p) >= 0;
  const asignaciones = [];
  progs.forEach(p => {
    [['analista', 'analista por defecto de las solicitudes nuevas'], ['analista_rc', 'analista de Registro Curricular'], ['cuenta_rc', 'cuenta de Registro Curricular del programa']]
      .forEach(([k, como]) => { if (String(p[k] || '').trim().toLowerCase() === correo) asignaciones.push({ programa: p.programa, campo: k, como: como }); });
  });
  const sinVista = unicos(asignaciones.filter(a => !ve(a.programa)).map(a => a.programa));
  const acceso = nivel === 'sin_acceso' ? 'No entra al panel: solo recibe correos.' :
    nivel === 'consulta' ? 'Entra al panel en modo consulta: Panorama y expedientes' + (esRolRC(rol) ? ' sin fundamentación ni archivos' : '') + ', sin tramitar.' :
    nivel === 'edicion' ? 'Tramita solicitudes (edición).' : 'Tramita y administra cuentas, plantillas y configuración.';
  const porEvento = {};
  const agrega = (evento, origen) => { (porEvento[evento] = porEvento[evento] || []).push(origen); };
  const soloVistos = todos ? '' : ' (solo de los programas que ve)';
  (ctx.plantillas || []).forEach(t => {
    const roles = listaRoles(t.para).concat(listaRoles(t.cc));
    roles.forEach(r => {
      if (r === 'Estudiante' || r === 'Dirección de programa') return;
      if (r === 'Analista') { if (rol === 'Analista') agrega(t.evento, 'cuando es la analista asignada al caso'); return; }
      if (r === 'Analistas') { if (rol === 'Analista') agrega(t.evento, 'a todas las analistas' + soloVistos); return; }
      if (r === 'Equipo') { if (nivel && nivel !== 'sin_acceso' && !esRolRC(rol)) agrega(t.evento, 'a todas las cuentas con acceso al panel' + soloVistos); return; }
      if (r === 'Analista o equipo') { if (nivel === 'edicion' || nivel === 'administracion') agrega(t.evento, 'mientras el caso no tenga analista asignada' + soloVistos); return; }
      if (r === rol) agrega(t.evento, 'por su rol «' + rol + '»' + soloVistos);
    });
  });
  listaRoles(cuenta.recibe_eventos).forEach(ev => agrega(ev, 'marcado en esta cuenta' + soloVistos));
  const eventosRC = ctx.eventosRC || [];
  const progsRC = unicos(asignaciones.filter(a => a.campo !== 'analista').map(a => a.programa));
  if (progsRC.length) eventosRC.forEach(ev => agrega(ev, 'asignada en Configuración a ' + progsRC.map(p => '«' + p + '»').join(', ')));
  if (rol === 'Registro Curricular') {
    const activas = (ctx.cuentas || []).filter(c => esSi(c.activo) && c.correo);
    const analistasRC = activas.filter(c => c.rol === 'Analista de Registro Curricular').map(c => String(c.correo).trim().toLowerCase());
    const conAnalista = progs.filter(p => ve(p.programa) && analistasRC.indexOf(String(p.analista_rc || '').trim().toLowerCase()) >= 0).map(p => p.programa);
    if (conAnalista.length) eventosRC.forEach(ev => agrega(ev, 'copia de lo que recibe la analista de Registro Curricular de ' + conAnalista.map(p => '«' + p + '»').join(', ')));
    activas.filter(c => c.rol === 'Analista de Registro Curricular').forEach(c => listaRoles(c.recibe_eventos).forEach(ev => agrega(ev, 'copia de lo marcado en la cuenta de ' + c.correo)));
  }
  const desc = {}; (ctx.plantillas || []).forEach(t => { desc[t.evento] = t.descripcion; });
  const orden = (ctx.plantillas || []).map(t => t.evento);
  const copias = Object.keys(porEvento).sort((a, b) => (orden.indexOf(a) < 0 ? 999 : orden.indexOf(a)) - (orden.indexOf(b) < 0 ? 999 : orden.indexOf(b)))
    .map(ev => ({ evento: ev, descripcion: desc[ev] || ev, origenes: unicos(porEvento[ev]) }));
  return { activa: activa, acceso: acceso, programas: { todos: todos, lista: vistos, asignaciones: asignaciones, sinVista: sinVista }, copias: copias };
}

/** Días hábiles (lunes a viernes) transcurridos después de `desde` hasta `hasta`. `feriados`: lista 'AAAA-MM-DD' (automática, ver Feriados.gs). */
function diasHabilesEntre(desde, hasta, feriados) {
  const f = new Set(feriados || []);
  const d = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate());
  const fin = new Date(hasta.getFullYear(), hasta.getMonth(), hasta.getDate());
  let n = 0;
  while (d < fin) {
    d.setDate(d.getDate() + 1);
    const dia = d.getDay();
    const iso = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    if (dia !== 0 && dia !== 6 && !f.has(iso)) n++;
  }
  return n;
}

/**
 * Feriados ('AAAA-MM-DD', ordenados, sin repetir) a partir de los eventos de día completo de un calendario de feriados.
 * Cada evento: { inicio: 'AAAA-MM-DD', fin: 'AAAA-MM-DD' (exclusivo), titulo, descripcion }. Se excluyen las conmemoraciones u
 * observancias que el calendario marca en la descripción (no son días inhábiles).
 */
function feriadosDesdeEventos(eventos) {
  const noFeriado = /observance|observancia|celebraci[oó]n|conmemoraci[oó]n/i;
  const out = [];
  (eventos || []).forEach(e => {
    if (!e || !e.inicio || noFeriado.test(String(e.descripcion || ''))) return;
    const [a, m, d] = e.inicio.split('-').map(Number);
    const dia = new Date(a, m - 1, d);
    const iso = () => dia.getFullYear() + '-' + pad2(dia.getMonth() + 1) + '-' + pad2(dia.getDate());
    const fin = e.fin && e.fin > e.inicio ? e.fin : ''; // exclusivo; eventos de varios días
    do { out.push(iso()); dia.setDate(dia.getDate() + 1); } while (fin && iso() < fin);
  });
  return unicos(out).sort();
}

/** Fecha que resulta de sumar n días hábiles (lunes a viernes) a una fecha. */
function sumarDiasHabiles(desde, n, feriados) {
  const f = new Set(feriados || []);
  const d = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate());
  let k = 0;
  while (k < n) {
    d.setDate(d.getDate() + 1);
    const iso = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    if (d.getDay() !== 0 && d.getDay() !== 6 && !f.has(iso)) k++;
  }
  return d;
}

/**
 * Recordatorios internos (días hábiles desde que el caso entró al estado). `primero` es el parámetro con los días
 * del primer aviso; `alCumplir` = el aviso sale al cumplirse esos días (si no, al superarlos, es decir, plazo vencido).
 *  - recibida: primer aviso al día hábil siguiente a la recepción (primer_aviso_admisibilidad_dias), antes de que venza
 *    el plazo de admisibilidad (plazo_admisibilidad_dias);
 *  - programa: pronunciamiento pendiente (solicitado por STD), una vez vencido plazo_programa_dias: a la dirección de
 *    programa, con copia a la analista.
 */
const RECORDATORIOS = {
  recibida: { evento: 'recordatorio_admisibilidad', primero: 'primer_aviso_admisibilidad_dias', porDefecto: 1, alCumplir: true },
  programa: { evento: 'recordatorio', primero: 'plazo_programa_dias', porDefecto: 2, alCumplir: false },
  vb: { evento: 'recordatorio_vb', primero: 'plazo_vb_dias', porDefecto: 2, alCumplir: false },
  vb_rechazo: { evento: 'recordatorio_vb_rechazo', primero: 'plazo_vb_dias', porDefecto: 2, alCumplir: false }
};

/** Pasos en que se espera una respuesta ajena y el equipo puede enviar un recordatorio a mano (misma plantilla que el automático, si existe). */
const RECORDATORIO_MANUAL = { recibida: 'recordatorio_admisibilidad', programa: 'recordatorio', vb: 'recordatorio_vb', vb_rechazo: 'recordatorio_vb_rechazo', informe_rc: 'recordatorio_informe_rc',
  resolucion: 'recordatorio_resolucion', firma_decanato: 'recordatorio_resolucion', rechazo_firma_decanato: 'recordatorio_resolucion' };
function recordatorioManual(estado) { return RECORDATORIO_MANUAL[estado] || ''; }

/**
 * Plazos de las analistas (2026-11-06, pedido de la persona): en cada paso a cargo de la analista, la tarea pendiente y el plazo en
 * días hábiles. La administración ve los casos por vencer o vencidos y puede enviar un recordatorio a cada analista.
 * `desde` = campo de la solicitud desde el que se cuenta (por defecto, estado_desde). Los pasos de V°B° son del Vicedecano/a y no
 * se incluyen (tienen su propio recordatorio). Admisibilidad y programa usan su plazo propio; el resto, plazo_analista_dias.
 */
const PLAZOS_ANALISTA = {
  recibida: { tarea: 'Iniciar la revisión de admisibilidad', param: 'plazo_admisibilidad_dias', porDefecto: 2, desde: 'fecha_recepcion' },
  revision: { tarea: 'Resolver la admisibilidad', param: 'plazo_analista_dias', porDefecto: 3 },
  aceptada: { tarea: 'Registrar el N° STD y solicitar el informe de Registro Curricular', param: 'plazo_analista_dias', porDefecto: 3 },
  informe_rc: { tarea: 'Obtener el informe de Registro Curricular y solicitar el pronunciamiento del programa', param: 'plazo_analista_dias', porDefecto: 3 },
  programa: { tarea: 'Hacer seguimiento al pronunciamiento del programa', param: 'plazo_programa_dias', porDefecto: 2 },
  aviso_rc: { tarea: 'Notificar a Registro Curricular', param: 'plazo_analista_dias', porDefecto: 3 },
  rc_notificado: { tarea: 'Elaborar el proyecto de resolución', param: 'plazo_analista_dias', porDefecto: 3 },
  resolucion: { tarea: 'Enviar el proyecto de resolución a Decanato para firma', param: 'plazo_analista_dias', porDefecto: 3 },
  rechazo_vb: { tarea: 'Enviar el proyecto de resolución a Decanato para firma', param: 'plazo_analista_dias', porDefecto: 3 },
  firma_decanato: { tarea: 'Hacer seguimiento a la firma y numeración de la resolución', param: 'plazo_analista_dias', porDefecto: 3 },
  rechazo_firma_decanato: { tarea: 'Hacer seguimiento a la firma y numeración de la resolución', param: 'plazo_analista_dias', porDefecto: 3 },
  res_recibida: { tarea: 'Registrar el cierre del caso', param: 'plazo_analista_dias', porDefecto: 3 },
  res_rechazo_recibida: { tarea: 'Registrar el cierre del caso', param: 'plazo_analista_dias', porDefecto: 3 }
};

/**
 * Situación del plazo de la analista en el paso actual, o null si el paso no está a su cargo o falta la fecha.
 * situacion: 'vencido' (pasó el plazo) · 'vence_hoy' · 'por_vencer' (quedan aviso_plazo_dias días hábiles o menos) · 'en_plazo'.
 */
function plazoAnalista(sol, hoy, p, feriados) {
  const d = PLAZOS_ANALISTA[sol.estado];
  if (!d) return null;
  const inicio = sol[d.desde || 'estado_desde'] || sol.estado_desde;
  const fi = inicio ? new Date(inicio) : null;
  if (!fi || isNaN(fi)) return null;
  const num = (k, def) => { const v = p[k]; return v === undefined || v === null || String(v).trim() === '' || isNaN(Number(v)) ? def : Number(v); };
  const plazo = num(d.param, d.porDefecto);
  const aviso = num('aviso_plazo_dias', 1);
  const transcurridos = diasHabilesEntre(fi, hoy, feriados);
  const restantes = plazo - transcurridos;
  const vence = sumarDiasHabiles(fi, plazo, feriados);
  const situacion = restantes < 0 ? 'vencido' : restantes === 0 ? 'vence_hoy' : restantes <= aviso ? 'por_vencer' : 'en_plazo';
  return { tarea: d.tarea, plazo: plazo, transcurridos: transcurridos, restantes: restantes, vence: vence, situacion: situacion, desde: fi };
}

/**
 * Bandeja «Por acción» (2026-12-02, decisiones de la persona): a quién le toca mover el caso en cada estado.
 *   equipo  → la analista tiene una tarea propia.            vb → espera la decisión del Vicedecano/a.
 *   otra    → espera a otra unidad (se indica cuál); aquí solo se registra o se recuerda.   cerrada → sin pasos siguientes.
 * «Informe de Registro Curricular» va en «otra»: el caso no avanza hasta que Registro Curricular responde.
 */
const ESPERA_OTRA_UNIDAD = { informe_rc: 'Registro Curricular', programa: 'Programa', firma_decanato: 'Decanato', rechazo_firma_decanato: 'Decanato' };
function grupoBandeja(estado) {
  const e = estadoPorId(estado);
  if (!e || !(e.siguientes || []).length) return { grupo: 'cerrada', unidad: '' };
  if (estado === 'vb' || estado === 'vb_rechazo') return { grupo: 'vb', unidad: 'Vicedecano/a' };
  if (ESPERA_OTRA_UNIDAD[estado]) return { grupo: 'otra', unidad: ESPERA_OTRA_UNIDAD[estado] };
  return { grupo: 'equipo', unidad: '' };
}

/** Lista de casos en texto para el recordatorio a una analista (una línea por caso, vencidos primero). */
function listaCasosAnalista(casos) {
  const orden = { vencido: 0, vence_hoy: 1, por_vencer: 2, en_plazo: 3 };
  const sit = c => c.situacion === 'vencido' ? 'plazo vencido hace ' + (-c.restantes) + ' día(s) hábil(es)'
    : c.situacion === 'vence_hoy' ? 'el plazo vence hoy' : 'quedan ' + c.restantes + ' día(s) hábil(es)';
  return casos.slice().sort((a, b) => (orden[a.situacion] - orden[b.situacion]) || (a.restantes - b.restantes))
    .map(c => '• ' + c.folio + ' · ' + c.programa + ' · ' + c.etiqueta + '\n  Pendiente: ' + c.tarea + ' (' + sit(c) + ').\n  ' + c.enlace).join('\n\n');
}

/** Las salidas del V°B° (admisible, rechazada, devolución) las registra solo el Vicedecano/a, salvo V°B° dado por otro medio. */
function requiereVicedecano(desde) {
  return desde === 'vb' || desde === 'vb_rechazo';
}

/** Paso desde el que se propuso el rechazo (al que vuelve si el Vicedecano/a no lo aprueba): el estado anterior al último «vb_rechazo». */
function origenRechazoPropuesto(estadosBitacora) {
  const l = (estadosBitacora || []).filter(Boolean);
  const i = l.lastIndexOf('vb_rechazo');
  for (let k = i - 1; k >= 0; k--) if (['revision', 'aceptada', 'informe_rc', 'programa'].indexOf(l[k]) >= 0) return l[k];
  return 'revision';
}

/** Evento de recordatorio que corresponde enviar hoy, o '' si ninguno. */
function recordatorioPendiente(sol, hoy, p, feriados) {
  const r = RECORDATORIOS[sol.estado];
  return r && necesitaRecordatorio(sol, hoy, p, feriados) ? r.evento : '';
}

function necesitaRecordatorio(sol, hoy, p, feriados) {
  const r = RECORDATORIOS[sol.estado];
  if (!r || !sol.estado_desde) return false;
  const enviados = Number(sol.recordatorios || 0);
  if (enviados >= Number(p.recordatorios_max || 0)) return false;
  const desdeUltimo = sol.ultimo_recordatorio ? new Date(sol.ultimo_recordatorio) : null;
  if (!desdeUltimo) {
    const dias = diasHabilesEntre(new Date(sol.estado_desde), hoy, feriados);
    const n = p[r.primero] === undefined || p[r.primero] === '' ? r.porDefecto : Number(p[r.primero]);
    return r.alCumplir ? dias >= n : dias > n;
  }
  return diasHabilesEntre(desdeUltimo, hoy, feriados) >= Number(p.recordatorio_cada_dias || 2);
}

function nivelSuficiente(nivel, requerido) {
  return NIVELES.indexOf(nivel) >= NIVELES.indexOf(requerido) && NIVELES.indexOf(requerido) >= 0;
}

/** Una cuenta con programas = 'todos' (o vacío) ve todo; si no, solo los programas listados. */
function puedeVerSolicitud(cuenta, sol) {
  const p = String(cuenta.programas || '').trim().toLowerCase();
  if (!p || p === 'todos') return true;
  return String(cuenta.programas).split(';').map(x => x.trim()).indexOf(sol.programa) >= 0;
}

/**
 * Valida una cuenta nueva o editada. `cuentas` es la matriz actual, `duenia` el correo fijo de administración.
 * Devuelve un mensaje de error o ''.
 */
function validarCuenta(c, cuentas, duenia, esNueva) {
  const correo = String(c.correo || '').trim().toLowerCase();
  if (!/^[^@\s]+@usach\.cl$/.test(correo)) return 'El correo debe ser una cuenta @usach.cl.';
  if (!String(c.nombre || '').trim()) return 'Falta el nombre.';
  if (ROLES.indexOf(c.rol) < 0) return 'Rol no válido.';
  if (NIVELES.indexOf(c.nivel) < 0) return 'Nivel no válido.';
  if (esRolRC(c.rol) && (c.nivel === 'edicion' || c.nivel === 'administracion')) return 'Las cuentas de Registro Curricular tienen nivel «Sin acceso» (solo copias) o «Consulta» (panorama y expedientes sin datos sensibles).';
  const existe = cuentas.some(x => String(x.correo).toLowerCase() === correo);
  if (esNueva && existe) return 'Ya existe una cuenta con ese correo.';
  if (!esNueva && !existe) return 'La cuenta no existe.';
  if (correo === String(duenia).toLowerCase()) return 'La cuenta institucional dueña no se edita desde la matriz.';
  // No dejar el sistema sin administración humana activa.
  const adminsTras = cuentas
    .map(x => String(x.correo).toLowerCase() === correo ? c : x)
    .concat(esNueva ? [c] : [])
    .filter(x => x.nivel === 'administracion' && esSi(x.activo) && String(x.correo).toLowerCase() !== String(duenia).toLowerCase());
  if (!adminsTras.length) return 'Debe quedar al menos una cuenta activa con nivel Administración.';
  return '';
}

/**
 * Valida y normaliza una solicitud enviada desde el formulario web.
 * ctx = { programas: [nombres activos], anio: año actual }. Devuelve { error } o { datos }.
 */
/**
 * RUN chileno: valida el dígito verificador (módulo 11) y devuelve el formato «12.345.678-9», o '' si no es válido.
 * Acepta puntos, guion, espacios y «k» minúscula.
 */
function normalizarRun(v) {
  const s = String(v || '').toUpperCase().replace(/[^0-9K]/g, '');
  const cuerpo = s.slice(0, -1), dv = s.slice(-1);
  if (!/^\d{7,8}$/.test(cuerpo) || !/^[0-9K]$/.test(dv) || /^0/.test(cuerpo)) return '';
  let suma = 0, m = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) { suma += Number(cuerpo[i]) * m; m = m === 7 ? 2 : m + 1; }
  const r = 11 - (suma % 11);
  const esperado = r === 11 ? '0' : r === 10 ? 'K' : String(r);
  return dv === esperado ? cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '-' + dv : '';
}

/** Pasaporte: letras y números (5 a 20), sin espacios ni guiones; '' si no es válido. */
function normalizarPasaporte(v) {
  const s = String(v || '').toUpperCase().replace(/[\s.\-]/g, '');
  return /^[A-Z0-9]{5,20}$/.test(s) ? s : '';
}

/** Partículas que van en minúscula dentro de un nombre o apellido (no al inicio): «De la Fuente», «Del Río», «Ortiz y Pino». */
const PARTICULAS_NOMBRE = ['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'das', 'do', 'dos', 'di', 'van', 'von', 'der', 'den', 'le', 'du'];

/**
 * Nombres y apellidos con solo la primera letra de cada palabra en mayúscula (2026-10-27, pedido de la persona): «MARÍA JOSÉ» →
 * «María José», «de la fuente» → «De la Fuente», «ana-maría» → «Ana-María», «o'higgins» → «O'Higgins». Conserva acentos y eñes;
 * deja los espacios simples. Texto vacío → ''.
 */
function capitalizarNombre(texto) {
  const palabras = String(texto === null || texto === undefined ? '' : texto).trim().replace(/\s+/g, ' ').toLowerCase().split(' ');
  return palabras.map((p, i) => {
    if (i > 0 && PARTICULAS_NOMBRE.indexOf(p) >= 0) return p;
    return p.split(/([-'’])/).map(t => t.length && !/[-'’]/.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : t).join('');
  }).join(' ');
}

function validarSolicitud(d, ctx) {
  d = d || {};
  const t = (k, max) => String(d[k] === undefined || d[k] === null ? '' : d[k]).trim().slice(0, max || 200);
  const datos = {
    apellido1: capitalizarNombre(t('apellido1', 80)), apellido2: capitalizarNombre(t('apellido2', 80)), nombres: capitalizarNombre(t('nombres', 120)), run: t('run', 30),
    telefono: t('telefono', 30), correo: t('correo', 120).toLowerCase(), programa: t('programa', 200),
    anio: Number(d.anio), semestre: t('semestre', 20), otro: t('otro', 300), fundamentacion: t('fundamentacion', 8000)
  };
  const tipos = (Array.isArray(d.tipos) ? d.tipos : []).map(x => String(x).trim()).filter(x => TIPOS_CATALOGO.indexOf(x) >= 0);
  datos.tipo_catalogo = unicos(tipos).join(', ');
  datos.tipo_texto_libre = datos.otro;
  const faltan = [['apellido1', 'primer apellido'], ['apellido2', 'segundo apellido'], ['nombres', 'nombres'], ['run', 'RUN o pasaporte'],
    ['telefono', 'teléfono'], ['correo', 'correo electrónico'], ['programa', 'programa'], ['fundamentacion', 'fundamentación']]
    .filter(x => !datos[x[0]]).map(x => x[1]);
  if (faltan.length) return { error: 'Complete: ' + faltan.join(', ') + '.' };
  datos.tipo_documento = String(d.tipo_documento || 'RUN') === 'Pasaporte' ? 'Pasaporte' : 'RUN';
  if (datos.tipo_documento === 'RUN') {
    const run = normalizarRun(datos.run);
    if (!run) return { error: 'El RUN no es válido. Revise los números y el dígito verificador (ej.: 12.345.678-5). Si no tiene RUN, elija «Pasaporte».' };
    datos.run = run;
  } else {
    const pas = normalizarPasaporte(datos.run);
    if (!pas) return { error: 'El número de pasaporte no es válido (solo letras y números, entre 5 y 20 caracteres).' };
    datos.run = pas;
  }
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(datos.correo)) return { error: 'El correo electrónico no es válido.' };
  if ((ctx.programas || []).indexOf(datos.programa) < 0) return { error: 'Seleccione un programa de la lista.' };
  if (!(datos.anio >= ctx.anio - 1 && datos.anio <= ctx.anio + 1)) return { error: 'El año debe estar entre ' + (ctx.anio - 1) + ' y ' + (ctx.anio + 1) + '.' };
  if (['Semestre I', 'Semestre II'].indexOf(datos.semestre) < 0) return { error: 'Seleccione el semestre.' };
  if (!datos.tipo_catalogo && !datos.tipo_texto_libre) return { error: 'Indique al menos una autorización solicitada o complete «Otros».' };
  if (datos.fundamentacion.length < 20) return { error: 'La fundamentación es demasiado breve.' };
  delete datos.otro;
  return { datos: datos };
}

if (typeof module !== 'undefined') {
  module.exports = { origenRechazoPropuesto, esRenuncia, textoRenunciaPrograma, asegurarIndicacionRenuncia, capitalizarNombre, rutaProceso, RUTA_PRINCIPAL, grupoBandeja, camposDelPaso, salidaPrincipal, CAMPOS_POR_PASO, PASOS_DE_DECISION, esRolRC, ROLES_RC, tipoVista, mimePorNombre, entradaZipUtil, encargoDe, requiereVicedecano, normalizarRun, normalizarPasaporte, feriadosDesdeEventos, OCULTOS_AL_ESTUDIANTE, sumarDiasHabiles, recordatorioPendiente, RECORDATORIOS, camposRequeridos,
    ESTADOS, CAMPOS_REQUERIDOS, TIPOS_CATALOGO, NIVELES, ROLES, estadoPorId, esCierre, transicionValida, eventoTransicion,
    normalizarFolio, siguienteFolio, estadoMigrado, separarTipos, rellenar, variablesSinResolver, resolverDestinatarios,
    diasHabilesEntre, necesitaRecordatorio, nivelSuficiente, puedeVerSolicitud, validarCuenta, esSi, listaRoles, validarSolicitud, resumenCuenta, RECORDATORIO_MANUAL, recordatorioManual, PLAZOS_ANALISTA, plazoAnalista, listaCasosAnalista, sinSeguimientoEnLinea, quitarSeguimiento, NOTA_SIN_SEGUIMIENTO, VARIABLES_OPCIONALES, describirCambioTexto, ROTULOS_GESTION
  };
}
