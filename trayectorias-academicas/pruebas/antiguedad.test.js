// Pruebas de la antigüedad y del criterio (b) de encasillamiento. Leen las funciones directamente de index.html,
// así que fallan si alguien cambia la regla sin actualizar las pruebas. Solo datos inventados.
// Ejecutar: node --test trayectorias-academicas/pruebas/*.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
function metodo(nombre) {
  const ini = html.indexOf("\n  " + nombre + "(");
  assert.ok(ini > 0, "No se encontró el método " + nombre + " en index.html");
  const fin = html.indexOf("\n  }\n", ini);
  const unaLinea = html.indexOf("\n", ini + 1);
  const cuerpo = html.slice(ini + 1, unaLinea);
  // Métodos de una sola línea terminan en «}» en esa misma línea.
  return /\}\s*$/.test(cuerpo) && cuerpo.split("{").length === cuerpo.split("}").length ? cuerpo.trim() : html.slice(ini + 1, fin + 4).trim();
}
const T = new Function("return ({" + ["antigDe", "porConfirmar", "fechaCorta", "criterios"].map(metodo).join(",\n") + "})")();

const dia = (a, m, d) => new Date(a, m - 1, d, 12, 0, 0);
const base = { contratado: true, estado_jer: "Realizada", jer_actual: "Profesor Asistente", sancion_5a: false };

test("con fecha: años cumplidos, exactos en el aniversario", () => {
  const p = { anio_ingreso: 2021, fecha_ingreso: "2021-12-04" };
  assert.strictEqual(T.antigDe(p, dia(2026, 12, 3)), 4, "víspera del aniversario");
  assert.strictEqual(T.antigDe(p, dia(2026, 12, 4)), 5, "día del aniversario");
  assert.strictEqual(T.antigDe(p, dia(2026, 12, 5)), 5, "día siguiente");
  assert.strictEqual(T.antigDe(p, dia(2026, 1, 1)), 4, "inicio del año: aún 4");
});

test("con fecha: ingreso un 29 de febrero", () => {
  const p = { anio_ingreso: 2020, fecha_ingreso: "2020-02-29" };
  assert.strictEqual(T.antigDe(p, dia(2025, 2, 28)), 4, "28 de febrero de un año no bisiesto: aún no");
  assert.strictEqual(T.antigDe(p, dia(2025, 3, 1)), 5, "1 de marzo: cumplidos");
});

test("con fecha: nunca negativa y acepta fecha con hora", () => {
  assert.strictEqual(T.antigDe({ anio_ingreso: 2026, fecha_ingreso: "2026-12-31" }, dia(2026, 12, 4)), 0);
  assert.strictEqual(T.antigDe({ anio_ingreso: 2021, fecha_ingreso: "2021-03-15T00:00:00" }, dia(2026, 12, 4)), 5);
});

test("solo año: diferencia de años; sin año: sin dato", () => {
  assert.strictEqual(T.antigDe({ anio_ingreso: 2018 }, dia(2026, 12, 4)), 8);
  assert.strictEqual(T.antigDe({ anio_ingreso: null }, dia(2026, 12, 4)), null);
});

test("caso límite: solo año y exactamente 5", () => {
  const real = Date; // porConfirmar usa la fecha de hoy: se fija para la prueba
  global.Date = class extends real { constructor(...a) { if (a.length) super(...a); else super(2026, 11, 4, 12); } };
  try {
    assert.strictEqual(T.porConfirmar({ anio_ingreso: 2021 }), true);
    assert.strictEqual(T.porConfirmar({ anio_ingreso: 2020 }), false, "6 años: no es límite");
    assert.strictEqual(T.porConfirmar({ anio_ingreso: 2022 }), false, "4 años: no es límite");
    assert.strictEqual(T.porConfirmar({ anio_ingreso: 2021, fecha_ingreso: "2021-06-01" }), false, "con fecha nunca es límite");
    assert.strictEqual(T.porConfirmar({ anio_ingreso: null }), false);

    const crit = p => { const c = T.criterios({ ...base, ...p }, 2026); return { b: c.lista.find(x => x.k === "b").ok, estim: c.estim }; };
    assert.deepStrictEqual(crit({ anio_ingreso: 2021 }), { b: null, estim: "Sin determinar" }, "solo año 2021");
    assert.deepStrictEqual(crit({ anio_ingreso: 2021, fecha_ingreso: "2021-03-15" }), { b: true, estim: "Sí" }, "5 cumplidos");
    assert.deepStrictEqual(crit({ anio_ingreso: 2021, fecha_ingreso: "2021-12-20" }), { b: false, estim: "No" }, "4 cumplidos");
    assert.deepStrictEqual(crit({ anio_ingreso: 2018 }), { b: true, estim: "Sí" }, "8 por año");
    assert.deepStrictEqual(crit({ anio_ingreso: null }), { b: null, estim: "Sin determinar" }, "sin año");
  } finally { global.Date = real; }
});

test("fecha corta en formato día-mes-año", () => {
  assert.strictEqual(T.fechaCorta("2021-03-15"), "15-03-2021");
  assert.strictEqual(T.fechaCorta(null), "");
});
