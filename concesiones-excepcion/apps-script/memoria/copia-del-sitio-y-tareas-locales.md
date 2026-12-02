La copia del sitio a disco externo es `copiar-sitio.command` (raíz del repo); se programa como tarea local de Claude Code de escritorio, que es un prompt y solo corre con la app abierta.

- **Pedido (2026-12-02):** «una tarea local en Code que genere una copia del sitio en SanDisk, carpeta web». El computador de la
  persona no estaba conectado a la sesión, así que no se pudo crear ni probar la tarea allí; se entregó el script y los pasos.
- **Script:** `git pull` de main + `rsync -a --delete` a `/Volumes/SanDisk Extreme/web` (o el destino que se pase), excluye lo que Netlify
  no publica (apps-script, supabase/, .git) y escribe `COPIA.txt`. Solo borra en carpetas vacías o con `.copia-vipfahu`.
  No incluye los datos de Supabase: decirlo siempre que se hable de «copia del sitio».
- **Tareas locales (doc oficial: code.claude.com/docs/en/desktop-scheduled-tasks.md):** Code ▸ Scheduled ▸ New task ▸ «Only on
  this computer», carpeta local, instrucción en lenguaje natural (no hay tipo «script»). Solo se disparan con la app abierta y el
  equipo despierto; al volver se recupera una sola ejecución perdida. Permisos de macOS sobre /Volumes: no documentados.
