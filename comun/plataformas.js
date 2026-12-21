// Lista única de plataformas del portal: se lee de la tabla `plataformas` de la base.
// Agregar o renombrar una plataforma = editar esa tabla; las páginas la toman de ahí.
// RESPALDO solo se usa si la consulta falla (sin red, base caída); mantenerlo igual a la tabla.
const RESPALDO = [
  { clave: "normativa", nombre: "Normativa", nombre_largo: "Normativa de Postgrado", panel: "/normativa-postgrados/admin.html", descripcion: "Documentos normativos, clasificación y programas." },
  { clave: "cursos", nombre: "Cursos", nombre_largo: "Cursos de Formación Multidisciplinar", panel: "/cursos-formacion/admin.html", descripcion: "Oferta por semestre, programas y estadísticas." },
  { clave: "asignaturas", nombre: "Asignaturas", nombre_largo: "Programas de asignatura", panel: "/programas-asignatura/index.html", descripcion: "Planes de estudio y programas de cada ramo." },
  { clave: "trayectorias", nombre: "Trayectorias", nombre_largo: "Trayectorias Académicas", panel: "/trayectorias-academicas/index.html", descripcion: "Fichas del cuerpo académico (datos personales)." },
  { clave: "grupos", nombre: "Grupos", nombre_largo: "Grupos y Programas", panel: "/grupos-investigacion/admin.html", descripcion: "Instancias, resoluciones e integrantes." },
  { clave: "comisiones", nombre: "Comisiones", nombre_largo: "Comisiones de Evaluación", panel: "/comisiones-evaluacion/index.html", descripcion: "Composición de comisiones y designaciones." }
];

/** Devuelve [{clave, nombre, nombre_largo, panel, descripcion}] en el orden de la tabla. */
export async function plataformas(sb) {
  try {
    const r = await sb.from("plataformas").select("clave,nombre,nombre_largo,panel,descripcion").order("orden");
    if (!r.error && r.data && r.data.length) return r.data;
    if (r.error) console.warn("plataformas:", r.error.message);
  } catch (e) { console.warn("plataformas:", e); }
  return RESPALDO;
}
