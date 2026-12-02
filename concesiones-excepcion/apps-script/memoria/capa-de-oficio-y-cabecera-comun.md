Las páginas interiores del portal enlazan `comun/oficio.css` (detalles de interacción) y comparten cabecera de una línea; los cambios de diseño se muestran simulados antes de aplicarse.

- **Qué pasó (2026-12-02):** la persona pidió revisar el sitio con el estándar «top-design-web» y ver simulaciones sin aplicar nada.
  Se le mostró una página de comparación (capturas actual/simulación + portada en vivo) y autorizó por letras: B (cabecera común
  en Grupos y Comisiones, en `comun/vip.css`) y C (`comun/oficio.css`: selección, foco, transiciones con una curva, cifras
  tabulares, entrada de `main` al cargar). La portada (A) quedó en iteración.
- **Regla confirmada:** cambios visuales → simulación primero (inyectando CSS sobre el sitio publicado con Playwright, o una copia
  estática fuera del repo), autorización explícita por propuesta, y recién entonces tocar el repositorio.
- **Preferencias de la persona sobre la portada:** textos menos monumentales, descripciones de módulos bien visibles y sans serif
  en general (no serif cursiva de acento).
- **Cuidado técnico:** la animación de entrada va solo en `main`; aplicarla a sus hijos se repetiría en cada filtrado porque
  Grupos y Comisiones redibujan `#app`. No se usa desplazamiento suavizado ni cursor propio: es una herramienta de trabajo.
- **Portada (A), aplicada el 2026-12-02 tras tres iteraciones en simulación:** índice tipográfico en filas (color de la plataforma
  al señalarlas), todo en Archivo de ancho variable, clima reducido a un emblema circular junto al titular, Reuniones al cierre.
  El titular conserva «Central mantenimiento y gestión de Información» (la persona no respondió si lleva «de»). Las clases
  `.m1–.m6`/`.p1–.p6` fijan color y orden: en las plantillas DC no usar propiedades `--x` en `style` en línea.
- **Error corregido de paso:** el ícono de nube sumaba dx/dy solo al punto inicial del trazo y el arco absoluto lo deformaba;
  ahora se desplaza con `transform`.
- **Grupos (2026-12-02):** de dos alternativas simuladas la persona eligió el catálogo como índice en filas (programas centro y
  grupos en bloques con recuento) y la ficha con sigla como titular, franja de datos, guía lateral e integrantes al final en
  columnas. Costo declarado y aceptado: páginas más altas (+26 % catálogo, +57 % ficha). La guía usa botones con
  `scrollIntoView`, no anclas `#`: un cambio de hash dispara `popstate`, que repinta la ficha y vuelve al inicio.
  Medir y declarar el costo de cada alternativa (altura, lo que se pierde) antes de pedir autorización.
- **Comisiones (2026-12-02):** ante dos alternativas, la persona pidió que convivieran, seleccionables por quien usa la página.
  Quedó un selector «Cuadro de cupos / Índice» en «Composición vigente» (se recuerda en `localStorage` como `ce_vista`; por
  omisión, cuadro). Ambas vistas comparten `pieCom`, `estadoCom` y `origen`, y conservan los controles de edición.
  Cuando dude entre dos vistas válidas, ofrecer que convivan es una salida que esta persona valora.
- **Comisiones estaba vacía** (9 comisiones, 0 integrantes, 0 resoluciones) y sin ingreso Google: para revisar páginas con
  sesión se ejecuta la página local con Supabase simulado y datos de ejemplo inventados, declarándolo.
- **Cursos (2026-12-02):** la persona autorizó las dos alternativas «que convivan con la matriz»: selector Semana / Por programa /
  Matriz (`cf_vista`, por omisión Semana), filtros en franja superior (solo CSS sobre el `aside`), panel de gráficos plegado tras
  «Ver gráficos», ficha del curso en diálogo desde la semana. La vista de fichas paginadas quedó solo en la Original.
  En plantillas DC el texto `{{ x }}` se envuelve en un `<span>`: usar selectores hijos (`.a > span`), no descendientes.
- **Normativa (2026-12-02):** autorizadas las dos alternativas «que convivan con la lista»: selector Por materia / Por año / Lista
  (`np_vista`, por omisión Por materia). Por materia pone los reglamentos generales primero y las 37 designaciones de cuerpos
  académicos al final, plegadas a seis. Las vistas agrupadas reutilizan la misma fila y ficha de documento (bucle `grupos` →
  `g.docs`). Los títulos en MAYÚSCULAS se muestran en minúsculas (`tituloVisible`) sin tocar el dato.
- **Trampa de CSS:** en una rejilla con `grid-auto-flow:column`, ubicar un hijo en una fila extra agrega esa fila a TODAS las
  columnas y descoloca el resto; usar colocación explícita (`grid-area`) cuando los hijos vienen en pares rótulo + lista.
