// =========================================================================
//  Datos y reglas del juego. Solo vive en el servidor: los alumnos nunca
//  ven las respuestas. El grafo sí lo ven entero desde el principio.
// =========================================================================

export const START = 'lucia';
export const TARGET = 'da';
export const NODE_IDS = ['lucia','pcrec','raul','soporte','srvfich','svcbackup','svcweb','srvweb','jorge','pcventas','marta','ana','da','pablo'];

// r = reto que hay que resolver para EXPLOTAR la arista (null = gratis); c = ruido.
// El grafo completo se ve desde el principio (como en BloodHound): lo que cuesta es
// explotar cada salto. Una arista solo se puede atacar si ya se controla su origen.
export const EDGES = [
  {id:'e0', f:'lucia',    t:'pcrec',    l:'inicia sesión en',               c:1, r:null},
  {id:'e1', f:'ana',      t:'da',       l:'es miembro de',                  c:1, r:null},
  {id:'e2', f:'raul',     t:'soporte',  l:'es miembro de',                  c:1, r:null},
  {id:'e3', f:'lucia',    t:'svcweb',   l:'conoce la contraseña de',        c:2, r:'R1'},
  {id:'e4', f:'svcweb',   t:'srvweb',   l:'es administrador de',            c:3, r:'R9'},
  {id:'e5', f:'lucia',    t:'jorge',    l:'conoce la contraseña de',        c:3, r:'R2'},
  {id:'e6', f:'lucia',    t:'marta',    l:'conoce la contraseña de',        c:2, r:'R3'},
  {id:'e7', f:'marta',    t:'ana',      l:'puede cambiar la contraseña de', c:9, r:'R10'},
  {id:'e8', f:'pcrec',    t:'raul',     l:'guarda la contraseña de',        c:2, r:'R4'},
  {id:'e9', f:'jorge',    t:'pcventas', l:'es administrador de',            c:4, r:'R5'},
  {id:'e10',f:'pcventas', t:'ana',      l:'tiene una sesión abierta de',    c:5, r:'R6'},
  {id:'e11',f:'srvweb',   t:'ana',      l:'tiene una sesión abierta de',    c:8, r:'R11'},
  {id:'e12',f:'soporte',  t:'srvfich',  l:'puede acceder a',                c:1, r:'R7'},
  {id:'e13',f:'srvfich',  t:'svcbackup',l:'guarda la contraseña de',        c:1, r:'R8'},
  {id:'e14',f:'svcbackup',t:'da',       l:'copia las contraseñas de',       c:2, r:'R12'},
  {id:'e15',f:'pcrec',    t:'pablo',    l:'tiene a la vista la contraseña de', c:3, r:'R13'},
  {id:'e16',f:'pablo',    t:'soporte',  l:'es miembro de',                  c:1, r:null},
  {id:'e17',f:'svcweb',   t:'jorge',    l:'puede leer los avisos de',       c:3, r:'R14'},
];

// Retos. d = dificultad (1-3 estrellas); a = respuestas aceptadas (se comparan normalizadas);
// h = pista (HTML, solo se envía al pedirla); n = mensajes de «casi» para respuestas erróneas típicas;
// w = «en la vida real / cómo se corta», que se muestra al resolverlo.
// suf = basta con que la respuesta TERMINE en una aceptada (R9: vale la ruta sola o la URL completa).
// Los R1-R12 explotan una arista. Los X* son retos extra: no son aristas, valen en las fases de `ph`
// y, si tienen `req`, hay que controlar ese nodo.
export const CHALLENGES = [
  {id:'R1',  d:2, t:'La intranet', a:['Intranet#2026'],
   h:'En un comentario <span class="mono">&lt;!-- --&gt;</span> está el usuario. La contraseña está en el <span class="mono">&lt;script&gt;</span>, dentro de <span class="mono">atob("…")</span>, escrita en Base64. Abrid la pestaña <b>Consola</b>, <b>escribid</b> <span class="mono">atob("</span> + ese texto + <span class="mono">")</span> y pulsad Intro. Escribidlo a mano: la primera vez el navegador no deja pegar en la consola.',
   n:{'intranet2026':'Casi: revisad los símbolos, a la contraseña le falta uno.', 'SW50cmFuZXQjMjAyNg==':'Eso está en Base64: os falta decodificarlo con atob().', 'svc_web':'Ese es el usuario. Os falta la contraseña.'},
   w:'En la vida real: comprobar la contraseña en el navegador es dejarla a la vista de cualquiera. La comprobación se hace siempre en el servidor.'},
  {id:'R2',  d:1, t:'La filtración', a:['madrid2024'],
   h:'Buscad el hash de Jorge en la tabla del diccionario. Truco: comparad solo los 4 primeros caracteres.',
   w:'Cómo se corta: una contraseña distinta en cada sitio y doble factor. Las webs bien hechas guardan las contraseñas con hashes lentos y «con sal», que no se pueden buscar en un diccionario.'},
  {id:'R3',  d:2, t:'Perfil público', a:['toby2021'],
   h:'No buscáis la edad de Marta. Mirad bien la publicación del cumpleaños: la fecha y la edad.',
   n:{'toby':'Casi: os falta el año en que nació Toby.', 'toby2026':'Ese es el año del cumpleaños, no el año en que nació Toby.', 'toby5':'Os piden el año en que nació, no la edad.'},
   w:'Cómo se corta: no usar en las contraseñas datos que se publican (mascotas, fechas, equipos) y cuidar qué es público en vuestros perfiles. En la vida real, además, la cuenta se bloquea tras pocos intentos fallidos.'},
  {id:'R4',  d:2, t:'El pósit', a:['soporte2025'],
   h:'Para descifrar hay que retroceder 3 posiciones: V→S, r→o, s→p…',
   n:{'yuvuxzk2025':'Habéis avanzado 3 letras. Para descifrar hay que retroceder.', 'vrsruwh2025':'Eso es el texto cifrado tal cual. Hay que descifrarlo.'},
   w:'Un «cifrado» casero no protege nada si se conoce la regla. Cómo se corta: guardar las contraseñas en un gestor de contraseñas y quitar el pósit.'},
  {id:'R5',  d:1, t:'El PDF de objetivos', a:['jruiz_admin','PC-VENTAS-07\\jruiz_admin','Author: jruiz_admin','Author jruiz_admin','CERVANTES\\jruiz_admin'],
   h:'Buscad entre las propiedades el campo que dice quién escribió el documento. Una cuenta de administración suele llevar el nombre de la persona y algo que indique que es especial.',
   n:{'jorgeruiz':'Ese es el nombre de Jorge, no una cuenta del equipo.', 'presentaciondejorgeruiz':'Ese es el asunto del documento. Buscad quién lo escribió.', 'microsoftword':'Ese es el programa con el que se hizo. Buscad quién lo escribió.', 'cervanteslogistica':'Esa es la empresa. Buscad quién escribió el documento.', 'pcventas07':'Ese es el nombre del equipo. Buscad la cuenta.'},
   w:'Cómo se corta: revisar y borrar los metadatos antes de publicar un documento («Inspeccionar documento» en Word) y no trabajar con la cuenta de administración para el día a día. Con las fotos pasa lo mismo: guardan la cámara, la fecha y hasta el GPS.'},
  {id:'R6',  d:2, t:'El registro de sesiones', a:['08:55','8:55','08:55h','8:55h','08h55','8h55','las 08:55','las 8:55','a las 08:55','a las 8:55'],
   h:'Fijaos solo en las líneas de ana.garcia en PC-VENTAS-07 y emparejad cada LOGON con su LOGOFF. El LOGON que se queda sin pareja es la sesión abierta.',
   n:{'07:50':'Esa sesión se cerró a las 08:10.', '7:50':'Esa sesión se cerró a las 08:10.', '09:10':'Esa sesión es en SRV-WEB, no en PC-VENTAS-07.', '9:10':'Esa sesión es en SRV-WEB, no en PC-VENTAS-07.', '08:10':'Eso es un LOGOFF: a esa hora se cerró una sesión.'},
   w:'Cómo se corta: las cuentas de administración del dominio solo inician sesión en servidores de administración, nunca en el PC de un comercial.'},
  {id:'R7',  d:1, t:'Puertas abiertas', a:['10.0.2.15:445','10.0.2.15 445','10.0.2.15 puerto 445','10.0.2.15, 445','10.0.2.15 445/tcp','10.0.2.15:445/tcp'],
   h:'Unid el glosario con la salida del escaneo: ¿cómo llama nmap a SMB? Buscad qué equipo tiene ese servicio abierto y apuntad su IP y el puerto.',
   n:{'445':'Bien el puerto, pero ¿en qué equipo? Escribid la IP y el puerto.', '10.0.2.15':'Ese es el equipo. ¿Y el puerto?', '10.0.2.15:3389':'Ese es el escritorio remoto, y además está filtrado.', '10.0.2.15:135':'Ese es msrpc: no sirve para compartir carpetas.', '10.0.2.13:9100':'Ese equipo es una impresora.', '10.0.2.13:631':'Ese equipo es una impresora.', '10.0.2.14:443':'Ese equipo es un servidor de correo y web.', '10.0.2.14:25':'Ese equipo es un servidor de correo.'},
   w:'Cómo se corta: cerrar los puertos que no hacen falta, no dejar las carpetas compartidas accesibles a quien no las necesita y vigilar los escaneos dentro de la red.'},
  {id:'R8',  d:1, t:'El script de copias', a:['Copia2026$'],
   h:'Ignorad los comentarios REM y buscad la línea <span class="mono">net use</span> que se ejecuta de verdad.',
   n:{'Copia2025$':'Esa es la antigua: el propio script dice que ya no funciona.', 'Copia2026':'Casi: os falta un carácter.'},
   w:'Cómo se corta: nada de contraseñas dentro de scripts. Se usan cuentas gestionadas por el sistema o un almacén de secretos.'},
  {id:'R9',  d:1, t:'El panel escondido', suf:true, a:['/admin-servidor-7f3a/'],
   h:'Pensad qué carpeta querría esconder un administrador.',
   n:{'/tmp/':'Ahí solo hay ficheros temporales.', '/borradores/':'Ahí solo hay borradores.', '/fotos-cena-navidad/':'Ahí solo hay fotos de la cena.'},
   w:'Esconder una carpeta se llama seguridad por oscuridad y no la protege: basta con leer robots.txt para encontrarla. Cómo se corta: el panel debe pedir contraseña y no ser accesible desde cualquier equipo.'},
  {id:'R10', d:3, t:'Permisos heredados', a:['Gestión de Altas','Gestion Altas','Grupo Gestión de Altas','1147','S-1-5-21-77-1147','Gestión de Altas (1147)','…-1147'],
   h:'Dibujadlo como un grafo: marta.lopez → grupo → grupo → … Hay <b>dos</b> grupos con «Restablecer contraseña»: ¿a cuál llegáis desde Marta siguiendo los miembros?',
   n:{'Recursos Humanos':'Ese grupo solo puede leer datos. Seguid subiendo por los grupos.', '1131':'Ese grupo solo puede leer datos. Seguid subiendo por los grupos.', 'Selección de Personal':'Vais bien, pero ese grupo no tiene ningún permiso sobre Ana. Seguid subiendo.', '1140':'Vais bien, pero ese grupo no tiene ningún permiso sobre Ana. Seguid subiendo.', 'Administración de Cuentas':'Ese grupo tiene el permiso, pero ¿Marta está dentro?', '1158':'Ese grupo tiene el permiso, pero ¿Marta está dentro?', 'Domain Admins':'Si Marta fuera de Domain Admins, no haría falta el juego.', '512':'Si Marta fuera de Domain Admins, no haría falta el juego.', 'Empleados':'Ese grupo solo puede leer datos.', '1109':'Ese grupo solo puede leer datos.'},
   w:'Cómo se corta: revisar de vez en cuando qué grupos están dentro de otros grupos y quitar los permisos heredados que nadie necesita. BloodHound dibuja estas cadenas de grupos.'},
  {id:'R11', d:1, t:'Procesos en marcha', a:['5128','PID 5128','mmc.exe 5128','mmc 5128'],
   h:'Hay más de una Ana. Leed el usuario completo: ¿cuál es la cuenta de Ana que habéis visto en otros retos?',
   n:{'4412':'Esa es Ana Gil, de otro departamento.'},
   w:'Cómo se corta: que los administradores no dejen sesiones ni programas abiertos en servidores que gestionan otros.'},
  {id:'R12', d:2, t:'La copia buena', a:['20261110','2026-11-10','10/11/2026','10 de noviembre','10 noviembre','10 de noviembre de 2026','\\\\SRV-BACKUP\\copias\\20261110'],
   h:'Necesitáis los dos ficheros <b>en la misma carpeta</b>. De las carpetas que sirvan, la más reciente.',
   n:{'20261112':'A esa le falta ntds.dit.', '20261111':'A esa le falta SYSTEM.', '20261109':'A esa le falta ntds.dit.', '20261108':'Esa sirve, pero hay otra completa más reciente.'},
   w:'Cómo se corta: las copias del controlador de dominio, cifradas y fuera del alcance de una cuenta cuya contraseña está en un script.'},
  {id:'R13', d:1, t:'El puesto de Pablo', a:['Girasol#24'],
   h:'La nota de encima de los papeles está tachada: es la antigua. La nueva estará pegada en algún aparato que Pablo use a diario.',
   n:{'girasol#23':'Esa está tachada: es la antigua. Buscad la nueva.', 'girasol':'Falta el final: copiadla entera, con símbolos y números.', 'girasol24':'Casi: copiadla tal cual, con el símbolo.'},
   w:'Una contraseña apuntada a la vista se puede leer desde una foto, una videollamada o por encima del hombro. Cómo se corta: política de mesa limpia y un gestor de contraseñas.'},
  {id:'R14', d:2, t:'Mis avisos', a:['LIBRA-4471'],
   h:'Probad los números vecinos del vuestro, hacia abajo.',
   n:{'318':'Ese es el número de vuestro aviso. Os piden la contraseña de Jorge.', '315':'Ese es el número del aviso. Os piden la contraseña que hay dentro.'},
   w:'Esto es control de acceso roto (IDOR): la web se fía del número que le llega. Cómo se corta: comprobar en el servidor que cada aviso es de quien lo pide.'},

  // ---- retos extra (no son aristas del grafo)
  {id:'X8', x:true, ph:[1,2], d:1, t:'El portal de clientes', a:['ORION-2207'],
   h:'Fijaos en lo que dice la dirección sobre quién sois: <span class="mono">rol=cliente</span>. ¿Qué rol querríais tener?',
   n:{'50213':'Ese es el número de vuestro envío. Os piden el código del panel.', 'admin':'Esa es la palabra que hay que poner en la dirección. Os piden el código que aparece en el panel.'},
   w:'Es el mismo fallo que en la charla: la web se fía de lo que dice la dirección. Cómo se corta: el servidor comprueba en cada petición quién eres y qué puedes ver, y nunca se fía de un rol que llega en la URL.'},
  {id:'X2', x:true, ph:[3], d:1, t:'El botón de verificar', a:['verificacion-cuentas.net','www.verificacion-cuentas.net','https://verificacion-cuentas.net','http://verificacion-cuentas.net','https://www.verificacion-cuentas.net','verificacion-cuentas.net/'],
   h:'El dominio que manda es el que va justo antes de la primera barra <span class="mono">/</span>. Leed la dirección de derecha a izquierda: lo de delante puede ponerlo cualquiera.',
   n:{'cervantes-logistica.es':'Eso es lo que quieren que leáis. Mirad lo que va después.', 'cervantes-logistica.es.verificacion-cuentas.net':'Casi: quedaos solo con el dominio que manda, el del final.', 'https://cervantes-logistica.es.verificacion-cuentas.net/acceso':'Casi: quedaos solo con el dominio que manda, el del final.'},
   w:'Antes de pulsar un enlace, pasad el ratón por encima y leed la dirección de derecha a izquierda. El remitente de un correo se puede falsificar.'},
  {id:'X3', x:true, ph:[3], d:2, t:'La contraseña nueva de Ana', a:['676'],
   h:'Cada letra más multiplica las combinaciones por 26.',
   n:{'2':'Dos letras más no es el doble: cada letra multiplica.', '52':'Cada letra más multiplica, no suma.', '100':'Hay 26 letras, no 10.', '26':'Esa es una letra más. Os piden dos.'},
   w:'La longitud importa más que los símbolos: una frase de contraseña larga, como tren-lunes-ajo-faro, es mucho más fuerte que P@ssw0rd.'},
  {id:'X4', x:true, ph:[1,2], req:'pcrec', d:1, t:'El fondo de pantalla', a:['MuelleNorte88'],
   h:'Subid el brillo al máximo y después el contraste.',
   n:{'wifiinvitados':'Ese es el nombre de la red. Os piden la contraseña que viene debajo.'},
   w:'Esconder información dentro de una imagen se llama esteganografía. El texto no está cifrado: quien sepa dónde mirar lo lee.'},
  {id:'X5', x:true, ph:[1], d:2, t:'Capas', a:['9','nueve'],
   h:'Primero apuntad los nodos a los que llega una flecha que sale de Juan. Después, los nuevos a los que se llega desde esos. No contéis nada dos veces.',
   n:{'10':'No contéis a Juan.', '4':'Esos son solo los que están a 1 salto.', '11':'Os habéis pasado: eso es hasta 3 saltos.', '8':'Os falta uno. ¿Habéis seguido todas las flechas?', '7':'Os faltan nodos. Seguid el sentido de todas las flechas.', '6':'Os faltan nodos. Seguid el sentido de todas las flechas.'},
   w:'Explorar por capas es la búsqueda en anchura (BFS): el algoritmo con el que BloodHound encuentra el camino más corto.'},
  {id:'X6', x:true, ph:[3], d:1, t:'Las alertas del equipo azul', a:['Ana','ana.garcia','ana garcia'],
   h:'El ruido de la fase 2 y la gravedad de las alertas cuentan lo mismo: buscad la alerta de gravedad ALTA.',
   n:{'marta':'Marta es el origen de esa flecha. Os piden el destino.', 'martalopez':'Marta es el origen de esa flecha. Os piden el destino.', 'juan':'El inicio de sesión de Juan es de gravedad baja.', 'juanperez':'El inicio de sesión de Juan es de gravedad baja.'},
   w:'Cada paso ruidoso del atacante le salta como alerta al equipo azul, y por eso los atacantes buscan los caminos con menos ruido.'},
];
// Espera tras fallar en un mismo reto: 1,5 s, 5 s, 15 s y, desde el cuarto fallo, 30 s
export const WAIT_MS = [0, 1500, 5000, 15000, 30000];

// Material de los retos que no puede estar en el código de la página (lo pide el cliente a /api/sim)
export const AVISOS = {
  318: {de:'Soporte IT', para:'svc_web', t:'Recordatorio: cambio de contraseña', b:'La contraseña de svc_web caduca el 30 de noviembre. Cambiadla antes de esa fecha.'},
  317: {de:'Juan Pérez', para:'Soporte IT', t:'La impresora de recepción no imprime', b:'Se ha atascado otra vez. ¿Alguien puede pasarse?'},
  316: {de:'Marta López', para:'Todos', t:'Calendario de vacaciones', b:'Recordad apuntar vuestras vacaciones de Navidad antes del día 15.'},
  315: {de:'Pablo Sanz', para:'Jorge Ruiz', t:'Tu contraseña provisional', b:'Te he restablecido la contraseña, como pediste. La provisional es LIBRA-4471. Cámbiala la próxima vez que entres.'},
  314: {de:'Jorge Ruiz', para:'Ventas', t:'Objetivos del cuarto trimestre', b:'Os paso los objetivos del trimestre. ¡Vamos a por ellos!'},
};
// Portal de clientes de X8: envíos por número y panel si el rol es de administración
export const ENVIOS = {
  50213: {cliente:'Vosotros', destino:'Alcalá de Henares', estado:'En reparto'},
  50212: {cliente:'Farmacia Ruiz', destino:'Guadalajara', estado:'Entregado'},
  50214: {cliente:'Talleres Mora', destino:'Toledo', estado:'En almacén'},
  50211: {cliente:'Librería Cervantes', destino:'Madrid', estado:'Entregado'},
};
export const X8_ADMIN = ['admin','administrador','administracion','administrator','root','superadmin','gestor'];
export const X8_CODE = 'ORION-2207';
// Imagen de X4: texto en una fuente de 5x7 píxeles, empaquetado en bits (no se lee en el código)
const FONT5x7 = {
  A:'01110100011000111111100011000110001', D:'11110100011000110001100011000111110', E:'11111100001000011110100001000011111',
  F:'11111100001000011110100001000010000', I:'01110001000010000100001000010001110', L:'10000100001000010000100001000011111',
  M:'10001110111010110101100011000110001', N:'10001110011010110011100011000110001', O:'01110100011000110001100011000101110',
  R:'11110100011000111110101001001010001', S:'01111100001000001110000010000111110', T:'11111001000010000100001000010000100',
  U:'10001100011000110001100011000101110', V:'10001100011000110001100010101000100', W:'10001100011000110101101011010101010',
  8:'01110100011000101110100011000101110', ':':'00000001000000000000000000010000000', ' ':'00000000000000000000000000000000000',
};
export function stegoBitmap(lines = ['WIFI INVITADOS:', 'MUELLENORTE88']) {
  const w = Math.max(...lines.map(l => l.length)) * 6 + 1, h = lines.length * 10;
  const bits = new Uint8Array(Math.ceil(w * h / 8));
  lines.forEach((line, li) => [...line].forEach((ch, ci) => {
    const g = FONT5x7[ch] || FONT5x7[' '];
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (g[y * 5 + x] === '1') {
      const px = 1 + ci * 6 + x, py = 1 + li * 10 + y, i = py * w + px;
      bits[i >> 3] |= 1 << (i & 7);
    }
  }));
  return { w, h, bits: btoa(String.fromCharCode(...bits)) };
}
// Solución del reto «Encuentra el camino más corto»: solo se envía al acertar o al agotar los intentos
export const DIJ_SOL = 'ruido 11, por S → A → B → D → T';

// Fase 1 en dos partes: plan = identificar la ruta más corta (sin necesidad de explotarla);
// r1 = declarar cualquier ruta completa ya explotada (la que a la pareja le resulte más fácil).
export const PTS = {reto:{1:100, 2:150, 3:200}, hint:30, plan:150, r1:150, r2best:400, r2ok:150, dij:150, def:300};

// Fase 2: reto «Encuentra el camino más corto» sobre un grafo aparte (lo dibuja el cliente). Respuesta única: 11
// (S-A-B-D-T). La ruta de menos saltos da 14 y la voraz (siempre la flecha más barata) 12.
export const DIJ = { answer: 11, tries: 3 };
export const PHASE_MIN = {1:25, 2:15, 3:10};
export const PHASE_NAME = {0:'En espera', 1:'Fase 1 · Contar saltos', 2:'Fase 2 · Sigilo', 3:'Fase 3 · Defensa', 4:'Terminado'};

export function norm(s){
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9#$!]/g,'');
}

// granted = retos que el profesor abrió sin puntos desde el panel (la flecha se puede recorrer, pero no suma)
export function emptyState(){ return {solved:{}, hints:{}, fails:{}, lastFail:{}, granted:{}, plan:0, planHops:null, r1:0, r1hops:null, dij:0, dijTries:0, r2:0, r2cost:null, def:0, cut:null}; }

// Aristas que la pareja ya puede recorrer: las gratuitas y las de retos resueltos
export function usableEdges(state){
  return EDGES.filter(e => !e.r || state.solved[e.r]);
}
// Nodos que la pareja controla: alcanzables desde Juan por aristas explotadas
export function ownedNodes(state){
  const list = usableEdges(state), seen = new Set([START]), q = [START];
  while (q.length){ const u = q.shift(); for (const e of list) if (e.f===u && !seen.has(e.t)){ seen.add(e.t); q.push(e.t); } }
  return seen;
}
export function challengePts(c, hinted){ return PTS.reto[c.d] - (hinted ? PTS.hint : 0); }

export function score(state){
  let s = 0;
  for (const c of CHALLENGES) if (state.solved[c.id] && !(state.granted||{})[c.id]) s += challengePts(c, state.hints[c.id]);
  return s + (state.plan||0) + (state.r1||0) + (state.dij||0) + (state.r2||0) + (state.def||0);
}

export function bfs(list){
  const dist = {[START]:0}, q = [START];
  while (q.length){ const u = q.shift(); for (const e of list) if (e.f===u && dist[e.t]===undefined){ dist[e.t]=dist[u]+1; q.push(e.t);} }
  return dist[TARGET];
}
export function dijkstra(list){
  const dist={}, done={}; for (const k of NODE_IDS) dist[k]=Infinity; dist[START]=0;
  for(;;){ let u=null; for (const k of NODE_IDS) if(!done[k]&&dist[k]<Infinity&&(u===null||dist[k]<dist[u])) u=k; if(u===null) break; done[u]=1;
    for (const e of list) if (e.f===u && dist[u]+e.c<dist[e.t]) dist[e.t]=dist[u]+e.c; }
  return dist[TARGET];
}
export const BEST_HOPS = bfs(EDGES);
export const BEST_COST = dijkstra(EDGES);

// Devuelve el camino superviviente (ids de aristas) o null si no hay
export function survivingPath(list){
  const prev={}, q=[START], seen={[START]:1};
  while(q.length){ const u=q.shift(); for(const e of list) if(e.f===u&&!seen[e.t]){ seen[e.t]=1; prev[e.t]=e; q.push(e.t);} }
  if (!seen[TARGET]) return null;
  const path=[]; let n=TARGET; while(n!==START){ path.push(prev[n].id); n=prev[n].f; } return path.reverse();
}

// Comprueba que una ruta va de START a TARGET por aristas de `list` sin repetir nodos.
// Devuelve {hops, cost, ids} o null.
export function walk(path, list){
  if (!Array.isArray(path) || path.length < 2 || path[0] !== START || path[path.length-1] !== TARGET || new Set(path).size !== path.length) return null;
  let cost = 0; const ids = [];
  for (let i = 0; i < path.length-1; i++){
    const e = list.find(x => x.f === path[i] && x.t === path[i+1]); if (!e) return null;
    cost += e.c; ids.push(e.id);
  }
  return { hops: path.length-1, cost, ids };
}

// Repaso final: una ruta de menos saltos, la de menos ruido y un corte mínimo (ids de aristas)
function pathTo(prev){ const p=[]; let n=TARGET; while(n!==START){ p.push(prev[n].id); n=prev[n].f; } return p.reverse(); }
function bfsPath(list){
  const prev={}, seen={[START]:1}, q=[START];
  while(q.length){ const u=q.shift(); for(const e of list) if(e.f===u&&!seen[e.t]){ seen[e.t]=1; prev[e.t]=e; q.push(e.t);} }
  return pathTo(prev);
}
function dijkstraPath(list){
  const dist={}, done={}, prev={}; for (const k of NODE_IDS) dist[k]=Infinity; dist[START]=0;
  for(;;){ let u=null; for (const k of NODE_IDS) if(!done[k]&&dist[k]<Infinity&&(u===null||dist[k]<dist[u])) u=k; if(u===null) break; done[u]=1;
    for (const e of list) if (e.f===u && dist[u]+e.c<dist[e.t]){ dist[e.t]=dist[u]+e.c; prev[e.t]=e; } }
  return pathTo(prev);
}
export const DEBRIEF = {
  hops: bfsPath(EDGES),
  quiet: dijkstraPath(EDGES),
  cut: ['e1','e14'],
};
