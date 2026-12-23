# Mis apps

Panel personal que reúne todas las apps en una sola, en el ordenador y en el móvil.
Web: https://fau25.github.io/mis-apps/ (instalable: Chrome/Edge en el PC, «Añadir a pantalla de inicio» en el móvil).

## Cómo funciona
- Cada app se abre dentro del panel en un iframe con su ruta de fau25.github.io (misma dirección), así conserva sus datos, sesiones y service worker.
- En el ordenador: barra lateral a la izquierda y la app a la derecha. Atajos Alt+1…9 y Alt+0 (Inicio).
- En el móvil: la app ocupa toda la pantalla, con una barra fina arriba: «‹ Mis apps» vuelve (o el gesto «atrás») y ▦ (o mantener pulsado «‹ Mis apps») abre una hoja para saltar a otra app o recargar la actual.
- Arriba del Inicio, «Pendiente hoy» junta lo de Mi Día (tareas atrasadas y de hoy, eventos y cumpleaños) y los hábitos de hoy, ordenado por urgencia.
  - Las tareas se marcan con su círculo y los hábitos con su pastilla. El cambio se guarda en Mi Día o en Hábitos como si se hubiera hecho allí, y sale «Deshacer».
  - Las tareas enlazadas al calendario abren Mi Día, porque para quitarlas del calendario hace falta la app.
- Al tocar la fecha de arriba se despliega el mes (‹ › cambia de mes). Los días con algo de Mi Día (eventos, cumpleaños, tareas) van teñidos de lila, hoy en oscuro. Debajo sale lo próximo; al tocar un día, lo de ese día. Se recuerda si estaba abierto.
- «＋ Añadir» (junto al menú en el móvil y en «Pendiente hoy» en el ordenador) apunta sin abrir ninguna app:
  - una tarea en Mi Día con Hoy, Mañana, otro día o sin fecha;
  - algo en Mi Compra (si escribes «comprar …» va ahí solo);
  - o un hábito nuevo diario.
  Se guarda en los datos de esa app como si lo hubieras hecho allí, y sale «Deshacer». Debajo de los pendientes, la línea «Mañana» resume lo del día siguiente.
- **Copia de seguridad completa** (en Scripts): guarda la conexión de todas las apps (direcciones y contraseñas del panel, y la configuración de Mi Día, Mi Mascota, Mi Compra, Mis pedidos, Mis Tickets, Hábitos y Mi Gym) en un archivo cifrado con una clave que eliges (AES-GCM + PBKDF2). «Restaurar copia» la vuelve a poner en otro móvil o tras reinstalar. No lleva los datos de las apps, que vuelven solos desde Drive. «Exportar» sigue sin llevar contraseñas.
- En el móvil, las apps van plegadas en la pestaña «Apps» del menú, que abre una hoja con las 8. Si no hay pendientes que mostrar, el Inicio enseña la cuadrícula de siempre.
- Cada ficha del Inicio muestra un dato vivo de su app (tareas de hoy, hábitos hechos, cosas por comprar, próxima vacuna, próximo viaje, devoluciones, pedidos en camino). Se lee en solo lectura lo que cada app guarda en este dispositivo. Abajo se deja la zona segura del teléfono, pintada con el color de la app.
- Se mantienen cargadas las últimas apps usadas (`MAX_VIVAS`: 5 en el PC, 3 en el móvil) para volver al instante.
- `#id` en la dirección abre esa app (p. ej. `#dia`); `#scripts` abre el apartado Scripts.

## Scripts
- Lista de los scripts de cada app con su dirección y contraseña, para copiarlas.
- Se guardan **solo en cada dispositivo** (localStorage). Las direcciones de los scripts no van en este repositorio (es público) y las contraseñas nunca.
- Si una app ya está conectada en el dispositivo, el panel toma de ella la dirección de su script (nunca la contraseña).
- Exportar / Importar pasa las direcciones (sin contraseñas) de un dispositivo a otro.

## Estilo
«Índice suave» (desde la v34): papel crudo plano, tinta casi negra, letra Inter Tight ligera (incluida en `fuentes/`), filetes finos, pastillas y bloques sin degradados. Color con regla fija: melocotón para actuar, coral para lo urgente y lavanda para lo conseguido.

## Para actualizar
- Subir `VERSION` en app.js y `CACHE` en sw.js con el mismo número.
- Añadir una app: una línea en `APPS` (app.js); si tiene script, también en `SCRIPTS_INICIALES` y, si guarda su dirección en el dispositivo, en `DIR_EN_APP`.
