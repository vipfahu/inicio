#!/bin/bash
# Copia el sitio público (lo mismo que publica Netlify desde main) a un disco externo.
# macOS: doble clic en Finder, o desde Terminal:  ./copiar-sitio.command [destino]
# Destino por omisión: /Volumes/SanDisk Extreme/web (el primer disco cuyo nombre empiece por «SanDisk»)
#
# Qué copia: las páginas, estilos, scripts e imágenes del repositorio, tal como están en GitHub (main).
# Qué NO copia: lo que Netlify no publica (código de Apps Script de CAE, migraciones de Supabase, .git)
# ni los DATOS que las páginas leen desde Supabase (documentos, cursos, resoluciones, cuentas). Sin conexión,
# la copia muestra la estructura del sitio pero no su contenido dinámico.
#
# Seguridad del borrado: la copia es un espejo (lo que se quitó del sitio se quita de la copia), pero solo
# borra dentro de una carpeta vacía o marcada como copia de este sitio (archivo .copia-vipfahu).
#
# Todo va entre llaves para que bash lea el archivo completo antes de ejecutarlo: «git pull» puede reescribirlo.
{
  set -u
  cd "$(dirname "$0")" || exit 1

  interactivo=0; [ -t 0 ] && interactivo=1
  pausa() { [ "$interactivo" = 1 ] && { echo; read -r -p "Presione Enter para cerrar…" _; }; }
  falla() { echo; echo "✖ $1"; pausa; exit 1; }

  # Por omisión: carpeta «web» del disco SanDisk conectado (hoy se llama «SanDisk Extreme»; sirve cualquier nombre que empiece por SanDisk).
  if [ -n "${1:-}" ]; then
    destino="$1"
  else
    sandisk="$(ls -d /Volumes/SanDisk* 2>/dev/null | head -n 1)"
    destino="${sandisk:-/Volumes/SanDisk Extreme}/web"
  fi
  volumen="$(echo "$destino" | awk -F/ '$2=="Volumes"{print "/Volumes/"$3}')"

  command -v git   >/dev/null || falla "No se encontró git."
  command -v rsync >/dev/null || falla "No se encontró rsync."

  if [ -n "$volumen" ] && [ ! -d "$volumen" ]; then
    echo "Discos conectados en /Volumes:"; ls -1 /Volumes 2>/dev/null | sed 's/^/  · /'
    falla "No está conectado el disco $volumen. Conéctelo (o indique otro destino entre comillas: ./copiar-sitio.command "/Volumes/NOMBRE DEL DISCO/web") y vuelva a intentarlo."
  fi

  raiz="$(git rev-parse --show-toplevel 2>/dev/null)" || falla "Esta carpeta no está dentro del repositorio."
  echo "▶ Trayendo lo último de GitHub en $raiz"
  git -C "$raiz" pull --ff-only origin main ||
    falla "git pull no pudo traer los cambios (¿hay cambios locales sin guardar? Revise con: git -C \"$raiz\" status). No se copió nada."

  mkdir -p "$destino" || falla "No se pudo crear $destino (¿el disco está protegido contra escritura o macOS no da permiso a Terminal sobre discos externos?)."
  marca="$destino/.copia-vipfahu"
  if [ ! -f "$marca" ] && [ -n "$(ls -A "$destino" 2>/dev/null)" ]; then
    falla "$destino ya tiene archivos que no son una copia de este sitio. Por seguridad no se tocó nada: elija una carpeta vacía o muévalos."
  fi

  echo "▶ Copiando el sitio a $destino"
  rsync -a --delete \
    --exclude '.git/' --exclude '.github/' --exclude '.claude/' --exclude 'node_modules/' \
    --exclude 'concesiones-excepcion/apps-script/' --exclude 'supabase/' \
    --exclude '.DS_Store' --exclude '*.command' --exclude '.copia-vipfahu' --exclude 'COPIA.txt' \
    "$raiz/" "$destino/" || falla "rsync no terminó. La copia puede haber quedado a medias; vuelva a ejecutar."

  commit="$(git -C "$raiz" log -1 --format='%h · %ci · %s')"
  printf 'Copia del sitio https://vipfahu.netlify.app\nFecha de la copia: %s\nVersión (commit de main): %s\nNo incluye los datos guardados en Supabase.\n' "$(date '+%Y-%m-%d %H:%M')" "$commit" > "$destino/COPIA.txt"
  date '+%Y-%m-%d %H:%M' > "$marca"

  echo
  echo "✔ Listo: copia en $destino (versión $commit)"
  pausa
  exit 0
}
