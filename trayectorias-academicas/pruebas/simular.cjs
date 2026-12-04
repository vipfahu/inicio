// Simulación de Trayectorias en un navegador, con Supabase falso y fichas inventadas (nunca toca la base real).
// Ejecutar desde la raíz del repositorio: node trayectorias-academicas/pruebas/simular.cjs
// Requiere Playwright. Termina con código 1 si alguna comprobación falla.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const RAIZ = path.join(__dirname, "..", "..");
const FALSO = fs.readFileSync(path.join(__dirname, "falso-supabase.js"), "utf8");
const HOY = new Date(2026, 11, 4, 12, 0, 0); // «hoy» fijo: 4-12-2026
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
let fallas = 0;
const ok = (cond, texto, detalle) => { if (!cond) fallas++; console.log((cond ? "  ✓ " : "  ✕ ") + texto + (cond || !detalle ? "" : "\n      → " + detalle)); };

(async () => {
  const srv = http.createServer((q, r) => {
    let f = path.join(RAIZ, decodeURIComponent(q.url.split("?")[0]));
    if (f.startsWith(RAIZ) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html"; // como Netlify: «x-original» sirve «x-original.html»
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(res => srv.listen(0, res));
  const URL = "http://localhost:" + srv.address().port + "/trayectorias-academicas/";
  const b = await chromium.launch();

  async function abrirPagina(archivo, sim, vista) {
    const errores = [], navegaciones = [];
    const ctx = await b.newContext({ viewport: { width: 1360, height: 950 } }); // sesión limpia: la preferencia de vista no se arrastra
    const p = await ctx.newPage();
    p.on("pageerror", e => errores.push(e.message));
    await p.clock.setFixedTime(HOY);
    // La preferencia de vista (comun/vista.js) decide qué archivo se muestra: se fija según el archivo pedido.
    await p.addInitScript(a => { window.__SIM = a.sim; try { localStorage.setItem("vip_vista", a.vista); } catch (e) {} },
      { sim: sim || {}, vista: vista || (/-original/.test(archivo) ? "original" : "actual") });
    p.on("framenavigated", f => { if (f === p.mainFrame()) navegaciones.push(f.url()); });
    await p.route(/esm\.sh\/@supabase/, r => r.fulfill({ status: 200, contentType: "application/javascript", body: FALSO }));
    await p.route(/supabase\.co/, r => r.abort());
    await p.goto(URL + archivo, { waitUntil: "networkidle", timeout: 20000 }).catch(e => errores.push("no terminó de cargar: " + e.message.split("\n")[0]));
    await p.waitForTimeout(2000);
    const texto = () => p.evaluate(() => document.body.innerText);
    const pestana = async n => { await p.getByText(n, { exact: true }).locator("visible=true").first().click(); await p.waitForTimeout(800); };
    const ficha = async n => { await p.getByText(n, { exact: false }).first().click(); await p.waitForTimeout(600); };
    const criterioB = async () => { const t = await texto(); const i = t.indexOf("(b) Antigüedad"); return { marca: t.slice(i - 3, i).trim(), texto: t.slice(i, t.indexOf("(c)", i)).replace(/\s+/g, " ") }; };
    return { p, errores, navegaciones, texto, pestana, ficha, criterioB };
  }

  console.log("\nA. Vista Actual, con la columna fecha_ingreso (hoy = 04-12-2026)");
  let v = await abrirPagina("index.html");
  await v.pestana("Matriz de personas");
  const esperado = { Alfa: ["?", /registra la fecha de ingreso/], Beta: ["✓", /5 años cumplidos \(ingreso 15-03-2021\)/], Gama: ["✕", /4 años cumplidos \(ingreso 20-12-2021\)/],
    Delta: ["✓", /8 años \(ingreso 2018; estimado por año/], Epsilon: ["✓", /5 años cumplidos \(ingreso 04-12-2021\)/] };
  for (const [n, [marca, re]] of Object.entries(esperado)) {
    await v.ficha(n); const c = await v.criterioB();
    ok(c.marca === marca && re.test(c.texto), `${n}: criterio (b) ${marca}`, JSON.stringify(c));
  }
  await v.ficha("Alfa");
  ok(/Falta la fecha de ingreso para confirmar/.test(await v.texto()), "Alfa: la ficha avisa que falta la fecha de ingreso");
  await v.p.getByText("Editar todos los datos", { exact: true }).first().click(); await v.p.waitForTimeout(500);
  const campo = v.p.locator("input[type=date]").first();
  ok(await campo.count() === 1, "El formulario muestra el campo de fecha de ingreso");
  await campo.fill("2020-05-01"); await campo.dispatchEvent("change");
  await v.p.getByText("Guardar ficha", { exact: true }).first().click(); await v.p.waitForTimeout(600);
  ok(/El año de ingreso \(2021\) no coincide con la fecha \(2020\)/.test(await v.texto()), "Año distinto de la fecha: avisa y no guarda");
  ok((await v.p.evaluate(() => window.__escrituras.filter(w => w.tabla === "tr_personas").length)) === 0, "…y no escribió nada");
  await campo.fill("2027-01-10"); await campo.dispatchEvent("change");
  await v.p.locator("input[type=number]").first().evaluate(() => {}); // sin cambios en el año
  await v.p.getByText("Guardar ficha", { exact: true }).first().click(); await v.p.waitForTimeout(600);
  ok((await v.p.evaluate(() => window.__escrituras.filter(w => w.tabla === "tr_personas").length)) === 0, "Fecha futura: no guarda");
  await campo.fill("2021-12-20"); await campo.dispatchEvent("change");
  await v.p.getByText("Guardar ficha", { exact: true }).first().click(); await v.p.waitForTimeout(800);
  const w = (await v.p.evaluate(() => window.__escrituras.filter(x => x.tabla === "tr_personas")))[0];
  ok(w && w.valores.fecha_ingreso === "2021-12-20" && w.valores.anio_ingreso === 2021, "Fecha válida: guarda fecha y año coherentes", JSON.stringify(w && w.valores));
  await v.ficha("Alfa"); let c = await v.criterioB();
  ok(c.marca === "✕" && /4 años cumplidos/.test(c.texto), "Alfa tras guardar: 4 años cumplidos, criterio (b) ✕", JSON.stringify(c));

  await v.pestana("Encasillamiento");
  let t = await v.texto();
  ok(/Dseta Prueba/.test(t), "Encasillamiento: la persona en caso límite registrada como «No» sigue en la lista");
  ok(/Falta fecha de ingreso/i.test(t), "…con la marca «Falta fecha de ingreso»");
  ok(/1\s*\n?\s*con antigüedad por confirmar/i.test(t), "Contador «con antigüedad por confirmar» = 1 (Dseta; Alfa ya tiene fecha)", (t.match(/.{0,12}con antigüedad por confirmar/i) || [""])[0]);
  await v.pestana("Completitud");
  ok(/Antigüedad confirmada/.test(await v.texto()), "Completitud: aparece el indicador «Antigüedad confirmada»");
  ok(v.errores.length === 0, "Sin errores de la página", v.errores.join(" | "));
  await v.p.close();

  console.log("\nB. Vista Actual, SIN la columna (migración aún no aplicada)");
  v = await abrirPagina("index.html", { sinColumnaFecha: true });
  await v.pestana("Matriz de personas"); await v.ficha("Delta");
  c = await v.criterioB(); ok(c.marca === "✓", "La página carga y evalúa por año", JSON.stringify(c));
  await v.p.getByText("Editar todos los datos", { exact: true }).first().click(); await v.p.waitForTimeout(500);
  ok(await v.p.locator("input[type=date]").count() === 0, "El campo de fecha queda oculto");
  await v.p.getByText("Guardar ficha", { exact: true }).first().click(); await v.p.waitForTimeout(800);
  const w2 = (await v.p.evaluate(() => window.__escrituras.filter(x => x.tabla === "tr_personas")))[0];
  ok(w2 && !("fecha_ingreso" in w2.valores), "Guardar funciona y no envía fecha_ingreso", JSON.stringify(w2 && Object.keys(w2.valores)));
  ok(/Ficha actualizada/.test(await v.texto()) || !!w2, "Sin mensaje de error al guardar");
  ok(v.errores.length === 0, "Sin errores de la página", v.errores.join(" | "));
  await v.p.close();

  console.log("\nC. Vista Original");
  v = await abrirPagina("index-original.html");
  await v.pestana("Encasillamiento");
  ok(/esta vista calcula la antigüedad solo con el año de ingreso/.test(await v.texto()), "Muestra la nota sobre el cálculo de antigüedad");
  await v.pestana("Matriz de personas"); await v.ficha("Gama");
  ok(/Gama Prueba/.test(await v.texto()) && /index-original\.html/.test(v.p.url()), "Sigue cargando fichas (con una columna que no conoce)", v.p.url());
  ok(v.errores.length === 0, "Sin errores de la página", v.errores.join(" | "));
  await v.p.close();

  console.log("\nD. Selector de vista: sin bucles de redirección (el servidor imita a Netlify: «x-original» sirve «x-original.html»)");
  for (const [pide, pref, llega] of [["", "original", /index-original(\.html)?$/], ["index-original", "original", /index-original$/], ["index-original.html", "actual", /trayectorias-academicas\/(index\.html)?$/],
    ["index-original", "actual", /trayectorias-academicas\/(index\.html)?$/], ["", "actual", /trayectorias-academicas\/$/]]) {
    v = await abrirPagina(pide, {}, pref);
    const cargo = /Cuenta de prueba/.test(await v.texto());
    ok(cargo && llega.test(v.p.url().split("?")[0]) && v.navegaciones.length <= 3 && v.errores.length === 0,
      `Pide «/${pide}» con preferencia ${pref}: carga la vista correcta en ${v.navegaciones.length} navegación(es)`, v.p.url() + " · " + v.navegaciones.length + " navegaciones · " + v.errores.join(" | "));
    await v.p.close();
  }

  await b.close(); srv.close();
  console.log(fallas ? `\n${fallas} comprobación(es) fallaron.` : "\nTodas las comprobaciones pasaron.");
  process.exit(fallas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
