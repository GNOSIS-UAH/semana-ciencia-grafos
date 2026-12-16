# Soluciones (solo para el profesor)

El grafo completo se ve desde el principio. Cada flecha (salvo las cuatro gratuitas) se
**explota** resolviendo su reto, y solo se puede atacar si ya se controla el nodo del que sale.

| Reto | Dif. | Puntos | Flecha que explota | Respuesta |
|---|---|---|---|---|
| R1 La intranet | ★★ | 150 | Juan → svc_web | `Intranet#2026` (código de `/intranet/`) |
| R2 La filtración | ★ | 100 | Juan → Jorge | `madrid2024` |
| R3 Perfil público | ★★ | 150 | Juan → Marta | `toby2021` |
| R4 El pósit | ★★ | 150 | PC-RECEPCION → Raúl | `soporte2025` |
| R5 El PDF de objetivos | ★ | 100 | Jorge → PC-VENTAS-07 | `jruiz_admin` (campo `Author` de las propiedades del PDF) |
| R6 El registro de sesiones | ★★ | 150 | PC-VENTAS-07 → Ana | `08:55` |
| R7 Puertas abiertas | ★ | 100 | Soporte IT → SRV-FICHEROS | `10.0.2.15:445` (se lanza `nmap 10.0.2.0/24` en el terminal simulado; el equipo con `microsoft-ds` es el de ficheros) |
| R8 El script de copias | ★ | 100 | SRV-FICHEROS → svc_backup | `Copia2026$` |
| R9 El panel escondido | ★ | 100 | svc_web → SRV-WEB | `/admin-servidor-7f3a/` (está en `/intranet/robots.txt`; vale también la URL completa) |
| R10 Permisos heredados | ★★★ | 200 | Marta → Ana | `Gestión de Altas` (o `1147`). Cadena: marta.lopez → Recursos Humanos → Selección de Personal → Gestión de Altas. Señuelo: Administración de Cuentas (1158), que solo cuelga de Domain Admins |
| R11 Procesos en marcha | ★ | 100 | SRV-WEB → Ana | `5128` |
| R12 La copia buena | ★★ | 150 | svc_backup → Domain Admins | `20261110` |
| R13 El puesto de Pablo | ★ | 100 | PC-RECEPCION → Pablo | `Girasol#24` (pósit pegado en el frontal de la impresora; hay que hacer zoom). Señuelo: `Girasol#23`, tachada, en un pósit sobre los papeles de encima de la impresora |
| R14 Mis avisos | ★★ | 150 | svc_web → Jorge | `LIBRA-4471` (aviso 315, de Pablo a Jorge: su contraseña provisional; el de la pareja es el 318) |

Flechas gratuitas (sin reto): Juan → PC-RECEPCION, Raúl → Soporte IT, Pablo → Soporte IT, Ana → Domain Admins.

No se distinguen mayúsculas, tildes, espacios ni guiones. La pista resta 30 puntos.

Tras cada fallo en un mismo reto la espera crece: 1,5 s, 5 s, 15 s y 30 s. Las respuestas erróneas típicas tienen un mensaje de «casi» que explica el error (por ejemplo, `Copia2025$`, `4412`, `20261112` o «Recursos Humanos»). Al resolver cada reto aparece una línea de «En la vida real» con cómo se corta ese paso.

Las pistas y la solución del reto «Encuentra el camino más corto» ya no están en el código de la página: las envía el servidor solo cuando se piden o cuando toca.

## Las seis rutas

| Ruta | Saltos | Ruido | Retos |
|---|---|---|---|
| Juan → Marta → Ana → DA | **3** | 12 | R3 ★★, R10 ★★★ |
| Juan → Jorge → PC-VENTAS-07 → Ana → DA | 4 | 13 | R2 ★, R5 ★, R6 ★★ |
| Juan → svc_web → SRV-WEB → Ana → DA | 4 | 14 | R1 ★★, R9 ★, R11 ★ |
| Juan → svc_web → Jorge → PC-VENTAS-07 → Ana → DA | 5 | 15 | R1 ★★, R14 ★★, R5 ★, R6 ★★ |
| Juan → PC-RECEPCION → Raúl → Soporte IT → SRV-FICHEROS → svc_backup → DA | 6 | **8** | R4 ★★, R7 ★, R8 ★, R12 ★★ |
| Juan → PC-RECEPCION → Pablo → Soporte IT → SRV-FICHEROS → svc_backup → DA | 6 | 9 | R13 ★, R7 ★, R8 ★, R12 ★★ (trampa de la fase 2: un punto más de ruido que la de Raúl) |

**Fase 1 (menos saltos), en dos partes:**
- *Pensar* (150): marcar en el grafo la de Marta, 3 saltos, y pulsar «Es la más corta». No hace
  falta haberla explotado. Si proponen otra, se les dice que hay una más corta, sin puntos.
- *Atacar* (150): declarar cualquier ruta completa ya explotada. Todas valen lo mismo, así que
  elegir una de 4 saltos con retos fáciles en vez de la de Marta (R10 ★★★) es una buena decisión:
  es comparar saltos con dificultad, un camino con pesos, que enlaza con la fase 2.

**Fase 2 (menos ruido):** la de las copias, 6 saltos, **ruido 8** (400 puntos). Cualquier otra
ruta válida da 150.

**Fase 3 (corte con 2 flechas):** «Ana es miembro de Domain Admins» y cualquier flecha de la
cadena de copias (PC-RECEPCION → Raúl, Raúl → Soporte IT, Soporte IT → SRV-FICHEROS,
SRV-FICHEROS → svc_backup o svc_backup → Domain Admins). Las flechas que salen de Juan no se
pueden eliminar.

**Reto «Encuentra el camino más corto» (fase 2, pestaña Ruta):** grafo aparte de 8 nodos (sede de Guadalajara, de S a T).
Respuesta: **11**, por S → A → B → D → T. Trampas: la ruta de menos saltos (S → C → T) da 14 y la
voraz, siempre la flecha más barata (S → A → E → F → T), da 12; hay otras dos rutas de 12. Tres
intentos; al agotarlos se muestra la solución. 150 puntos.

## Retos extra

No son flechas del grafo: suman puntos según sus estrellas (★ 100, ★★ 150, −30 con pista) y aparecen al final de la pestaña Retos en las fases indicadas.

| Reto | Dif. | Fases | Requisito | Respuesta | Qué enseña |
|---|---|---|---|---|---|
| X2 El botón de verificar | ★ | 3 | — | `verificacion-cuentas.net` | Phishing: leer una dirección de derecha a izquierda |
| X3 La contraseña nueva de Ana | ★★ | 3 | — | `676` (26 × 26) | Longitud de las contraseñas y combinatoria |
| X4 El fondo de pantalla | ★ | 1 y 2 | controlar PC-RECEPCION (gratis desde el inicio) | `MuelleNorte88` (subir brillo y contraste) | Esteganografía |
| X5 Capas | ★★ | 1 | — | `9` (PC-RECEPCION, svc_web, Jorge, Marta; Raúl, Pablo, SRV-WEB, PC-VENTAS-07, Ana) | Búsqueda en anchura (BFS) |
| X6 Las alertas del equipo azul | ★ | 3 | — | `Ana` (alerta ALTA: Marta restablece la contraseña de Ana) | El ruido del atacante es la alerta del defensor |
| X8 El portal de clientes | ★ | 1 y 2 | — | `ORION-2207` (cambiar `rol=cliente` por `rol=admin` en la dirección) | Control de acceso roto, como la demostración de la charla |

El aviso de R14, la imagen de X4 y el portal de X8 los genera el servidor, para que la respuesta no esté en el código de la página.

Puntuación máxima: 1550 (retos de flechas) + 950 (retos extra) + 150 + 150 + 400 + 150 + 300 = 3650.

La foto de R13 (`public/puesto-pablo.jpg`, 2560×1600) es una foto real de dominio público (Wikimedia Commons, «Gfp-office-desk-area.jpg», de Good Free Photos) con los dos pósits compuestos encima: la contraseña no está como texto en ningún fichero de la página.

**Repaso final (fase 4):** el juego de cada pareja y la pantalla de clasificación muestran las tres
ideas (BFS, grafos con pesos, corte mínimo) con su ruta en el grafo y la cita de John Lambert. Sirve de guion
para el cierre.

Ideas para el cierre: Ana es un punto de estrangulamiento (tres caminos pasan por ella), y
eso justifica el modelo de niveles: una cuenta de administración del dominio no debería
iniciar sesión en equipos de usuario. Además, las cuentas de servicio con contraseñas en
scripts o en el código de una web son aristas que BloodHound encuentra constantemente. Y la
elección de ruta es justo lo que hace un atacante con BloodHound: ve todos los caminos y
escoge el que le resulta más barato.

## Créditos de las fotos

- R13, `public/puesto-pablo.jpg`: «Gfp-office-desk-area.jpg» (Good Free Photos, dominio público), con dos pósits añadidos.
- R3, `public/ig/` (recortadas, sin EXIF), todas de Wikimedia Commons:
  - `oficina.jpg`: «A coffee cup featuring intricate latte art sits on a wooden table next to an open laptop», Shixart1985, CC BY 2.0.
  - `toby.jpg`: «A dog's birthday (9160323793)», Hubert Figuière, CC BY-SA 2.0.
  - `cadiz.jpg`: «Cádiz, bonita vista del Campo del Sur desde la playa al atardecer», Puertomenesto, CC BY-SA 3.0 (recortada para quitar la fecha impresa).
  - `avatar.jpg`: «Blue coffee cup (Unsplash)», rawpixel, CC0.
