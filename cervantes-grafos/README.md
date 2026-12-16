# Los atacantes piensan en grafos · Operación Cervantes

Juego por parejas para el taller de la Semana de la Ciencia (1º de Bachillerato, UAH).
Funciona sobre Cloudflare Workers con una base de datos D1 (SQLite). Todo lo que da
puntos (respuestas, rutas y defensa) se valida en el servidor. El grafo completo se ve desde
el principio, como en BloodHound: cada flecha se explota resolviendo su reto, y cada pareja
elige qué ruta atacar.

| URL | Para quién |
|---|---|
| `/` | Alumnos: inicio de sesión, juego |
| `/admin` | Profesor: preregistro, control de fases, pausa, estado de cada pareja, actividad en directo |
| `/ranking` | Proyector: clasificación en tiempo real (pública, de solo lectura) |
| `/ciudad/` | La otra charla, «La ciudad conectada», y su juego (`/ciudad/#jugar`) |
| `/ciudad/ranking` | Proyector: clasificación de ese juego, por misión y código de partida. Con `#admin` se pueden borrar equipos (pide la contraseña de `/admin`) |

## Desplegar en Cloudflare (unos 10 minutos)

Requisitos: Node 18 o superior y una cuenta gratuita de Cloudflare.

```bash
npm install
npx wrangler login                                  # abre el navegador para autorizar
npx wrangler d1 create cervantes-grafos             # copia el database_id que devuelve…
#   …y pégalo en wrangler.toml, en database_id
npm run db:remote                                   # crea las tablas en D1
npx wrangler secret put ADMIN_PASSWORD              # contraseña del panel /admin
npm run deploy                                      # publica en https://cervantes-grafos.<tu-subdominio>.workers.dev
```

Si quieres un dominio propio (por ejemplo `grafos.threatinteluah.com`), añádelo en
Cloudflare → Workers → cervantes-grafos → Settings → Domains & Routes.

## Probar en local

```bash
npm install
cp .dev.vars.example .dev.vars     # define ADMIN_PASSWORD para local
npm run db:local
npm run dev                        # http://localhost:8787
```

## El día del taller

1. **Antes**: en `/admin` → *Preregistro de parejas*, crea tantas parejas como puestos haya.
   Las contraseñas solo se ven en ese momento: pulsa **Imprimir tarjetas** y recórtalas.
   Si una se pierde, usa el menú `⋯` de la pareja → *Nueva contraseña*.
2. Las parejas entran en `/` y eligen su nombre. Se quedan en la sala de espera, y `/ranking` muestra quién está conectado.
3. Proyecta `/ranking` y controla la partida desde `/admin`:
   **1 · Saltos** (25'), **2 · Sigilo** (15'), **3 · Defensa** (10'), **Terminar**.
   Los cronómetros son orientativos: las fases solo cambian cuando tú pulsas el botón.
   **Pausar** congela el juego y el cronómetro en todas las pantallas.
4. Para volver a jugar con otro grupo: **Reiniciar partida** borra el progreso y conserva las parejas.
   Para empezar desde cero, ejecuta `npm run db:remote` (borra también las parejas).

Las pantallas se actualizan cada 3 segundos. Con 15-20 parejas, el consumo queda muy por debajo
de los límites del plan gratuito de Workers y D1.

## Puntuación

| Concepto | Puntos |
|---|---|
| Cada reto (12, uno por flecha) | ★ 100, ★★ 150, ★★★ 200 (30 menos si se usa la pista) |
| Fase 1, pensar: identificar la ruta más corta (no hace falta explotarla) | 150 |
| Fase 1, atacar: declarar cualquier ruta completa ya explotada | 150 |
| Ruta de la fase 2: la más silenciosa / válida | 400 / 150 |
| Reto de Dijkstra de la fase 2 (grafo aparte, 3 intentos) | 150 |
| Defensa de la fase 3 | 300 |

Los empates se deshacen a favor de quien alcanzó antes esa puntuación.

## Estructura

```
src/game.js      grafo, respuestas, puntos y algoritmos (BFS, Dijkstra, corte)
src/worker.js    API REST y sesiones
schema.sql       tablas D1
public/          index.html (juego), admin.html, ranking.html
src/ciudad.js    clasificación del juego de «La ciudad conectada» (/api/ciudad/*): repite cada
                 partida con el motor de public/ciudad/ y guarda los puntos en la tabla
                 `ciudad_partidas`, que se crea sola y no se borra con `npm run db:remote`
public/ciudad/   «La ciudad conectada» (charla IoT de MESH). No editar aquí: se copia desde
                 ../../../MESH/SemanaCienca-IoT con `npm run deploy` de ese proyecto, que
                 borra y rehace esta carpeta y despliega este Worker. El Worker importa de
                 aquí sim.js, ciudad.js y partida.js: sin esta carpeta no compila.
```

Para cambiar retos o respuestas: el texto está en `public/index.html` (constante `CH`) y
las respuestas aceptadas en `src/game.js` (constante `CHALLENGES`).

## Notas de seguridad

- Contraseñas de las parejas: PBKDF2-SHA256 con sal (5.000 iteraciones, para no superar
  el límite de CPU del plan gratuito). Son credenciales de un solo uso para un taller.
- Bloqueo de 1 minuto tras 8 intentos fallidos de inicio de sesión, y 1,5 s de espera
  tras cada respuesta incorrecta para frenar la fuerza bruta.
- El reto 1 deja a propósito una contraseña en el código de la página: forma parte del juego.
