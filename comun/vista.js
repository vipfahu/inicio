/* Selector «Vista: Original / Actual» de todo el portal (dic 2026).
   Cada rediseño conserva la vista anterior. La preferencia se guarda en este navegador (localStorage «vip_vista») y vale para
   todas las páginas:
   · Páginas rediseñadas: existen dos archivos, «x.html» (actual) y «x-original.html». Esta etiqueta lleva data-par con la ruta
     absoluta de la otra versión; si la preferencia no coincide con la página abierta, se redirige conservando ?consulta y #ancla.
   · Páginas que solo recibieron la capa de detalles (comun/oficio.css): en vista original se desactiva esa hoja.
   El selector va al final de la página, en el flujo normal: fijo sobre el contenido tapaba botones y celdas.
   Para un rediseño futuro: si la página aún no tiene «…-original.html», copiar la vigente con ese nombre y agregar esta etiqueta
   con data-par en ambas; si ya lo tiene, NO reemplazarlo: «Original» es siempre la primera versión. Anotar el cambio en README. Se incluye en <head>, sin defer, para redirigir antes de pintar. */
(function () {
  var CLAVE = "vip_vista", guion = document.currentScript, par = guion && guion.getAttribute("data-par");
  var pref = null, hayAlmacen = true;
  try { pref = localStorage.getItem(CLAVE); } catch (e) { hayAlmacen = false; }
  pref = pref === "original" ? "original" : "actual";
  var esOriginal = /-original\.html$/.test(location.pathname);
  if (!hayAlmacen) { if (esOriginal && par) location.replace(par + location.search + location.hash); return; } // sin almacenamiento no hay elección que recordar
  if (par && (pref === "original") !== esOriginal) { location.replace(par + location.search + location.hash); return; }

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
      caja.style.cssText = "display:flex;justify-content:flex-end;align-items:center;gap:2px;padding:10px clamp(16px,5vw,60px) 18px;font:600 11.5px/1 Archivo,Arial,sans-serif;color:#6F685B";
      var estilo = document.createElement("style");
      estilo.textContent = "#dc-root,#dc-root>.sc-host{height:auto!important;min-height:100%}@media print{[data-vip-vista]{display:none!important}}[data-vip-vista] span{margin-right:4px}[data-vip-vista] button{all:unset;border:1px solid #D9D3C4;background:#fff;cursor:pointer;padding:8px 11px;border-radius:999px;color:#3A4450;font:600 11.5px/1 Archivo,Arial,sans-serif}" +
        "[data-vip-vista] button[aria-pressed=true]{background:#3A4450;border-color:#3A4450;color:#fff}[data-vip-vista] button:focus-visible{outline:2px solid #EF7A00;outline-offset:1px}";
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
