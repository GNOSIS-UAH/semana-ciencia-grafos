<!-- Slide number: 1 -->
Semana de la Ciencia 2026 · Universidad de Alcalá
Los atacantes piensan en grafos
Teoría de grafos aplicada a la ciberseguridad
Enrique de la Hoz

### Notes:
[0:00 – 0:30] Presentación.

Buenos días. Soy Enrique de la Hoz, profesor de la Universidad de Alcalá. Durante la próxima hora y media vais a ser hackers, pero hackers con permiso: un equipo contratado por una empresa para descubrir por dónde podrían atacarla.

Antes de jugar, media hora para daros las herramientas. Y la herramienta principal no es un programa: son las matemáticas, en concreto una parte que se llama teoría de grafos.

<!-- Slide number: 2 -->
1 · Por qué importa
¿Cómo entraríais en una empresa?
Lo que imaginamos
Casi nunca se entra «por la puerta principal».
atacar el servidor de frente
Fuera
Dentro
Se encadenan pasos pequeños: un correo, una contraseña, un permiso de más. Cada uno parece inofensivo. Juntos llegan al centro.
Lo que pasa de verdad
Fuera
correo
contraseña
permiso
Dentro
2

### Notes:
[0:30 – 2:00] Gancho.

Pregunta a la sala y deja que contesten: si tuvierais que entrar en los ordenadores de una empresa, ¿cómo lo haríais?

Suelen salir respuestas de película: «adivinar la contraseña del jefe», «un virus», «atacar el servidor». Recógelas.

La realidad es menos espectacular y más interesante. Casi nunca se entra de frente. Se entra por algo pequeño: un correo que alguien abre, una contraseña apuntada donde no debía, un permiso que alguien dio hace años y nadie quitó. Cada paso, por separado, no parece grave. El problema es que se pueden encadenar. Y lo que vamos a aprender hoy es a ver esas cadenas.

Transición: antes de hablar de grafos, cinco minutos para saber quién ataca, quién defiende y por dónde se suele entrar.

<!-- Slide number: 3 -->
2 · Ciberseguridad en cinco minutos
Dos bandos
Atacantes
Defensores
quiénes son y qué buscan
qué hacen
Dinero
Ciberdelincuentes: secuestran datos y piden un rescate.
Prevenir
Contraseñas fuertes, actualizaciones y los permisos justos.
Secretos
Espías, a veces de otros países: roban información.
Detectar
Alarmas y registros que avisan de lo raro.
Ruido
Activistas: quieren llamar la atención.
Responder
Cortar el ataque y recuperar lo perdido.
Equipo rojo
Ataca con permiso, para encontrar los fallos antes que los malos.
Equipo azul
Defiende la empresa cada día: prevenir, detectar y responder.
3

### Notes:
[2:00 – 3:30] Dos bandos.

Atacantes: no son el chico de la sudadera con capucha. Hoy la mayoría son organizaciones que buscan dinero: entran, cifran los datos de la empresa y piden un rescate para devolverlos (ransomware). También hay espías, a veces pagados por otros países, que buscan secretos, y activistas que quieren llamar la atención.

Defensores: su trabajo tiene tres partes. Prevenir (contraseñas fuertes, actualizar, dar a cada uno solo los permisos que necesita), detectar (vigilar alarmas y registros para notar lo raro) y responder (cortar el ataque y recuperar).

En las empresas, estos dos papeles tienen nombre:
- Equipo rojo (red team): profesionales contratados para atacar a la empresa con permiso, como lo haría un atacante real, y contar luego qué fallos han encontrado.
- Equipo azul (blue team): quienes defienden la empresa día a día.
(Cuando trabajan juntos, compartiendo lo que aprenden, se habla de equipo morado, purple team.)

Hoy vais a ser primero equipo rojo y, al final del juego, equipo azul.

<!-- Slide number: 4 -->
2 · Ciberseguridad en cinco minutos
Por dónde se suele entrar
![Credenciales robadas](icono n-76)
![Vulnerabilidades](icono n-82)
![Phishing](icono n-88)
22 %
20 %
16 %
Credenciales robadas
Vulnerabilidades
Phishing
Contraseñas filtradas, repetidas en varias webs o fáciles de adivinar.
Fallos de un programa que nadie ha actualizado.
Engañar a una persona para que dé su contraseña o abra algo.
Y hay más: un USB que alguien conecta, o un proveedor con acceso a la empresa.
Vía de entrada inicial en más de 12.000 brechas analizadas. Fuente: Verizon, Data Breach Investigations Report 2025.
4

### Notes:
[3:30 – 5:00] Por dónde se entra.

Cada año la empresa Verizon analiza miles de ataques reales y cuenta por dónde empezaron. En su informe de 2025 (más de 12.000 brechas), las tres vías más habituales fueron:
- Credenciales robadas (22 %): contraseñas que se filtraron de otra web, que la gente repite en todas partes o que son fáciles de adivinar. Pregunta: ¿quién usa la misma contraseña en más de un sitio? (Se levantan muchas manos.) Ese es el problema.
- Explotar vulnerabilidades (20 %): fallos en programas que nadie ha actualizado. Ahora vemos qué es un exploit.
- Phishing (16 %): engañar a una persona. Lo vemos en la siguiente.

Fijaos en que dos de las tres no atacan a la máquina, sino a las personas o a sus contraseñas.

En el juego, Lucía, la becaria, es el ejemplo de la primera vía: su contraseña apareció en una filtración.

Fuente: Verizon, 2025 Data Breach Investigations Report (datos de noviembre de 2023 a octubre de 2024). https://www.verizon.com/business/resources/reports/dbir/
Nota: los porcentajes se refieren a las brechas en las que se pudo identificar la vía de entrada inicial.

<!-- Slide number: 5 -->
2 · Ciberseguridad en cinco minutos
Phishing: pescar contraseñas
Un mensaje que se hace pasar por alguien de confianza para robarte la contraseña o hacer que abras algo.
Remitente raro
«vesubi0», con un cero. Se parece, pero no es.
1
De:  Soporte Vesubio <soporte@vesubi0.example>
1
Asunto:  URGENTE: tu cuenta se bloqueará hoy
2
Prisa y miedo
«Urgente», «hoy», «bloqueada»: quieren que no pienses.
2
Hola, Irene: hemos detectado un acceso extraño a tu cuenta. Si no confirmas tu contraseña antes de las 18:00, quedará bloqueada.
3
Te pide la contraseña
Ningún servicio de verdad te la pide por correo.
3
Confirmar contraseña
4
Un enlace trampa
Lleva a una web falsa que copia la auténtica.
4
http://vesubi0-login.example/acceso
5

### Notes:
[5:00 – 6:15] Phishing.

Viene de «fishing», pescar: el atacante lanza un anzuelo y espera a que alguien pique. Puede llegar por correo, por SMS (smishing) o por mensajería.

Este correo es inventado (la empresa y el dominio .example no existen). Buscad las cuatro trampas:
1. El remitente: «vesubi0», con un cero en vez de una o. Se parece mucho, pero no es.
2. Prisa y miedo: «urgente», «hoy», «bloqueada». La prisa es para que no penséis.
3. Os piden la contraseña. Ningún servicio legítimo os la va a pedir por correo.
4. El botón lleva a una web falsa que copia la de verdad. Si pasáis el ratón por encima del enlace, sin pulsar, veréis la dirección real.

Si Irene pica y escribe su contraseña, el atacante ya tiene el primer nodo del grafo. A partir de ahí empieza a saltar.

Pregunta rápida: ¿os ha llegado alguna vez un mensaje así? (Paquetes de Correos que no esperabais, el banco, Netflix…)

<!-- Slide number: 6 -->
2 · Ciberseguridad en cinco minutos
Vulnerabilidad, exploit y parche
![Vulnerabilidad](icono n-123)
![Exploit](icono n-130)
![Parche](icono n-137)
Vulnerabilidad
Exploit
Parche
Un fallo en un programa que permite hacer algo que no debería.
El programa que aprovecha ese fallo para entrar o tomar el control.
La actualización que corrige el fallo. Por eso hay que actualizar.
Una cerradura que se abre con un clip.
El clip, ya doblado y listo.
Cambiar la cerradura.
WannaCry, 2017
Un exploit para un fallo de Windows que ya tenía parche desde hacía dos meses. Más de 200.000 ordenadores en 150 países, entre ellos hospitales del Reino Unido.
6

### Notes:
[6:15 – 7:30] Vulnerabilidad, exploit y parche.

Tres palabras que van juntas:
- Vulnerabilidad: un fallo en un programa. Los programas los escriben personas y tienen errores; algunos permiten hacer cosas que no deberían, como entrar sin contraseña. Es como una cerradura que se abre con un clip.
- Exploit (del inglés «explotar», aprovechar): el programa o la técnica que aprovecha ese fallo. Es el clip ya doblado.
- Parche: la actualización que arregla el fallo. Es cambiar la cerradura. Por eso es tan importante actualizar el móvil y el ordenador.

Caso real: WannaCry, mayo de 2017. Era un ransomware que usaba un exploit llamado EternalBlue para un fallo de Windows. Microsoft había publicado el parche dos meses antes (14 de marzo de 2017), pero muchísimos ordenadores no se habían actualizado. Afectó a más de 200.000 ordenadores en unos 150 países; en el Reino Unido, parte de la sanidad pública (NHS) tuvo que cancelar citas y operaciones.

Enlace con el juego: cuando hablemos de «explotar una flecha», usamos la palabra en este sentido. Cada flecha es un fallo, y vosotros tendréis que aprovecharlo.

Fuentes:
- Microsoft Security Bulletin MS17-010, 14 de marzo de 2017. https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010
- Europol, declaraciones del 14 de mayo de 2017 (más de 200.000 víctimas en al menos 150 países).
- National Audit Office (Reino Unido), «Investigation: WannaCry cyber attack and the NHS», abril de 2018.

<!-- Slide number: 7 -->
2 · Ciberseguridad en cinco minutos
Un caso real: Target, 2013
phishing
su contraseña
salto al interior
malware en cajas
![Atacantes](icono a-157)
![Empresa de](icono b-161)
![Portal de](icono c-165)
![Red interna](icono d-169)
![Cajas](icono e-173)
Atacantes
Empresa de
climatización (proveedor)
Portal de
proveedores de Target
Red interna
de Target
Cajas
registradoras
40 millones
Nadie atacó las cajas de frente. Entraron por la empresa que mantenía la climatización, y desde ahí fueron saltando.
de tarjetas robadas, en plena campaña de Navidad.
Fuente: Senado de EE. UU., «A “Kill Chain” Analysis of the 2013 Target Data Breach», 2014
7

### Notes:
[7:30 – 9:00] Caso real.

Target es una de las cadenas de grandes almacenes más grandes de Estados Unidos. En noviembre y diciembre de 2013, en plena campaña de Navidad, robaron los datos de unos 40 millones de tarjetas de crédito y débito (y datos personales de unos 70 millones de clientes).

¿Cómo? No atacaron las cajas directamente:
1. Phishing: enviaron un correo con malware a una pequeña empresa de climatización (Fazio Mechanical) que trabajaba para Target.
2. Ese malware les dio la contraseña que la empresa usaba para entrar en el portal de proveedores de Target (facturas, contratos).
3. Desde esa zona poco importante consiguieron moverse hacia la red interna.
4. Llegaron a las cajas registradoras e instalaron un programa que copiaba los datos de las tarjetas.

Fijaos en que aparecen las vías que acabamos de ver: phishing, una credencial robada y entrar por un proveedor. Ningún paso era espectacular. Fue una cadena. Y una cadena de pasos «A me lleva a B, B me lleva a C» es exactamente lo que en matemáticas llamamos un camino en un grafo.

Fuentes (verificables):
- U.S. Senate Committee on Commerce, Science and Transportation, Majority Staff Report, «A “Kill Chain” Analysis of the 2013 Target Data Breach», 26 de marzo de 2014. https://www.commerce.senate.gov/2014/3/rockefeller-staff-report-details-target-s-missed-opportunities-to-stop-massive-data-breach
- Brian Krebs, «Target Hackers Broke in Via HVAC Company», Krebs on Security, 5 de febrero de 2014. https://krebsonsecurity.com/2014/02/target-hackers-broke-in-via-hvac-company/
Nota: el informe del Senado reconoce que el detalle completo dependía de la investigación forense de Target; el relato de los cuatro pasos es el que da el propio informe.

<!-- Slide number: 8 -->
2 · Ciberseguridad en cinco minutos
Una frase para guardar
«Los defensores piensan en listas. Los atacantes piensan en grafos. Mientras sea así, ganarán los atacantes.»
John Lambert, Microsoft, 2015
Lista
Grafo
¿Por qué ganan los que piensan en grafos?
PC-01
PC-02
Servidor de ficheros
Guardad la pregunta. Al acabar el juego tendréis la respuesta.
Cuenta de Irene
Grupo Encargados
8

### Notes:
[9:00 – 10:00] La frase de Lambert.

John Lambert dirige el centro de inteligencia de amenazas de Microsoft. En 2015 escribió esta frase, que hoy es casi un lema en ciberseguridad.

Un defensor suele tener una lista: estos son mis ordenadores, estos mis servidores, estas mis cuentas. Va uno por uno, poniendo parches. Un atacante no ve una lista: ve cómo están conectadas las cosas. Le da igual que un ordenador sea poco importante si desde él se llega a otro que sí lo es.

No la expliques más. Déjala como pregunta: ¿por qué ganan los que piensan en grafos? El juego termina con esta misma frase, y para entonces la habrán vivido.

Fuente: John Lambert, «Defenders think in lists. Attackers think in graphs. As long as this is true, attackers win.», blog «Defender Mindset» (Microsoft TechNet), 26 de abril de 2015. Archivo: https://learn.microsoft.com/en-us/archive/blogs/johnla/defenders-think-in-lists-attackers-think-in-graphs-as-long-as-this-is-true-attackers-win

<!-- Slide number: 9 -->
3 · Qué es un grafo
Un grafo: puntos y líneas
Norte
Universidad
Estadio
Nodo
cada estación
Arista
cada tramo que une dos estaciones
Plaza
Hospital
Con eso ya podemos preguntar: ¿cómo llego de aquí a allí?
Mercado
Catedral
9

### Notes:
[10:00 – 11:00] Qué es un grafo.

Un grafo es lo más sencillo del mundo: puntos unidos por líneas. A los puntos los llamamos nodos (o vértices) y a las líneas, aristas.

El ejemplo de siempre es el plano del metro. A nadie le importa la forma real del túnel ni cuántos metros mide: solo importa qué estación está unida con cuál. Eso es un grafo. (Este metro es inventado.)

Señala la Plaza (nodo, en lima) y el tramo Plaza–Universidad (arista, en lima).

Otros grafos que usáis todos los días: los mapas del GPS (cruces y calles), las redes sociales (personas y amistades), internet (páginas y enlaces).

<!-- Slide number: 10 -->
3 · Qué es un grafo
La dirección importa
Ser amigos
Seguir en una red social
amigos
sigue a
Sara
Hugo
Sara
Hugo
![Sara](icono a-247)
![Hugo](icono b-251)
![Sara](icono a-258)
![Hugo](icono b-262)
Si Sara es amiga de Hugo, Hugo es amigo de Sara. La línea no tiene flecha.
Sara sigue a Hugo, pero Hugo no tiene por qué seguir a Sara. Es un grafo dirigido.
En una empresa, igual: «Sara es administradora del PC» no es lo mismo que «el PC es administrador de Sara».
10

### Notes:
[11:00 – 12:00] Grafos dirigidos.

A veces la relación va en los dos sentidos: si Sara es amiga de Hugo, Hugo es amigo de Sara. Se dibuja con una línea sin flecha.

Pero en Instagram o TikTok seguir a alguien no es recíproco: tú sigues a un famoso y él no te sigue a ti. Ahí la arista tiene flecha. Es un grafo dirigido.

Pregunta rápida: ¿el grafo de WhatsApp (tener el número de alguien) es dirigido o no? (Dirigido: yo puedo tener tu número sin que tú tengas el mío.)

En seguridad casi todo es dirigido. Que Sara sea administradora de un ordenador significa que Sara puede hacer lo que quiera en ese ordenador. Al revés no tiene ningún sentido. En el juego todas las aristas serán flechas, y hay que leerlas en su sentido.

<!-- Slide number: 11 -->
3 · Qué es un grafo
Camino y saltos
Norte
Universidad
Estadio
Un camino es una sucesión de tramos de un sitio a otro.
3 saltos
Mercado → Plaza → Universidad → Estadio
Plaza
Hospital
4 saltos
por Catedral y Hospital
Saltos: cuántas aristas tiene el camino.
Mercado
Catedral
11

### Notes:
[12:00 – 13:30] Camino y número de saltos.

Un camino es ir de un nodo a otro siguiendo aristas. Para ir de Mercado a Estadio hay varios caminos. Pregunta: ¿cuántas paradas hay por el de arriba? ¿Y por el de abajo?

Mercado → Plaza → Universidad → Estadio: 3 saltos. Por Catedral y Hospital: 4 saltos.

A cada arista que recorremos la llamamos salto. Contar saltos es la primera forma de medir lo largo que es un camino, y es lo primero que vais a hacer en el juego.

Transición: ahora cambiamos el metro por una empresa.

<!-- Slide number: 12 -->
4 · El grafo de una empresa
Qué hay en el grafo de una empresa
![Persona](icono n-303)
![Equipo](icono n-308)
![Servidor](icono n-313)
![Grupo](icono n-318)
![Cuenta de servicio](icono n-323)
Persona
Equipo
Servidor
Grupo
Cuenta de servicio
Cada empleado tiene su cuenta: Irene, la cajera.
El portátil de Irene o la tablet de la caja.
Un ordenador que da servicio a todos: pedidos, ficheros…
Lo que puede el grupo lo pueden todos sus miembros.
La cuenta de un programa, no de una persona: svc_pedidos.
Dominio
Todos los usuarios, grupos y equipos de la empresa, gestionados desde un mismo sitio.
Domain Admins
El grupo que manda en todo el dominio. Llegar hasta él es controlar la empresa: es el objetivo.
12

### Notes:
[13:30 – 15:00] Los nodos de una empresa.

Pensad en una empresa inventada: Pizzerías Vesubio. ¿Qué cosas hay en su red?
- Personas: cada empleado tiene su usuario y su contraseña.
- Equipos: portátiles, ordenadores, la tablet de la caja.
- Servidores: ordenadores que no usa nadie en concreto y dan servicio a todos.
- Grupos: en vez de dar permisos persona a persona, se dan a un grupo (Encargados) y todos sus miembros los heredan.
- Cuentas de servicio: cuentas que no son de una persona sino de un programa (el que gestiona los pedidos, el que hace copias de seguridad). Suelen tener muchos permisos y una contraseña que nadie cambia en años. Por eso a los atacantes les encantan. Sus nombres suelen empezar por svc_.

Dos palabras más, solo con una frase:
- Dominio: el conjunto de usuarios, grupos y equipos de una empresa que se gestionan desde un mismo sitio.
- Domain Admins: el grupo de administradores del dominio. Quien está en él puede hacer cualquier cosa en cualquier equipo. Es la meta de cualquier atacante, y será la vuestra.

En el juego veréis estos mismos cinco dibujos para cada tipo de nodo.

<!-- Slide number: 13 -->
4 · El grafo de una empresa
Las flechas dicen quién puede qué
Pablo
encargado
Encargados
grupo
SRV-PEDIDOS
servidor
![Pablo](icono pab-350)
![Encargados](icono enc-358)
![SRV-PEDIDOS](icono srv-362)
es miembro de
es administrador de
conoce la contraseña de
puede cambiar la contraseña de
tiene una sesión abierta de
![Irene](icono ire-346)
Irene
cajera
![Nora](icono nor-354)
![svc_horarios](icono svc-366)
Nora
informática
svc_horarios
cuenta de servicio
Se leen en su dirección: origen, verbo, destino. Si controláis el origen, podéis intentar llegar al destino.
13

### Notes:
[15:00 – 16:30] Las aristas de una empresa.

Ahora, las flechas. Cada flecha es una frase con sujeto, verbo y complemento. Leedlas en voz alta conmigo:
- Irene conoce la contraseña de Pablo (se la dijo un día para que le cubriera un turno).
- Pablo es miembro del grupo Encargados.
- Encargados es administrador del servidor SRV-PEDIDOS.
- En SRV-PEDIDOS hay una sesión abierta de la cuenta svc_horarios: quien controla ese servidor puede actuar como esa cuenta.
- Nora, de informática, puede cambiar la contraseña de Pablo.

La idea clave: si yo controlo el nodo de donde sale una flecha, puedo intentar «saltar» al nodo al que llega. Si soy Irene, puedo llegar a ser Pablo. Si soy Pablo, soy Encargados. Y así sucesivamente.

Estas son las mismas etiquetas que veréis en el juego. Fijaos en que la flecha de «es miembro de» es casi gratis: si eres Pablo, ya eres del grupo.

<!-- Slide number: 14 -->
4 · El grafo de una empresa
BloodHound: el grafo, dibujado por una máquina
Un programa que lee los usuarios, grupos, equipos y permisos de una empresa, dibuja el grafo y busca caminos hasta Domain Admins.
Esquema inspirado en BloodHound (no es una captura)
Ruta más corta a Domain Admins
HasSession
![EQUIPO-07](icono p-394)
![GRUPO-IT](icono g-402)
AdminTo
MemberOf
EQUIPO-07
GRUPO-IT
Lo usan los atacantes
para encontrar el camino más corto.
![USUARIO](icono u-390)
![DOMAIN ADMINS](icono d-410)
Y los defensores
para encontrarlo antes y cortarlo.
USUARIO
DOMAIN ADMINS
![ADMIN-2](icono a-398)
![SERVIDOR](icono v-406)
Creado por Andy Robbins, Rohan Vazarkar y Will Schroeder. Presentado en DEF CON 24 (2016).
ADMIN-2
SERVIDOR
14

### Notes:
[16:30 – 18:00] BloodHound.

En una empresa real no hay 6 nodos: hay miles de personas, miles de ordenadores y cientos de miles de permisos. Nadie puede dibujar eso a mano.

BloodHound es un programa gratuito que lo hace solo: pregunta a la red de la empresa quién es miembro de qué, quién tiene sesión dónde y quién administra qué, construye el grafo y responde a preguntas como «¿cuál es el camino más corto desde este usuario hasta Domain Admins?». Las flechas tienen nombres en inglés: AdminTo (es administrador de), HasSession (tiene una sesión abierta de), MemberOf (es miembro de)… Son las mismas que veréis en el juego, traducidas.

Lo crearon tres investigadores (Andy Robbins, Rohan Vazarkar y Will Schroeder) y lo presentaron en 2016 en DEF CON, el congreso de hackers más famoso del mundo. Su charla se llamaba «Six Degrees of Domain Admin», un guiño a los «seis grados de separación».

Lo importante: lo usan los dos bandos. Los equipos rojos y los atacantes, para encontrar el camino. Los defensores, para encontrarlo antes que ellos y cortarlo. Es la frase de Lambert hecha programa.

El dibujo de la derecha es un esquema propio con el estilo de BloodHound (nodos con iconos, flechas con nombre y la ruta resaltada), no una captura real. Si quieres enseñar la herramienta de verdad, su documentación oficial tiene capturas: https://bloodhound.specterops.io

Fuentes:
- DEF CON 24 (agosto de 2016), «Six Degrees of Domain Admin – Using Graph Theory to Accelerate Red Team Operations», Robbins, Vazarkar y Schroeder.
- Repositorio oficial (SpecterOps): https://github.com/SpecterOps/BloodHound

<!-- Slide number: 15 -->
5 · Tres ideas
Idea 1: el camino con menos saltos
TABLET-CAJA
Nora
informática
Domain Admins
Capa 1
![TABLET-CAJA](icono T-429)
![Nora](icono N-441)
![Domain Admins](icono D-457)
Desde Irene, ¿adónde llego con un solo salto? A la tablet y a Pablo.
1
0
![Irene](icono I-423)
Irene
cajera
1
![Pablo](icono P-435)
![Encargados](icono G-445)
![SRV-PEDIDOS](icono S-449)
![svc_horarios](icono K-453)
Explorar por capas se llama búsqueda en anchura (BFS).
Pablo
encargado
Encargados
SRV-PEDIDOS
svc_horarios
15

### Notes:
[18:00 – 18:30] Idea 1: búsqueda en anchura (BFS). Tres diapositivas seguidas.

Primera pregunta que nos haremos en el juego: ¿cuál es el camino con menos saltos desde donde estoy hasta Domain Admins?

En un grafo pequeño se ve a ojo. En uno grande hace falta un método, y el más sencillo es explorar por capas, como las ondas cuando tiras una piedra al agua.

Capa 0: Irene, donde empezamos. Capa 1: todo lo que alcanzo con un salto: la tablet y Pablo. Les ponemos un 1.

<!-- Slide number: 16 -->
5 · Tres ideas
Idea 1: el camino con menos saltos
TABLET-CAJA
Nora
informática
Domain Admins
Capa 2
![TABLET-CAJA](icono T-479)
![Nora](icono N-491)
![Domain Admins](icono D-511)
Desde la capa 1, solo lo nuevo: Nora y el grupo Encargados. Lo que ya he visto no se vuelve a contar.
1
2
0
![Irene](icono I-473)
Irene
cajera
2
1
![Pablo](icono P-485)
![Encargados](icono G-497)
![SRV-PEDIDOS](icono S-503)
![svc_horarios](icono K-507)
Explorar por capas se llama búsqueda en anchura (BFS).
Pablo
encargado
Encargados
SRV-PEDIDOS
svc_horarios
16

### Notes:
[18:30 – 19:00] Capa 2: desde los nodos de la capa 1, ¿qué hay nuevo? Desde la tablet, Nora. Desde Pablo, Nora (ya la tengo, no la cuento dos veces) y el grupo Encargados. Les ponemos un 2.

Pregunta a la sala: ¿qué saldrá en la capa 3?

<!-- Slide number: 17 -->
5 · Tres ideas
Idea 1: el camino con menos saltos
TABLET-CAJA
Nora
informática
Domain Admins
Capa 3
3
![TABLET-CAJA](icono T-533)
![Nora](icono N-545)
![Domain Admins](icono D-567)
Aparece Domain Admins. El camino más corto tiene 3 saltos, y no ha hecho falta probar todos los caminos.
1
2
0
![Irene](icono I-527)
Irene
cajera
2
3
1
![Pablo](icono P-539)
![Encargados](icono G-551)
![SRV-PEDIDOS](icono S-557)
![svc_horarios](icono K-563)
Explorar por capas se llama búsqueda en anchura (BFS).
Pablo
encargado
Encargados
SRV-PEDIDOS
svc_horarios
17

### Notes:
[19:00 – 19:30] Capa 3: desde Nora llego a Domain Admins, y desde Encargados a SRV-PEDIDOS. En cuanto Domain Admins aparece en una capa, ya sé la respuesta: 3 saltos, por ejemplo Irene → TABLET-CAJA → Nora → Domain Admins.

Este método se llama búsqueda en anchura (en inglés, BFS). Lo bueno es que garantiza el camino de menos saltos sin tener que probar todos los caminos posibles, que en una empresa real serían millones.

En la fase 1 del juego tendréis que encontrar así la ruta más corta. Ojo: la más corta no siempre será la más fácil de atacar.

<!-- Slide number: 18 -->
5 · Tres ideas
Idea 2: no todos los saltos valen lo mismo
TABLET-CAJA
Nora
informática
Domain Admins
Cada flecha tiene un ruido: lo que llama la atención del equipo de seguridad.
6
5
![TABLET-CAJA](icono T-616)
![Nora](icono N-624)
![Domain Admins](icono D-640)
4
3 saltos
ruido 4 + 6 + 5 = 15
9
2
![Irene](icono I-612)
5 saltos
ruido 1+1+2+1+2 = 7
Irene
cajera
1
1
2
1
![Pablo](icono P-620)
![Encargados](icono G-628)
![SRV-PEDIDOS](icono S-632)
![svc_horarios](icono K-636)
El camino más corto ya no es el de menos saltos.
Pablo
encargado
Encargados
SRV-PEDIDOS
svc_horarios
18

### Notes:
[19:30 – 20:45] Idea 2: grafos con pesos.

Contar saltos supone que todos los saltos valen lo mismo. En la vida real no es así. Si vais de casa al instituto, no os importa cuántas calles cruzáis sino cuánto tardáis: cada calle tiene un «peso» distinto.

En seguridad el peso que nos importa es el ruido: lo que llama la atención del equipo de seguridad. Cambiar la contraseña de alguien hace mucho ruido (9): esa persona no podrá entrar y llamará a informática. Usar que Pablo ya es del grupo Encargados apenas hace ruido (1).

El camino de 3 saltos suma 4 + 6 + 5 = 15. El de abajo tiene 5 saltos, pero suma 1 + 1 + 2 + 1 + 2 = 7. Un atacante que no quiere que lo pillen prefiere el de abajo, aunque sea más largo.

Cuando las flechas tienen peso, el camino «más corto» es el que menos suma, no el que menos saltos tiene. En un grafo pequeño se puede mirar a ojo, pero en uno grande hay demasiadas combinaciones. Para eso hay un algoritmo: Dijkstra.

<!-- Slide number: 19 -->
5 · Tres ideas
Dijkstra: la receta
1
Apunta 0 junto al origen e ∞ junto a los demás.
El truco
Un nodo marcado ya no cambia nunca: su número es el ruido mínimo para llegar a él.
 
Edsger Dijkstra la ideó en 1956 en unos veinte minutos, tomando café en una terraza de Ámsterdam.
2
Elige el nodo sin visitar con el número más pequeño y márcalo.
3
Para cada flecha que sale de él: si «su número + el peso de la flecha» es menor que lo apuntado en el destino, apunta el nuevo valor.
4
Repite hasta llegar al destino.
19

### Notes:
[20:45 – 21:30] La receta de Dijkstra.

Esta es la receta tal cual la tendréis en el juego. Leedla conmigo. No hay fórmulas: solo apuntar números al lado de los nodos y quedarse con el más pequeño.

La idea de fondo: vamos «fijando» nodos de menor a mayor distancia. Cuando un nodo es el más barato de los que quedan, ya no hay forma de llegar a él más barato por otro sitio (porque todos los pesos son positivos), así que su número es definitivo.

Anécdota (verificable): Dijkstra contó que lo inventó en unos veinte minutos, en 1956, sentado en la terraza de un café de Ámsterdam con su prometida, sin papel ni lápiz. Fuente: T. J. Misa y P. L. Frana, «An interview with Edsger W. Dijkstra», Communications of the ACM, 53(8), 2010, pp. 41-47.

Vamos a hacerlo paso a paso con un ejemplo. Si quieres que participen, pide que lo copien en un papel y lo hagan a la vez.

<!-- Slide number: 20 -->
5 · Tres ideas
Dijkstra, paso a paso
∞
∞
Paso 1
P
R
2
Apuntamos 0 junto al origen, O, e ∞ junto a los demás. Todavía no sabemos llegar a ningún sitio.
2
1
O
X
0
∞
4
7
1
Q
∞
Lima: nodo marcado (su número ya no cambia).
20

### Notes:
[21:30 – 22:00] Dijkstra paso a paso (cinco diapositivas).

Queremos ir de O a X haciendo el menor ruido posible. Paso 1 de la receta: 0 junto a O (estar en O no cuesta nada) e infinito junto a los demás, porque aún no sabemos llegar.

Pregunta antes de empezar: a ojo, ¿qué camino elegiríais? Mucha gente dice O → Q → X porque son solo 2 saltos. Apuntad su ruido: 7 + 1 = 8. Vamos a ver si Dijkstra encuentra algo mejor.

<!-- Slide number: 21 -->
5 · Tres ideas
Dijkstra, paso a paso
2
∞
Pasos 2 y 3
P
R
2
El más pequeño sin marcar es O (0). Lo marcamos.
O → P: 0 + 2 = 2. Apuntamos 2.
O → Q: 0 + 7 = 7. Apuntamos 7.
2
1
O
X
0
∞
4
7
1
Q
7
Lima: nodo marcado (su número ya no cambia).
21

### Notes:
[22:00 – 22:30] El nodo sin marcar con el número más pequeño es O, con 0. Lo marcamos (en lima).

Miramos sus flechas: a P con peso 2 → 0 + 2 = 2, menor que infinito, apuntamos 2. A Q con peso 7 → 7, apuntamos 7.

<!-- Slide number: 22 -->
5 · Tres ideas
Dijkstra, paso a paso
2
4
Repetimos
P
R
2
Ahora el más pequeño es P (2). Lo marcamos.
P → Q: 2 + 4 = 6, menor que 7: tachamos y apuntamos 6.
P → R: 2 + 2 = 4.
2
1
O
X
0
∞
4
7
1
Q
7 6
Lima: nodo marcado (su número ya no cambia).
22

### Notes:
[22:30 – 23:00] Repetimos. Sin marcar quedan P (2), Q (7), R y X (infinito). El más pequeño es P. Lo marcamos.

Desde P: a Q, 2 + 4 = 6. ¡Es menor que el 7 que teníamos! Tachamos el 7 y apuntamos 6. Este es el paso clave: hemos encontrado un camino mejor a Q dando un rodeo. A R, 2 + 2 = 4.

<!-- Slide number: 23 -->
5 · Tres ideas
Dijkstra, paso a paso
2
4
Repetimos
P
R
2
El más pequeño sin marcar es R (4). Lo marcamos.
R → X: 4 + 1 = 5. Apuntamos 5.
2
1
O
X
0
5
4
7
1
Q
6
Lima: nodo marcado (su número ya no cambia).
23

### Notes:
[23:00 – 23:30] Quedan Q (6), R (4) y X (infinito). El más pequeño es R. Lo marcamos. Desde R: a X, 4 + 1 = 5. Apuntamos 5.

<!-- Slide number: 24 -->
5 · Tres ideas
Dijkstra, paso a paso
2
4
Hemos llegado
P
R
2
X tiene 5, menos que Q (6): lo marcamos. Es el destino.
2
1
O
X
0
5
4
Ruido mínimo: 5
O → P → R → X, 3 saltos
El de menos saltos, O → Q → X, hace ruido 8.
7
1
Q
6
Lima: nodo marcado (su número ya no cambia).
24

### Notes:
[23:30 – 24:00] Quedan Q (6) y X (5). El más pequeño es X, y es el destino: hemos terminado. El ruido mínimo es 5, por O → P → R → X.

Comparad: el camino «evidente», O → Q → X, tenía 2 saltos pero ruido 8. Dijkstra encuentra uno de 3 saltos con ruido 5.

Para saber cuál es el camino, basta con mirar de dónde vino cada número: el 5 de X vino de R, el 4 de R vino de P, el 2 de P vino de O.

En la fase 2 tendréis un reto de Dijkstra sobre otro grafo un poco más grande, con 3 intentos. Haced la tabla en papel: a ojo se falla.

<!-- Slide number: 25 -->
5 · Tres ideas
Idea 3: defender cortando
Quitar 3 flechas al azar
Quitar 1 flecha bien elegida
SRV-CENTRAL
SRV-CENTRAL
×
×
×
![Atacante](icono A-912)
![SRV-CENTRAL](icono Cc-919)
![Domain Admins](icono D-923)
![Atacante](icono A-937)
![SRV-CENTRAL](icono Cc-944)
![Domain Admins](icono D-948)
Atacante
Domain Admins
Atacante
Domain Admins
×
No queda ningún camino: SRV-CENTRAL es un punto de estrangulamiento.
Sigue habiendo camino.
25

### Notes:
[24:00 – 25:30] Idea 3: corte mínimo.

Ahora cambiamos de bando. Si sois los defensores y solo tenéis tiempo de arreglar unas pocas cosas, ¿cuáles arregláis?

Izquierda: un defensor «de listas» arregla tres cosas al azar. Ha trabajado mucho… y el atacante sigue teniendo camino por el centro.

Derecha: un defensor «de grafos» mira por dónde pasan todos los caminos. Todos pasan por SRV-CENTRAL. Quitando una sola flecha, la de SRV-CENTRAL a Domain Admins, no queda ningún camino.

A ese sitio por donde pasa todo lo llamamos punto de estrangulamiento (en inglés, chokepoint). Y el menor número de flechas que hay que quitar para desconectar dos nodos se llama corte mínimo.

Aquí tenéis la respuesta a la frase de Lambert: quien piensa en listas se cansa arreglando cosas que no importan; quien piensa en grafos arregla las que cortan todos los caminos.

En la fase 3 seréis el equipo azul y podréis quitar solo 2 flechas. Pensad dónde.

<!-- Slide number: 26 -->
6 · Antes de jugar
Esto solo se hace con permiso
Con permiso
 
La empresa contrata a un equipo rojo y firma por escrito qué se puede atacar y cuándo. Es un trabajo: auditoría, pentest.
Sin permiso
 
Entrar en un sistema ajeno es delito, aunque no rompas nada.
 
Código Penal, art. 197 bis: de 6 meses a 2 años de prisión.
Hoy: una empresa inventada, con permiso y solo dentro del juego.
26

### Notes:
[25:30 – 26:00] Ética. Breve pero sin bromas.

Todo lo que vais a hacer hoy lo hacen profesionales cada día, y es un trabajo muy demandado. La diferencia entre un profesional y un delincuente es una sola: el permiso. Un equipo rojo tiene un contrato que dice qué puede atacar, cuándo y cómo.

Sin ese permiso, entrar en el ordenador, el correo o la cuenta de otra persona es delito en España, aunque no robes ni rompas nada. Lo castiga el artículo 197 bis del Código Penal con penas de 6 meses a 2 años de prisión. Y sí: probar la contraseña de un compañero «para ver si funciona» también cuenta.

Hoy atacamos Cervantes Logística, que no existe, con mi permiso, y solo dentro del juego. No toquéis nada que no esté en la página del juego.

Fuente: Código Penal (Ley Orgánica 10/1995), art. 197 bis.1, introducido por la Ley Orgánica 1/2015. Texto consolidado en el BOE: https://www.boe.es/buscar/act.php?id=BOE-A-1995-25444

<!-- Slide number: 27 -->
6 · Antes de jugar
Operación Cervantes
Cervantes Logística S.A. os contrata como equipo rojo.
 
Empezáis con la cuenta de Lucía, la becaria: su contraseña apareció en una filtración.
Pensad: ¿cuál es la ruta con menos saltos? Atacad: explotad la ruta que os resulte más fácil.
Fase 1 · 25 min
Contar saltos
Cada flecha muestra su ruido. Gana la ruta más silenciosa. Y un reto de Dijkstra a mano.
Fase 2 · 15 min
Sigilo
Sois el equipo azul: quitad solo 2 flechas y dejad a la atacante sin camino.
¿por dónde?
Fase 3 · 10 min
![Lucía](icono L-963)
![Domain Admins](icono D-967)
Cambio de bando
Lucía
becaria
Domain Admins
objetivo
La clasificación final y las tres ideas, en el grafo del juego.
Fin
Puntos y repaso
13 nodos y 15 flechas. Vosotros elegís el camino.
27

### Notes:
[26:00 – 27:00] La historia y las fases.

Vuestra misión: Cervantes Logística, una empresa de transporte inventada, os ha contratado para auditar su red. Empezáis con la cuenta de Lucía, la becaria, cuya contraseña apareció en una filtración de datos. Tenéis que llegar a Domain Admins.

Veréis el grafo completo desde el principio, como en BloodHound: 13 nodos y 15 flechas. Pero ver una flecha no basta: para recorrerla hay que explotarla, resolviendo un reto corto (un hash, una foto con metadatos, un cifrado, un perfil de una red social…).

Fases (las cambio yo; el cronómetro es orientativo):
1. Contar saltos, 25 minutos. Dos tareas: pensar (marcar la ruta con menos saltos, aunque no la hayáis explotado) y atacar (explotar una ruta completa, la que os resulte más fácil, y declararla). Pista: la ruta más corta no tiene por qué ser la más fácil.
2. Sigilo, 15 minutos. Aparece el ruido de cada flecha. Gana la ruta más silenciosa. Además hay un reto para aplicar Dijkstra a mano.
3. Cambio de bando, 10 minutos. Sois el equipo azul: podéis quitar solo 2 flechas y tenéis que dejar a la atacante sin ningún camino.
4. Fin: puntuación y repaso.

<!-- Slide number: 28 -->
6 · Antes de jugar
Cómo se ganan puntos
Retos (uno por flecha)
Rutas, Dijkstra y defensa
Fase 1 · pensar: identificar la ruta más corta
150
★
100
Fase 1 · atacar: declarar una ruta explotada
150
★★
150
Fase 2 · la ruta más silenciosa (otra ruta: 150)
400
★★★
200
Fase 2 · reto de Dijkstra
150
Con pista, 30 puntos menos.
Fase 3 · defensa
300
Máximo: 2.700 puntos. En caso de empate gana quien llegó antes. La clasificación se ve en directo en el proyector.
28

### Notes:
[27:00 – 27:30] Puntos.

No hace falta memorizarlo: está en el juego. Lo importante:
- Cada reto da puntos según su dificultad: 100, 150 o 200. Si pedís pista, 30 menos.
- No hace falta resolver los 12 retos. Elegid bien el camino.
- Hay puntos por pensar (identificar la ruta más corta) aparte de los de atacar. El razonamiento sobre el grafo puntúa tanto como la habilidad con los retos.
- Si empatáis, gana quien llegó antes a esa puntuación: la velocidad cuenta.

La clasificación estará en el proyector todo el rato.

<!-- Slide number: 29 -->
6 · Antes de jugar
Cómo leer el grafo del juego
continua: explotada
discontinua: atacable
punteada: bloqueada
![Nodo controlado](icono a-1019)
![Nodo controlado](icono b-1021)
![Nodo sin controlar](icono c-1023)
![Nodo sin controlar](icono d-1025)
Ya la habéis resuelto.
Sale de un nodo vuestro: haced clic y resolved su reto.
Aún no controláis el nodo del que sale.
★ a ★★★: dificultad del reto. Ver una flecha no basta: hay que explotarla.
Relleno lima: nodos que ya controláis.
29

### Notes:
[27:30 – 28:15] Leyenda del grafo.

Así se ve el grafo en el juego, con un ejemplo que no es el de Cervantes:
- Nodo con relleno lima: lo controláis. Al principio solo Lucía.
- Flecha continua: ya la habéis explotado.
- Flecha discontinua: podéis atacarla ahora, porque sale de un nodo vuestro. Haced clic en ella y se abre su reto.
- Flecha punteada: bloqueada. Para atacarla primero tenéis que controlar el nodo del que sale.
- Las estrellas indican la dificultad de cada reto.

Tres de las flechas son gratis (ya veréis cuáles). Cada reto tiene una pista si os atascáis, a cambio de 30 puntos.

<!-- Slide number: 30 -->
Sacad la tarjeta de vuestra pareja
Dirección del juego
cervantes-grafos.enriquedelahoz.workers.dev
1
2
3
4
Abrid la dirección del juego.
Entrad con el usuario y la contraseña de la tarjeta.
Elegid el nombre de vuestra pareja. Solo se puede una vez.
Esperad: la fase 1 empieza cuando os avise.

### Notes:
[28:15 – 28:45] Al juego.

Repartid (o sacad) las tarjetas. Cada pareja tiene un usuario y una contraseña del tipo roca-5881.

1. Abrid la dirección del juego en el navegador.
2. Entrad con el usuario y la contraseña de la tarjeta.
3. Elegid el nombre de la pareja. Pensadlo bien: solo se puede elegir una vez y saldrá en la clasificación del proyector. Nada ofensivo.
4. Os quedaréis en una sala de espera hasta que yo arranque la fase 1 desde el panel del profesor.

Antes de arrancar: comprueba en /ranking que aparecen todas las parejas conectadas.

URL actual: https://cervantes-grafos.enriquedelahoz.workers.dev
Si cambias a un dominio propio, edita el texto del recuadro lima de esta diapositiva (objeto «URL del juego»).
