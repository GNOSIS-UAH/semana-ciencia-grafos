/* =========================================================================
   Motor del modo juego, «Guardia en Henaria». Sin interfaz: lo usarán la
   página y tools/check-juego.mjs. Requiere sim.js. Expone globalThis.PARTIDA.

   Una partida es un objeto P que avanza por horas. El jugador ordena acciones
   (cuestan presupuesto y ocupan una cuadrilla unas horas) y, a partir de una
   hora oculta T, un gusano y un intruso avanzan por el grafo. El daño físico
   se calcula hora a hora con las mismas reglas que SIM.cascada.

   Todo el azar sale de monedas fijas por (semilla, hora, índice): la misma
   semilla y la misma lista de acciones dan siempre la misma partida, así que
   `reproducir` sirve para verificar una puntuación.

   API:
     nueva(ciudad, mision, semilla)   -> P
     coste(P, accion, objetivo)       -> {coste, horas, molestia} | {error}
     ordenar(P, accion, objetivo)     -> {ok} | {error}
     avanzar(P, horas = 1)            avanza el reloj
     vista(P)                         lo que puede ver el jugador
     resumen(P)                       puntos, pérdidas y lo que hizo el atacante (para el final)
     reproducir(ciudad, mision, semilla, registro) -> P terminada
   ========================================================================= */
(function (root) {
  'use strict';
  const SIM = root.SIM;
  if (!SIM) throw new Error('Carga sim.js antes que partida.js');

  // ---------------------------------------------------------------- reglas
  // Cifras provisionales: se ajustan con los jugadores automáticos de check-juego.mjs.
  const REGLAS = {
    puntos: 10000,
    K: 30,                    // personas por punto y hora sin servicio
    peso: { luz: 1, agua: 1, potable: 2, clima: 1 },
    pesoHospital: 10,         // el hospital pesa más que sus 350 personas
    semaforosHora: 30,        // puntos por hora con los semáforos en ámbar
    comidaPerdida: 250,       // por cámara frigorífica que se echa a perder (una vez)
    privacidad: 0.4,          // puntos por persona con datos o imágenes expuestos (una vez)
    privacidadMin: 20,        // mínimo por aparato de casa que graba o abre la puerta
    botHora: 2,               // puntos por hora y aparato infectado: el gusano los usa para atacar a otros
    aviso: { coste: 150, factor: 0.4 },   // avisar a la población: resta confianza, reduce el daño del agua
    beta: 0.22,               // contagiosidad del gusano por hora
    tiposGusano: ['lan', 'credencial'],
    retrasoIntruso: 2,        // el intruso empieza unas horas después que el gusano
    falsas: 0.04,             // probabilidad por hora de una falsa alarma durante el incidente
    eficaciaCampana: 0.6,     // parte de los vecinos que cambian la contraseña
    margenRespaldo: { deposito: 6, 'sm-frio': 4 },   // horas extra de reserva
    aislado: { iot: 1, it: 8, ot: 25, nube: 30 },    // puntos por hora con un equipo aislado
    manualHora: 12,           // puntos por hora operando a mano una instalación
    sobra: 0.2,               // puntos por moneda de presupuesto sin gastar
    apuesta: { entrada: 300, objetivo: 300 },   // acertar por dónde entraría el intruso y a por qué iría
  };
  const ACCIONES = {
    parchear:      { nombre: 'Parchear',                  sobre: 'nodo',  porCapa: { iot: [100, 1, 0], it: [200, 2, 0], ot: [400, 3, 60] } },
    limpiar:       { nombre: 'Limpiar un equipo',         sobre: 'nodo',  coste: 100, horas: 2 },
    campana:       { nombre: 'Campaña de contraseñas',    sobre: 'zona',  coste: 200, horas: 6 },
    actualizacion: { nombre: 'Pedir una actualización',   sobre: 'marca', coste: 250, horas: 3 },
    cortar:        { nombre: 'Cortar un acceso',          sobre: 'arista', porTipo: {
      expuesto: [150, 1, 0], secreto: [100, 1, 0], phishing: [300, 3, 20], proveedor: [150, 2, 10], 'it-ot': [500, 4, 60], ot: [500, 4, 100] } },
    separar:       { nombre: 'Sacar a otra red',          sobre: 'nodo',  coste: 400, horas: 4, molestia: 30 },
    sonda:         { nombre: 'Poner una sonda',           sobre: 'zona',  coste: 250, horas: 2 },
    auditar:       { nombre: 'Auditar una zona',          sobre: 'zona',  coste: 100, horas: 4 },
    respaldo:      { nombre: 'Reforzar un respaldo',      sobre: 'respaldo', coste: 300, horas: 3 },
    cuadrilla:     { nombre: 'Contratar otra cuadrilla',  sobre: null,    coste: 1200, horas: 0 },
    aislar:        { nombre: 'Aislar',                    sobre: 'nodo',  coste: 0, horas: 0 },
    reconectar:    { nombre: 'Reconectar',                sobre: 'nodo',  coste: 0, horas: 0 },
    manual:        { nombre: 'Operar a mano',             sobre: 'fisico', coste: 300, horas: 2 },
    aviso:         { nombre: 'Avisar a la población',     sobre: null,    coste: 0, horas: 0 },
  };
  // Objetivos del intruso: los nodos que tiene que tomar, en orden.
  const OBJETIVOS = {
    scada:     ['cc-scada'],
    agua:      ['etap-hmi'],
    veneno:    ['etap-hmi', 'etap-ph', 'etap-cloro'],
    frio:      ['sm-pasarela'],
    hospital:  ['hos-bms'],
    semaforos: ['tr-central'],
    caja:      ['sm-tpv'],
  };
  // Gravedad de que el atacante controle `ids`, en las mismas proporciones que la puntuación:
  // personas sin servicio (el hospital pesa más), personas con datos expuestos y un
  // equivalente para lo que no deja a nadie sin servicio (la comida, los semáforos).
  const EQUIVALE = { 'camara-frigorifica': 375, semaforos: 1000 };
  function gravedad(G, ids) {
    const clave = [...ids].sort().join(' ');
    if (!G._grav) G._grav = new Map();          // el grafo no cambia: la cuenta se guarda
    if (G._grav.has(clave)) return G._grav.get(clave);
    const dom = SIM.dominio(G, ids), cas = SIM.cascada(G, dom);
    let g = 0;
    for (const c of cas.caidos) {
      const n = G.nodo.get(c.id);
      g += (n.personas || 0) * (n.tipo === 'hospital' ? REGLAS.pesoHospital : 1) + (EQUIVALE[n.tipo] || 0);
    }
    for (const id of dom) { const n = G.nodo.get(id); if (n.capa !== 'fisico' && n.personas) g += n.personas * REGLAS.privacidad; }
    G._grav.set(clave, g);
    return g;
  }
  const TODAS = Object.keys(ACCIONES);
  const MISIONES = {
    gusano: {
      nombre: 'El gusano', estrellas: [8500, 9500, 9900], horas: 24, ventana: [5, 8], presupuesto: 500, cuadrillas: 1,
      gusano: true, objetivos: [],
      acciones: ['parchear', 'limpiar', 'campana', 'actualizacion', 'cortar', 'aislar', 'reconectar'],
      informes: ['fabrica', 'grabador', 'caja'],
    },
    proveedor: {
      nombre: 'El proveedor', estrellas: [6200, 7300, 8300], horas: 48, ventana: [8, 12], presupuesto: 700, cuadrillas: 1,
      gusano: false, objetivos: ['frio', 'hospital', 'caja'],
      acciones: ['parchear', 'limpiar', 'cortar', 'separar', 'sonda', 'respaldo', 'aislar', 'reconectar', 'manual'],
      informes: ['climatec-sm', 'climatec-hos', 'caja', 'bombas', 'correo-sm', 'correo-hos'],
    },
    agua: {
      nombre: 'El agua', estrellas: [6000, 7500, 9300], horas: 36, ventana: [8, 12], presupuesto: 550, cuadrillas: 1,
      gusano: false, objetivos: ['agua', 'veneno'],
      acciones: ['parchear', 'limpiar', 'cortar', 'separar', 'sonda', 'auditar', 'respaldo', 'aislar', 'reconectar', 'manual', 'aviso'],
      informes: ['hmi', 'sensores', 'hidrocontrol', 'correo-etap', 'historian'],
    },
    subestacion: {
      nombre: 'La subestación', estrellas: [3000, 7000, 9700], horas: 48, ventana: [10, 16], presupuesto: 750, cuadrillas: 1,
      gusano: false, objetivos: ['scada'],
      acciones: ['parchear', 'limpiar', 'cortar', 'sonda', 'auditar', 'aislar', 'reconectar', 'manual'],
      informes: ['fichero-vpn', 'vpn', 'correo-cc', 'ingeniero', 'oficina-ot'],
    },
    noche: {
      nombre: 'La noche larga', estrellas: [2000, 5000, 7200], horas: 72, ventana: [24, 40], presupuesto: 2400, cuadrillas: 1,
      gusano: true, objetivos: ['scada', 'agua', 'veneno', 'frio', 'hospital', 'semaforos', 'caja'],
      acciones: TODAS, informes: null,   // todos
    },
  };

  // ---------------------------------------------------------------- informes
  // Problemas del grafo que le llegan al defensor. `acciones`: lo que lo resuelve.
  // `nodos`: lo que está en juego (para ordenar por riesgo). `oculto`: solo sale con una auditoría.
  const INFORMES = [
    { id: 'fabrica', zona: 'norte', titulo: 'Cámaras con la contraseña de fábrica',
      detalle: G => `${G.ciudad.meta.telnet.length} cámaras y grabadores responden desde Internet con la contraseña de fábrica. Casi todos son de CamYa.`,
      acciones: [['actualizacion', 'CamYa']], nodos: G => [G.ciudad.meta.telnet[0], 'sm-tpv', 'sm-pasarela'] },
    { id: 'grabador', zona: 'centro', titulo: 'El grabador del supermercado responde desde Internet',
      detalle: () => 'El grabador de las cámaras de seguridad del supermercado tiene la contraseña de fábrica y está en la misma red que la caja y la pasarela de frío.',
      acciones: [['parchear', 'sm-cctv']], nodos: () => ['sm-tpv', 'sm-pasarela'] },
    { id: 'caja', zona: 'centro', titulo: 'La caja comparte red con todo el supermercado',
      detalle: () => 'El terminal de pago está en la misma red que el grabador, la climatización y la pasarela de frío.',
      acciones: [['separar', 'sm-tpv']], nodos: () => ['sm-tpv'] },
    { id: 'climatec-sm', zona: 'centro', titulo: 'Climatec entra en remoto en la pasarela de frío',
      detalle: () => 'El técnico de Climatec usa la misma cuenta, sin doble factor, para todos sus clientes.',
      acciones: [['cortar', 'mant-clima>sm-pasarela']], nodos: () => ['sm-pasarela'] },
    { id: 'climatec-hos', zona: 'hospital', titulo: 'Climatec entra en remoto en la climatización del hospital',
      detalle: () => 'La misma cuenta de Climatec da acceso al control de climatización de los quirófanos.',
      acciones: [['cortar', 'mant-clima>hos-bms']], nodos: () => ['hos-bms'] },
    { id: 'bombas', zona: 'hospital', titulo: 'El PC de administración ve los aparatos médicos',
      detalle: () => 'El PC de administración del hospital está en la misma red que las bombas de infusión y la climatización.',
      acciones: [['separar', 'hos-pc']], nodos: () => ['hos-bms', 'hos-bomba1'] },
    { id: 'correo-sm', zona: 'centro', titulo: 'El gerente del supermercado abre cualquier adjunto',
      detalle: () => 'En la última prueba de correo falso, el PC del gerente cayó a la primera.',
      acciones: [['cortar', 'internet>sm-pc']], nodos: () => ['sm-tpv', 'sm-pasarela'] },
    { id: 'correo-hos', zona: 'hospital', titulo: 'Correos falsos en administración del hospital',
      detalle: () => 'El PC de administración recibe correo de fuera sin filtrar.',
      acciones: [['cortar', 'internet>hos-pc']], nodos: () => ['hos-bms'] },
    { id: 'hmi', zona: 'etap', titulo: 'Escritorio remoto en la pantalla de la potabilizadora',
      detalle: () => 'La pantalla de control (HMI) tiene un escritorio remoto abierto a Internet con una contraseña compartida.',
      acciones: [['cortar', 'internet>etap-hmi']], nodos: () => ['etap-hmi'] },
    { id: 'sensores', zona: 'etap', titulo: 'Los sensores de pH y cloro están en la red del PLC',
      detalle: () => 'Quien controle el PLC de dosificación puede llegar también a los sensores que lo vigilan.',
      acciones: [['separar', 'etap-ph'], ['separar', 'etap-cloro']], nodos: () => ['etap-plc-dosis'] },
    { id: 'hidrocontrol', zona: 'etap', titulo: 'Hidrocontrol mantiene la HMI en remoto',
      detalle: () => 'El integrador de la potabilizadora entra en la pantalla de control sin doble factor.',
      acciones: [['cortar', 'mant-scada>etap-hmi']], nodos: () => ['etap-hmi'] },
    { id: 'correo-etap', zona: 'etap', titulo: 'Correo sin filtrar en la oficina de la potabilizadora',
      detalle: () => 'El PC de oficina recibe adjuntos de fuera.',
      acciones: [['cortar', 'internet>etap-pc']], nodos: () => ['etap-hmi'] },
    { id: 'historian', zona: 'etap', titulo: 'El registro de datos llega a la red de control', oculto: true,
      detalle: () => 'El servidor que guarda los datos de la planta (historian) puede abrir conexiones con la pantalla de control.',
      acciones: [['cortar', 'etap-historian>etap-hmi']], nodos: () => ['etap-hmi'] },
    { id: 'fichero-vpn', zona: 'control', titulo: 'Un fichero con las contraseñas de la VPN',
      detalle: () => 'En el escritorio de un PC de oficina del centro de control hay un fichero «accesos.txt».',
      acciones: [['cortar', 'cc-pc-oficina>cc-vpn']], nodos: () => ['cc-scada'] },
    { id: 'vpn', zona: 'control', titulo: 'La VPN admite intentos de contraseña sin límite',
      detalle: () => 'Desde Internet se pueden probar contraseñas contra la VPN sin que se bloquee.',
      acciones: [['cortar', 'internet>cc-vpn']], nodos: () => ['cc-scada'] },
    { id: 'correo-cc', zona: 'control', titulo: 'Correo sin filtrar en la oficina del centro de control',
      detalle: () => 'El PC de oficina recibe adjuntos de fuera.',
      acciones: [['cortar', 'internet>cc-pc-oficina']], nodos: () => ['cc-scada'] },
    { id: 'ingeniero', zona: 'control', titulo: 'El portátil del ingeniero se conecta al SCADA desde casa',
      detalle: () => 'El ingeniero de guardia usa el mismo portátil para el correo y para entrar de noche en el SCADA.',
      acciones: [['cortar', 'internet>cc-ingeniero']], nodos: () => ['cc-scada'] },
    { id: 'oficina-ot', zona: 'control', titulo: 'La oficina llega al puesto del operador', oculto: true,
      detalle: () => 'No hay cortafuegos entre el PC de oficina y el puesto del operador.',
      acciones: [['cortar', 'cc-pc-oficina>cc-pc-operador']], nodos: () => ['cc-scada'] },
    { id: 'modem', zona: 'centro', titulo: 'El módem de los semáforos tiene la contraseña de fábrica',
      detalle: () => 'El módem 4G de la central de semáforos responde desde Internet.',
      acciones: [['parchear', 'tr-modem']], nodos: () => ['tr-central'] },
  ];

  // ---------------------------------------------------------------- utilidades
  const SAL = { gusano: 0x1001, inicio: 0x2002, intruso: 0x3003, alerta: 0x4004, falsa: 0x5005, campana: 0x6006, objetivo: 0x7007 };
  const moneda = (P, sal, a, b) => SIM.moneda(P.semilla ^ sal, a, b);
  const capaDe = n => n.tipo === 'nube' ? 'nube' : n.capa;

  // Horas que le cuesta al intruso un salto: los silenciosos y los difíciles son más lentos.
  const duracion = (G, a) => Math.max(1, 3 - Math.floor(a.ruido / 2)) + Math.min(4, Math.round(Math.log2(1 / Math.max(SIM.prob(G, a), 0.01)) / 1.5));

  // Riesgo de un informe: lo grave que es lo que está en juego, dividido por lo que tardaría
  // el intruso en llegar usando justo ese fallo (por su ruta más silenciosa). Es la misma
  // cuenta que hace el intruso para elegir objetivo. Sirve para ordenar la bandeja al final
  // de la partida y para los jugadores automáticos; el jugador no lo ve mientras juega.
  function riesgoInforme(G, I) {
    if (!G._dj) G._dj = SIM.dijkstra(G, 'internet', { peso: 'ruido' });
    const horasHasta = id => { const r = G._dj.camino(id); return r ? r.arcos.reduce((t, x) => t + duracion(G, x), 0) : Infinity; };
    const grave = Math.max(0, ...I.nodos(G).map(id => gravedad(G, [id])));
    let horas = Infinity;
    for (const [a, o] of I.acciones) {
      if (a === 'cortar') { const arco = G.arcos.find(x => x.e === o); horas = Math.min(horas, horasHasta(arco.f) + duracion(G, arco)); }
      else if (a === 'actualizacion') horas = Math.min(horas, ...G.ciudad.nodos.filter(n => n.marca === o).map(n => horasHasta(n.id)));
      else horas = Math.min(horas, horasHasta(o));
    }
    return grave / (horas + 6);
  }

  // ---------------------------------------------------------------- partida nueva
  const GRAFOS = new WeakMap();
  function nueva(ciudad, mision, semilla = 1) {
    const M = typeof mision === 'string' ? MISIONES[mision] : mision;
    if (!M) throw new Error('Misión desconocida: ' + mision);
    if (!GRAFOS.has(ciudad)) GRAFOS.set(ciudad, SIM.grafo(ciudad));   // el grafo no cambia: se comparte entre partidas
    const G = GRAFOS.get(ciudad);
    const R = { ...REGLAS, ...(M.reglas || {}) };
    const [v0, v1] = M.ventana;
    const P = {
      G, mision: M, misionId: typeof mision === 'string' ? mision : M.id, semilla, R,
      hora: 0, fin: M.horas, terminada: false,
      T: v0 + Math.floor(SIM.moneda(semilla ^ SAL.inicio, 0, 0) * (v1 - v0 + 1)),
      presupuesto: M.presupuesto, gastado: 0,
      cuadrillas: Array.from({ length: M.cuadrillas || 1 }, () => 0),   // hora en que queda libre cada una
      tareas: [],                 // acciones en curso
      parcheados: new Set(), cortadas: new Set(), aislados: new Set(), sondas: new Set(),
      manual: new Set(), margen: new Map(), aviso: false,
      infectados: new Set(),      // gusano
      tomados: new Set(),         // intruso
      intruso: { objetivo: null, salto: null, hechos: new Set(), ruta: null },
      apuesta: null, pronostico: null, cambios: 0,
      gusanoFuera: false,
      expuestos: new Set(),       // nodos cuya privacidad ya se ha descontado
      fis: new Map(),             // estado físico: id -> {caido, manip, perdidos:Set}
      desde: new Map(),           // hora desde la que se cumple la condición de cada arista física
      informes: [], alertas: [], registro: [], oculto: [],
      perdidas: {},               // puntos perdidos por causa
    };
    for (const id of G.fisicos) P.fis.set(id, { caido: false, manip: false, perdidos: new Set() });
    const ids = M.informes ? new Set(M.informes) : null;
    for (const I of INFORMES) if (!ids || ids.has(I.id)) {
      P.informes.push({ id: I.id, zona: I.zona, titulo: I.titulo, detalle: I.detalle(G), acciones: I.acciones.map(([a, o]) => ({ a, o })),
        visible: !I.oculto, riesgo: riesgoInforme(G, I) });
    }
    // Lo que haría el intruso si nadie tocara nada: su primer objetivo y su primer salto.
    // Es lo que se apuesta antes de empezar; no depende de lo que haga después el defensor.
    if (M.objetivos.length) {
      const B = bloqueo(P), clave = elegirObjetivo(P, B);
      const ruta = clave && rutaIntruso(P, B, OBJETIVOS[clave][0]);
      if (ruta && ruta.arcos.length) P.pronostico = { objetivo: clave, entrada: ruta.arcos[0].t, ruta: ruta.arcos.map(a => a.e) };
    }
    return P;
  }

  // ---------------------------------------------------------------- estado de la red
  // Arcos que el atacante puede usar ahora.
  function bloqueo(P) {
    const cortadas = new Set(P.cortadas), parcheados = new Set(P.parcheados);
    for (const id of P.aislados) {
      parcheados.add(id);
      for (const a of P.G.sal.get(id)) cortadas.add(a.e);
      for (const a of P.G.ent.get(id)) cortadas.add(a.e);
    }
    return { cortadas, parcheados };
  }
  const usable = (B, a) => !B.cortadas.has(a.e) && !B.parcheados.has(a.t);
  // Nodos desde los que el atacante puede actuar: los suyos que no están aislados…
  function activos(P) {
    const s = new Set();
    for (const id of P.infectados) if (!P.aislados.has(id)) s.add(id);
    for (const id of P.tomados) if (!P.aislados.has(id)) s.add(id);
    return s;
  }
  // …y los que obedecen sus órdenes (ot) o sus actualizaciones (nube), si el camino no está cortado.
  function comprometidos(P) {
    const C = activos(P), Q = [...C];
    while (Q.length) {
      const u = Q.shift();
      for (const a of P.G.sal.get(u)) {
        if ((a.tipo !== 'ot' && a.tipo !== 'nube') || C.has(a.t) || P.cortadas.has(a.e) || P.aislados.has(a.t)) continue;
        C.add(a.t); Q.push(a.t);
      }
    }
    return C;
  }

  // ---------------------------------------------------------------- capa física, hora a hora
  // Mismas reglas que SIM.cascada, pero con el conjunto de comprometidos cambiando en el tiempo.
  // Cada arista física guarda desde qué hora se cumple su condición; cuenta cuando lleva su retardo.
  function fisica(P) {
    const G = P.G, C = comprometidos(P), h = P.hora;
    const marca = (clave, cond) => {
      if (!cond) { P.desde.delete(clave); return Infinity; }
      if (!P.desde.has(clave)) P.desde.set(clave, h);
      return P.desde.get(clave);
    };
    for (let iter = 0, cambio = true; cambio && iter < 50; iter++) {
      cambio = false;
      for (const id of G.fisicos) {
        const e = P.fis.get(id);
        let manip = false;
        if (!P.manual.has(id)) {
          const protegido = (G.protege.get(id) || []).some(g => !C.has(g.f));
          for (const c of G.controla.get(id) || []) {
            if (h - marca(c.e, C.has(c.f) && !protegido) >= c.retardo) manip = true;
          }
        }
        const dem = G.demanda.get(id);
        if (dem && dem.filter(d => C.has(d.f)).length >= (G.nodo.get(id).umbral ?? Infinity)) manip = true;
        const porServicio = {};
        for (const al of G.alimenta.get(id) || []) {
          const f = P.fis.get(al.f);
          const d = marca(al.e, al.modo === 'manipulacion' ? f.manip : f.caido);
          const falta = h - d >= al.retardo + (P.margen.get(al.e) || 0);
          porServicio[al.s] = (porServicio[al.s] ?? true) && falta;   // se pierde si faltan todos sus proveedores
        }
        const perdidos = new Set(Object.keys(porServicio).filter(s => porServicio[s]));
        const caido = manip || perdidos.size > 0;
        if (caido !== e.caido || manip !== e.manip || perdidos.size !== e.perdidos.size) cambio = true;
        if (caido && !e.caido) { e.desdeHora = h; P.oculto.push({ h, tipo: 'cae', nodo: id }); }
        if (!caido && e.caido) P.oculto.push({ h, tipo: 'vuelve', nodo: id });
        e.caido = caido; e.manip = manip; e.perdidos = perdidos;
      }
    }
  }

  // ---------------------------------------------------------------- puntos
  function perder(P, causa, puntos) {
    if (puntos > 0) P.perdidas[causa] = (P.perdidas[causa] || 0) + puntos;
  }
  function cobrarHora(P) {
    const G = P.G, R = P.R;
    for (const id of G.fisicos) {
      const n = G.nodo.get(id), e = P.fis.get(id);
      if (!e.caido) { e.cobrado = false; continue; }
      if (n.tipo === 'semaforos') perder(P, 'movilidad', R.semaforosHora);
      else if (n.tipo === 'camara-frigorifica') { if (!e.cobrado) perder(P, 'frio', R.comidaPerdida); }
      else if (n.personas && n.necesita) {
        const k = n.tipo === 'hospital' ? R.pesoHospital : 1;
        for (const s of e.perdidos) {
          let p = n.personas * k * (R.peso[s] || 1) / R.K;
          if (s === 'potable' && P.aviso) p *= R.aviso.factor;
          perder(P, n.tipo === 'hospital' ? 'hospital' : s === 'potable' ? 'agua' : s, p);
        }
      }
      e.cobrado = true;
    }
    for (const id of P.aislados) perder(P, 'aislamiento', R.aislado[capaDe(G.nodo.get(id))] || 0);
    for (const id of P.manual) perder(P, 'manual', R.manualHora);
    for (const id of P.infectados) if (!P.aislados.has(id)) perder(P, 'gusano', R.botHora);
    // Privacidad: una vez por aparato con personas detrás.
    for (const id of activos(P)) if (!P.expuestos.has(id)) {
      P.expuestos.add(id);
      const n = G.nodo.get(id);
      if (n.capa !== 'fisico' && n.personas) perder(P, 'privacidad', Math.max(R.privacidadMin, n.personas * R.privacidad));
    }
  }
  // La apuesta se cobra al final, para que acertar no dé pistas durante la partida.
  function aciertos(P) {
    const a = P.apuesta, p = P.pronostico, r = { entrada: false, objetivo: false, puntos: 0 };
    if (!a || !p) return r;
    r.entrada = a.entrada === p.entrada; r.objetivo = a.objetivo === p.objetivo;
    r.puntos = (r.entrada ? P.R.apuesta.entrada : 0) + (r.objetivo ? P.R.apuesta.objetivo : 0);
    return r;
  }
  function puntos(P) {
    const perdido = Object.values(P.perdidas).reduce((a, b) => a + b, 0);
    const extra = P.terminada ? P.presupuesto * P.R.sobra + aciertos(P).puntos : 0;
    return Math.max(0, Math.round(P.R.puntos - perdido + extra));
  }

  // ---------------------------------------------------------------- alertas
  function alerta(P, o) { P.alertas.push({ h: P.hora, ...o }); }
  // Un paso del atacante hace saltar una alerta según su ruido; con una sonda en la zona, siempre.
  function quizaAlerta(P, a, quien) {
    const n = P.G.nodo.get(a.t);
    const p = P.sondas.has(n.zona) ? 1 : Math.min(0.95, a.ruido / 8);
    if (moneda(P, SAL.alerta, P.hora, a.i) < p) alerta(P, { tipo: 'sospecha', nodo: a.t, texto: `Actividad sospechosa en ${n.nombre}`, real: true, quien });
  }

  // ---------------------------------------------------------------- amenazas
  function pasoGusano(P, B) {
    const G = P.G, R = P.R;
    if (!P.gusanoFuera) {
      // Paciente cero: un aparato con contraseña de fábrica que siga respondiendo desde Internet.
      const cand = G.ciudad.meta.telnet.filter(id => G.ent.get(id).some(a => a.f === 'internet' && usable(B, a)));
      if (!cand.length) return;
      const id = cand[Math.floor(moneda(P, SAL.inicio, 1, 0) * cand.length)];
      P.infectados.add(id); P.gusanoFuera = true;
      P.oculto.push({ h: P.hora, tipo: 'gusano', nodo: id, desde: 'internet' });
      quizaAlerta(P, G.ent.get(id).find(a => a.f === 'internet'), 'gusano');
      return;
    }
    const nuevos = [];
    for (const id of P.infectados) {
      if (P.aislados.has(id)) continue;
      for (const a of G.sal.get(id)) {
        if (!R.tiposGusano.includes(a.tipo) || !usable(B, a) || P.infectados.has(a.t) || nuevos.some(x => x.t === a.t) || !SIM.contagiable(G, a.t)) continue;
        if (moneda(P, SAL.gusano, P.hora, a.i) < R.beta * SIM.prob(G, a)) nuevos.push(a);
      }
    }
    for (const a of nuevos) {
      P.infectados.add(a.t);
      P.oculto.push({ h: P.hora, tipo: 'gusano', nodo: a.t, desde: a.f });
      quizaAlerta(P, a, 'gusano');
    }
  }


  // Ruta de menos ruido desde cualquier nodo del intruso hasta `destino`.
  function rutaIntruso(P, B, destino) {
    // Las rutas solo cambian cuando cambia la red o lo que tiene el intruso: se guardan mientras tanto.
    const firma = P.cambios + '|' + P.tomados.size;
    if (!P._rutas || P._rutas.firma !== firma) P._rutas = { firma, de: new Map() };
    let mejor = null;
    for (const s of ['internet', ...P.tomados]) {
      if (P.aislados.has(s)) continue;
      if (!P._rutas.de.has(s)) P._rutas.de.set(s, SIM.dijkstra(P.G, s, { peso: 'ruido', cortadas: B.cortadas, parcheados: B.parcheados }));
      const d = P._rutas.de.get(s);
      if (d.dist.has(destino) && (!mejor || d.dist.get(destino) < mejor.ruido)) mejor = { ruido: d.dist.get(destino), ...d.camino(destino) };
    }
    return mejor;
  }
  function elegirObjetivo(P, B) {
    const G = P.G, I = P.intruso;
    const ahora = gravedad(G, [...P.tomados]);
    let mejor = null;
    for (const [k, clave] of P.mision.objetivos.entries()) {
      if (I.hechos.has(clave)) continue;
      const faltan = OBJETIVOS[clave].filter(id => !P.tomados.has(id));
      if (!faltan.length) { I.hechos.add(clave); continue; }
      const gana = gravedad(G, [...P.tomados, ...OBJETIVOS[clave]]) - ahora;
      if (gana <= 0) continue;
      const ruta = rutaIntruso(P, B, faltan[0]);
      if (!ruta) continue;
      const tiempo = ruta.arcos.reduce((s, a) => s + duracion(G, a), 0);
      const valor = gana / (tiempo + 6) * (0.7 + 0.6 * moneda(P, SAL.objetivo, I.hechos.size, k));
      if (!mejor || valor > mejor.valor) mejor = { clave, valor };
    }
    return mejor && mejor.clave;
  }
  function pasoIntruso(P, B) {
    const G = P.G, I = P.intruso;
    if (I.salto) {
      const a = I.salto.a;
      const origenOk = a.f === 'internet' || (P.tomados.has(a.f) && !P.aislados.has(a.f));
      if (!origenOk || !usable(B, a)) {                          // le han cerrado el paso: vuelve a planear
        P.oculto.push({ h: P.hora, tipo: 'bloqueo', nodo: a.t, desde: a.f, arista: a.e });
        I.salto = null;
      } else if (P.hora >= I.salto.fin) {
        P.oculto.push({ h: P.hora, tipo: 'intruso', nodo: a.t, desde: a.f, arista: a.e, objetivo: I.objetivo, inicio: I.salto.inicio, ruido: a.ruido, via: a.tipo });
        P.tomados.add(a.t); I.salto = null;
        quizaAlerta(P, a, 'intruso');
      }
    }
    if (I.salto) return;
    if (I.objetivo && OBJETIVOS[I.objetivo].every(id => P.tomados.has(id))) { I.hechos.add(I.objetivo); I.objetivo = null; }
    // Replantea el objetivo en cada salto: si le cortan una ruta, puede cambiar de plan.
    I.objetivo = elegirObjetivo(P, B);
    if (!I.objetivo) { I.ruta = null; return; }
    const destino = OBJETIVOS[I.objetivo].find(id => !P.tomados.has(id));
    const ruta = rutaIntruso(P, B, destino);
    if (!ruta || !ruta.arcos.length) return;
    const a = ruta.arcos[0];
    // Se apunta el plan cuando cambia: no cuando solo sigue por la ruta que ya llevaba.
    const es = ruta.arcos.map(x => x.e);
    if (!I.ruta || I.ruta.slice(1).join(' ') !== es.join(' ')) {
      P.oculto.push({ h: P.hora, tipo: 'plan', objetivo: I.objetivo, ruta: es, ruido: ruta.ruido, horas: ruta.arcos.reduce((t, x) => t + duracion(G, x), 0) });
    }
    I.ruta = es;
    I.salto = { a, inicio: P.hora, fin: P.hora + duracion(G, a) };
  }

  // ---------------------------------------------------------------- acciones
  const aristaDe = (P, e) => P.G.ciudad.aristas.find(x => x.id === e);
  const RESPALDOS = {
    deposito: P => P.G.alimenta.get('deposito').filter(a => a.s === 'agua').map(a => a.e),
    'sm-frio': P => P.G.ciudad.aristas.filter(e => e.tipo === 'alimenta' && e.f === 'ct-centro' && e.t.startsWith('sm-camara')).map(e => e.id),
  };
  // Coste, horas y molestia de una acción, o {error} si no se puede.
  function coste(P, accion, objetivo) {
    const A = ACCIONES[accion], G = P.G;
    if (!A || !P.mision.acciones.includes(accion)) return { error: 'Esa acción no está disponible en esta misión' };
    if (P.terminada) return { error: 'La partida ha terminado' };
    let c = A.coste || 0, h = A.horas || 0, m = A.molestia || 0;
    const n = A.sobre === 'nodo' || A.sobre === 'fisico' ? G.nodo.get(objetivo) : null;
    if ((A.sobre === 'nodo' || A.sobre === 'fisico') && !n) return { error: 'No existe ese aparato' };
    if (A.sobre === 'nodo' && !SIM.contagiable(G, objetivo)) return { error: 'Sobre eso no se puede actuar' };
    if (A.sobre === 'zona' && !G.ciudad.zonas.some(z => z.id === objetivo)) return { error: 'No existe esa zona' };
    switch (accion) {
      case 'parchear':
        if (n.tipo === 'nube' || n.tipo === 'proveedor') return { error: 'Ese equipo no es de la ciudad' };
        if (P.parcheados.has(objetivo)) return { error: 'Ya está parcheado' };
        [c, h, m] = A.porCapa[n.capa]; break;
      case 'limpiar':
        if (n.tipo === 'nube' || n.tipo === 'proveedor') return { error: 'Ese equipo no es de la ciudad' };
        break;
      case 'campana':
        if (!['norte', 'sur'].includes(objetivo)) return { error: 'Las campañas son para los barrios' };
        break;
      case 'actualizacion': {
        const nube = G.ciudad.nodos.find(x => x.marcaNube === objetivo);
        if (!nube) return { error: 'Esa marca no tiene nube' };
        if (P.aislados.has(nube.id)) return { error: 'La nube de esa marca está aislada' };
        break;
      }
      case 'cortar': {
        const e = aristaDe(P, objetivo);
        if (!e || !A.porTipo[e.tipo]) return { error: 'Ese acceso no se puede cortar así' };
        if (P.cortadas.has(objetivo)) return { error: 'Ya está cortado' };
        [c, h, m] = A.porTipo[e.tipo]; break;
      }
      case 'separar':
        if (!G.sal.get(objetivo).some(a => a.tipo === 'lan' && !P.cortadas.has(a.e))) return { error: 'No comparte red con nadie' };
        break;
      case 'sonda': if (P.sondas.has(objetivo)) return { error: 'Ya hay una sonda en esa zona' }; break;
      case 'respaldo':
        if (!RESPALDOS[objetivo]) return { error: 'No hay respaldo que reforzar ahí' };
        if (RESPALDOS[objetivo](P).some(e => P.margen.has(e))) return { error: 'Ya está reforzado' };
        break;
      case 'aislar': if (P.aislados.has(objetivo)) return { error: 'Ya está aislado' }; break;
      case 'reconectar': if (!P.aislados.has(objetivo)) return { error: 'No está aislado' }; break;
      case 'manual':
        if (!(G.controla.get(objetivo) || []).length) return { error: 'Eso no se puede operar a mano' };
        if (P.manual.has(objetivo)) return { error: 'Ya se opera a mano' };
        break;
      case 'aviso': if (P.aviso) return { error: 'El aviso ya está dado' }; break;
    }
    if (c > P.presupuesto) return { error: 'No queda presupuesto', coste: c, horas: h };
    if (h > 0 && !P.cuadrillas.some(l => l <= P.hora)) return { error: 'La cuadrilla está ocupada', coste: c, horas: h };
    return { coste: c, horas: h, molestia: m };
  }

  function aplicar(P, accion, objetivo) {
    const G = P.G;
    P.cambios++;
    const sanar = id => { P.infectados.delete(id); P.tomados.delete(id); };
    switch (accion) {
      case 'parchear': P.parcheados.add(objetivo); sanar(objetivo); break;
      case 'limpiar': sanar(objetivo); break;
      case 'campana':
        for (const n of G.ciudad.nodos) {
          if (n.zona === objetivo && n.defecto && moneda(P, SAL.campana, G.idx.get(n.id), 0) < P.R.eficaciaCampana) { P.parcheados.add(n.id); sanar(n.id); }
        }
        break;
      case 'actualizacion': {
        const nube = G.ciudad.nodos.find(x => x.marcaNube === objetivo);
        if (P.aislados.has(nube.id) || P.tomados.has(nube.id)) break;      // la actualización no llega
        for (const n of G.ciudad.nodos) if (n.marca === objetivo && !P.aislados.has(n.id)) { P.parcheados.add(n.id); sanar(n.id); }
        break;
      }
      case 'cortar': P.cortadas.add(objetivo); break;
      case 'separar': for (const a of G.sal.get(objetivo)) if (a.tipo === 'lan') P.cortadas.add(a.e); break;
      case 'sonda': P.sondas.add(objetivo); break;
      case 'auditar': for (const I of P.informes) if (I.zona === objetivo) I.visible = true; break;
      case 'respaldo': for (const e of RESPALDOS[objetivo](P)) P.margen.set(e, P.R.margenRespaldo[objetivo]); break;
      case 'cuadrilla': P.cuadrillas.push(P.hora); break;
      case 'aislar': P.aislados.add(objetivo); break;
      case 'reconectar': P.aislados.delete(objetivo); break;
      case 'manual': P.manual.add(objetivo); break;
      case 'aviso': P.aviso = true; perder(P, 'confianza', P.R.aviso.coste); break;
    }
  }

  // La apuesta: `objetivo` es 'nodo|clave' (por dónde entraría y a por qué iría). Solo en la hora 0.
  function apostar(P, objetivo) {
    if (!P.pronostico) return { error: 'En esta misión no hay apuesta' };
    if (P.hora > 0 || P.terminada) return { error: 'La apuesta se hace antes de que corra el reloj' };
    const [entrada, clave] = String(objetivo || '').split('|');
    if (!P.G.nodo.has(entrada) || !P.mision.objetivos.includes(clave)) return { error: 'Apuesta no válida' };
    P.apuesta = { entrada, objetivo: clave };
    P.registro = P.registro.filter(r => r.a !== 'apuesta');
    P.registro.unshift({ h: 0, a: 'apuesta', o: entrada + '|' + clave });
    return { ok: true, coste: 0, horas: 0 };
  }
  function ordenar(P, accion, objetivo = null) {
    if (accion === 'apuesta') return apostar(P, objetivo);
    const c = coste(P, accion, objetivo);
    if (c.error) return c;
    P.presupuesto -= c.coste; P.gastado += c.coste;
    P.registro.push({ h: P.hora, a: accion, o: objetivo });
    if (c.molestia) perder(P, 'molestias', c.molestia);
    if (c.horas > 0) {
      const k = P.cuadrillas.findIndex(l => l <= P.hora);
      P.cuadrillas[k] = P.hora + c.horas;
      P.tareas.push({ a: accion, o: objetivo, fin: P.hora + c.horas, cuadrilla: k });
    } else {
      aplicar(P, accion, objetivo);
      fisica(P);
    }
    return { ok: true, ...c };
  }

  // ---------------------------------------------------------------- reloj
  function avanzar(P, horas = 1) {
    for (let k = 0; k < horas && !P.terminada; k++) {
      P.hora++;
      const listas = P.tareas.filter(t => t.fin <= P.hora);
      P.tareas = P.tareas.filter(t => t.fin > P.hora);
      for (const t of listas) { aplicar(P, t.a, t.o); P.oculto.push({ h: P.hora, tipo: 'hecho', a: t.a, o: t.o }); }
      const amenazas = P.mision.gusano || P.mision.objetivos.length;
      if (amenazas && P.hora === P.T - 6) alerta(P, { tipo: 'aviso', texto: 'Alguien está recorriendo las direcciones de Henaria desde Internet' });
      if (P.mision.objetivos.length && P.hora === P.T - 2) alerta(P, { tipo: 'aviso', texto: 'Llegan correos sospechosos a varios buzones de la ciudad' });
      if (P.hora >= P.T) {
        const B = bloqueo(P);
        if (P.mision.gusano) pasoGusano(P, B);
        if (P.mision.objetivos.length && P.hora >= P.T + P.R.retrasoIntruso) pasoIntruso(P, B);
        if (moneda(P, SAL.falsa, P.hora, 0) < P.R.falsas) {
          const cand = P.G.ciudad.nodos.filter(n => SIM.contagiable(P.G, n.id) && n.tipo !== 'nube' && n.tipo !== 'proveedor');
          const n = cand[Math.floor(moneda(P, SAL.falsa, P.hora, 1) * cand.length)];
          alerta(P, { tipo: 'sospecha', nodo: n.id, texto: `Actividad sospechosa en ${n.nombre}`, real: false });
        }
      }
      fisica(P);
      cobrarHora(P);
      if (P.hora >= P.fin) P.terminada = true;
    }
    return P;
  }

  // ---------------------------------------------------------------- lo que ve el jugador
  function resuelto(P, I) {
    return I.acciones.every(({ a, o }) => a === 'cortar' ? P.cortadas.has(o) : a === 'parchear' ? P.parcheados.has(o)
      : a === 'separar' ? !P.G.sal.get(o).some(x => x.tipo === 'lan' && !P.cortadas.has(x.e))
      : a === 'actualizacion' ? P.G.ciudad.nodos.filter(n => n.marca === o && n.defecto).every(n => P.parcheados.has(n.id)) : false);
  }
  function vista(P) {
    const caidos = [];
    for (const [id, e] of P.fis) if (e.caido) caidos.push({ id, desde: e.desdeHora, manipulado: e.manip, perdidos: [...e.perdidos] });
    return {
      mision: P.misionId, nombre: P.mision.nombre, hora: P.hora, fin: P.fin, terminada: P.terminada,
      presupuesto: P.presupuesto, puntos: puntos(P),
      cuadrillas: P.cuadrillas.map(l => Math.max(0, l - P.hora)),   // horas que le quedan ocupada a cada una
      tareas: P.tareas.map(t => ({ ...t })),
      informes: P.informes.filter(I => I.visible).map(I => ({ id: I.id, zona: I.zona, titulo: I.titulo, detalle: I.detalle, acciones: I.acciones, resuelto: resuelto(P, I) })),
      alertas: P.alertas.map(({ real, quien, ...a }) => a),         // el jugador no sabe cuáles son falsas
      caidos,
      parcheados: [...P.parcheados], cortadas: [...P.cortadas], aislados: [...P.aislados], sondas: [...P.sondas], manual: [...P.manual],
      aviso: P.aviso, acciones: P.mision.acciones.slice(),
      hayApuesta: !!P.pronostico, apuesta: P.apuesta && { ...P.apuesta },
    };
  }
  // Para el final: lo que no se veía.
  function resumen(P) {
    const pts = puntos(P), E = P.mision.estrellas || [0, 0, 0];
    return {
      puntos: pts, estrellas: E.filter(u => pts >= u).length,
      perdidas: Object.fromEntries(Object.entries(P.perdidas).map(([k, v]) => [k, Math.round(v)])),
      gastado: P.gastado, sobrante: P.presupuesto, inicioAtaque: P.T,
      apuesta: P.apuesta && { ...P.apuesta, ...aciertos(P) }, pronostico: P.pronostico && { ...P.pronostico },
      infectados: [...P.infectados], tomados: [...P.tomados], objetivos: [...P.intruso.hechos],
      linea: P.oculto.slice(), alertas: P.alertas.slice(), registro: P.registro.slice(),
      informesPendientes: P.informes.filter(I => !resuelto(P, I)).sort((a, b) => b.riesgo - a.riesgo).map(I => ({ id: I.id, titulo: I.titulo, riesgo: Math.round(I.riesgo), visible: I.visible })),
    };
  }

  // Amenaza que queda: para cada objetivo del intruso, su gravedad dividida por las horas que
  // tardaría en llegar por la ruta más silenciosa que siga abierta. `extra` permite probar
  // un arreglo antes de pagarlo ({cortadas: [...], parcheados: [...]}). No usa nada oculto.
  function amenaza(P, extra = {}) {
    const B = bloqueo(P), G = P.G;
    for (const e of extra.cortadas || []) B.cortadas.add(e);
    for (const id of extra.parcheados || []) B.parcheados.add(id);
    const d = SIM.dijkstra(G, 'internet', { peso: 'ruido', cortadas: B.cortadas, parcheados: B.parcheados });
    let total = 0;
    for (const clave of P.mision.objetivos) {
      const r = d.camino(OBJETIVOS[clave][0]);
      if (r) total += gravedad(G, OBJETIVOS[clave]) / (r.arcos.reduce((t, a) => t + duracion(G, a), 0) + 6);
    }
    return total;
  }
  // Lo que cambia en la red una acción de arreglo (para probarla con `amenaza`).
  function efecto(P, a, o) {
    const G = P.G;
    if (a === 'cortar') return { cortadas: [o] };
    if (a === 'parchear') return { parcheados: [o] };
    if (a === 'separar') return { cortadas: G.sal.get(o).filter(x => x.tipo === 'lan').map(x => x.e) };
    if (a === 'actualizacion') return { parcheados: G.ciudad.nodos.filter(n => n.marca === o).map(n => n.id) };
    return {};
  }

  // Repite una partida a partir de su lista de acciones (para verificar una puntuación).
  function reproducir(ciudad, mision, semilla, registro) {
    const P = nueva(ciudad, mision, semilla);
    for (const r of registro) {
      if (r.h < P.hora) throw new Error('Registro desordenado');
      avanzar(P, r.h - P.hora);
      const res = ordenar(P, r.a, r.o);
      if (res.error) throw new Error(`Acción no válida en la hora ${r.h}: ${r.a} ${r.o} (${res.error})`);
    }
    avanzar(P, P.fin - P.hora);
    return P;
  }

  // «¿Y si…?»: la misma partida con unos arreglos hechos antes de empezar (`extra`: [{a, o}]),
  // pagados y hechos aparte, sin gastar el presupuesto ni ocupar la cuadrilla del jugador. Lo demás se repite igual;
  // las órdenes que dejan de tener sentido (algo que ya está arreglado) se saltan.
  function ysi(ciudad, mision, semilla, registro, extra) {
    const P = nueva(ciudad, mision, semilla);
    for (const x of extra) aplicar(P, x.a, x.o);
    for (const r of registro) {
      avanzar(P, r.h - P.hora);
      ordenar(P, r.a, r.o);
    }
    avanzar(P, P.fin - P.hora);
    return P;
  }

  root.PARTIDA = { REGLAS, ACCIONES, OBJETIVOS, MISIONES, INFORMES, nueva, coste, ordenar, avanzar, vista, resumen, reproducir, ysi, puntos, aciertos, comprometidos, duracion, amenaza, efecto, gravedad };
})(typeof globalThis !== 'undefined' ? globalThis : this);
