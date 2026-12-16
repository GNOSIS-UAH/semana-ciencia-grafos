/* =========================================================================
   Henaria, la ciudad ficticia del juego. Expone globalThis.HENARIA.
   Requiere sim.js cargado antes (usa SIM.rng).

   - Las infraestructuras (supermercado, potabilizadora, centro de control,
     subestación, hospital, semáforos) se escriben a mano: en ellas están los retos.
   - Las viviendas se generan con una semilla fija: siempre sale la misma ciudad.
   Todos los nombres de fabricantes y empresas son inventados.

   Nodo: id, nombre, tipo, capa (internet | iot | it | ot | fisico), zona, x, y,
     vuln (0-1), defecto (contraseña de fábrica), expuesto (responde desde Internet),
     telnet (el gusano lo ataca por la contraseña de fábrica), marca, red (segmento
     de red: todos los del mismo segmento se ven entre sí), personas, servicio,
     necesita (servicios que consume, solo nodos físicos).
   Arista: id, f, t, tipo, l (etiqueta) y, según el tipo, w, ruido, s, retardo.
   ========================================================================= */
(function (root) {
  'use strict';
  const SIM = root.SIM;
  if (!SIM) throw new Error('Carga sim.js antes que ciudad.js');

  const SEMILLA = 2026;
  const ANCHO = 1600, ALTO = 1000;

  const ZONAS = [
    { id: 'fuera',       nombre: 'Exterior',          x: 20,   y: 120, w: 150, h: 700 },
    { id: 'norte',       nombre: 'Barrio Norte',                x: 220,  y: 30,  w: 540, h: 340 },
    { id: 'centro',      nombre: 'Centro',                      x: 220,  y: 395, w: 540, h: 225 },
    { id: 'sur',         nombre: 'Barrio Sur',                  x: 220,  y: 650, w: 540, h: 340 },
    { id: 'etap',        nombre: 'Potabilizadora (ETAP)',       x: 820,  y: 30,  w: 360, h: 300 },
    { id: 'deposito',    nombre: 'Depósito municipal',          x: 820,  y: 370, w: 360, h: 230 },
    { id: 'hospital',    nombre: 'Hospital',                    x: 820,  y: 640, w: 360, h: 330 },
    { id: 'control',     nombre: 'Control eléctrico', x: 1240, y: 30,  w: 330, h: 300 },
    { id: 'subestacion', nombre: 'Subestación Este',            x: 1240, y: 370, w: 330, h: 600 },
  ];

  // Dispositivos domésticos. p = probabilidad de que una vivienda lo tenga;
  // defecto = probabilidad de que siga con la contraseña de fábrica;
  // expuesto = probabilidad de que, con contraseña de fábrica, responda desde Internet
  // (redirección de puertos o UPnP).
  const CATALOGO = [
    { tipo: 'camara',      nombre: 'Cámara',       marca: 'CamYa',     p: 0.55, defecto: 0.7, expuesto: 0.6, telnet: true, vSi: 0.85, vNo: 0.25, personas: 3, servicio: 'privacidad' },
    { tipo: 'vigilabebes', nombre: 'Vigilabebés',  marca: 'CamYa',     p: 0.2,  defecto: 0.6, expuesto: 0.5, telnet: true, vSi: 0.8,  vNo: 0.25, personas: 3, servicio: 'privacidad' },
    { tipo: 'bombilla',    nombre: 'Bombilla',     marca: 'CasaLista', p: 0.6,  vNo: 0.2 },
    { tipo: 'enchufe',     nombre: 'Enchufe',      marca: 'CasaLista', p: 0.4,  vNo: 0.2 },
    { tipo: 'termostato',  nombre: 'Termostato',   marca: 'CasaLista', p: 0.3,  vNo: 0.3 },
    { tipo: 'cerradura',   nombre: 'Cerradura',    marca: 'CasaLista', p: 0.12, vNo: 0.15, personas: 3, servicio: 'seguridad' },
    { tipo: 'frigorifico', nombre: 'Frigorífico',  marca: 'FríoNet',   p: 0.25, vNo: 0.3 },
  ];
  const NUBE_DE = { CamYa: 'nube-camya', CasaLista: 'nube-casalista', 'FríoNet': 'nube-frionet' };

  function construir(semilla = SEMILLA) {
    const r = SIM.rng(semilla);
    const nodos = [], aristas = [], ids = new Set();
    const N = o => {
      if (ids.has(o.id)) throw new Error('Nodo repetido: ' + o.id);
      ids.add(o.id); nodos.push(o); return o;
    };
    const A = (f, t, tipo, extra = {}) => {
      const def = SIM.RED[tipo] || SIM.FISICA[tipo];
      const id = f + (def && def.bi ? '~' : '>') + t + (tipo === 'alimenta' ? ':' + extra.s : '');
      aristas.push({ id, f, t, tipo, l: extra.l || (def && def.l), ...extra });
    };

    // ------------------------------------------------------------ fuera
    N({ id: 'internet', nombre: 'Internet (atacante)', tipo: 'internet', capa: 'internet', zona: 'fuera', x: 95, y: 500 });
    N({ id: 'nube-camya',     nombre: 'Nube de CamYa',     tipo: 'nube', capa: 'it', zona: 'fuera', x: 95, y: 170, vuln: 0.05, marcaNube: 'CamYa' });
    N({ id: 'nube-casalista', nombre: 'Nube de CasaLista', tipo: 'nube', capa: 'it', zona: 'fuera', x: 95, y: 270, vuln: 0.05, marcaNube: 'CasaLista' });
    N({ id: 'nube-frionet',   nombre: 'Nube de FríoNet',   tipo: 'nube', capa: 'it', zona: 'fuera', x: 95, y: 370, vuln: 0.05, marcaNube: 'FríoNet' });
    N({ id: 'mant-clima', nombre: 'Climatec (mantenimiento de frío y climatización)', tipo: 'proveedor', capa: 'it', zona: 'fuera', x: 95, y: 640, vuln: 0.5 });
    N({ id: 'mant-scada', nombre: 'Hidrocontrol (integrador de la ETAP)',           tipo: 'proveedor', capa: 'it', zona: 'fuera', x: 95, y: 740, vuln: 0.4 });
    for (const n of ['nube-camya', 'nube-casalista', 'nube-frionet']) A('internet', n, 'expuesto', { l: 'está en Internet' });
    A('internet', 'mant-clima', 'phishing');
    A('internet', 'mant-scada', 'phishing');

    // ------------------------------------------------------------ viviendas
    const casas = [];
    function barrio(zona, pref, x0, y0) {
      const cols = 6, filas = 3, cw = 90, ch = 104; // franja superior de 26 para el rótulo
      for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
        const k = f * cols + c + 1, hid = pref + String(k).padStart(2, '0');
        const cx = x0 + c * cw + cw / 2, cy = y0 + f * ch + ch / 2;
        const rDef = r() < 0.25;
        const router = N({
          id: hid + '-router', nombre: 'Router', tipo: 'router', capa: 'it', zona, casa: hid, red: hid,
          defecto: rDef, expuesto: rDef && r() < 0.5, vuln: rDef ? 0.7 : 0.2, x: cx, y: cy,
        });
        let elegidos = CATALOGO.filter(d => r() < d.p);
        // Al menos dos dispositivos por vivienda: se completa con bombilla y enchufe.
        for (const tipo of ['bombilla', 'enchufe']) {
          const d = CATALOGO.find(x => x.tipo === tipo);
          if (elegidos.length < 2 && !elegidos.includes(d)) elegidos.push(d);
        }
        const disp = elegidos.map((d, i) => {
          const def = d.defecto ? r() < d.defecto : false;
          const exp = def && d.expuesto ? r() < d.expuesto : false;
          const ang = -Math.PI / 2 + i * 2 * Math.PI / elegidos.length, rad = 30;
          return N({
            id: hid + '-' + d.tipo, nombre: d.nombre, tipo: d.tipo, capa: 'iot', zona, casa: hid, red: hid,
            marca: d.marca, defecto: def, expuesto: exp, telnet: !!d.telnet,
            vuln: def ? d.vSi : d.vNo, personas: d.personas, servicio: d.servicio,
            x: Math.round(cx + rad * Math.cos(ang)), y: Math.round(cy + rad * Math.sin(ang)),
          });
        });
        casas.push({ id: hid, zona, x: cx, y: cy, router: router.id, dispositivos: disp.map(d => d.id) });
      }
    }
    barrio('norte', 'n', 220, 56);
    barrio('sur', 's', 220, 676);

    // ------------------------------------------------------------ centro: supermercado
    const S = (o) => N({ zona: 'centro', red: 'sm', ...o });
    S({ id: 'sm-router',   nombre: 'Router del supermercado', tipo: 'router', capa: 'it', vuln: 0.3, x: 250, y: 450 });
    S({ id: 'sm-pc',       nombre: 'PC del gerente', tipo: 'pc', capa: 'it', vuln: 0.4, x: 310, y: 445 });
    S({ id: 'sm-tpv',      nombre: 'Terminal de pago (TPV)', tipo: 'tpv', capa: 'it', vuln: 0.3, x: 370, y: 445, personas: 1500, servicio: 'privacidad' });
    S({ id: 'sm-clima',    nombre: 'Climatización del supermercado', tipo: 'clima', capa: 'iot', vuln: 0.5, x: 430, y: 445 });
    S({ id: 'sm-cctv',     nombre: 'Grabador de las cámaras de seguridad', tipo: 'camara', capa: 'iot', marca: 'CamYa', defecto: true, expuesto: true, telnet: true, vuln: 0.85, x: 490, y: 450 });
    S({ id: 'sm-pasarela', nombre: 'Pasarela de frío', tipo: 'pasarela', capa: 'ot', vuln: 0.5, x: 370, y: 500 });
    A('internet', 'sm-pc', 'phishing');
    A('internet', 'sm-cctv', 'expuesto');
    A('mant-clima', 'sm-clima', 'proveedor');
    A('mant-clima', 'sm-pasarela', 'proveedor');
    A('nube-frionet', 'sm-pasarela', 'nube');
    for (let i = 1; i <= 4; i++) {
      const x = 250 + (i - 1) * 60;
      N({ id: 'sm-frio' + i, nombre: 'Controlador de la cámara frigorífica ' + i, tipo: 'controlador-frio', capa: 'ot', zona: 'centro', red: 'sm-frio', vuln: 0.6, x, y: 550 });
      N({ id: 'sm-camara' + i, nombre: 'Cámara frigorífica ' + i, tipo: 'camara-frigorifica', capa: 'fisico', zona: 'centro', servicio: 'frio', necesita: ['luz'], x, y: 600 });
      A('sm-pasarela', 'sm-frio' + i, 'ot');
      A('sm-frio' + i, 'sm-camara' + i, 'controla', { retardo: 2 });
    }

    // ------------------------------------------------------------ centro: semáforos
    N({ id: 'tr-modem',   nombre: 'Módem 4G de la central de semáforos', tipo: 'modem', capa: 'it', zona: 'centro', defecto: true, expuesto: true, vuln: 0.6, x: 560, y: 450 });
    N({ id: 'tr-central', nombre: 'Central de semáforos', tipo: 'central-trafico', capa: 'ot', zona: 'centro', vuln: 0.5, x: 625, y: 450 });
    N({ id: 'semaforos',  nombre: 'Semáforos del centro', tipo: 'semaforos', capa: 'fisico', zona: 'centro', servicio: 'movilidad', personas: 0, necesita: ['luz'], x: 720, y: 600 });
    A('internet', 'tr-modem', 'expuesto');
    A('tr-modem', 'tr-central', 'it-ot', { w: 0.9, ruido: 2, l: 'conecta a Internet' });
    for (let i = 1; i <= 8; i++) {
      const x = 585 + ((i - 1) % 4) * 50, y = i <= 4 ? 510 : 560;
      N({ id: 'tr-cruce' + i, nombre: 'Controlador del cruce ' + i, tipo: 'cruce', capa: 'ot', zona: 'centro', vuln: 0.5, x, y });
      A('tr-central', 'tr-cruce' + i, 'ot');
      A('tr-cruce' + i, 'semaforos', 'controla');
    }

    // ------------------------------------------------------------ potabilizadora (ETAP)
    const E = (o) => N({ zona: 'etap', ...o });
    E({ id: 'etap-router',    nombre: 'Router de la ETAP', tipo: 'router', capa: 'it', red: 'etap-it', vuln: 0.3, x: 860, y: 90 });
    E({ id: 'etap-pc',        nombre: 'PC de oficina de la ETAP', tipo: 'pc', capa: 'it', red: 'etap-it', vuln: 0.4, x: 940, y: 90 });
    E({ id: 'etap-historian', nombre: 'Historian (registro de datos)', tipo: 'servidor', capa: 'it', red: 'etap-it', vuln: 0.4, x: 1020, y: 90 });
    E({ id: 'etap-hmi',       nombre: 'Pantalla de control (HMI)', tipo: 'hmi', capa: 'ot', red: 'etap-ot', vuln: 0.6, x: 900, y: 170 });
    E({ id: 'etap-plc-dosis', nombre: 'PLC de dosificación', tipo: 'plc', capa: 'ot', red: 'etap-ot', vuln: 0.7, x: 980, y: 170 });
    E({ id: 'etap-plc-bombas',nombre: 'PLC de las bombas', tipo: 'plc', capa: 'ot', red: 'etap-ot', vuln: 0.7, x: 1060, y: 170 });
    E({ id: 'etap-ph',        nombre: 'Sensor de pH', tipo: 'sensor', capa: 'ot', red: 'etap-ot', vuln: 0.3, x: 930, y: 240 });
    E({ id: 'etap-cloro',     nombre: 'Sensor de cloro', tipo: 'sensor', capa: 'ot', red: 'etap-ot', vuln: 0.3, x: 1000, y: 240 });
    E({ id: 'etap-nivel',     nombre: 'Sensor de nivel', tipo: 'sensor', capa: 'ot', red: 'etap-ot', vuln: 0.3, x: 1120, y: 240 });
    E({ id: 'etap-dosificador', nombre: 'Dosificación de reactivos', tipo: 'dosificador', capa: 'fisico', necesita: ['luz'], x: 965, y: 300 });
    E({ id: 'etap-bombas',    nombre: 'Bombas de impulsión', tipo: 'bombas', capa: 'fisico', necesita: ['luz'], x: 1075, y: 300 });
    A('internet', 'etap-pc', 'phishing');
    A('internet', 'etap-hmi', 'expuesto', { l: 'tiene un escritorio remoto con contraseña compartida desde', ruido: 3 });
    A('mant-scada', 'etap-hmi', 'proveedor');
    A('etap-historian', 'etap-hmi', 'it-ot');
    A('etap-plc-dosis', 'etap-dosificador', 'controla');
    A('etap-plc-bombas', 'etap-bombas', 'controla');
    A('etap-ph', 'etap-dosificador', 'protege');
    A('etap-cloro', 'etap-dosificador', 'protege');

    N({ id: 'deposito', nombre: 'Depósito municipal', tipo: 'deposito', capa: 'fisico', zona: 'deposito', servicio: 'agua', necesita: ['agua', 'potable'], x: 1000, y: 480 });
    A('etap-bombas', 'deposito', 'alimenta', { s: 'agua', retardo: 6, l: 'bombea agua a' });
    A('etap-dosificador', 'deposito', 'alimenta', { s: 'potable', retardo: 1, modo: 'manipulacion', l: 'potabiliza el agua de' });

    // ------------------------------------------------------------ centro de control y subestación
    const C = (o) => N({ zona: 'control', ...o });
    C({ id: 'cc-pc-oficina',  nombre: 'PC de oficina del centro de control', tipo: 'pc', capa: 'it', vuln: 0.4, x: 1290, y: 100 });
    C({ id: 'cc-ingeniero',   nombre: 'Portátil del ingeniero de guardia', tipo: 'pc', capa: 'it', vuln: 0.3, x: 1290, y: 250 });
    C({ id: 'cc-vpn',         nombre: 'VPN de acceso remoto', tipo: 'vpn', capa: 'it', expuesto: true, vuln: 0.3, x: 1400, y: 90 });
    C({ id: 'cc-pc-operador', nombre: 'Puesto del operador', tipo: 'pc', capa: 'ot', vuln: 0.5, x: 1410, y: 180 });
    C({ id: 'cc-scada',       nombre: 'Servidor SCADA', tipo: 'scada', capa: 'ot', vuln: 0.6, x: 1515, y: 180 });
    A('internet', 'cc-pc-oficina', 'phishing');
    A('internet', 'cc-ingeniero', 'phishing', { w: 0.25 });
    A('internet', 'cc-vpn', 'expuesto', { ruido: 8, w: 0.2, l: 'admite intentos de contraseña desde' });
    A('cc-pc-oficina', 'cc-vpn', 'secreto', { l: 'guarda la contraseña de la' });
    A('cc-pc-oficina', 'cc-pc-operador', 'it-ot');
    A('cc-vpn', 'cc-pc-operador', 'it-ot', { w: 0.9, ruido: 1, l: 'da acceso remoto a' });
    A('cc-pc-operador', 'cc-scada', 'ot', { ruido: 1 });
    A('cc-ingeniero', 'cc-scada', 'ot', { ruido: 4, l: 'se conecta de noche a' });

    const RTU = [
      { id: 'se-rtu1', x: 1320, int: ['se-int-norte', 'se-int-sur'] },
      { id: 'se-rtu2', x: 1420, int: ['se-int-centro'] },
      { id: 'se-rtu3', x: 1520, int: ['se-int-servicios'] },
    ];
    for (const [i, q] of RTU.entries()) {
      N({ id: q.id, nombre: 'Unidad remota (RTU) ' + (i + 1), tipo: 'rtu', capa: 'ot', zona: 'subestacion', vuln: 0.7, x: q.x, y: 430 });
      A('cc-scada', q.id, 'ot', { l: 'manda órdenes IEC 104 a' });
    }
    const INT = [
      { id: 'se-int-norte',     nombre: 'Interruptor de la línea Norte',     x: 1300 },
      { id: 'se-int-sur',       nombre: 'Interruptor de la línea Sur',       x: 1375 },
      { id: 'se-int-centro',    nombre: 'Interruptor de la línea Centro',    x: 1450 },
      { id: 'se-int-servicios', nombre: 'Interruptor de la línea Servicios', x: 1525 },
    ];
    for (const q of INT) N({ id: q.id, nombre: q.nombre, tipo: 'interruptor', capa: 'fisico', zona: 'subestacion', servicio: 'luz', x: q.x, y: 560 });
    for (const q of RTU) for (const t of q.int) A(q.id, t, 'controla', { l: 'abre y cierra' });

    // ------------------------------------------------------------ hospital
    const H = (o) => N({ zona: 'hospital', ...o });
    H({ id: 'hos-router', nombre: 'Router del hospital', tipo: 'router', capa: 'it', red: 'hos', vuln: 0.3, x: 880, y: 700 });
    H({ id: 'hos-pc',     nombre: 'PC de administración', tipo: 'pc', capa: 'it', red: 'hos', vuln: 0.4, x: 960, y: 690 });
    H({ id: 'hos-bms',    nombre: 'Control de climatización (BMS)', tipo: 'bms', capa: 'ot', red: 'hos', vuln: 0.5, x: 1060, y: 700 });
    for (let i = 1; i <= 3; i++) H({ id: 'hos-bomba' + i, nombre: 'Bomba de infusión ' + i, tipo: 'bomba-infusion', capa: 'iot', red: 'hos', vuln: 0.5, personas: 1, servicio: 'salud', x: 880 + (i - 1) * 80, y: 780 });
    H({ id: 'hos-clima',     nombre: 'Climatización de quirófanos', tipo: 'clima-quirofano', capa: 'fisico', servicio: 'clima', necesita: ['luz'], x: 1060, y: 870 });
    H({ id: 'hos-generador', nombre: 'Generador de emergencia', tipo: 'generador', capa: 'fisico', servicio: 'luz', x: 1140, y: 790 });
    H({ id: 'hos-aljibe',    nombre: 'Aljibe del hospital', tipo: 'aljibe', capa: 'fisico', servicio: 'agua', x: 880, y: 870 });
    H({ id: 'hospital',      nombre: 'Hospital', tipo: 'hospital', capa: 'fisico', servicio: 'salud', personas: 350, necesita: ['luz', 'agua', 'clima'], x: 970, y: 930 });
    A('internet', 'hos-pc', 'phishing');
    A('mant-clima', 'hos-bms', 'proveedor');
    A('hos-bms', 'hos-clima', 'controla');

    // ------------------------------------------------------------ zonas habitadas
    N({ id: 'zona-norte',  nombre: 'Vecinos del Barrio Norte', tipo: 'zona', capa: 'fisico', zona: 'norte',  personas: 4200, necesita: ['luz', 'agua'], x: 750, y: 43 });
    N({ id: 'zona-sur',    nombre: 'Vecinos del Barrio Sur',   tipo: 'zona', capa: 'fisico', zona: 'sur',    personas: 3600, necesita: ['luz', 'agua'], x: 750, y: 663 });
    N({ id: 'zona-centro', nombre: 'Vecinos del Centro',       tipo: 'zona', capa: 'fisico', zona: 'centro', personas: 2400, necesita: ['luz', 'agua'], x: 750, y: 408 });

    // ------------------------------------------------------------ capa física: luz y agua
    // La luz llega a cada barrio por una línea; dentro, la reparte un centro de
    // transformación o un cuadro eléctrico (así el mapa no se llena de cables largos).
    N({ id: 'ct-centro', nombre: 'Centro de transformación del Centro', tipo: 'transformador', capa: 'fisico', zona: 'centro', servicio: 'luz', necesita: ['luz'], x: 560, y: 600 });
    N({ id: 'hos-cuadro', nombre: 'Cuadro eléctrico del hospital', tipo: 'transformador', capa: 'fisico', zona: 'hospital', servicio: 'luz', necesita: ['luz'], x: 1140, y: 930 });
    const luz = (f, t, extra = {}) => A(f, t, 'alimenta', { s: 'luz', l: 'da luz a', ...extra });
    luz('se-int-norte', 'zona-norte');
    luz('se-int-sur', 'zona-sur');
    luz('se-int-centro', 'ct-centro');
    luz('ct-centro', 'zona-centro');
    luz('ct-centro', 'semaforos');
    for (let i = 1; i <= 4; i++) luz('ct-centro', 'sm-camara' + i, { retardo: 4, l: 'da luz a (el frío aguanta 4 h)' });
    luz('se-int-servicios', 'etap-bombas');
    luz('se-int-servicios', 'etap-dosificador');
    luz('se-int-servicios', 'hos-cuadro');
    luz('hos-generador', 'hos-cuadro', { l: 'respalda la luz de' });
    luz('hos-cuadro', 'hospital');
    luz('hos-cuadro', 'hos-clima');
    for (const z of ['zona-norte', 'zona-sur', 'zona-centro', 'hospital']) A('deposito', z, 'alimenta', { s: 'agua', l: 'da agua a' });

    // Demanda: los aparatos que más consumen (termostatos de calefacción eléctrica y
    // enchufes de radiadores) cuelgan de la línea de su barrio. Si un atacante enciende
    // a la vez más de la mitad (el 60 %), la protección de la línea salta (estudio BlackIoT).
    for (const [zona, linea] of [['norte', 'se-int-norte'], ['sur', 'se-int-sur']]) {
      const cargas = nodos.filter(n => n.zona === zona && (n.tipo === 'termostato' || n.tipo === 'enchufe'));
      for (const n of cargas) A(n.id, linea, 'demanda');
      nodos.find(n => n.id === linea).umbral = Math.ceil(0.6 * cargas.length);
    }
    A('hos-aljibe', 'hospital', 'alimenta', { s: 'agua', l: 'respalda el agua de' });
    A('hos-clima', 'hospital', 'alimenta', { s: 'clima', retardo: 2, l: 'climatiza los quirófanos de' });

    // ------------------------------------------------------------ redes locales (segmentos)
    // Todos los nodos del mismo segmento se ven entre sí (red plana).
    const porRed = new Map();
    for (const n of nodos) if (n.red) { if (!porRed.has(n.red)) porRed.set(n.red, []); porRed.get(n.red).push(n.id); }
    for (const [, m] of porRed) for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) A(m[i], m[j], 'lan');

    // ------------------------------------------------------------ Internet, nubes y contraseñas de fábrica
    for (const n of nodos) {
      if (n.casa && n.expuesto) A('internet', n.id, 'expuesto');
      if (n.casa && n.marca) A(NUBE_DE[n.marca], n.id, 'nube');
    }
    A('nube-camya', 'sm-cctv', 'nube');
    // El gusano prueba la misma lista de contraseñas de fábrica en todo lo que responde desde Internet.
    const telnet = nodos.filter(n => n.telnet && n.defecto && n.expuesto).map(n => n.id);
    for (let i = 0; i < telnet.length; i++) for (let j = i + 1; j < telnet.length; j++) A(telnet[i], telnet[j], 'credencial');

    // Añadidas en la fase 4. Van al final para no mover el índice de las demás aristas:
    // el azar del contagio depende de él (moneda por arco) y las cifras del guion no cambian.
    A('etap-hmi', 'etap-plc-dosis', 'ot', { l: 'cambia las consignas de' });
    A('etap-hmi', 'etap-plc-bombas', 'ot', { l: 'cambia las consignas de' });

    // ------------------------------------------------------------ datos para el guion
    const pacienteCero = nodos.find(n => n.zona === 'norte' && n.tipo === 'camara' && n.telnet && n.defecto && n.expuesto);
    const meta = {
      semilla, ancho: ANCHO, alto: ALTO,
      pacienteCero: pacienteCero && pacienteCero.id,
      telnet,
      rtus: RTU.map(q => q.id),
      actuadores: nodos.filter(n => n.capa !== 'fisico' && aristas.some(e => e.tipo === 'controla' && e.f === n.id)).map(n => n.id),
    };
    return { nodos, aristas, zonas: ZONAS, casas, catalogo: CATALOGO, meta };
  }

  root.HENARIA = { construir, SEMILLA, ZONAS, CATALOGO };
})(typeof globalThis !== 'undefined' ? globalThis : this);
