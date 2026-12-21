// Programas de asignatura · portal Gestión de Información VIP (FAHU USACH).
// Código común a las dos vistas: index.html (actual) e index-original.html. La actual (<body data-plan="matriz">) dibuja cada
// programa como una matriz de semestres; la original, como lista por semestre. Toda corrección funcional se hace aquí una vez.
// Datos: proyecto Supabase compartido del portal. Tablas pa_*, bucket «asignaturas», plataforma «asignaturas» en la matriz de
// accesos. La sesión es la misma del resto del portal (mismo sitio): quien ya ingresó a un panel no necesita volver a hacerlo.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../normativa-postgrados/data/supabase/config.js";
import { conReintento } from "../comun/vip.js?v=20261120";

const PLATAFORMA = "asignaturas";
const BUCKET = "asignaturas";
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });

const S = { programas:[], asig:[], docs:[], revs:[], autores:new Map(), user:null, editor:false, admin:false, progs:new Set(), year:null, filter:"all", route:null, open:null, orden:"nombre", abierta:false, nombre:"" };
const ESTADOS = {
  vigente:{ cls:"ok", label:"Vigente", long:"Programa vigente" },
  por_confirmar:{ cls:"wait", label:"Por confirmar", long:"Confirmar vigencia" },
  falta:{ cls:"miss", label:"Falta", long:"Falta programa" }
};
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim().toLowerCase();
const thisYear = new Date().getFullYear();
const MATRIZ = document.body.dataset.plan === "matriz";
const icDoc = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>`;
const icNo = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 2.5"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/></svg>`;
const icX = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const icUp = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>`;

function toast(msg, bad=false){
  const t = $("#toast"); t.textContent = msg; t.classList.toggle("bad", bad); t.classList.add("on");
  clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove("on"), 3600);
}
function fmtSize(n){ if(!n) return ""; return n > 1048576 ? (n/1048576).toFixed(1)+" MB" : Math.max(1,Math.round(n/1024))+" KB"; }
function fmtDate(d){ return new Date(d).toLocaleDateString("es-CL",{day:"numeric",month:"short",year:"numeric"}); }
function ext(name){ const m = /\.([a-z0-9]+)$/i.exec(name||""); return m ? m[1].toUpperCase() : "DOC"; }
function publicUrl(path){ return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl; }
function slug(s){ return norm(s).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60) || "archivo"; }

/* ——— Datos ——— */
async function load(){
  const [p,a,d,r] = await conReintento(() => Promise.all([
    sb.from("cf_programas").select("id,nombre,unidad,activo").eq("activo",true).order("nombre"),
    sb.from("pa_asignaturas").select("id,programa,semestre,orden,nombre,codigo,caracter").order("orden").order("id"),
    sb.from("pa_documentos").select("id,asignatura,version_anio,ruta,archivo,tamano,actual,nota,subido_en,oferta").order("subido_en",{ascending:false}),
    sb.from("pa_revisiones").select("asignatura,anio,estado,nota")
  ]));
  const e = p.error||a.error||d.error||r.error; if(e) throw e;
  S.programas = p.data; S.asig = a.data; S.docs = d.data; S.revs = r.data;
  await loadAutores();
}
// Los correos no son legibles en las tablas: solo quien edita los obtiene, por función.
async function loadAutores(){
  S.autores = new Map();
  if(!S.editor) return;
  const { data, error } = await sb.rpc("pa_autores");
  if(error){ console.error(error); return; }
  S.autores = new Map(data.map(x => [x.documento, x.correo]));
}
// Edición por programa: la plataforma «asignaturas» habilita, pero cada cuenta edita solo los programas que se le asignan
// (tabla pa_editores). La administración general edita todos. La base lo hace cumplir; esto solo ajusta lo que se muestra.
const puedeBorrar = pid => S.editor && (S.admin || S.progs.has(pid));
// Edición abierta TEMPORAL (21-12-2026): hasta el 23-12-2026 cualquiera agrega y edita sin sesión; eliminar sigue exigiendo
// permiso. La base decide con pa_edicion_abierta() y se cierra sola; aquí solo se muestra. Ver supabase/migraciones/2026-12-21-*.
const ABIERTA_HASTA = "23 de diciembre de 2026";
const puedeEn = pid => S.abierta || puedeBorrar(pid);
try{ S.nombre = localStorage.getItem("pa_nombre") || ""; }catch(e){}
// Sin sesión, cada cambio guarda el nombre declarado (el servidor le agrega «(sin sesión)»). Con sesión, la cuenta.
const firma = campo => S.user ? {} : { [campo]: S.nombre };
function pedirNombre(){
  return new Promise(res => {
    dlg(`<h3>¿Quién edita?</h3>
      <p class="s">La edición está abierta sin iniciar sesión hasta el ${ABIERTA_HASTA}. Indica tu nombre: se guarda con cada documento y estado que cambies, para saber quién hizo cada cambio. Solo lo ven quienes administran la plataforma.</p>
      <form class="form" id="nForm">
        <label class="f">Nombre y apellido<input class="in" name="nombre" required maxlength="80" autocomplete="name" value="${esc(S.nombre)}"></label>
        <div class="foot"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn dark">Guardar</button></div>
      </form>`);
    const d = $("#dlg"); let ok = false;
    $("#nForm").onsubmit = e => {
      e.preventDefault();
      const v = e.target.nombre.value.replace(/\s+/g," ").trim(); if(!v) return;
      S.nombre = v; try{ localStorage.setItem("pa_nombre", v); }catch(err){}
      ok = true; d.close(); res(true); render();
    };
    d.addEventListener("close", () => { if(!ok) res(false); }, { once:true });
  });
}
// Guarda un estado (asignatura+año): inserta y, si ya existe, actualiza. No usa upsert porque, con RLS, el upsert exige
// leer la columna de autoría, que está oculta a visitantes; insertar y actualizar por separado no lo exige.
async function guardarRev(row){
  const ins = await sb.from("pa_revisiones").insert(row);
  if(!ins.error || ins.error.code !== "23505") return ins;
  const { asignatura, anio, ...resto } = row;
  return await sb.from("pa_revisiones").update(resto).eq("asignatura", asignatura).eq("anio", anio);
}
const asegurarNombre = async () => S.user || S.nombre ? true : await pedirNombre();
function avisoAbierta(){
  if(!S.abierta || S.user) return "";
  return `<div class="abierta" role="status"><b>Edición abierta sin iniciar sesión hasta el ${ABIERTA_HASTA}.</b>
    Puedes agregar y editar asignaturas, programas y estados; eliminar requiere ingresar.
    ${S.nombre ? `Editas como <b>${esc(S.nombre)}</b>. <button class="lnk" id="nomBtn">Cambiar nombre</button>` : `<button class="lnk" id="nomBtn">Indica tu nombre</button>`}</div>`;
}
const asigDe = pid => S.asig.filter(x => x.programa === pid);
// Ofertas (21-12-2026): un ramo puede tener varios programas en paralelo (seminarios, electivos). Cada documento lleva el
// nombre de su oferta y hay un «actual» por oferta (oferta vacía = programa único del ramo). docActual da el más reciente,
// que decide si el ramo tiene programa y su estado estimado; actualesDe da todos los vigentes del ramo.
const porOferta = (a, b) => (a.oferta||"").localeCompare(b.oferta||"", "es", { sensitivity:"base" });
const actualesDe = aid => S.docs.filter(x => x.asignatura === aid && x.actual).sort(porOferta);
const docActual = aid => actualesDe(aid).sort((a,b) => b.version_anio - a.version_anio)[0];
const ofertasDe = aid => [...new Set(S.docs.filter(x => x.asignatura === aid && x.oferta).map(x => x.oferta))].sort((a,b) => a.localeCompare(b, "es"));
const etiquetaDoc = (n, d) => n > 1 ? `${n} programas` : `Programa ${d.version_anio}`;
const docsDe = aid => S.docs.filter(x => x.asignatura === aid);
const revDe = (aid, y) => S.revs.find(x => x.asignatura === aid && x.anio === y);
function estado(aid, y){
  const r = revDe(aid, y); if(r) return r.estado;
  const d = docActual(aid);
  if(!d) return "falta";
  return d.version_anio >= y ? "vigente" : "por_confirmar";
}
function years(){
  const set = new Set([thisYear, ...S.revs.map(r=>r.anio)]);
  if(S.extraYear) set.add(S.extraYear);
  return [...set].sort((a,b)=>a-b);
}
function stats(pid, y){
  const list = asigDe(pid);
  const s = { n:list.length, doc:0, vigente:0, por_confirmar:0, falta:0 };
  list.forEach(a => { if(docActual(a.id)) s.doc++; s[estado(a.id,y)]++; });
  return s;
}
function tipo(nombre){ return /^doctorado/i.test(nombre) ? "Doctorados" : "Magíster"; }
function prettyTitle(nombre){
  // "Doctorado en Historia" -> "Doctorado en <em>Historia</em>"
  const m = /^(Doctorado|Magíster)\s+(en\s+)(.*)$/i.exec(nombre);
  return m ? `${esc(m[1])} ${esc(m[2])}<em>${esc(m[3])}</em>` : esc(nombre);
}
function lines(html){ return html; }

/* ——— Orden de los programas ———
   Se aplica dentro de cada grupo (Doctorados / Magíster), nunca mezclándolos, en la lista lateral y en la vista general.
   Los programas sin plan cargado van al final de los criterios que dependen del plan. La elección se recuerda en el navegador. */
const ORDENES = [
  ["nombre","Alfabético (A–Z)"],
  ["nombre-desc","Alfabético (Z–A)"],
  ["comp-desc","Más completos primero"],
  ["comp-asc","Menos completos primero"],
  ["sindoc","Más ramos sin documento"],
  ["pend","Más pendientes del año"],
  ["asig","Más asignaturas"]
];
function ordenGuardado(){ try{ const v = localStorage.getItem("pa_orden"); return ORDENES.some(o => o[0]===v) ? v : "nombre"; }catch{ return "nombre"; } }
S.orden = ordenGuardado();
function gruposOrdenados(){
  const y = S.year, st = new Map(S.programas.map(p => [p.id, stats(p.id, y)]));
  const nom = p => p.nombre.replace(/^(Doctorado|Magíster)\s+(en\s+)?/i, "");
  const az = (a,b) => nom(a).localeCompare(nom(b), "es", { sensitivity:"base" });
  const comp = p => { const s = st.get(p.id); return s.n ? s.doc/s.n : null; };
  const o = S.orden;
  const cmp = (a,b) => {
    const sa = st.get(a.id), sb = st.get(b.id); let r = 0;
    if(o==="nombre-desc") r = -az(a,b);
    else if(o==="comp-desc" || o==="comp-asc"){
      const ca = comp(a), cb = comp(b);
      if(ca===null || cb===null) return ca===cb ? az(a,b) : ca===null ? 1 : -1;
      r = o==="comp-desc" ? cb-ca : ca-cb;
    }
    else if(o==="sindoc") r = (sb.n-sb.doc) - (sa.n-sa.doc);
    else if(o==="pend") r = (sb.falta+sb.por_confirmar) - (sa.falta+sa.por_confirmar);
    else if(o==="asig") r = sb.n - sa.n;
    return r || az(a,b);
  };
  const g = { "Doctorados":[], "Magíster":[] };
  S.programas.forEach(p => g[tipo(p.nombre)].push(p));
  return Object.entries(g).map(([k,l]) => [k, l.sort(cmp), st]);
}
function ordenSel(){
  return `<label class="ordbar"><span>Ordenar programas</span><select id="ordSel" class="ordsel">${ORDENES.map(([k,t]) => `<option value="${k}" ${S.orden===k?"selected":""}>${t}</option>`).join("")}</select></label>`;
}
function bindOrden(){
  $("#ordSel")?.addEventListener("change", e => {
    S.orden = e.target.value; try{ localStorage.setItem("pa_orden", S.orden); }catch{}
    render(); $("#ordSel")?.focus();
  });
}

/* ——— Rail ——— */
function renderRail(){
  const y = S.year;
  const grupos = gruposOrdenados();
  let h = `<button class="prog home" data-go="" ${!S.route?'aria-current="page"':''}><span class="n">Vista general</span><span class="pc">${S.programas.length}</span></button>`;
  for(const [g, list] of grupos){
    if(!list.length) continue;
    h += `<h2>${g}</h2>`;
    list.forEach(p => {
      const s = stats(p.id, y);
      const pc = s.n ? Math.round(100*s.doc/s.n) : null;
      h += `<button class="prog" data-go="${p.id}" ${S.route===p.id?'aria-current="page"':''} title="${esc(p.nombre)}">
        <span class="n">${esc(p.nombre.replace(/^(Doctorado|Magíster) en /,""))}</span>
        <span class="pc">${pc===null?"—":pc+"%"}</span>
        <span class="bar"><i style="--p:${(pc??0)/100}"></i></span></button>`;
    });
  }
  $("#rail").innerHTML = h;
  $("#mpick").innerHTML = `<option value="">Vista general</option>` + grupos.filter(([,l]) => l.length).map(([g,l]) => `<optgroup label="${g}">${l.map(p=>`<option value="${p.id}" ${S.route===p.id?"selected":""}>${esc(p.nombre)}</option>`).join("")}</optgroup>`).join("");
}
$("#rail").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if(b) go(b.dataset.go); });
$("#mpick").addEventListener("change", e => go(e.target.value));
function go(id){ location.hash = id ? "p/"+id : ""; }

/* ——— Vista general ——— */
function renderOverview(){
  const y = S.year;
  const grupos = gruposOrdenados();
  const all = S.programas.map(p => ({ p, s:stats(p.id, y) }));
  const tot = all.reduce((t,{s}) => (t.n+=s.n, t.doc+=s.doc, t.vigente+=s.vigente, t.falta+=s.falta, t.por_confirmar+=s.por_confirmar, t), {n:0,doc:0,vigente:0,falta:0,por_confirmar:0});
  const withData = all.filter(x=>x.s.n).length;
  $("#main").innerHTML = `
    <div class="kicker rv"><span class="dot"></span>Facultad de Humanidades · ${S.programas.length} programas de postgrado</div>
    <h1 class="ov-title"><span class="ln"><span style="--i:0">Los planes,</span></span><span class="ln"><span style="--i:1"><em>ramo por ramo.</em></span></span></h1>
    <p class="lede rv" style="--i:4">Cada programa de postgrado muestra su plan de estudios y el programa de asignatura asociado a cada ramo: cuáles están vigentes, cuáles hay que confirmar y cuáles faltan.</p>
    <div class="toolbar rv" style="--i:5">${yearSeg()}<span class="note">Estado de revisión para el año seleccionado</span><span style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap">${misProgramas().length?`<button class="btn small ghost" id="dlAllBtn" title="ZIP con una carpeta por programa y por semestre">Descargar ${misProgramas().length>1?"todos mis programas":"mi programa"}</button>`:""}${S.admin?`<button class="btn small ghost" id="edsBtn">Editores por programa</button>`:""}</span></div>
    <div class="kpis rv" style="--i:6">
      <div class="kpi"><div class="v">${tot.n}</div><div class="l">asignaturas registradas en ${withData} de ${S.programas.length} programas</div></div>
      <div class="kpi"><div class="v">${tot.doc}</div><div class="l">con programa de asignatura asociado</div></div>
      <div class="kpi"><div class="v">${tot.vigente}</div><div class="l">vigentes para ${y}</div></div>
      <div class="kpi"><div class="v">${tot.falta + tot.por_confirmar}</div><div class="l">pendientes en ${y} (${tot.por_confirmar} por confirmar, ${tot.falta} faltan)</div></div>
    </div>
    ${ordenSel()}
    <div class="ovlist">${(() => { let n = 0; return grupos.filter(([,l]) => l.length).map(([g,l]) => `<h2 class="ovgrp rv" style="--i:${7+n*.5}">${g} <small>${l.length}</small></h2>` + l.map(p => { const s = grupos[0][2].get(p.id); return `
      <a class="ovrow rv ${s.n?"":"nodata"}" style="--i:${7+(++n)*.5}" href="#p/${p.id}">
        <div><div class="t">${esc(p.nombre)}</div><div class="u">${esc(p.unidad||"")}</div></div>
        <div class="stack" title="${s.vigente} vigentes · ${s.por_confirmar} por confirmar · ${s.falta} faltan">${s.n?`<i class="ok" style="width:${100*s.vigente/s.n}%"></i><i class="wait" style="width:${100*s.por_confirmar/s.n}%"></i><i class="miss" style="width:${100*s.falta/s.n}%"></i>`:""}</div>
        <div class="r">${s.n?`${s.doc}/${s.n}`:"—"}<small>${s.n?"con documento":"sin plan cargado"}</small></div>
      </a>`; }).join("")).join(""); })()}
    </div>`;
  bindYear(); bindOrden();
  $("#edsBtn")?.addEventListener("click", editoresDlg);
  $("#dlAllBtn")?.addEventListener("click", e => descargar(misProgramas(), e.currentTarget));
}
function yearSeg(){
  return `<div class="seg" role="group" aria-label="Año">${years().map(y=>`<button data-y="${y}" aria-pressed="${y===S.year}">${y}</button>`).join("")}${S.editor||S.abierta?`<button data-y="add" title="Agregar año" aria-label="Agregar año">+</button>`:""}</div>`;
}
function bindYear(){
  $("#main").querySelectorAll("[data-y]").forEach(b => b.onclick = () => {
    if(b.dataset.y === "add"){ S.extraYear = Math.max(...years())+1; S.year = S.extraYear; }
    else S.year = +b.dataset.y;
    render();
  });
}

// Botón «Importar matriz» con las instrucciones de la planilla al pasar el cursor (o enfocarlo con el teclado).
const IMP_AYUDA = `<b>Cómo ordenar la planilla</b>
  <ul>
    <li>Una hoja, con los encabezados en la primera fila y <b>una fila por asignatura</b>.</li>
    <li>Columnas: <b>Semestre</b> (1, 2, 3…), <b>Asignatura</b> y una columna por año con el año como encabezado (<b>2025</b>, <b>2026</b>…).</li>
    <li>Escribe cada asignatura <b>igual que en el plan</b>: si el nombre difiere, se crea un ramo duplicado (tildes y mayúsculas no importan).</li>
    <li>Estado de cada año: <b>Ok</b> = vigente · <b>Confirmar…</b> = por confirmar · <b>Enviar…</b> o <b>Falta</b> = falta. Celda vacía: no cambia nada. Otro texto: por confirmar, y queda como nota.</li>
    <li>No uses números (por ejemplo, conteos de programas): se leerían como «por confirmar».</li>
    <li>El orden de las filas es el orden del plan. Al importar de nuevo se actualizan semestre, orden y estados de los años incluidos; no se borran ramos ni documentos.</li>
  </ul>`;
function impBtn(cls){
  return `<span class="tipwrap"><button class="${cls}" id="impBtn" aria-describedby="impTip">Importar matriz</button><span class="tip" id="impTip" role="tooltip"><span class="tip-in">${IMP_AYUDA}</span></span></span>`;
}

/* ——— Vista de programa ——— */
function renderProgram(pid){
  const p = S.programas.find(x=>x.id===pid);
  if(!p){ go(""); return; }
  const y = S.year, s = stats(pid, y), list = asigDe(pid);
  const filt = S.filter;
  const groups = [];
  list.forEach(a => { const k = (a.semestre||"").trim() || "—"; let g = groups.find(x=>x.k===k); if(!g) groups.push(g={k,items:[]}); g.items.push(a); });
  const visible = a => {
    const e = estado(a.id,y), d = !!docActual(a.id);
    return filt==="all" || (filt==="doc"&&d) || (filt==="nodoc"&&!d) || filt===e;
  };
  const chip = (k, label, n, sw) => `<button class="chip" data-f="${k}" aria-pressed="${filt===k}"><span class="sw ${sw}"></span>${label} <b>${n}</b></button>`;
  $("#main").innerHTML = `
    <section class="hero">
      <div>
        <div class="kicker rv"><span class="dot"></span>${esc(p.unidad||"Facultad de Humanidades")}</div>
        <h1 class="ptitle"><span class="ln"><span style="--i:0">${prettyTitle(p.nombre)}</span></span></h1>
      </div>
      ${s.n?`<div class="big rv" style="--i:3"><div class="num">${s.doc}<small>/${s.n}</small></div><div class="lbl">asignaturas con programa asociado</div></div>`:""}
    </section>
    ${S.editor && !puedeEn(pid) ? `<p class="note rv" style="--i:3;margin:0 0 4px">Tu cuenta no tiene permiso de edición en este programa.</p>` : ""}
    ${s.n ? `
    <div class="toolbar rv" style="--i:4">
      <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${yearSeg()}
        <div class="legend" role="group" aria-label="Filtrar asignaturas">
          ${chip("all","Todas",s.n,"")}
          ${chip("vigente","Vigentes",s.vigente,"ok")}
          ${chip("por_confirmar","Por confirmar",s.por_confirmar,"wait")}
          ${chip("falta","Faltan",s.falta,"miss")}
          ${chip("doc","Con documento",s.doc,"doc")}
          ${chip("nodoc","Sin documento",s.n-s.doc,"nodoc")}
        </div>
      </div>
      ${puedeEn(pid)?`<div class="actions">${s.doc?`<button class="btn small ghost" id="dlBtn" title="ZIP con una carpeta por semestre">Descargar programas</button>`:""}${misProgramas().length>1?`<button class="btn small ghost" id="dlAllBtn" title="ZIP con una carpeta por programa y por semestre">Descargar todos mis programas</button>`:""}${impBtn("btn small ghost")}<button class="btn small dark" id="addBtn">Agregar asignatura</button></div>`:""}
    </div>
    ${MATRIZ ? matriz(groups, y, visible) : `
    <div class="plan">${groups.map((g,gi) => {
      const items = g.items.filter(visible);
      return `<div class="sem ${items.length?"":"empty"} rv" style="--i:${5+gi*.6}">
        <div class="sem-h"><div class="t">Semestre</div><div class="s${g.k.length>2?" long":""}">${esc(g.k)}</div></div>
        <div class="cards">${items.map(a => card(a,y)).join("")}</div></div>`;
    }).join("")}</div>
    ${groups.every(g=>!g.items.some(visible))?`<p class="note" style="padding:24px 0">Ninguna asignatura coincide con este filtro.</p>`:""}`}
    ` : `
    <div class="empty-state rv" style="--i:3">
      <h3>Este plan aún no está cargado</h3>
      <p>${puedeEn(pid)?"Agrega las asignaturas una a una o importa la matriz del programa (Excel con columnas Semestre, Asignatura y un año por columna).":"Cuando la coordinación del programa cargue su plan de estudios, sus asignaturas aparecerán aquí."}</p>
      ${puedeEn(pid)?`<div class="actions" style="justify-content:center">${impBtn("btn")}<button class="btn dark" id="addBtn">Agregar asignatura</button></div>`:""}
    </div>`}`;
  bindYear();
  $("#main").querySelectorAll("[data-f]").forEach(b => b.onclick = () => { S.filter = b.dataset.f; renderProgram(pid); });
  $("#main").querySelectorAll("[data-a]").forEach(b => b.onclick = () => openDrawer(+b.dataset.a));
  $("#addBtn")?.addEventListener("click", () => editAsig(null, pid));
  $("#impBtn")?.addEventListener("click", () => importDlg(pid));
  $("#dlBtn")?.addEventListener("click", e => descargar([pid], e.currentTarget));
  $("#dlAllBtn")?.addEventListener("click", e => descargar(misProgramas(), e.currentTarget));
}
function card(a, y){
  const d = docActual(a.id), n = actualesDe(a.id).length, e = ESTADOS[estado(a.id,y)];
  return `<button class="card ${d?"":"nodoc"}" data-a="${a.id}" style="--st:var(--${e.cls})">
    <span class="nm">${esc(a.nombre)}</span>
    <span class="meta">
      ${d?`<span class="doc">${icDoc}${n>1?`${n} programas`:`Programa ${d.version_anio} · ${ext(d.archivo)}`}</span>`:`<span class="doc none">${icNo}Sin documento</span>`}
      <span class="pill ${e.cls}">${e.label} ${y}</span>
    </span></button>`;
}

/* ——— Matriz del plan (vista actual): una columna por semestre, una celda por ramo ———
   Lo que más se distingue es si el ramo tiene programa cargado (celda llena) o no (celda rayada, borde punteado).
   El color marca la vigencia del año elegido. Los filtros atenúan las celdas que no coinciden: la forma del plan se conserva. */
function matriz(groups, y, visible){
  const cols = groups.map(g => ({ g, n:g.items.length, c:g.items.filter(a => docActual(a.id)).length }));
  return `
    <div class="mx-leg rv" style="--i:5" aria-label="Cómo leer la matriz">
      <span class="k"><span class="smp has"></span>Con programa cargado</span>
      <span class="k"><span class="smp no"></span>Sin programa</span>
      <span class="sep"></span>
      <span class="k"><span class="sw ok"></span>Vigente</span>
      <span class="k"><span class="sw wait"></span>Por confirmar</span>
      <span class="k"><span class="sw miss"></span>Falta</span>
      <span class="yr">vigencia ${y}</span>
    </div>
    <div class="mx-wrap rv" style="--i:6">
      <div class="mx${cols.length>5?" many":""}" style="--cols:${cols.length}">${cols.map(({g,n,c}) => `
        <section class="mx-col" aria-label="Semestre ${esc(g.k)}: ${c} de ${n} con programa">
          <header class="mx-h">
            <span class="t">Semestre</span><span class="s${g.k.length>2?" long":""}">${esc(g.k)}</span>
            <span class="c"><b>${c}</b> de ${n} con programa</span>
            <span class="mx-bar"><i style="--p:${n?c/n:0}"></i></span>
          </header>
          <div class="mx-cells">${g.items.map(a => celda(a, y, visible(a))).join("")}</div>
        </section>`).join("")}
      </div>
    </div>`;
}
function celda(a, y, on){
  const d = docActual(a.id), n = actualesDe(a.id).length, e = ESTADOS[estado(a.id,y)];
  const lbl = `${a.nombre}. ${d?(n>1?`Con ${n} programas en paralelo`:`Con programa ${d.version_anio}`):"Sin programa"}. ${e.label} en ${y}.`;
  return `<button class="mx-c ${d?"has":"no"}${on?"":" dim"}" data-a="${a.id}" style="--st:var(--${e.cls})" aria-label="${esc(lbl)}" title="${esc(lbl)}">
    <span class="nm">${esc(a.nombre)}</span>
    <span class="ft">
      ${d?`<span class="dc">${icDoc}${etiquetaDoc(n, d)}</span>`:`<span class="dc">${icNo}Sin programa</span>`}
      <span class="st"><i></i>${e.label}</span>
    </span></button>`;
}

/* ——— Panel de asignatura ——— */
function openDrawer(aid){
  S.open = aid; renderDrawer();
  document.body.classList.add("open"); $("#drawerWrap").classList.add("open");
  setTimeout(()=>$("#drawer .x")?.focus(), 50);
}
function closeDrawer(){
  S.open = null; document.body.classList.remove("open"); $("#drawerWrap").classList.remove("open");
  const b = document.querySelector(`[data-a]:focus`) ; b?.blur();
}
$("#scrim").onclick = closeDrawer;
document.addEventListener("keydown", e => { if(e.key==="Escape" && S.open && !$("#dlg").open) closeDrawer(); });

function renderDrawer(){
  const a = S.asig.find(x=>x.id===S.open); if(!a){ closeDrawer(); return; }
  const p = S.programas.find(x=>x.id===a.programa);
  const ed = puedeEn(a.programa);
  const d = docActual(a.id), all = docsDe(a.id), act = actualesDe(a.id);
  const conOfertas = act.length > 1 || all.some(x => x.oferta);
  const ys = years();
  const actualHTML = x => `<div class="current">
            <div class="ic">${ext(x.archivo)}</div>
            <div style="min-width:0">${conOfertas?`<div class="of">${esc(x.oferta||"Sin oferta indicada")}</div>`:""}<div class="fn">${esc(x.archivo)}</div><div class="fm">Versión ${x.version_anio} · ${fmtSize(x.tamano)} · cargado el ${fmtDate(x.subido_en)}</div></div>
            <div class="go"><a class="btn small" href="${esc(publicUrl(x.ruta))}" target="_blank" rel="noopener">Ver</a></div>
          </div>
          ${x.nota?`<p class="note" style="margin:6px 0 0">${esc(x.nota)}</p>`:""}`;
  // Historial agrupado por oferta cuando el ramo las tiene.
  const grupos = conOfertas ? [...new Set(all.map(x => x.oferta||""))].sort((p,q) => !p ? 1 : !q ? -1 : p.localeCompare(q, "es")).map(o => [o, all.filter(x => (x.oferta||"") === o)]) : [["", all]];
  $("#drawer").innerHTML = `
    <div class="dh">
      <div>
        <div class="kicker">${esc(p?.nombre||"")} · Semestre ${esc(a.semestre||"—")}</div>
        <h3 id="dTitle">${esc(a.nombre)}</h3>
        ${a.codigo?`<div class="note" style="margin-top:6px">Código ${esc(a.codigo)}</div>`:""}
      </div>
      <button class="x" aria-label="Cerrar">${icX}</button>
    </div>
    <div class="db">
      <section class="sec">
        <h4>${act.length>1?`Programas de asignatura · ${act.length} en paralelo`:"Programa de asignatura"}</h4>
        ${act.length ? `<div class="currents">${act.map(actualHTML).join("")}</div>`
        : `<div class="nodoc-box">Esta asignatura aún no tiene un programa de asignatura asociado.</div>`}
      </section>
      ${ed?uploadForm(!!d, a.id):""}
      <section class="sec">
        <h4>Vigencia por año</h4>
        <div class="years">${ys.map(y => {
          const e = estado(a.id,y), r = revDe(a.id,y);
          return `<div class="yr"><div class="y">${y}</div><div>
            ${ed ? `<div class="opts">${Object.entries(ESTADOS).map(([k,v])=>`<button class="opt ${v.cls}" data-st="${k}" data-yr="${y}" aria-pressed="${e===k}">${v.label}</button>`).join("")}</div>`
                       : `<span class="pill ${ESTADOS[e].cls}">${ESTADOS[e].long}</span>`}
            ${r?.nota?`<div class="n">${esc(r.nota)}</div>`:(!r?`<div class="n">Sin revisión registrada; estado estimado según el documento.</div>`:"")}
          </div></div>`;}).join("")}
        </div>
      </section>
      ${all.length ? `<section class="sec"><h4>Historial de versiones</h4>${grupos.map(([o, lista]) => `${conOfertas?`<div class="hist-g">${esc(o||"Sin oferta indicada")}</div>`:""}<ul class="hist">${lista.map(x=>`
        <li><span class="v">${x.version_anio}</span>
          <span class="f"><a href="${esc(publicUrl(x.ruta))}" target="_blank" rel="noopener">${esc(x.archivo)}</a><small>${fmtDate(x.subido_en)}${ed&&S.autores.get(x.id)?" · "+esc(S.autores.get(x.id)):""}${x.nota?" · "+esc(x.nota):""}</small></span>
          ${x.actual?`<span class="tag">Actual</span>`:(ed?`<button class="btn small ghost" data-restore="${x.id}">Usar esta</button>`:"")}
          ${ed?`<button class="btn small ghost" data-of="${x.id}" title="Indicar a qué oferta pertenece este programa">Oferta</button>`:""}
          ${puedeBorrar(a.programa)?`<button class="btn small ghost danger" data-del="${x.id}" aria-label="Eliminar versión ${x.version_anio}">Eliminar</button>`:""}
        </li>`).join("")}</ul>`).join("")}</section>`:""}
      ${ed?`<section class="sec"><h4>Asignatura</h4><div class="actions"><button class="btn small" id="edA">Editar datos</button>${puedeBorrar(a.programa)?`<button class="btn small ghost danger" id="delA">Eliminar asignatura</button>`:""}</div></section>`:""}
    </div>`;
  const dr = $("#drawer");
  $(".x", dr).onclick = closeDrawer;
  dr.querySelectorAll("[data-st]").forEach(b => b.onclick = () => setEstado(a.id, +b.dataset.yr, b.dataset.st));
  dr.querySelectorAll("[data-restore]").forEach(b => b.onclick = () => restoreDoc(+b.dataset.restore));
  dr.querySelectorAll("[data-del]").forEach(b => b.onclick = () => deleteDoc(+b.dataset.del));
  dr.querySelectorAll("[data-of]").forEach(b => b.onclick = () => ofertaDlg(+b.dataset.of));
  $("#edA", dr)?.addEventListener("click", () => editAsig(a, a.programa));
  $("#delA", dr)?.addEventListener("click", () => deleteAsig(a));
  if(ed) bindUpload(a);
}
function uploadForm(replace, aid){
  const ofs = ofertasDe(aid), act = actualesDe(aid);
  const sinNombre = replace ? act.find(x => !x.oferta) : null;
  const modo = act.length > 1 || act.some(x => x.oferta) ? "agregar" : "reemplazar";
  const radio = (v, t, s) => `<label class="check"><input type="radio" name="upModo" value="${v}" ${modo===v?"checked":""}><span><b>${t}</b><br>${s}</span></label>`;
  const of = ofs.length ? `<datalist id="upOfertas">${ofs.map(o=>`<option value="${esc(o)}">`).join("")}</datalist>` : "";
  return `<section class="sec"><h4>${replace?"Agregar o reemplazar programa":"Cargar programa"}</h4>
    <form class="form" id="upForm" data-prev="${sinNombre?sinNombre.id:""}">
      ${replace?`<div class="modos" role="radiogroup" aria-label="Qué hacer con el archivo">
        ${radio("agregar","Agregar otro programa","Seminarios, electivos u otros ramos que se dictan en paralelo. Los programas actuales siguen vigentes.")}
        ${radio("reemplazar","Reemplazar un programa","Nueva versión de un programa que ya está; la anterior queda en el historial.")}
      </div>`:""}
      <label class="drop" id="drop" for="upFile"><b>${replace?"Sube el archivo":"Sube el programa de asignatura"}</b><span>PDF o Word, hasta 20 MB. Arrastra el archivo o haz clic. Un archivo por vez.</span><div class="picked" id="picked"></div></label>
      <input type="file" id="upFile" accept=".pdf,.doc,.docx,application/pdf" class="sr">
      <div class="row2">
        <label class="f">Año de la versión<input class="in" type="number" id="upYear" min="1990" max="2100" value="${S.year}"></label>
        <label class="f">Nota (opcional)<input class="in" type="text" id="upNote" placeholder="p. ej. aprobado por comité"></label>
      </div>
      <div id="upAgregar" class="form">
        <label class="f">${replace?"Nombre del nuevo programa":"Oferta (opcional)"}<input class="in" type="text" id="upOferta" maxlength="120" list="upOfertas" placeholder="Profesor o título del seminario, p. ej. Seminario de historia oral">${of}</label>
        ${replace?"":`<p class="note" style="margin:0">Solo si el ramo se dicta en paralelo con programas distintos.</p>`}
        ${sinNombre?`<label class="f">Nombre del programa que ya está (opcional)<input class="in" type="text" id="upOfertaPrev" maxlength="120" placeholder="Para distinguirlo del nuevo"></label>
        <p class="note" style="margin:0">Hoy figura como «${esc(sinNombre.archivo)}».</p>`:""}
      </div>
      ${replace && act.length > 1 ? `<div id="upReemplazar"><label class="f">Programa que se reemplaza<select class="in" id="upCual">${act.map(x=>`<option value="${esc(x.oferta||"")}">${esc(x.oferta||"Sin oferta indicada")}</option>`).join("")}</select></label></div>` : `<div id="upReemplazar"></div>`}
      <label class="check"><input type="checkbox" id="upMark" checked> Marcar el ramo como vigente para ${S.year}</label>
      <div id="upProg"></div>
      <div><button class="btn dark" id="upGo" disabled>${icUp}<span id="upLbl">${replace?(modo==="agregar"?"Agregar":"Reemplazar"):"Cargar"}</span></button></div>
    </form></section>`;
}
function bindUpload(a){
  const f = $("#upFile"), drop = $("#drop"), go = $("#upGo");
  let file = null;
  const pick = x => { file = x; $("#picked").textContent = x ? `${x.name} · ${fmtSize(x.size)}` : ""; go.disabled = !x; };
  f.onchange = () => pick(f.files[0]);
  const act = actualesDe(a.id), norm = v => (v||"").replace(/\s+/g," ").trim();
  const modoDe = () => document.querySelector('input[name="upModo"]:checked')?.value || "nuevo";
  const verModo = () => { const m = modoDe();
    $("#upAgregar").style.display = m === "reemplazar" ? "none" : "";
    $("#upReemplazar").style.display = m === "reemplazar" ? "" : "none";
    $("#upLbl").textContent = m === "agregar" ? "Agregar" : m === "reemplazar" ? "Reemplazar" : "Cargar"; };
  document.querySelectorAll('input[name="upModo"]').forEach(r => r.onchange = verModo); verModo();
  ["dragenter","dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave","drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => { const x = e.dataTransfer.files[0]; if(x) pick(x); });
  $("#upForm").onsubmit = async e => {
    e.preventDefault(); if(!file) return;
    const m = modoDe(); let oferta = norm($("#upOferta").value) || null, prevNom = norm($("#upOfertaPrev")?.value) || null;
    const vigentes = new Set(act.map(x => (x.oferta||"").toLowerCase()));
    if(m === "agregar"){
      if(!oferta){ toast("Escribe el nombre del nuevo programa (profesor o título).", true); $("#upOferta").focus(); return; }
      if(vigentes.has(oferta.toLowerCase())){ toast("Ya hay un programa vigente con ese nombre. Usa otro o elige «Reemplazar un programa».", true); return; }
      if(prevNom && prevNom.toLowerCase() === oferta.toLowerCase()){ toast("Los dos programas necesitan nombres distintos.", true); return; }
    }
    if(m === "reemplazar"){ oferta = act.length > 1 ? ($("#upCual").value || null) : (act[0]?.oferta || null); prevNom = null; }
    if(!(await asegurarNombre())) return;
    if(file.size > 20*1024*1024){ toast("El archivo supera 20 MB.", true); return; }
    const vy = +$("#upYear").value || S.year;
    go.disabled = true; $("#upProg").innerHTML = `<div class="progress"><i></i></div>`;
    const path = `${a.programa}/${a.id}/${vy}-${Date.now()}-${slug(file.name.replace(/\.[^.]+$/,""))}.${ext(file.name).toLowerCase()}`;
    try{
      const up = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined, upsert:false });
      if(up.error) throw up.error;
      const ins = await sb.from("pa_documentos").insert({ asignatura:a.id, version_anio:vy, ruta:path, archivo:file.name, tamano:file.size, actual:true, nota:$("#upNote").value.trim()||null, oferta, ...firma("subido_correo") });
      if(ins.error){ await sb.storage.from(BUCKET).remove([path]); throw ins.error; }
      const prevId = +$("#upForm").dataset.prev;
      if(m === "agregar" && prevNom && prevId){ const r = await sb.from("pa_documentos").update({ oferta: prevNom }).eq("id", prevId); if(r.error) throw r.error; }
      if($("#upMark").checked){
        const r = await guardarRev({ asignatura:a.id, anio:S.year, estado:"vigente", nota:`Programa ${vy} cargado.`, ...firma("actualizado_correo") });
        if(r.error) throw r.error;
      }
      await refresh(); toast(m === "agregar" ? `Programa agregado: ${oferta}.` : m === "reemplazar" ? "Programa reemplazado." : "Programa cargado.");
    }catch(err){ console.error(err); toast("No se pudo cargar: "+(err.message||err), true); go.disabled = false; $("#upProg").innerHTML = ""; }
  };
}
async function setEstado(aid, y, st){
  if(!(await asegurarNombre())) return;
  const prev = revDe(aid,y);
  const r = await guardarRev({ asignatura:aid, anio:y, estado:st, nota: prev?.estado===st ? prev.nota : null, ...firma("actualizado_correo") });
  if(r.error){ toast("No se pudo guardar: "+r.error.message, true); return; }
  await refresh(); toast(`${y}: ${ESTADOS[st].long.toLowerCase()}.`);
}
async function restoreDoc(id){
  const r = await sb.from("pa_documentos").update({ actual:true }).eq("id", id);
  if(r.error){ toast(r.error.message, true); return; }
  await refresh(); toast("Versión marcada como actual.");
}
function ofertaDlg(id){
  const d = S.docs.find(x=>x.id===id); if(!d) return;
  const ofs = ofertasDe(d.asignatura);
  dlg(`<h3>Oferta del programa</h3>
    <p class="s">«${esc(d.archivo)}» (versión ${d.version_anio}). Si el ramo se dicta en paralelo con programas distintos, indica a cuál corresponde este: profesor o título del seminario. Déjalo vacío si es el programa único del ramo.</p>
    <form class="form" id="oForm">
      <label class="f">Oferta<input class="in" name="oferta" maxlength="120" list="oOfertas" value="${esc(d.oferta||"")}">
        <datalist id="oOfertas">${ofs.map(o=>`<option value="${esc(o)}">`).join("")}</datalist></label>
      ${d.actual?`<p class="note" style="margin:0">Es un programa actual: si la oferta elegida ya tiene uno, este pasa a reemplazarlo y el otro queda en el historial.</p>`:""}
      <p class="err" id="oErr"></p>
      <div class="foot"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn dark">Guardar</button></div>
    </form>`);
  $("#oForm").onsubmit = async e => {
    e.preventDefault();
    const v = e.target.oferta.value.replace(/\s+/g," ").trim() || null;
    const r = await sb.from("pa_documentos").update({ oferta:v }).eq("id", id);
    if(r.error){ $("#oErr").textContent = r.error.message; return; }
    $("#dlg").close(); await refresh(); toast(v ? `Oferta: ${v}.` : "Sin oferta: programa único del ramo.");
  };
}
async function deleteDoc(id){
  const d = S.docs.find(x=>x.id===id); if(!d) return;
  if(!(await confirmDlg("Eliminar versión", `Se eliminará el archivo «${d.archivo}» (versión ${d.version_anio}). Esta acción no se puede deshacer.`, "Eliminar"))) return;
  const r = await sb.from("pa_documentos").delete().eq("id", id);
  if(r.error){ toast(r.error.message, true); return; }
  await sb.storage.from(BUCKET).remove([d.ruta]);
  if(d.actual){ const next = docsDe(d.asignatura).find(x=>x.id!==id && (x.oferta||"")===(d.oferta||"")); if(next) await sb.from("pa_documentos").update({actual:true}).eq("id", next.id); }
  await refresh(); toast("Versión eliminada.");
}

/* ——— Asignaturas: crear, editar, eliminar ——— */
function editAsig(a, pid){
  const list = asigDe(pid);
  dlg(`<h3>${a?"Editar asignatura":"Nueva asignatura"}</h3>
    <p class="s">${esc(S.programas.find(x=>x.id===pid)?.nombre||"")}</p>
    <form class="form" id="aForm">
      <label class="f">Nombre<input class="in" name="nombre" required value="${esc(a?.nombre||"")}"></label>
      <div class="row2">
        <label class="f">Semestre<input class="in" name="semestre" placeholder="1, 2, 3 ó 4…" value="${esc(a?.semestre||"")}"></label>
        <label class="f">Orden<input class="in" name="orden" type="number" value="${a?.orden ?? (Math.max(0,...list.map(x=>x.orden))+1)}"></label>
      </div>
      <div class="row2">
        <label class="f">Código (opcional)<input class="in" name="codigo" value="${esc(a?.codigo||"")}"></label>
        <label class="f">Carácter<select class="in" name="caracter">${["obligatoria","electiva","optativa"].map(c=>`<option ${a?.caracter===c?"selected":""}>${c}</option>`).join("")}</select></label>
      </div>
      <p class="err" id="aErr"></p>
      <div class="foot"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn dark">Guardar</button></div>
    </form>`);
  $("#aForm").onsubmit = async e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    const row = { nombre:fd.nombre.trim(), semestre:fd.semestre.trim(), orden:+fd.orden||0, codigo:fd.codigo.trim()||null, caracter:fd.caracter };
    const r = a ? await sb.from("pa_asignaturas").update(row).eq("id",a.id) : await sb.from("pa_asignaturas").insert({ ...row, programa:pid });
    if(r.error){ $("#aErr").textContent = r.error.message; return; }
    $("#dlg").close(); await refresh(); toast(a?"Asignatura actualizada.":"Asignatura agregada.");
  };
}
async function deleteAsig(a){
  const n = docsDe(a.id).length;
  if(!(await confirmDlg("Eliminar asignatura", `Se eliminará «${a.nombre}» del plan${n?` junto con ${n} documento${n>1?"s":""} asociado${n>1?"s":""}`:""}. Esta acción no se puede deshacer.`, "Eliminar"))) return;
  const paths = docsDe(a.id).map(d=>d.ruta);
  const r = await sb.from("pa_asignaturas").delete().eq("id", a.id);
  if(r.error){ toast(r.error.message, true); return; }
  if(paths.length) await sb.storage.from(BUCKET).remove(paths);
  closeDrawer(); await refresh(); toast("Asignatura eliminada.");
}

/* ——— Importar matriz Excel ——— */
function mapEstado(txt){
  const t = norm(txt); if(!t) return null;
  if(/^ok\b|^vigente|^si\b|^aprobad/.test(t)) return "vigente";
  if(/confirmar/.test(t)) return "por_confirmar";
  if(/enviar|falta|pendiente|no hay/.test(t)) return "falta";
  return "por_confirmar";
}
function importDlg(pid){
  dlg(`<h3>Importar matriz</h3>
    <p class="s">Excel o CSV con una fila por asignatura: columnas <b>Semestre</b>, <b>Asignatura</b> y una columna por año (2025, 2026…) con el estado. «Ok» se lee como vigente, «Confirmar…» como por confirmar y «Enviar…» como falta. Las asignaturas que ya existen se actualizan por nombre.</p>
    <label class="drop" for="impFile"><b>Elegir archivo</b><span>.xlsx, .xls o .csv</span><div class="picked" id="impPicked"></div></label>
    <input type="file" id="impFile" class="sr" accept=".xlsx,.xls,.csv">
    <div id="impPrev" style="margin-top:14px"></div><p class="err" id="impErr"></p>
    <div class="foot"><button class="btn ghost" data-close>Cancelar</button><button class="btn dark" id="impGo" disabled>Importar</button></div>`);
  let rows = null;
  $("#impFile").onchange = async e => {
    const file = e.target.files[0]; if(!file) return;
    $("#impPicked").textContent = file.name; $("#impErr").textContent = "";
    try{
      const XLSX = await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs");
      const wb = XLSX.read(await file.arrayBuffer());
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json(ws, { header:1, defval:"", raw:false });
      const hi = raw.findIndex(r => r.some(c => /asignatura|ramo|curso/i.test(c)));
      if(hi < 0) throw new Error("No encontré una columna «Asignatura».");
      const head = raw[hi].map(c => String(c).trim());
      const cN = head.findIndex(c => /asignatura|ramo|curso/i.test(c));
      const cS = head.findIndex(c => /semestre/i.test(c));
      const cY = head.map((c,i) => [i, /^(19|20)\d{2}$/.test(c) ? +c : null]).filter(x => x[1]);
      rows = raw.slice(hi+1).filter(r => String(r[cN]||"").trim()).map((r,i) => ({
        orden:i+1, nombre:String(r[cN]).replace(/\s+/g," ").trim(), semestre: cS>=0 ? String(r[cS]).replace(/\u00a0/g," ").trim() : "",
        anios: cY.map(([ci,y]) => ({ anio:y, estado:mapEstado(r[ci]), texto:String(r[ci]).replace(/\u00a0/g," ").trim() })).filter(x=>x.estado)
      }));
      if(!rows.length) throw new Error("La planilla no tiene filas con asignaturas.");
      const ex = new Set(asigDe(pid).map(a=>norm(a.nombre)));
      $("#impPrev").innerHTML = `<div class="prev"><table><tr><th>Sem.</th><th>Asignatura</th>${cY.map(([,y])=>`<th>${y}</th>`).join("")}</tr>${rows.map(r=>`<tr><td>${esc(r.semestre)}</td><td>${esc(r.nombre)}${ex.has(norm(r.nombre))?` <span class="note">(actualiza)</span>`:""}</td>${cY.map(([,y])=>{const a=r.anios.find(x=>x.anio===y);return `<td>${a?`<span class="pill ${ESTADOS[a.estado].cls}">${ESTADOS[a.estado].label}</span>`:"—"}</td>`;}).join("")}</tr>`).join("")}</table></div>
        <p class="note">${rows.length} asignaturas · ${rows.filter(r=>ex.has(norm(r.nombre))).length} ya existen.</p>`;
      $("#impGo").disabled = false;
    }catch(err){ $("#impErr").textContent = err.message || String(err); rows = null; $("#impGo").disabled = true; }
  };
  $("#impGo").onclick = async () => {
    if(!rows) return;
    if(!S.user && !S.nombre){ $("#dlg").close(); toast("Indica tu nombre (aviso al inicio de la página) y vuelve a importar.", true); return; }
    $("#impGo").disabled = true; $("#impGo").textContent = "Importando…";
    try{
      const exist = new Map(asigDe(pid).map(a=>[norm(a.nombre), a]));
      for(const r of rows){
        let id = exist.get(norm(r.nombre))?.id;
        if(id){ const u = await sb.from("pa_asignaturas").update({ semestre:r.semestre, orden:r.orden }).eq("id",id); if(u.error) throw u.error; }
        else { const ins = await sb.from("pa_asignaturas").insert({ programa:pid, nombre:r.nombre, semestre:r.semestre, orden:r.orden }).select("id").single(); if(ins.error) throw ins.error; id = ins.data.id; }
        if(r.anios.length){
          for(const a of r.anios){
            const up = await guardarRev({ asignatura:id, anio:a.anio, estado:a.estado, nota:a.estado==="vigente"?null:a.texto, ...firma("actualizado_correo") });
            if(up.error) throw up.error;
          }
        }
      }
      $("#dlg").close(); await refresh(); toast(`Matriz importada: ${rows.length} asignaturas.`);
    }catch(err){ $("#impErr").textContent = err.message; $("#impGo").disabled = false; $("#impGo").textContent = "Importar"; await refresh(); }
  };
}

/* ——— Editores por programa (solo administración general) ———
   Cada cuenta o invitación con acceso a «Asignaturas» edita únicamente los programas marcados aquí. Se guarda al marcar. */
async function editoresDlg(){
  dlg(`<h3>Editores por programa</h3><p class="s">Cargando…</p>`);
  const { data, error } = await sb.rpc("pa_editores_listado");
  if(error){ dlg(`<h3>Editores por programa</h3><p class="err">${esc(error.message)}</p><div class="foot"><button class="btn ghost" data-close>Cerrar</button></div>`); return; }
  const corto = n => n.replace(/^(Doctorado|Magíster) en /,"");
  const prog = S.programas.map(p => ({ id:p.id, n:(/^doctorado/i.test(p.nombre)?"Doc. ":"")+corto(p.nombre) }));
  dlg(`<h3>Editores por programa</h3>
    <p class="s">Quien tenga acceso a «Asignaturas» edita solo los programas marcados. La administración general edita todos. Para sumar a alguien, dale acceso a «Asignaturas» desde el panel de Normativa o de Cursos y vuelve aquí.</p>
    <div class="eds">${data.length ? data.map(x => `
      <div class="ed" data-c="${esc(x.correo)}">
        <div class="who2"><b>${esc(x.nombre||x.correo)}</b><small>${x.nombre?esc(x.correo)+" · ":""}${esc(x.estado)}${x.programas.length?"":" · sin programas"}</small></div>
        <div class="pg">${prog.map(p => `<label class="pgc"><input type="checkbox" value="${p.id}" ${x.programas.includes(p.id)?"checked":""}> ${esc(p.n)}</label>`).join("")}</div>
      </div>`).join("") : `<p class="note">Aún no hay cuentas ni invitaciones con acceso a «Asignaturas».</p>`}</div>
    <div class="foot"><button class="btn dark" data-close>Listo</button></div>`);
  $("#dlg").querySelectorAll(".ed").forEach(row => row.addEventListener("change", async () => {
    const ids = [...row.querySelectorAll("input:checked")].map(i => +i.value);
    const { error } = await sb.rpc("pa_editores_guardar", { p_correo: row.dataset.c, p_programas: ids });
    if(error){ toast("No se pudo guardar: "+error.message, true); return; }
    row.querySelector("small").textContent = row.querySelector("small").textContent.replace(/ · sin programas$/,"") + (ids.length?"":" · sin programas");
    toast("Guardado.");
  }));
}

/* ——— Descarga de programas de asignatura (quien edita, en sus programas) ———
   ZIP armado en el navegador: una carpeta por programa (si son varios) y por semestre; cada archivo lleva el nombre
   de su asignatura. Solo el documento actual de cada ramo. Los archivos del depósito son públicos: esto ordena y
   facilita la descarga, no protege nada. */
const misProgramas = () => S.editor ? S.programas.filter(p => puedeEn(p.id) && asigDe(p.id).some(a => docActual(a.id))).map(p => p.id) : [];
const nombreArchivo = s => (s||"").normalize("NFC").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").replace(/\s+/g, " ").replace(/^[\s.]+|[\s.]+$/g, "").slice(0, 120) || "sin nombre";
const carpetaSemestre = s => { const t = (s||"").trim(); return !t ? "Sin semestre" : /^\d+$/.test(t) ? `Semestre ${t}` : nombreArchivo(t); };
const extDe = d => (/\.([a-z0-9]{1,6})$/i.exec(d.archivo||"") || /\.([a-z0-9]{1,6})$/i.exec(d.ruta||"") || [,"pdf"])[1].toLowerCase();
let JSZipMod = null;
async function descargar(pids, btn){
  pids = pids.filter(id => puedeEn(id));
  if(!pids.length){ toast("No hay programas de asignatura para descargar.", true); return; }
  const varios = pids.length > 1, items = [];
  for(const pid of pids){
    const p = S.programas.find(x => x.id === pid), base = varios ? nombreArchivo(p.nombre) + "/" : "", usados = new Set();
    asigDe(pid).forEach(a => {
      actualesDe(a.id).forEach(d => {
        const dir = base + carpetaSemestre(a.semestre) + "/", e = extDe(d);
        const raiz = nombreArchivo(d.oferta ? `${a.nombre} - ${d.oferta}` : a.nombre);
        let n = raiz, k = 2;
        while(usados.has((dir + n + "." + e).toLowerCase())) n = `${raiz} (${k++})`;
        usados.add((dir + n + "." + e).toLowerCase());
        items.push({ path: dir + n + "." + e, url: publicUrl(d.ruta), ramo: `${p.nombre} · ${a.nombre}${d.oferta?` (${d.oferta})`:""}` });
      });
    });
  }
  if(!items.length){ toast("No hay programas de asignatura para descargar.", true); return; }
  const txt = btn?.textContent; if(btn){ btn.disabled = true; }
  const fallos = [];
  try{
    JSZipMod ||= (await import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm")).default;
    const zip = new JSZipMod();
    let hechos = 0, i = 0;
    const paso = () => { if(btn) btn.textContent = `Descargando ${hechos}/${items.length}…`; };
    paso();
    const trabajador = async () => {
      while(i < items.length){
        const it = items[i++];
        try{ const r = await fetch(it.url); if(!r.ok) throw 0; zip.file(it.path, await r.blob(), { binary:true }); }
        catch{ fallos.push(it.ramo); }
        hechos++; paso();
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, items.length) }, trabajador));
    if(fallos.length) zip.file("No descargados.txt", "No se pudieron descargar estos programas de asignatura:\r\n\r\n" + fallos.join("\r\n") + "\r\n");
    if(btn) btn.textContent = "Comprimiendo…";
    const blob = await zip.generateAsync({ type:"blob", compression:"STORE" });
    const nombre = varios ? "Programas de asignatura - mis programas" : "Programas de asignatura - " + nombreArchivo(S.programas.find(x => x.id === pids[0]).nombre);
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre + ".zip";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    const ok = items.length - fallos.length;
    toast(fallos.length ? `Descargados ${ok} de ${items.length}. Los faltantes se listan en «No descargados.txt».` : `Descargados ${ok} programas de asignatura.`, !!fallos.length);
  }catch(err){
    toast("No se pudo preparar la descarga: " + (err?.message || err), true);
  }finally{
    if(btn){ btn.disabled = false; btn.textContent = txt; }
  }
}

/* ——— Diálogos ——— */
function dlg(html){
  const d = $("#dlg"); $("#dlgBody").innerHTML = html;
  d.querySelectorAll("[data-close]").forEach(b => b.onclick = () => d.close());
  if(!d.open) d.showModal();
}
function confirmDlg(title, text, ok){
  return new Promise(res => {
    dlg(`<h3>${esc(title)}</h3><p class="s">${esc(text)}</p><div class="foot"><button class="btn ghost" data-close>Cancelar</button><button class="btn dark" id="cOk">${esc(ok)}</button></div>`);
    const d = $("#dlg"); let done = false;
    $("#cOk").onclick = () => { done = true; d.close(); res(true); };
    d.addEventListener("close", () => { if(!done) res(false); }, { once:true });
  });
}

/* ——— Acceso ——— */
function loginDlg(){
  dlg(`<h3>Ingresar para editar</h3>
    <p class="s">Usa tu cuenta del portal Gestión de Información VIP, la misma de los paneles de actualización. Solo editan las cuentas con acceso a «Asignaturas».</p>
    <form class="form" id="lForm">
      <label class="f">Correo<input class="in" type="email" name="email" autocomplete="username" required placeholder="nombre@usach.cl"></label>
      <label class="f">Contraseña<input class="in" type="password" name="clave" autocomplete="current-password" required></label>
      <p class="err" id="lErr"></p>
      <p class="note" style="margin:0">¿Primera vez u olvidaste tu contraseña? Hazlo desde el <a href="../normativa-postgrados/admin.html">Panel de actualización</a> de Normativa.</p>
      <div class="foot"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn dark" id="lGo">Entrar</button></div>
    </form>`);
  $("#lForm").onsubmit = async e => {
    e.preventDefault();
    $("#lGo").disabled = true; $("#lErr").textContent = "";
    const { error } = await sb.auth.signInWithPassword({ email: e.target.email.value.trim().toLowerCase(), password: e.target.clave.value });
    if(error){
      $("#lGo").disabled = false;
      $("#lErr").textContent = /invalid login credentials/i.test(error.message) ? "Correo o contraseña incorrectos."
        : /rate limit|too many/i.test(error.message) ? "Demasiados intentos. Espera unos minutos." : error.message;
      return;
    }
    $("#dlg").close();
  };
}
$("#authBtn").onclick = async () => {
  if(S.user){ await sb.auth.signOut(); toast("Sesión cerrada."); }
  else loginDlg();
};
async function applySession(session){
  S.user = session?.user || null;
  S.editor = false; S.admin = false; S.progs = new Set();
  if(S.user){
    const { data } = await sb.rpc("puede_editar", { plat: PLATAFORMA });
    S.editor = !!data;
    if(S.editor){
      const { data:pm } = await sb.rpc("pa_mi_permiso");
      S.admin = !!pm?.admin; S.progs = new Set((pm?.programas||[]).map(Number));
    }
  }
  { const { data:ab } = await sb.rpc("pa_edicion_abierta"); S.abierta = !!ab; }
  await loadAutores();
  $("#authBtn").textContent = S.user ? "Salir" : S.abierta ? "Ingresar" : "Ingresar para editar";
  $("#who").innerHTML = S.user ? `<em>${esc(S.user.email)}</em>${!S.editor ? "Sin permiso de edición" : S.admin ? "Edición en todos los programas" : S.progs.size ? `Edición en ${S.progs.size} programa${S.progs.size>1?"s":""}` : "Edición sin programas asignados"}` : "";
  if(S.user && !S.editor && !S.abierta) toast("Tu cuenta no tiene permiso de edición en esta plataforma. Pídelo al Vicedecanato.", true);
  else if(S.editor && !S.admin && !S.progs.size && !S.abierta) toast("Tu cuenta aún no tiene programas asignados para editar. Pídelo al Vicedecanato.", true);
  render();
}

/* ——— Ciclo ——— */
function route(){
  const m = /^#p\/(\d+)/.exec(location.hash);
  const r = m ? +m[1] : null;
  if(r !== S.route){ S.filter = "all"; window.scrollTo({ top:0 }); }
  S.route = r; render();
}
function render(){
  if(!S.programas.length) return;
  renderRail();
  S.route ? renderProgram(S.route) : renderOverview();
  const av = avisoAbierta();
  if(av){ $("#main").insertAdjacentHTML("afterbegin", av); $("#nomBtn").onclick = pedirNombre; }
  if(S.open) renderDrawer();
  const p = S.programas.find(x=>x.id===S.route);
  document.title = (p ? p.nombre + " · " : "") + "Programas de asignatura · Postgrado FAHU";
}
async function refresh(){ await load(); render(); }
window.addEventListener("hashchange", route);

(async function init(){
  try{
    await load();
    const ys = S.revs.map(r=>r.anio);
    S.year = ys.length ? Math.max(...ys) : thisYear;
    const m = /^#p\/(\d+)/.exec(location.hash); S.route = m ? +m[1] : null;
    const { data } = await sb.auth.getSession();
    await applySession(data.session);
    sb.auth.onAuthStateChange((ev, session) => { if(ev==="SIGNED_IN"||ev==="SIGNED_OUT") applySession(session); });
    $("#foot-upd").textContent = "Datos al " + new Date().toLocaleDateString("es-CL",{day:"numeric",month:"long",year:"numeric"});
  }catch(err){
    console.error(err);
    $("#main").innerHTML = `<div class="empty-state"><h3>No se pudieron cargar los datos</h3><p>${esc(err.message||err)}</p><button class="btn" onclick="location.reload()">Reintentar</button></div>`;
  }
})();
