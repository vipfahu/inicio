// Supabase falso para simular Trayectorias en el navegador. TODOS los datos son inventados:
// este repositorio es público y la base real contiene datos personales.
// Opciones (se fijan antes de cargar la página): window.__SIM = { sinColumnaFecha: true }
const SIM = window.__SIM || {};
const P = (id, ap1, nombres, anio, fecha, extra = {}) => ({ id, run: 11111111 + id, dv: "1", rango: "Planta", ap1, ap2: "Prueba", nombres, unidad: "Departamento de Ejemplo",
  anio_ingreso: anio, fecha_ingreso: fecha, jer_provisoria: "Profesor Asistente", jer_actual: "Profesor Asistente", estado_jer: "Realizada",
  modo_ingreso: "Concurso Público", fuente: null, aclaracion: null, observaciones: null, califica_encasillamiento: null, enviado_encasillamiento: null,
  obs_encasillamiento: null, contratado: true, sancion_5a: false, sancion_anio: null, sancion_nota: null, std_memo: null, std_anio: null,
  activa: true, baja_motivo: null, baja_fecha: null, baja_nota: null, creado: "2026-01-01", actualizado: "2026-01-01", ...extra });
const DB = {
  perfiles: [{ id: "u1", correo: "prueba@ejemplo.cl", nombre: "Cuenta de prueba", rol: "administrador", activo: true }],
  accesos: [], invitaciones: [], actividad: [], tr_eventos: [], tr_archivos: [], tr_motivos_baja: [],
  tr_unidades: [{ id: 1, nombre: "Departamento de Ejemplo", tipo: "Departamento", activo: true }],
  tr_personas: [
    P(1, "Alfa", "Ana (solo año 2021)", 2021, null),
    P(2, "Beta", "Bruno (15-03-2021)", 2021, "2021-03-15"),
    P(3, "Gama", "Gala (20-12-2021)", 2021, "2021-12-20"),
    P(4, "Delta", "Dino (solo año 2018)", 2018, null),
    P(5, "Epsilon", "Eva (04-12-2021)", 2021, "2021-12-04"),
    P(6, "Dseta", "Zoe (solo año 2021, registrada No)", 2021, null, { califica_encasillamiento: "No" })
  ]
};
if (SIM.sinColumnaFecha) DB.tr_personas.forEach(r => { delete r.fecha_ingreso; });
window.__escrituras = [];
class Q {
  constructor(t) { this.t = t; this.op = "select"; this.f = []; this.one = false; this.lim = null; this.cols = "*"; }
  select(c) { if (this.op === "select") this.cols = c || "*"; return this; }
  order() { return this; } ilike() { return this; }
  eq(k, v) { this.f.push(r => r[k] === v); return this; }
  limit(n) { this.lim = n; return this; }
  maybeSingle() { this.one = true; return this; }
  update(v) { this.op = "update"; this.v = v; return this; }
  insert(v) { this.op = "insert"; this.v = v; return this; }
  upsert(v) { this.op = "insert"; this.v = v; return this; }
  delete() { this.op = "delete"; return this; }
  then(res, rej) {
    const rows = DB[this.t] || [];
    let out;
    const falta = SIM.sinColumnaFecha && this.t === "tr_personas" &&
      ((this.op === "select" && /fecha_ingreso/.test(this.cols)) || (this.op !== "select" && this.v && "fecha_ingreso" in this.v));
    if (falta) out = { data: null, error: { message: "column tr_personas.fecha_ingreso does not exist", code: "42703" } };
    else if (this.op === "select") { let d = rows.filter(r => this.f.every(f => f(r))); if (this.lim) d = d.slice(0, this.lim); out = { data: this.one ? (d[0] || null) : d, error: null }; }
    else {
      window.__escrituras.push({ tabla: this.t, op: this.op, valores: this.v });
      if (this.op === "update") rows.filter(r => this.f.every(f => f(r))).forEach(r => Object.assign(r, this.v));
      if (this.op === "insert") rows.push({ id: rows.length + 100, ...this.v });
      out = { data: this.one ? { id: 1 } : [], error: null };
    }
    return Promise.resolve(out).then(res, rej);
  }
}
export function createClient() {
  return {
    from: t => new Q(t),
    auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), getSession: async () => ({ data: { session: { user: { id: "u1", email: "prueba@ejemplo.cl" } } } }), signOut: async () => ({}) },
    storage: { from: () => ({ list: async () => ({ data: [], error: null }), remove: async () => ({}), upload: async () => ({}), createSignedUrl: async () => ({ data: { signedUrl: "#" } }) }) },
    rpc: async () => ({ data: null, error: null })
  };
}
