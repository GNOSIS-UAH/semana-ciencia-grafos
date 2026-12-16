/* =========================================================================
   Guion de la demostración. Expone globalThis.GUION = { PARAM, ESCENAS }.

   Cada escena: { id, titulo, corto, notas, correr(c) }. Las escenas pendientes
   llevan `pendiente: true` y no tienen `correr`.
   `correr` recibe el contexto de demo.js:
     c.decir(texto[, ms])       una línea de narración (espera lo que se tarda en leerla)
     c.esperar(ms)              pausa (respeta la pausa y la velocidad)
     c.preguntar({texto, opciones, correcta, explicacion, segundos, revelar})
     c.datos(html)              zona de datos del panel; c.linea(...) y c.barras(...) dibujan gráficas
     c.real(texto)              línea «En la vida real» al pie del panel
     c.vineta(id, pie[, datos]) animación de vinetas.js sobre el mapa (datos: cifras de la simulación)
     c.recorrer(arcos[, ms])    recorre una ruta salto a salto
     c.cascada(ids[, o])        anima la cascada física con un reloj en el panel; devuelve SIM.cascada
     c.animarContagio(res, opciones)
     c.mapa (MAPA), c.sim (SIM), c.G, c.ciudad
   Ninguna cifra se escribe a mano: todas salen de la simulación con PARAM,
   que también usa tools/check.mjs.
   ========================================================================= */
(function (root) {
  'use strict';

  const PARAM = {
    semillaDemo: 7,     // azar de la epidemia que se ve en pantalla
    beta: 0.6,          // contagiosidad del gusano
    pasos: 10,
    tiposGusano: ['lan', 'credencial'],
    pasoAlarma: 3,      // en la escena 3, la defensa actúa al empezar este paso
    parches: 5,         // parches de las estrategias «al azar» y «más conectados»
    marcaNube: 'CamYa',
    semillasRobustez: 200,
    interludioCada: 4,  // en kiosco, un «¿Y si cae…?» cada 4 escenas
  };
  const fmt = n => n.toLocaleString('es-ES');
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  // Zona del mapa donde ocurre el contagio: barrios y centro.
  const RECT_BARRIOS = [10, 20, 780, 975];

  function epidemia(c, extra = {}) {
    return c.sim.contagio(c.G, {
      semilla: PARAM.semillaDemo, inicio: [c.ciudad.meta.pacienteCero], beta: PARAM.beta,
      pasos: PARAM.pasos, tipos: PARAM.tiposGusano, ...extra,
    });
  }
  // Opciones de una pregunta numérica: la correcta y dos distractores, ordenadas.
  function opcionesNumericas(correcta, distractores) {
    const vals = [...new Set([correcta, ...distractores])].sort((a, b) => a - b);
    return { opciones: vals.map(fmt), correcta: vals.indexOf(correcta) };
  }

  // ------------------------------------------------------------------ 0
  const henaria = {
    id: 'henaria', titulo: 'Henaria', corto: 'Henaria',
    notas: 'Presentar el mapa sin tecnicismos. Insistir en que hay dos capas: por una se mueve el atacante y por la otra se propaga el daño. La pregunta es abierta: dejar que contesten en voz alta.',
    async correr(c) {
      const M = c.mapa, N = c.ciudad.nodos;
      const iot = N.filter(n => n.capa === 'iot').length;
      M.encajar(true);
      await c.decir(`Esto es Henaria, una ciudad inventada: ${c.ciudad.casas.length} viviendas, un supermercado, una potabilizadora, una subestación eléctrica y un hospital.`);
      M.irAZona('norte');
      await c.decir('En cada casa hay un router y varios aparatos conectados: cámaras, bombillas, termostatos, frigoríficos, cerraduras…');
      M.encajar(true);
      await c.decir(`En total, ${N.length} nodos; ${iot} son aparatos del Internet de las cosas. Cada línea es una forma de pasar de uno a otro: la misma wifi, un correo, un técnico que entra en remoto.`);
      await c.decir('Es la capa de red. Por aquí se mueve un atacante.');
      await c.vineta('capas', 'Arriba, la red por la que viajan los datos. Abajo, la que lleva la luz, el agua y el frío. Algunos aparatos están en las dos: controlan algo físico.');
      M.ponerCapa('fisica');
      await c.decir('Esta es la capa física, y por aquí se propaga el daño: si un nodo falla, arrastra a los que dependen de él.');
      M.ponerCapa('ambas');
      await c.preguntar({
        texto: '¿Qué tienen que ver una bombilla del Barrio Norte y la potabilizadora?',
        segundos: 15,
        explicacion: 'Que están en el mismo grafo. Para un atacante, la ciudad son nodos y aristas, y lo que busca son caminos entre ellos.',
      });
      M.ponerCapa('red');
      await c.decir('Vamos a mirar Henaria como la mira un atacante.');
    },
  };

  // ------------------------------------------------------------------ 1
  const internet = {
    id: 'internet', titulo: 'Lo que ve Internet', corto: 'Internet',
    notas: 'BFS por capas, como en la charla de Cervantes. Primero los nodos a 1 salto (los que responden desde Internet y los que reciben correos); luego, a 2. La sorpresa son las nubes de los fabricantes: están en Internet y hablan con cada aparato de su marca.',
    async correr(c) {
      const M = c.mapa, G = c.G;
      const b = c.sim.bfs(G, 'internet');
      const n1 = b.niveles[1], n2 = b.niveles[2] || [];
      const total = c.ciudad.nodos.filter(n => c.sim.contagiable(G, n.id)).length;
      const sinNube = c.sim.bfs(G, 'internet', { tipos: Object.keys(c.sim.RED).filter(t => t !== 'nube') });
      const hasta2SinNube = sinNube.niveles[1].length + (sinNube.niveles[2] || []).length;
      const hasta2 = n1.length + n2.length;
      const tipoArista = id => c.G.ent.get(id).find(a => a.f === 'internet').tipo;
      const expuestos = n1.filter(id => tipoArista(id) === 'expuesto');
      const correo = n1.filter(id => tipoArista(id) === 'phishing');

      M.encajar(true);
      M.marcar('internet', 'dest');
      await c.decir('El atacante empieza fuera, en Internet. ¿Qué puede tocar desde ahí?');
      await c.vineta('puerta', 'Un escáner prueba miles de direcciones de Internet. Si un router deja una puerta abierta hacia una cámara, la cámara contesta y queda apuntada en una lista.');
      M.alternarTipo('expuesto', true);
      for (const id of expuestos) { M.marcar(id, 'alc1'); M.pulso(id, 'alc'); await c.esperar(70); }
      c.datos(contador([['A 1 salto', expuestos.length]]));
      await c.decir(`${expuestos.length} nodos responden desde Internet: tienen una puerta abierta, a menudo sin que su dueño lo sepa. Tres son las nubes de los fabricantes.`);
      await c.vineta('correo', 'A otros aparatos se llega con un correo que mete prisa: basta con que alguien pulse el botón.');
      for (const id of correo) { M.marcar(id, 'alc1'); M.pulso(id, 'alc'); await c.esperar(120); }
      c.datos(contador([['A 1 salto', n1.length]]));
      await c.decir(`Por correo se llega a ${correo.length} más. En total, ${n1.length} nodos a un solo salto.`);

      const { opciones, correcta } = opcionesNumericas(hasta2, [n1.length * 2, hasta2SinNube]);
      await c.preguntar({
        texto: `Desde esos ${n1.length}, con un salto más, ¿a cuántos nodos se llega en total?`,
        opciones, correcta,
        async revelar() {
          M.alternarTipo('nube', true);
          for (const id of n2) { M.marcar(id, 'alc2'); }
          c.datos(contador([['A 1 salto', n1.length], ['Hasta 2 saltos', hasta2], ['Aparatos en la ciudad', total]]));
          await c.esperar(1500);
        },
        explicacion: `${hasta2} de ${total}. Las nubes de los fabricantes están en Internet y hablan con cada aparato de su marca: son un atajo. Sin ellas serían ${hasta2SinNube}.`,
      });
      await c.decir('Un atacante empieza por lo que tiene a mano, aunque lo que quiera romper esté mucho más lejos.');
      c.real('hay buscadores, como Shodan, que recorren Internet sin parar y publican qué aparatos responden, con su marca y modelo.');
    },
  };

  // ------------------------------------------------------------------ 2
  const contagio = {
    id: 'contagio', titulo: 'Una cámara con la contraseña de fábrica', corto: 'Contagio',
    notas: 'Gusano tipo Mirai (2016): prueba una lista de contraseñas de fábrica en todo lo que responde desde Internet y ataca a los aparatos de la misma red. Fuente: Antonakakis et al., «Understanding the Mirai Botnet», USENIX Security 2017. Señalar que el contagio salta de barrio sin cruzar la calle: la distancia que importa es la del grafo.',
    async correr(c) {
      const M = c.mapa, P0 = c.ciudad.meta.pacienteCero;
      const res = epidemia(c);
      const inf = res.infectadosAlguna.size;
      const total = c.ciudad.nodos.filter(n => c.sim.contagiable(c.G, n.id)).length;
      M.irARect(...RECT_BARRIOS);
      M.marcar(P0, 'inf'); M.pulso(P0, 'inf');
      await c.decir('Esta cámara del Barrio Norte sigue con la contraseña de fábrica y responde desde Internet. Alguien la ha infectado con un gusano: un programa que se copia solo.');
      await c.vineta('login', 'El gusano prueba las contraseñas de fábrica de cada modelo, que vienen en los manuales. A la tercera, entra.');
      M.alternarTipo('credencial', true);
      await c.decir(`Con esas contraseñas prueba en todos los aparatos que responden desde Internet: ${c.ciudad.meta.telnet.length}, unidos por estas líneas. Además, ataca a los que comparten su wifi.`);
      M.alternarTipo('credencial', false);
      await c.vineta('copia', 'Desde la cámara infectada, el gusano repite lo mismo con otras. Las que tienen la contraseña de fábrica caen; las que la cambiaron, no.');
      const graf = c.linea({ titulo: 'Aparatos infectados', max: Math.ceil(inf * 1.2 / 10) * 10, pasos: PARAM.pasos });
      const { opciones, correcta } = opcionesNumericas(inf, [Math.round(inf / 4), Math.min(total, inf * 3)]);
      await c.preguntar({
        texto: `Tras ${PARAM.pasos} pasos, ¿cuántos aparatos estarán infectados?`,
        opciones, correcta,
        async revelar() {
          await c.animarContagio(res, { msPaso: 900, alPaso: h => graf.poner(res.historia.slice(0, h.paso + 1).map(x => x.I)) });
        },
        explicacion: `${inf}. El contagio avanza por el grafo: de una cámara a otra con la misma contraseña, y de ahí a los aparatos de cada casa.`,
      });
      const zonas = new Set([...res.infectadosAlguna].map(id => c.G.nodo.get(id).zona));
      if (zonas.has('sur')) await c.decir('Ha saltado del Barrio Norte al Sur sin cruzar ninguna calle.');
      if (zonas.has('centro')) await c.decir('Y ha entrado en el supermercado por el grabador de sus cámaras de seguridad, que también tenía la contraseña de fábrica.');
      c.real('en 2016, la red Mirai infectó así cientos de miles de cámaras y grabadores con contraseñas de fábrica, y los usó a la vez para tumbar webs muy conocidas.');
    },
  };

  // ------------------------------------------------------------------ 3
  const vacunar = {
    id: 'vacunar', titulo: 'Vacunar la red', corto: 'Vacunar',
    notas: 'Misma epidemia y mismo azar en los cuatro casos: solo cambia la defensa. «Más conectados» = grado (centralidad). La actualización desde la nube gana casi siempre; el recuento de 200 azares lo calcula la página. Cierre: el punto central que mejor defiende es también la puerta más peligrosa. Leyes: Reino Unido (PSTI, en vigor desde el 29-4-2024) y California (SB-327, desde 2020) prohíben las contraseñas de fábrica iguales para todos.',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G, T = PARAM.pasoAlarma, K = PARAM.parches;
      const corre = parchear => epidemia(c, parchear ? { intervenciones: [{ paso: T, parchear }] } : {});
      const casos = [
        { id: 'nada',  nombre: 'Sin hacer nada',            res: corre(null) },
        { id: 'azar',  nombre: `${K} parches al azar`,       res: corre(S.estrategias.aleatoria(K, 1000 + PARAM.semillaDemo)) },
        { id: 'hubs',  nombre: `Los ${K} más conectados`,    res: corre(S.estrategias.hubs(K, PARAM.tiposGusano)) },
        { id: 'nube',  nombre: `Actualización de ${PARAM.marcaNube}`, res: corre(S.estrategias.marca(PARAM.marcaNube)) },
      ];
      const aristasNube = c.ciudad.aristas.filter(e => e.f === 'nube-' + PARAM.marcaNube.toLowerCase()).map(e => e.id);

      M.irARect(...RECT_BARRIOS);
      await c.decir(`Repetimos la misma epidemia, con el mismo azar. Pero en el paso ${T} salta la alarma y podéis hacer una sola cosa.`);
      const barras = c.barras({ titulo: 'Aparatos que llegan a infectarse', max: casos[0].res.infectadosAlguna.size, filas: casos.map(x => ({ id: x.id, nombre: x.nombre })) });
      barras.poner('nada', casos[0].res.infectadosAlguna.size);

      async function mostrar(caso) {
        M.limpiarEstados();
        barras.activa(caso.id);
        await c.animarContagio(caso.res, {
          msPaso: 450,
          async antesDePaso(h) {
            if (h.paso !== T) return;
            if (caso.id === 'nube') {
              await c.vineta('actualizacion', `El fabricante manda una actualización a todas sus cámaras a la vez: limpia el gusano y obliga a cambiar la contraseña de fábrica.`);
              M.marcar('nube-' + PARAM.marcaNube.toLowerCase(), 'dest');
              M.marcarAristas(aristasNube, 'dest-e');
              await c.esperar(1400);
              M.marcarAristas(aristasNube, 'dest-e', false);
            } else await c.esperar(600);
          },
        });
        barras.poner(caso.id, caso.res.infectadosAlguna.size);
        await c.esperar(900);
      }

      await c.preguntar({
        texto: '¿Qué frena más el contagio?',
        opciones: casos.slice(1).map(x => x.id === 'nube'
          ? `Que ${PARAM.marcaNube} mande una actualización desde su nube a todas sus cámaras`
          : x.id === 'azar' ? `Parchear ${K} aparatos al azar` : `Parchear los ${K} aparatos con más conexiones`),
        correcta: 2,
        async revelar() { for (const caso of casos.slice(1)) await mostrar(caso); },
        explicacion: 'La actualización llega de golpe a todas las cámaras de la marca. Los más conectados ayudan; al azar, casi nada: suelen tocar bombillas o enchufes, que no hacen de puente.',
      });

      // ¿Ha sido suerte? Lo mismo con 200 azares distintos.
      let gana = 0;
      for (let s = 1; s <= PARAM.semillasRobustez; s++) {
        const r = st => epidemia(c, { semilla: s, intervenciones: st ? [{ paso: T, parchear: st }] : [] }).infectadosAlguna.size;
        const nube = r(S.estrategias.marca(PARAM.marcaNube));
        if (nube < r(S.estrategias.hubs(K, PARAM.tiposGusano)) && nube < r(S.estrategias.aleatoria(K, 1000 + s))) gana++;
      }
      await c.decir(`¿Ha sido suerte? Con ${PARAM.semillasRobustez} azares distintos, la actualización gana en ${gana}.`);
      await c.decir('La nube llega a la vez a todos los aparatos de su marca. Por eso defiende tan bien, y por eso es tan peligrosa si un atacante entra en ella.');
      c.real('desde 2024, en el Reino Unido es ilegal vender aparatos conectados con una contraseña de fábrica igual para todos. California lo prohíbe desde 2020.');
    },
  };

  // ================================================================== fase 4
  const nombre = (c, id) => c.G.nodo.get(id).nombre;
  const horas = h => h === 1 ? '1 hora' : `${fmt(h)} horas`;
  // Arcos de las aristas `nube` que salen de una nube (para pintarlas).
  const aristasDe = (c, id, tipo) => c.G.sal.get(id).filter(a => a.tipo === tipo).map(a => a.e);

  // ------------------------------------------------------------------ 4
  const frio = {
    id: 'frio', titulo: 'El frío del supermercado', corto: 'Frío',
    notas: 'Riesgo de terceros. Target (2013): los atacantes entraron con las credenciales de su empresa de climatización y llegaron a las cajas. Fuente: Comité de Comercio del Senado de EE. UU., «A "Kill Chain" Analysis of the 2013 Target Data Breach» (2014). El controlador enseña a la pantalla lo que quiere el atacante: es la idea de Stuxnet, sin nombrarlo.',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G;
      const camaras = c.ciudad.nodos.filter(n => n.tipo === 'camara-frigorifica').map(n => n.id);
      const ruta = S.dijkstra(G, 'internet', { peso: 'ruido' }).camino('sm-pasarela');
      const dom = S.dominio(G, ['sm-pasarela']);
      const cas = S.cascada(G, dom);
      const hFrio = Math.min(...camaras.map(id => cas.t.get(id)));
      const aCaja = S.rutas(G, 'sm-pasarela', 'sm-tpv', { maxSaltos: 1 })[0];
      const proveedor = nombre(c, 'mant-clima').split(' (')[0];

      M.irARect(20, 380, 760, 300);
      M.marcar('sm-pasarela', 'dest');
      await c.decir(`En el Centro hay un supermercado con ${camaras.length} cámaras frigoríficas. Cada una tiene un controlador, y todos dependen de esta pasarela.`);
      await c.decir('La pasarela no responde desde Internet. Parece a salvo.');
      await c.preguntar({
        texto: 'Entonces, ¿quién puede entrar en ella desde fuera?',
        opciones: ['Nadie: no está en Internet', 'La empresa que la mantiene en remoto', 'Solo alguien desde dentro del supermercado'],
        correcta: 1,
        async revelar() { M.alternarTipo('proveedor', true); await c.recorrer(ruta.arcos, 900); },
        explicacion: `La empresa de mantenimiento, ${proveedor}: su técnico entra en remoto para revisarla. Y también la nube de FríoNet, que le manda actualizaciones. Ninguna de las dos la controla el supermercado.`,
      });
      await c.vineta('proveedor', `El técnico de ${proveedor} entra en remoto en la pasarela de frío y también en la climatización del hospital. Quien controle su portátil tiene sus mismas llaves.`);
      M.limpiarRuta();
      M.marcar(ruta.nodos.slice(1), 'inf');
      await c.decir(`Desde la pasarela, el atacante manda en los ${camaras.length} controladores de frío.`);
      await c.cascada(dom, { msHora: 900 });
      await c.vineta('termometro', `El controlador enseña en la pantalla lo que quiere el atacante: 4 °C. Dentro, la temperatura sube. A las ${horas(hFrio)} hay que tirar la comida.`, { horas: hFrio, etiqueta: 'Así se nota' });
      M.limpiarEstados(); M.ponerCapa('red');
      M.marcar('sm-tpv', 'dest');
      await c.recorrer([...ruta.arcos, ...aCaja.arcos], 700);
      await c.decir('La pasarela, además, está en la misma red que la caja: desde el frío se llega a las tarjetas de los clientes.');
      c.real('en 2013, los atacantes de la cadena Target entraron con las credenciales de su empresa de climatización y llegaron a las cajas. Se llevaron los datos de decenas de millones de tarjetas.');
    },
  };

  // ------------------------------------------------------------------ 5
  const agua = {
    id: 'agua', titulo: 'La potabilizadora', corto: 'Agua',
    notas: 'Oldsmar (Florida, febrero de 2021): se informó de un acceso remoto a la HMI con una contraseña compartida que subió la sosa cáustica de 100 a 11.100 ppm; el operador lo vio y lo deshizo. En 2023, el antiguo responsable municipal dijo que probablemente fue un error de un empleado: contarlo como «caso investigado». Fuentes: comunicado del sheriff del condado de Pinellas (8-2-2021) y prensa de abril de 2023. Ideas: humano en el bucle y sensores independientes (arista «vigila»).',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G;
      const ruta = S.dijkstra(G, 'internet', { peso: 'ruido' }).camino('etap-plc-dosis');
      const base = ruta.nodos.slice(1);
      const sensores = c.ciudad.aristas.filter(e => e.tipo === 'protege' && e.t === 'etap-dosificador').map(e => e.f);
      const todo = [...base, ...sensores];
      const sano = S.impacto(G, base), malo = S.cascada(G, todo);
      const hDep = malo.t.get('deposito');

      M.irARect(20, 20, 1170, 600);
      M.marcar('etap-dosificador', 'dest');
      await c.decir('La potabilizadora trata el agua del río y la manda al depósito. Un PLC, un pequeño ordenador industrial, dosifica los reactivos. Dos sensores, de pH y de cloro, miden el agua por su cuenta.');
      await c.decir('Su pantalla de control (HMI) tiene un escritorio remoto con una contraseña compartida, para que los técnicos puedan entrar desde casa.');
      await c.recorrer(ruta.arcos, 900);
      await c.vineta('hmi', 'Alguien entra en remoto en la pantalla de control y dispara la sosa cáustica. El sensor de pH, que mide por su cuenta, da la alarma; el operador lo ve y la devuelve a su valor.');
      M.limpiarRuta();
      M.marcar(base, 'inf');
      M.alternarTipo('protege', true);
      M.marcar(sensores, 'dest');
      await c.preguntar({
        texto: 'El atacante controla la pantalla y el PLC. ¿Qué ha evitado que el agua llegue mal a las casas?',
        opciones: ['La contraseña del escritorio remoto', 'Los sensores de pH y de cloro, que miden por su cuenta', 'Que el depósito estaba lleno'],
        correcta: 1,
        async revelar() { await c.cascada(base, { horas: 2, msHora: 700 }); },
        explicacion: `Los sensores. El PLC puede engañar a la pantalla, pero los sensores miden el agua de verdad: mientras uno siga sano, la manipulación no llega al depósito${sano.personas ? '' : ' y nadie se queda sin agua'}. Y había una persona mirando.`,
      });
      await c.decir('Pero los sensores están en la misma red que el PLC. ¿Y si el atacante también llega a ellos?');
      M.limpiarEstados();
      M.marcarAristas(G.sal.get('etap-plc-dosis').filter(a => sensores.includes(a.t)).map(a => a.e), 'contagio');
      await c.cascada(todo, { msHora: 900, titulo: 'Reloj, con los sensores comprometidos' });
      await c.vineta('grifo', `Sin sensores sanos, nadie ve la alarma a tiempo. En ${horas(hDep)}, el agua del depósito deja de ser potable y hay que avisar a ${fmt(malo.personas)} personas.`, { etiqueta: 'Así se nota' });
      await c.decir('Por eso los sensores de seguridad tienen que ir en otra red, separada de la del PLC. El hospital aguanta gracias a su aljibe.');
      c.real('en 2021, en Oldsmar (Florida), se informó de que alguien había entrado en remoto en la potabilizadora y había subido la sosa cáustica. El operador lo vio y lo deshizo. Años después, el ayuntamiento dijo que pudo ser un error de un empleado: es un caso investigado.');
    },
  };

  // ------------------------------------------------------------------ 6
  const CORTOS = {
    'cc-pc-oficina': 'el PC de oficina', 'cc-ingeniero': 'el portátil del ingeniero', 'cc-vpn': 'la VPN',
    'cc-pc-operador': 'el puesto del operador', 'cc-scada': 'el SCADA', 'se-rtu1': 'la RTU 1',
  };
  const a = t => t.startsWith('el ') ? 'al ' + t.slice(3) : 'a ' + t;
  // Descripción de una ruta en palabras. `quitar`: saltos finales que se omiten (comunes a todas).
  function describir(ruta, quitar = 0) {
    return ruta.arcos.slice(0, ruta.arcos.length - quitar).map((x, i) => {
      const t = CORTOS[x.t] || x.t;
      const txt = x.tipo === 'phishing' ? `un correo ${a(t)}`
        : x.tipo === 'secreto' ? `la contraseña de ${t}, que estaba guardada`
        : x.tipo === 'expuesto' ? `probar contraseñas contra ${t}`
        : x.tipo === 'it-ot' ? `saltar ${a(t)}` : t;
      return i ? txt : txt[0].toUpperCase() + txt.slice(1);
    }).join(' → ');
  }
  // Cuántos saltos finales comparten todas las rutas.
  function finalComun(rutas) {
    let k = 0;
    while (rutas.every(r => r.arcos.length > k + 1 && r.arcos[r.arcos.length - 1 - k].e === rutas[0].arcos[rutas[0].arcos.length - 1 - k].e)) k++;
    return k;
  }
  const subestacion = {
    id: 'subestacion', titulo: 'La subestación', corto: 'Subestación',
    notas: 'Dijkstra con el «ruido» como peso, como en la fase 2 de Cervantes. Ucrania (23-12-2015): correo con BlackEnergy, robo de las credenciales de la VPN y apertura de interruptores desde el propio SCADA; unos 225.000 clientes sin luz durante horas. Fuente: E-ISAC y SANS ICS, «Analysis of the Cyber Attack on the Ukrainian Power Grid» (2016).',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G;
      const rutas = S.rutas(G, 'internet', 'se-rtu1', { maxSaltos: 7 });   // de menos a más ruido
      const orden = rutas.slice().sort((a, b) => a.saltos - b.saltos || b.ruido - a.ruido);
      const mejor = rutas[0], L = 'ABCD';
      const masLarga = mejor.saltos === Math.max(...rutas.map(r => r.saltos));
      const comun = finalComun(rutas);

      M.encajar(true);
      M.marcar('se-rtu1', 'dest');
      await c.decir('El centro de control eléctrico maneja la Subestación Este: cuatro interruptores, uno por línea. Las órdenes viajan del servidor SCADA a tres unidades remotas (RTU).');
      await c.decir(`Desde Internet hay ${rutas.length} rutas hasta la RTU 1. Unas son más cortas que otras, y no todas hacen el mismo ruido.`);
      for (const [k, r] of orden.entries()) {
        M.resaltarRuta(r.arcos);
        await c.decir(`Ruta ${L[k]}: ${describir(r)}. ${r.saltos} saltos.`);
      }
      M.limpiarRuta();
      await c.decir('Cada paso deja un rastro distinto. Probar contraseñas o saltar de la oficina a la red de control se nota mucho; usar una contraseña robada, casi nada.');
      const barras = c.barras({ titulo: 'Ruido de cada ruta (menos es mejor para el atacante)', max: Math.max(...rutas.map(r => r.ruido)), unidad: 'de ruido', filas: orden.map((r, k) => ({ id: L[k], nombre: `Ruta ${L[k]} · ${r.saltos} saltos` })) });
      await c.preguntar({
        texto: '¿Qué ruta hace menos ruido?',
        opciones: orden.map(r => `${describir(r, comun)}…`),
        correcta: orden.indexOf(mejor),
        async revelar() {
          for (const [k, r] of orden.entries()) { M.resaltarRuta(r.arcos); barras.activa(L[k]); barras.poner(L[k], r.ruido); await c.esperar(900); }
          M.resaltarRuta(mejor.arcos); barras.activa(L[orden.indexOf(mejor)]);
        },
        explicacion: `La ${L[orden.indexOf(mejor)]}${masLarga ? `: es la más larga (${mejor.saltos} saltos), pero` : ':'} cada paso parece normal: un correo, una contraseña guardada y una VPN que se usa a diario. Dijkstra la encuentra sin probar todas las rutas.`,
      });
      await c.vineta('vpn', 'El atacante usa la llave que alguien guardó en un fichero. Para la VPN, es un empleado más que entra a trabajar.');
      c.real('en diciembre de 2015, unos atacantes entraron así en tres distribuidoras eléctricas de Ucrania: un correo con un programa malicioso, las contraseñas de la VPN y, desde el centro de control, los interruptores. Unos 225.000 clientes se quedaron sin luz durante horas.');
    },
  };

  // ------------------------------------------------------------------ 7
  const apagon = {
    id: 'apagon', titulo: 'El apagón', corto: 'Apagón',
    notas: 'Cascada por la capa física. Industroyer (17-12-2016): órdenes IEC 104 directas a los interruptores de una subestación cerca de Kiev; cortó parte del consumo de la ciudad durante cerca de una hora. Fuente: ESET, «Win32/Industroyer» (2017). Industroyer2 (2022) se detuvo antes de actuar (CERT-UA y ESET).',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G;
      const dom = S.dominio(G, ['cc-scada']);
      const cas = S.cascada(G, dom);
      const OPS = { luz: 'La luz de los barrios', frio: 'El frío del supermercado', agua: 'El agua del grifo' };
      const claves = Object.keys(OPS);
      const ultimo = claves.slice().sort((a, b) => cas.servicios[b].desde - cas.servicios[a].desde)[0];
      const frio = cas.servicios.frio.desde, aguaH = cas.servicios.agua.desde;
      const sinGen = S.cascada(S.grafo({ ...c.ciudad, aristas: c.ciudad.aristas.filter(e => e.f !== 'hos-generador') }), dom).t.get('hospital');

      M.encajar(true); M.ponerCapa('ambas');
      M.marcar([...dom], 'inf');
      await c.decir('El atacante ya está en el SCADA. Desde ahí manda en las tres RTU, y cada RTU, en sus interruptores.');
      await c.vineta('scada', 'En la pantalla del centro de control, el ratón se mueve solo y abre los interruptores uno a uno. El operador lo ve y no puede pararlo.');
      await c.preguntar({
        texto: 'Se abren los cuatro interruptores. ¿Qué servicio cae el último?',
        opciones: claves.map(s => OPS[s]),
        correcta: claves.indexOf(ultimo),
        async revelar() { await c.cascada(dom, { msHora: 800 }); },
        explicacion: `${OPS[ultimo]}: el depósito tiene reserva para ${horas(aguaH)}. El frío aguanta ${horas(frio)}. Y el hospital no cae: tiene generador y aljibe.`,
      });
      await c.vineta('calle', `A oscuras al instante y sin semáforos. El frío aguanta ${horas(frio)}; el agua, ${horas(aguaH)}. El hospital sigue con luz: tiene generador.`, { frio, agua: aguaH, etiqueta: 'Así se nota' });
      if (sinGen === 0) await c.decir('Sin el generador, el hospital caería al instante: lo salva esa arista de respaldo.');
      await c.decir(`${fmt(cas.personas)} personas afectadas, y el atacante no ha tocado ni un cable.`);
      c.real('en 2016, el programa Industroyer mandó órdenes directamente a los interruptores de una subestación cerca de Kiev y dejó sin luz a parte de la ciudad durante cerca de una hora.');
    },
  };

  // ------------------------------------------------------------------ 8
  const semaforos = {
    id: 'semaforos', titulo: '¿Y si caen los semáforos?', corto: 'Semáforos',
    notas: 'Ghena et al., «Green Lights Forever: Analyzing the Security of Traffic Infrastructure», USENIX WOOT 2014: con permiso de una administración de Míchigan, entraron por la red inalámbrica sin cifrar y con credenciales por defecto, y pudieron cambiar los semáforos. El monitor de conflictos (MMU), un circuito aparte, impedía los verdes cruzados. En EE. UU. el modo de fallo suele ser rojo intermitente; en España, ámbar intermitente. En el modelo, el monitor no es un nodo: se cuenta en la viñeta.',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G;
      const ruta = S.bfs(G, 'internet').camino('tr-cruce1');
      const dom = S.dominio(G, ['tr-central']); dom.add('tr-modem');
      const cruces = c.ciudad.nodos.filter(n => n.tipo === 'cruce');

      M.irARect(20, 380, 760, 260);
      M.marcar('tr-modem', 'dest');
      await c.decir('La central de semáforos del Centro se conecta con un módem 4G. El módem sigue con la contraseña de fábrica y responde desde Internet.');
      await c.recorrer(ruta.arcos, 900);
      M.limpiarRuta();
      M.marcar([...dom], 'inf');
      await c.decir(`${ruta.arcos.length} saltos desde Internet, y el atacante manda en los ${cruces.length} cruces del Centro.`);
      await c.preguntar({
        texto: 'El atacante ordena poner todos los semáforos en verde a la vez. ¿Qué pasa?',
        opciones: ['Choques en todos los cruces', 'Los cruces se ponen en ámbar intermitente', 'Nada: los semáforos no le hacen caso'],
        correcta: 1,
        async revelar() { await c.vineta('verde', 'El atacante ordena verde en todas las direcciones. Un monitor de conflictos, un circuito aparte y sin red, lo detecta y pone el cruce en ámbar intermitente.'); },
        explicacion: 'Ámbar intermitente. Cada cruce tiene un monitor de conflictos: un circuito aparte, sin conexión a la red, que no deja encender dos verdes que se cruzan. El atacante no puede provocar choques, pero sí un atasco enorme.',
      });
      await c.cascada(dom, { horas: 1 });
      await c.decir('El atasco llega a todo el Centro y atrapa también a las ambulancias y a los autobuses.');
      await c.decir('El monitor es una barrera física, como los sensores de la potabilizadora: no impide el ataque, pero limita el daño.');
      c.real('en 2014, unos investigadores de la Universidad de Míchigan, con permiso de la administración, demostraron que podían cambiar los semáforos de una ciudad desde su red inalámbrica. No pudieron poner verdes cruzados: lo impedía el monitor de conflictos.');
    },
  };

  // ------------------------------------------------------------------ 9
  const hogares = {
    id: 'hogares', titulo: '¿Y si se encienden todos a la vez?', corto: 'A la vez',
    notas: 'Soltan, Mittal y Poor, «BlackIoT: IoT Botnet of High Wattage Devices Can Disrupt the Power Grid», USENIX Security 2018 (Princeton), ataque «MadIoT». Es un estudio con simulaciones, no un caso real. En el modelo, cada línea salta si se encienden a la vez al menos el 60 % de sus termostatos y enchufes (aristas «demanda», umbral en el interruptor). En una red real harían falta muchísimos más aparatos: decirlo.',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G, NUBE = 'nube-casalista';
      const cargas = c.ciudad.aristas.filter(e => e.tipo === 'demanda');
      const dom = S.dominio(G, [NUBE]);
      const cas = S.cascada(G, dom);
      const cerraduras = [...dom].filter(id => G.nodo.get(id).tipo === 'cerradura');
      const norte = G.nodo.get('se-int-norte'), nNorte = cargas.filter(e => e.t === 'se-int-norte').length;
      const nube = aristasDe(c, NUBE, 'nube');

      M.encajar(true);
      await c.decir('Hasta ahora, el atacante iba a por la subestación. ¿Puede dejar un barrio a oscuras sin tocarla?');
      M.ponerCapa('ambas'); M.alternarTipo('demanda', true);
      M.marcar(cargas.map(e => e.f), 'dest');
      await c.decir(`En las casas hay ${cargas.length} termostatos y enchufes que encienden calefacciones y radiadores: lo que más consume. Cada uno tira de la línea de su barrio.`);
      await c.decir('Todos son de la marca CasaLista, y todos obedecen a su nube.');
      M.alternarTipo('demanda', false);
      await c.preguntar({
        texto: 'Si un atacante entra en la nube de CasaLista, ¿puede apagar los barrios?',
        opciones: ['No: la subestación está a salvo', 'Sí: encendiendo a la vez todos los radiadores', 'Solo si además corta los cables'],
        correcta: 1,
        async revelar() {
          M.marcar(NUBE, 'inf');
          M.marcarAristas(nube, 'contagio');
          await c.esperar(1200);
          M.marcarAristas(nube, 'contagio', false);
          await c.vineta('pico', 'A la misma hora, la nube manda encender todos los termostatos y radiadores. El consumo supera lo que aguanta la línea, su protección salta y el barrio se queda a oscuras.');
          await c.cascada(dom, { horas: 1 });
        },
        explicacion: `Sí. Basta con que se enciendan a la vez ${norte.umbral} de los ${nNorte} aparatos del Barrio Norte para que salte la protección de su línea. ${fmt(cas.personas)} personas a oscuras, y nadie ha tocado la subestación.`,
      });
      if (cerraduras.length) await c.decir(`De paso, la misma nube puede abrir las cerraduras de ${cerraduras.length} casas.`);
      await c.decir('Henaria es una maqueta y no guarda las proporciones: en una ciudad de verdad harían falta muchísimos más aparatos encendidos a la vez, todos obedeciendo a la misma nube.');
      c.real('en 2018, un estudio de la Universidad de Princeton calculó que una red de aparatos infectados que consumen mucho, encendidos a la vez, podría provocar apagones. Es una simulación: no ha ocurrido.');
    },
  };

  // ------------------------------------------------------------------ 10
  const hospital = {
    id: 'hospital', titulo: '¿Y si atacan el hospital?', corto: 'Hospital',
    notas: 'Estar preparado para un fallo no es estar preparado para un ataque: el generador cubre la luz, no la manipulación del BMS. WannaCry (mayo de 2017): afectó a una tercera parte de los hospitales del NHS en Inglaterra y obligó a cancelar unas 19.000 citas (National Audit Office, «Investigation: WannaCry cyber attack and the NHS», 2017). Bombas de infusión: en 2015 la FDA desaconsejó un modelo de Hospira (Symbiq) porque se podía manejar a distancia. Hablar de operaciones aplazadas, sin dramatizar.',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G;
      const dom = S.dominio(G, ['hos-bms']);
      const ruta = S.dijkstra(G, 'internet', { peso: 'ruido' }).camino('hos-bms');
      const cas = S.cascada(G, dom);
      const hQ = cas.t.get('hospital');
      const rutaB = S.bfs(G, 'internet').camino('hos-bomba1');
      const proveedor = nombre(c, ruta.nodos[1]).split(' (')[0];

      M.irARect(20, 470, 1170, 510);
      M.marcar('hospital', 'dest');
      await c.decir('El hospital tiene generador y aljibe: en el apagón aguantó. Pero los quirófanos necesitan una temperatura y una humedad controladas, y de eso se encarga el control de climatización (BMS).');
      await c.decir(`Ese BMS lo mantiene en remoto ${proveedor}, la misma empresa que el frío del supermercado.`);
      M.alternarTipo('proveedor', true);
      await c.recorrer(ruta.arcos, 900);
      M.limpiarRuta();
      M.marcar(ruta.nodos.slice(1), 'inf');
      await c.preguntar({
        texto: 'En el apagón, el generador salvó al hospital. ¿Lo salva ahora?',
        opciones: ['Sí: tiene generador', 'No: el ataque no corta la luz, cambia la climatización', 'Sí: tiene aljibe'],
        correcta: 1,
        async revelar() { await c.cascada(dom, { msHora: 900 }); },
        explicacion: `No. El generador cubre un corte de luz, y aquí la luz sigue llegando. Lo que cambia es la climatización: a las ${horas(hQ)}, los quirófanos ya no están en condiciones.`,
      });
      await c.vineta('quirofano', 'Hay luz y agua, pero la temperatura y la humedad se salen de rango. Se aplazan las operaciones que pueden esperar.', { horas: hQ, etiqueta: 'Así se nota' });
      M.limpiarEstados(); M.ponerCapa('red');
      M.marcar('hos-pc', 'dest');
      await c.decir('Las bombas de infusión, además, están en la misma red que el PC de administración.');
      await c.recorrer(rutaB.arcos, 900);
      const k = rutaB.arcos.length - 1;
      await c.decir(`Basta un correo a ese PC para tenerlas a ${k === 1 ? 'un solo salto' : k + ' saltos'}. Separar la red de los aparatos médicos de la de las oficinas corta ese camino.`);
      c.real('en 2017, el programa WannaCry bloqueó ordenadores de muchos hospitales del Reino Unido y obligó a cancelar miles de citas y operaciones.');
    },
  };

  // ------------------------------------------------------------------ 11
  const privacidad = {
    id: 'privacidad', titulo: '¿Y si no se apaga nada?', corto: 'Privacidad',
    notas: 'Impacto sin cascada: personas cuyas imágenes o datos quedan expuestos. En 2014 apareció una web (Insecam) que emitía cámaras de todo el mundo con la contraseña de fábrica; la autoridad de protección de datos del Reino Unido (ICO) avisó a los usuarios. El grabador de las cámaras del supermercado está en la misma red que la caja (otra vez Target).',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G;
      const res = epidemia(c);
      const inf = [...res.infectadosAlguna];
      const imp = S.impacto(G, inf);
      const tipo = id => G.nodo.get(id).tipo;
      const camaras = inf.filter(id => G.nodo.get(id).casa && (tipo(id) === 'camara' || tipo(id) === 'vigilabebes'));
      const cerraduras = inf.filter(id => tipo(id) === 'cerradura');
      const tarjetas = inf.includes('sm-tpv') ? G.nodo.get('sm-tpv').personas : 0;
      const arcoCaja = res.historia.flatMap(h => h.arcos).find(a => a.t === 'sm-tpv');
      const { opciones, correcta } = opcionesNumericas(imp.propio, [0, imp.propio - tarjetas]);

      M.irARect(...RECT_BARRIOS);
      await c.decir('No todos los ataques apagan algo. Volvamos al gusano de la escena 2, el de las cámaras.');
      await c.animarContagio(res, { msPaso: 250 });
      await c.decir(`${inf.length} aparatos infectados. Ninguno controla la luz ni el agua: la capa física sigue intacta.`);
      await c.preguntar({
        texto: 'Sin apagar nada, ¿a cuántas personas afecta este ataque?',
        opciones, correcta,
        async revelar() {
          M.marcar([...camaras, ...cerraduras], 'dest');
          if (arcoCaja) { M.resaltarRuta([arcoCaja]); M.pulso('sm-tpv', 'inf'); }
          await c.esperar(1500);
        },
        explicacion: `${fmt(imp.propio)}: las familias de ${camaras.length} cámaras y vigilabebés que graban dentro de casa${cerraduras.length ? `, de ${cerraduras.length === 1 ? 'una cerradura' : cerraduras.length + ' cerraduras'}` : ''}${tarjetas ? ` y ${fmt(tarjetas)} clientes cuyas tarjetas pasan por la caja del supermercado. El gusano llegó a la caja desde el ${nombre(c, arcoCaja.f).toLowerCase()}, que está en su misma red` : ''}.`,
      });
      await c.vineta('directo', 'No se apaga nada, pero las imágenes de dentro de las casas acaban en una web, y las tarjetas que pasan por la caja, en manos del atacante.', { tarjetas: tarjetas || 0, etiqueta: 'Así se nota' });
      await c.decir('Cambiar la contraseña de fábrica y separar la red de las cámaras de la de la caja habría bastado.');
      c.real('en 2014 apareció una web que emitía en directo miles de cámaras de todo el mundo que seguían con la contraseña de fábrica: salones, tiendas, habitaciones de bebés.');
    },
  };

  // ------------------------------------------------------------------ interludio del kiosco
  // «¿Y si cae…?»: un sistema distinto en cada vuelta, con su ruta más silenciosa y su cascada.
  const CANDIDATOS = ['sm-pasarela', 'etap-plc-bombas', 'tr-central', 'hos-bms', 'cc-scada', 'nube-casalista', 'etap-hmi', 'se-rtu2'];
  const INTERLUDIO = {
    titulo: '¿Y si cae…?', candidatos: CANDIDATOS,
    async correr(c, vuelta = 0) {
      const M = c.mapa, S = c.sim, G = c.G;
      const id = CANDIDATOS[vuelta % CANDIDATOS.length];
      const dom = S.dominio(G, [id]);
      const ruta = S.dijkstra(G, 'internet', { peso: 'ruido' }).camino(id);
      M.encajar(true);
      M.marcar(id, 'dest');
      await c.decir(`${nombre(c, id)}. ¿Qué pasa si un atacante llega hasta aquí?`);
      await c.recorrer(ruta.arcos, 650);
      await c.decir(`La ruta más silenciosa desde Internet tiene ${ruta.arcos.length} salto${ruta.arcos.length === 1 ? '' : 's'}.`);
      M.limpiarRuta();
      const cas = await c.cascada(dom, { msHora: 650 });
      const k = cas.caidos.length;
      await c.decir(k === 0 ? 'Por sí solo no apaga nada, pero al atacante le sirve de puente.'
        : `${k} infraestructura${k === 1 ? '' : 's'} deja${k === 1 ? '' : 'n'} de funcionar${cas.personas ? ` y ${fmt(cas.personas)} personas se ven afectadas` : ''}.`);
    },
  };

  // ================================================================== fase 5
  const pct = p => (p < 0.01 ? fmt(Math.round(p * 1000) / 10) : fmt(Math.round(p * 100))) + ' %';
  const ETQ = {
    'etap-hmi': 'la pantalla de control de la potabilizadora', 'etap-plc-bombas': 'el PLC de las bombas',
    'cc-ingeniero': 'el portátil del ingeniero', 'cc-scada': 'el SCADA', 'cc-pc-operador': 'el puesto del operador',
    'se-rtu1': 'la RTU 1', 'se-rtu2': 'la RTU 2', 'se-rtu3': 'la RTU 3', 'sm-tpv': 'la caja del supermercado',
    'nube-casalista': 'la nube de CasaLista', 'nube-camya': 'la nube de CamYa', 'hos-bms': 'la climatización del hospital',
  };
  const PLURAL = { camara: 'cámaras', vigilabebes: 'vigilabebés', cerradura: 'cerraduras', 'bomba-infusion': 'bombas de infusión' };
  const may = t => t[0].toUpperCase() + t.slice(1);
  const listar = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1];
  const de = t => t.startsWith('el ') ? 'del ' + t.slice(3) : 'de ' + t;
  // Riesgo de cada dispositivo: probabilidad del camino más probable desde Internet ×
  // personas afectadas si cae (él y lo que recibe sus órdenes o sus actualizaciones).
  function tablaRiesgo(c) {
    const S = c.sim, G = c.G, alc = S.alcanzabilidad(G, 'internet').p;
    return c.ciudad.nodos.filter(n => S.contagiable(G, n.id)).map(n => {
      const imp = S.impacto(G, [...S.dominio(G, [n.id])]).personas, p = alc.get(n.id) || 0;
      return { id: n.id, tipo: n.tipo, p, imp, riesgo: p * imp };
    });
  }
  // Las tres estrategias de la escena 12: lo más alcanzable, lo más grave y lo de más riesgo.
  function estrategiasRiesgo(c) {
    const idx = id => c.G.idx.get(id);
    const filas = tablaRiesgo(c).filter(f => f.imp > 0);
    const A = filas.slice().sort((a, b) => b.p - a.p || idx(a.id) - idx(b.id)).slice(0, 3);
    const B = filas.slice().sort((a, b) => b.imp - a.imp || a.p - b.p || idx(a.id) - idx(b.id)).slice(0, 3);
    const C = filas.slice().sort((a, b) => b.riesgo - a.riesgo || idx(a.id) - idx(b.id)).slice(0, 3);
    const suma = xs => xs.reduce((s, f) => s + f.riesgo, 0);
    return { filas, A, B, C, suma };
  }

  // ------------------------------------------------------------------ 12
  const riesgo = {
    id: 'riesgo', titulo: 'Alcanzable frente a grave', corto: 'Riesgo',
    notas: 'Riesgo = probabilidad × impacto. Probabilidad: la del camino más probable desde Internet (Dijkstra con −log p). Impacto: personas afectadas si cae el dispositivo y lo que recibe sus órdenes. El eje horizontal es logarítmico (cada marca multiplica): decirlo solo si preguntan. Los que no afectan a nadie directamente (bombillas, routers, la pasarela de frío) no salen en el gráfico, pero hacen de puente: recordarlo con la escena 3. «En la vida real»: catálogo KEV (Known Exploited Vulnerabilities) de CISA; también EPSS, de FIRST, que estima la probabilidad de explotación.',
    async correr(c) {
      const M = c.mapa, G = c.G;
      const { filas, A, B, C, suma } = estrategiasRiesgo(c);
      const nombreDe = f => ETQ[f.id] || 'el ' + G.nodo.get(f.id).nombre.replace(/ \(.*?\)/, '').toLowerCase();
      const describe = xs => xs.every(f => f.tipo === 'camara') ? `Tres cámaras de casa` : may(listar(xs.map(nombreDe)));
      // Un punto por coordenadas: las cámaras iguales van juntas.
      const grupos = new Map();
      for (const f of filas) { const k = f.p.toFixed(4) + '|' + f.imp; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(f); }
      const puntos = [...grupos.values()].map(fs => ({
        x: fs[0].p, y: fs[0].imp, n: fs.length, ids: fs.map(f => f.id),
        nombre: fs.length > 1 ? `${fs.length} ${PLURAL[fs[0].tipo] && fs.every(f => f.tipo === fs[0].tipo) ? PLURAL[fs[0].tipo] : 'aparatos'}` : may(nombreDe(fs[0])),
      }));
      const en = xs => p => p.ids.some(id => xs.some(f => f.id === id));
      const sinImpacto = c.ciudad.nodos.filter(n => c.sim.contagiable(G, n.id)).length - filas.length;

      M.encajar(true);
      await c.decir('Hemos visto muchos ataques. Pero un defensor no puede protegerlo todo a la vez. ¿Por dónde empieza?');
      const caja = c.lamina({ etiqueta: 'Cada punto, un dispositivo', titulo: 'Alcanzable frente a grave' });
      const graf = c.dispersion(caja, {
        ejeX: 'Probabilidad de que llegue un atacante', ejeY: 'Personas afectadas si cae',
        puntos, escalaX: 'log', minX: 0.004, maxX: 0.7, maxY: Math.max(...filas.map(f => f.imp)) * 1.1, fmtX: pct,
        cuadrantes: ['Grave, pero lejos', 'Grave y a mano', 'Lejos y poco grave', 'A mano, poco grave'],
      });
      await c.decir('Cada punto es un aparato. Cuanto más a la derecha, más fácil es que llegue un atacante desde Internet. Cuanto más arriba, más personas sufren si cae.');
      await c.decir(`Solo salen los que afectan a alguien: ${filas.length}. Los otros ${sinImpacto} no hacen daño por sí solos, aunque sirven de puente.`);
      graf.marcar(en(A), 'A'); await c.esperar(900);
      graf.marcar(en(B), 'B'); await c.esperar(900);
      graf.marcar(en(C), 'C');
      await c.preguntar({
        texto: 'Tenéis 3 parches. ¿Cuáles elegís?',
        opciones: [describe(A), describe(B), describe(C)],
        correcta: 2,
        async revelar() {
          graf.iso(C[2].riesgo, 'mismo riesgo');
          const barras = c.barras({ titulo: 'Riesgo que quitan los 3 parches (probabilidad × personas)', max: suma(C), unidad: 'de riesgo', filas: [{ id: 'A', nombre: 'A · lo más alcanzable' }, { id: 'B', nombre: 'B · lo más grave' }, { id: 'C', nombre: 'C · alcanzable y grave' }] });
          for (const [k, xs] of [['A', A], ['B', B], ['C', C]]) { barras.activa(k); barras.poner(k, Math.round(suma(xs))); await c.esperar(800); }
          graf.marcar(en(C), 'C', true);
        },
        explicacion: `La C. Las cámaras se alcanzan fácil, pero apenas hacen daño. El SCADA y las RTU hacen mucho daño, pero están lejos. ${may(nombreDe(C[0]))} está en los dos lados: muy alcanzable (${pct(C[0].p)}) y muy grave (${fmt(C[0].imp)} personas). Riesgo = probabilidad × impacto.`,
      });
      c.cerrarLamina();
      M.ponerCapa('ambas');
      for (const f of C) { M.marcar(f.id, 'dest'); M.pulso(f.id, 'alc'); }
      await c.decir('Primero estos tres, y luego los siguientes de la lista, por orden de riesgo.');
      c.real('los equipos de seguridad cruzan la gravedad de cada fallo con la probabilidad de que lo usen contra ellos. Hay listas públicas de los fallos que ya se usan en ataques, como el catálogo KEV de la agencia de ciberseguridad de EE. UU.');
    },
  };

  // ------------------------------------------------------------------ 13
  function textoCorte(c, e) {
    const x = c.ciudad.aristas.find(a => a.id === e);
    const n = id => CORTOS[id] || ETQ[id] || 'el ' + c.G.nodo.get(id).nombre.toLowerCase();
    if (x.tipo === 'phishing') return `el correo de fuera ${a(n(x.t))}`;
    return `el paso ${de(n(x.f))} ${a(n(x.t))}`;
  }
  const segmentar = {
    id: 'segmentar', titulo: 'Segmentar', corto: 'Segmentar',
    notas: 'Corte mínimo (Edmonds-Karp, capacidad 1 por arista), como en la fase 3 de Cervantes. Cortar una arista no es desenchufar: es poner un control que el atacante no pueda usar (doble factor, un equipo de salto vigilado, filtrar el correo de un equipo crítico). Hay dos cortes válidos de 2 aristas; el motor muestra uno. IEC 62443: norma internacional de ciberseguridad industrial; organiza la planta en «zonas» y «conductos».',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G, RTU = c.ciudad.meta.rtus;
      const rutas = S.rutas(G, 'internet', 'se-rtu1', { maxSaltos: 7 });
      const corte = S.corteMinimo(G, 'internet', RTU);
      const antes = S.cascada(G, S.dominio(G, ['cc-scada'])).personas;
      const tras = S.bfs(G, 'internet', { cortadas: corte.aristas });
      const alcanzadas = RTU.filter(t => tras.dist.has(t));
      const despues = S.cascada(G, S.dominio(G, alcanzadas)).personas;
      const mejor = rutas[0], k = mejor.arcos.findIndex(x => corte.aristas.includes(x.e));
      const total = S.corteMinimo(G, 'internet', c.ciudad.meta.actuadores);
      const { opciones, correcta } = opcionesNumericas(corte.valor, [1, rutas.length]);

      M.encajar(true);
      M.resaltarRuta(rutas.flatMap(r => r.arcos));
      await c.decir(`En la escena 6 había ${rutas.length} rutas de Internet a la subestación. ¿Y si las cortamos?`);
      await c.decir('Cortar una arista no es desenchufar un cable: es poner un control que el atacante no pueda saltarse. Cada corte cuesta dinero y molesta a quien trabaja: cuantos menos, mejor.');
      await c.preguntar({
        texto: '¿Cuántas aristas hay que cortar, como mínimo, para que ninguna ruta llegue a la subestación?',
        opciones, correcta,
        async revelar() { M.marcarAristas(corte.aristas, 'cortada'); await c.esperar(1500); },
        explicacion: `${corte.valor}: ${listar(corte.aristas.map(e => textoCorte(c, e)))}. Todas las rutas pasan por una de ellas. Lo calcula un algoritmo de flujo máximo: el corte mínimo.`,
      });
      M.limpiarRuta();
      await c.decir('Repetimos el ataque de la escena 6, con esas aristas cortadas.');
      await c.recorrer(mejor.arcos.slice(0, Math.max(1, k)), 800);
      M.pulso(mejor.arcos[Math.max(0, k - 1)].t, 'inf');
      await c.decir(`La ruta más silenciosa se queda en ${CORTOS[mejor.arcos[Math.max(0, k - 1)].t] || 'mitad de camino'}, y no hay ninguna otra que llegue.`);
      M.limpiarRuta();
      const barras = c.barras({ titulo: 'Personas sin luz si el atacante llega a la subestación', max: antes, unidad: 'personas', filas: [{ id: 'antes', nombre: 'Sin cortar' }, { id: 'despues', nombre: `Con ${corte.valor} aristas cortadas` }] });
      barras.poner('antes', antes); await c.esperar(700); barras.poner('despues', despues);
      await c.cascada(alcanzadas, { horas: 1, titulo: 'Reloj, tras el corte' });
      M.ponerCapa('red');
      M.marcarAristas(total.aristas, 'cortada');
      M.marcar(c.ciudad.meta.actuadores, 'dest');
      await c.decir(`Y para toda la ciudad: con ${total.valor} cortes, ningún camino de Internet llega a ninguno de los ${c.ciudad.meta.actuadores.length} aparatos que mueven algo físico.`);
      await c.decir('Con la red segmentada, un atacante puede seguir entrando en una cámara, pero desde ella ya no llega a la luz ni al agua.');
      c.real('la norma internacional de ciberseguridad industrial, IEC 62443, organiza cada planta en zonas y vigila cada paso entre ellas. Es segmentar.');
    },
  };

  // ------------------------------------------------------------------ 14
  const cierre = {
    id: 'cierre', titulo: 'Cierre', corto: 'Cierre',
    notas: 'Las tres preguntas del atacante y su algoritmo: ¿qué tengo a mano? (BFS y Dijkstra), ¿hasta dónde llega? (contagio y centralidad), ¿qué rompo? (cascada en la capa física). Y la del defensor: ¿qué corto? (corte mínimo). Completar aquí la presentación de MESH (grupo, contacto) antes de la Semana de la Ciencia.',
    async correr(c) {
      const M = c.mapa, S = c.sim, G = c.G;
      const b = S.bfs(G, 'internet');
      const hasta2 = b.niveles[1].length + (b.niveles[2] || []).length;
      const total = c.ciudad.nodos.filter(n => S.contagiable(G, n.id)).length;
      const nada = epidemia(c).infectadosAlguna.size;
      const nube = epidemia(c, { intervenciones: [{ paso: PARAM.pasoAlarma, parchear: S.estrategias.marca(PARAM.marcaNube) }] }).infectadosAlguna.size;
      const apagon = S.cascada(G, S.dominio(G, ['cc-scada'])).personas;
      const corte = S.corteMinimo(G, 'internet', c.ciudad.meta.rtus);
      const TILES = [
        ['Alcanzar', `${hasta2} de ${total}`, 'aparatos a dos saltos de Internet. Búsqueda en anchura.'],
        ['Contagiar', `${nada} → ${nube}`, `infectados, sin defensa y con una actualización desde la nube. Centralidad.`],
        ['Romper', fmt(apagon), 'personas sin luz desde el SCADA, sin tocar un cable. Cascada en la capa física.'],
        ['Cortar', `${corte.valor} aristas`, 'y nadie llega desde Internet a la subestación. Corte mínimo.'],
      ];
      M.encajar(true); M.ponerCapa('ambas');
      const caja = c.lamina({ ancha: true, etiqueta: 'Resumen', titulo: 'Lo que hemos visto en Henaria',
        html: `<div class="tiles">${TILES.map(([k, v, t], i) => `<div class="tile" data-i="${i}"><div class="k">${esc(k)}</div><div class="cifra">${esc(v)}</div><p>${esc(t)}</p></div>`).join('')}</div>` });
      const LINEAS = [
        '¿Qué tiene a mano un atacante? Casi todo, si cuenta las nubes de los fabricantes.',
        '¿Hasta dónde llega un gusano? Depende de los puntos centrales: protegerlos frena el contagio.',
        '¿Qué puede romper? Lo que cuelga de la capa física: la luz, el agua, el frío.',
        '¿Y qué hacemos? Ordenar por riesgo y cortar las pocas aristas que lo sostienen todo.',
      ];
      for (const [i, l] of LINEAS.entries()) {
        const t = caja.querySelector(`.tile[data-i="${i}"]`); if (t) t.classList.add('on');
        await c.decir(l);
      }
      await c.decir('Para un atacante, Henaria es un grafo. Para defenderla, hay que mirarla igual.');
      c.lamina({ ancha: true, etiqueta: 'Semana de la Ciencia · MESH · Universidad de Alcalá', html: '<p class="lema">Los atacantes piensan en grafos…<br><span>y los apagones también.</span></p>' });
      await c.decir('Los atacantes piensan en grafos… y los apagones también. Gracias.', 6000);
    },
  };

  const pendiente = (id, titulo, corto) => ({ id, titulo, corto, pendiente: true });
  const ESCENAS = [
    henaria, internet, contagio, vacunar,
    frio, agua, subestacion, apagon,
    semaforos, hogares, hospital, privacidad,
    riesgo, segmentar, cierre,
  ];

  function contador(filas) {
    return `<div class="contador">${filas.map(([k, v]) => `<div><span class="cifra">${fmt(v)}</span><span class="k">${k}</span></div>`).join('')}</div>`;
  }

  root.GUION = { PARAM, ESCENAS, INTERLUDIO };
})(typeof globalThis !== 'undefined' ? globalThis : this);
