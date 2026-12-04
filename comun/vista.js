/* Selector «Vista: Original / Actual» de todo el portal (dic 2026).
   Cada rediseño conserva la vista anterior. La preferencia se guarda en este navegador (localStorage «vip_vista») y vale para
   todas las páginas:
   · Páginas rediseñadas: existen dos archivos, «x.html» (actual) y «x-original.html». Esta etiqueta lleva data-par con la ruta
     absoluta de la otra versión; si la preferencia no coincide con la página abierta, se redirige conservando ?consulta y #ancla.
   · Páginas que solo recibieron la capa de detalles (comun/oficio.css): en vista original se desactiva esa hoja.
   El selector va en una franja fija de 34 px en el borde superior, a la derecha; la página baja esos 34 px para que no tape nada.
   La variable --vip-vista-alto sirve a los paneles fijos de cada página (p. ej. la ficha lateral de Trayectorias).
   Para un rediseño futuro: si la página aún no tiene «…-original.html», copiar la vigente con ese nombre y agregar esta etiqueta
   con data-par en ambas; si ya lo tiene, NO reemplazarlo: «Original» es siempre la primera versión. Anotar el cambio en README. Se incluye en <head>, sin defer, para redirigir antes de pintar. */
(function () {
  var CLAVE = "vip_vista", guion = document.currentScript, par = guion && guion.getAttribute("data-par");
  var pref = null, hayAlmacen = true;
  try { pref = localStorage.getItem(CLAVE); } catch (e) { hayAlmacen = false; }
  pref = pref === "original" ? "original" : "actual";
  // Netlify también sirve «x-original.html» en «x-original» (sin extensión): se reconocen ambas formas. Si no, la página
  // original no se reconoce como tal y rebota sin fin con su par (pasó en Trayectorias, dic 2026).
  var esOriginal = /-original(\.html)?\/?$/.test(location.pathname);
  // Freno: si este navegador ya redirigió 4 veces en 10 s, algo no calza; se deja de redirigir y la página se muestra.
  function puedeRedirigir() {
    try {
      var ahora = Date.now(), reg = JSON.parse(sessionStorage.getItem("vip_vista_red") || "[]").filter(function (t) { return ahora - t < 10000; });
      if (reg.length >= 4) return false;
      reg.push(ahora); sessionStorage.setItem("vip_vista_red", JSON.stringify(reg));
    } catch (e) {}
    return true;
  }
  if (!hayAlmacen) { if (esOriginal && par && puedeRedirigir()) location.replace(par + location.search + location.hash); return; } // sin almacenamiento no hay elección que recordar
  if (par && (pref === "original") !== esOriginal && puedeRedirigir()) { location.replace(par + location.search + location.hash); return; }

  function capa() {
    document.documentElement.setAttribute("data-vista", pref);
    var hojas = document.querySelectorAll('link[href*="comun/oficio.css"]');
    for (var i = 0; i < hojas.length; i++) hojas[i].disabled = pref === "original";
  }
  function elegir(v) {
    if (v === pref) return;
    pref = v;
    try { localStorage.setItem(CLAVE, v); } catch (e) { return; }
    if (par) { location.replace(par + location.search + location.hash); return; }
    capa(); pintar();
  }
  var caja;
  function pintar() {
    if (!caja) {
      caja = document.createElement("div");
      caja.setAttribute("role", "group"); caja.setAttribute("aria-label", "Vista del sitio");
      var estilo = document.createElement("style");
      // Franja fija de 34 px arriba, con el selector a la derecha: siempre visible y sin tapar contenido, porque la página
      // baja esos 34 px (y con ella los elementos pegados al borde superior).
      estilo.textContent = "html{--vip-vista-alto:34px}body{padding-top:34px!important}#dc-root,#dc-root>.sc-host{height:auto!important;min-height:100%}" +
        "[style*='min-height:100vh'],[style*='min-height: 100vh']{min-height:calc(100vh - 34px)!important}[style*='position:sticky'],[style*='position: sticky'],.guia{top:50px!important}" +
        "[data-vip-vista]{position:fixed;top:0;left:0;right:0;height:34px;z-index:45;box-sizing:border-box;display:flex;justify-content:flex-end;align-items:center;gap:3px;" +
        "padding:0 max(clamp(16px,5vw,60px),env(safe-area-inset-right,0px));background:#2C343E;color:rgba(255,255,255,.72);font:600 11px/1 Archivo,Arial,sans-serif}" +
        "[data-vip-vista] span{margin-right:5px;letter-spacing:.06em;text-transform:uppercase;font-size:10px}" +
        "[data-vip-vista] button{all:unset;cursor:pointer;padding:6px 10px;border-radius:999px;color:rgba(255,255,255,.85);font:600 11px/1 Archivo,Arial,sans-serif}" +
        "[data-vip-vista] button:hover{background:rgba(255,255,255,.12)}[data-vip-vista] button[aria-pressed=true]{background:#fff;color:#2C343E}" +
        "[data-vip-vista] button:focus-visible{outline:2px solid #EF7A00;outline-offset:1px}" +
        "@media print{[data-vip-vista]{display:none!important}body{padding-top:0!important}}";
      document.head.appendChild(estilo);
      caja.setAttribute("data-vip-vista", "");
      document.body.appendChild(caja);
    }
    caja.innerHTML = '<span>Vista</span>' + [["original", "Original"], ["actual", "Actual"]].map(function (o) {
      return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (pref === o[0]) + '" title="' + (o[0] === "original" ? "Diseño anterior al último rediseño" : "Diseño vigente") + '">' + o[1] + "</button>";
    }).join("");
    var bs = caja.querySelectorAll("button");
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { elegir(this.getAttribute("data-v")); };
  }
  function listo() { capa(); pintar(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", listo); else listo();
})();
