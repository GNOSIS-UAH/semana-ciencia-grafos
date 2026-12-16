/* =========================================================================
   Mapa de Henaria: dibujo en SVG, capas, zoom, inspector de nodos y rutas.
   Expone globalThis.MAPA para que las escenas de la demo lo manejen.
   ========================================================================= */
(function () {
  'use strict';
  const { SIM, HENARIA, ICONOS, ICONO_DE } = globalThis;
  const ciudad = HENARIA.construir();
  const G = SIM.grafo(ciudad);
  const NS = 'http://www.w3.org/2000/svg';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => n.toLocaleString('es-ES');
  const nodo = id => G.nodo.get(id);
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------------------------------------------------------------- textos
  const CAPA = { internet: 'Internet', iot: 'Dispositivo conectado (IoT)', it: 'Informática (IT)', ot: 'Control industrial (OT)', fisico: 'Infraestructura física' };
  const TIPO = {
    internet: 'Internet', nube: 'Nube de fabricante', proveedor: 'Empresa de mantenimiento', router: 'Router', modem: 'Módem 4G',
    camara: 'Cámara', vigilabebes: 'Vigilabebés', bombilla: 'Bombilla', enchufe: 'Enchufe inteligente', termostato: 'Termostato',
    cerradura: 'Cerradura inteligente', frigorifico: 'Frigorífico conectado', pc: 'Ordenador', tpv: 'Terminal de pago',
    clima: 'Climatización', bms: 'Control del edificio (BMS)', pasarela: 'Pasarela', 'controlador-frio': 'Controlador de frío',
    'camara-frigorifica': 'Cámara frigorífica', 'central-trafico': 'Central de tráfico', cruce: 'Controlador de cruce',
    semaforos: 'Semáforos', servidor: 'Servidor', hmi: 'Pantalla de control (HMI)', plc: 'Autómata (PLC)', rtu: 'Unidad remota (RTU)',
    sensor: 'Sensor', scada: 'Servidor SCADA', vpn: 'VPN', 'bomba-infusion': 'Bomba de infusión', dosificador: 'Dosificación',
    bombas: 'Bombas', deposito: 'Depósito', aljibe: 'Aljibe', interruptor: 'Interruptor de línea', hospital: 'Hospital',
    generador: 'Generador', 'clima-quirofano': 'Climatización', transformador: 'Reparto de luz', zona: 'Vecinos',
  };
  const SERV = { luz: 'luz', agua: 'agua', potable: 'agua potable', frio: 'frío', clima: 'climatización', movilidad: 'semáforos', salud: 'salud', privacidad: 'privacidad', seguridad: 'seguridad' };
  const ARISTAS = [
    { tipo: 'expuesto',   nombre: 'Responde desde Internet',      capa: 'red' },
    { tipo: 'phishing',   nombre: 'Recibe correos (phishing)',    capa: 'red' },
    { tipo: 'lan',        nombre: 'Misma red local',              capa: 'red' },
    { tipo: 'credencial', nombre: 'Misma contraseña de fábrica',  capa: 'red' },
    { tipo: 'nube',       nombre: 'Nube del fabricante',          capa: 'red' },
    { tipo: 'proveedor',  nombre: 'Mantenimiento remoto',         capa: 'red' },
    { tipo: 'secreto',    nombre: 'Guarda una contraseña',        capa: 'red' },
    { tipo: 'it-ot',      nombre: 'De la oficina al control',     capa: 'red' },
    { tipo: 'ot',         nombre: 'Órdenes de control',           capa: 'red' },
    { tipo: 'alimenta',   nombre: 'Da luz, agua o frío',          capa: 'fisica' },
    { tipo: 'controla',   nombre: 'Controla',                     capa: 'fisica' },
    { tipo: 'protege',    nombre: 'Vigila (sensor de seguridad)', capa: 'fisica' },
    { tipo: 'demanda',    nombre: 'Consume luz de la línea',      capa: 'fisica' },
  ];
  const ZONA = Object.fromEntries(ciudad.zonas.map(z => [z.id, z]));
  // Nombre corto para las etiquetas del mapa.
  const CORTO = {
    internet: 'Internet', 'nube-camya': 'Nube CamYa', 'nube-casalista': 'Nube CasaLista', 'nube-frionet': 'Nube FríoNet',
    'mant-clima': 'Climatec', 'mant-scada': 'Hidrocontrol', 'sm-router': 'Router', 'sm-pc': 'PC del gerente', 'sm-tpv': 'TPV',
    'sm-clima': 'Climatización', 'sm-cctv': 'Grabador CCTV', 'sm-pasarela': 'Pasarela de frío', 'tr-modem': 'Módem 4G',
    'tr-central': 'Central', semaforos: 'Semáforos', 'etap-router': 'Router', 'etap-pc': 'PC oficina', 'etap-historian': 'Historian',
    'etap-hmi': 'HMI', 'etap-plc-dosis': 'PLC dosificación', 'etap-plc-bombas': 'PLC bombas', 'etap-ph': 'pH', 'etap-cloro': 'Cloro',
    'etap-nivel': 'Nivel', 'etap-dosificador': 'Dosificación', 'etap-bombas': 'Bombas', deposito: 'Depósito',
    'cc-pc-oficina': 'PC oficina', 'cc-ingeniero': 'Portátil ingeniero', 'cc-vpn': 'VPN', 'cc-pc-operador': 'Puesto operador',
    'cc-scada': 'SCADA', 'se-int-norte': 'Línea Norte', 'se-int-sur': 'Línea Sur', 'se-int-centro': 'Línea Centro',
    'se-int-servicios': 'Línea Servicios', 'hos-router': 'Router', 'hos-pc': 'PC admin.', 'hos-bms': 'BMS',
    'hos-clima': 'Clima quirófanos', 'hos-generador': 'Generador', 'hos-cuadro': 'Cuadro eléctrico', 'ct-centro': 'Transformador', 'hos-aljibe': 'Aljibe', hospital: 'Hospital',
  };
  // En el mapa, dentro de una vivienda basta el tipo (el código de la vivienda va en el panel).
  const CASA_CORTO = { router: 'Router', camara: 'Cámara', vigilabebes: 'Vigilabebés', bombilla: 'Bombilla', enchufe: 'Enchufe', termostato: 'Termostato', cerradura: 'Cerradura', frigorifico: 'Frigorífico' };
  function corto(n) {
    if (CORTO[n.id]) return CORTO[n.id];
    let m;
    if ((m = n.id.match(/^sm-frio(\d)$/))) return 'Frío ' + m[1];
    if ((m = n.id.match(/^sm-camara(\d)$/))) return 'Cámara frig. ' + m[1];
    if ((m = n.id.match(/^tr-cruce(\d)$/))) return 'Cruce ' + m[1];
    if ((m = n.id.match(/^se-rtu(\d)$/))) return 'RTU ' + m[1];
    if ((m = n.id.match(/^hos-bomba(\d)$/))) return 'Bomba ' + m[1];
    if (n.casa) return (TIPO[n.tipo] || n.tipo) + ' · ' + n.casa.toUpperCase();
    return n.nombre;
  }

  // ---------------------------------------------------------------- cálculos fijos
  const bfs = SIM.bfs(G, 'internet');
  const djRuido = SIM.dijkstra(G, 'internet', { peso: 'ruido' });
  const alc = SIM.alcanzabilidad(G, 'internet');
  const cacheImpacto = new Map();
  // Impacto de entrar en un nodo: él y todo lo que recibe sus órdenes (SIM.dominio).
  const impacto = id => {
    if (!cacheImpacto.has(id)) { const dom = SIM.dominio(G, [id]); cacheImpacto.set(id, { ...SIM.impacto(G, [...dom]), dom }); }
    return cacheImpacto.get(id);
  };
  // Dispositivos que también son de la capa física: los que controlan algo y los sensores que vigilan.
  const actuadores = new Set([...ciudad.meta.actuadores, ...ciudad.aristas.filter(e => e.tipo === 'protege').map(e => e.f)]);

  // ---------------------------------------------------------------- dibujo
  const svg = $('#mapa'), mundo = $('#mundo'), wrap = $('#mapaWrap');
  const radio = n => n.tipo === 'internet' ? 18 : n.tipo === 'zona' ? 8 : n.casa ? (n.tipo === 'router' ? 8 : 6.5)
    : n.tipo === 'nube' || n.tipo === 'proveedor' ? 13 : n.capa === 'fisico' ? 12 : 11;

  // iconos como <symbol> y puntas de flecha
  const defs = $('#defs');
  for (const [nom, cont] of Object.entries(ICONOS)) {
    const s = el('symbol', { id: 'i-' + nom, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, defs);
    s.innerHTML = cont;
  }
  for (const [id, color] of [['fl', 'rgba(255,255,255,.8)'], ['fl-ruta', '#dafa9c']]) {
    const m = el('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 5, markerHeight: 5, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0,1 L10,5 L0,9 z', fill: color }, m);
  }

  // zonas, parcelas y calles
  const gZ = $('#gZonas');
  for (const z of ciudad.zonas) {
    el('rect', { class: 'zona-bg' + (z.id === 'fuera' ? ' fuera' : ''), x: z.x, y: z.y, width: z.w, height: z.h, rx: 8, 'data-zona': z.id }, gZ);
  }
  for (const c of ciudad.casas) el('rect', { class: 'parcela', x: c.x - 41, y: c.y - 48, width: 82, height: 96, rx: 4 }, gZ);
  for (const z of ciudad.zonas) {
    const t = el('text', { class: 'rotulo', x: z.x + 10, y: z.y + 8 }, gZ);
    t.textContent = z.nombre;
  }
  const calles = [
    { t: 'Calle Mayor', x: 490, y: 382 }, { t: 'Ronda del Sur', x: 490, y: 635 },
    { t: 'Avenida del Río', x: 790, y: 500, rot: -90 }, { t: 'Paseo de la Estación', x: 1210, y: 500, rot: -90 },
  ];
  for (const c of calles) {
    const t = el('text', { class: 'calle', x: c.x, y: c.y, 'text-anchor': 'middle', transform: c.rot ? `rotate(${c.rot} ${c.x} ${c.y})` : null }, gZ);
    t.textContent = c.t;
  }

  // aristas
  const aristaEl = new Map(), incidentes = new Map(ciudad.nodos.map(n => [n.id, []]));
  const dirigida = tipo => !(SIM.RED[tipo] && SIM.RED[tipo].bi);
  for (const e of ciudad.aristas) {
    const a = nodo(e.f), b = nodo(e.t), fis = !SIM.RED[e.tipo];
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const ra = radio(a) + 2, rb = radio(b) + (dirigida(e.tipo) ? 3 : 2);
    const x1 = a.x + ux * ra, y1 = a.y + uy * ra, x2 = b.x - ux * rb, y2 = b.y - uy * rb;
    let d;
    if (fis) { // la capa física va en curva, para distinguirla de la red
      const cx = (x1 + x2) / 2 - uy * L * 0.12, cy = (y1 + y2) / 2 + ux * L * 0.12;
      d = `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
    } else d = `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`;
    const p = el('path', {
      class: `e ${fis ? 'fis' : 'red'} t-${e.tipo}`, d, 'data-id': e.id,
      'marker-end': dirigida(e.tipo) ? 'url(#fl)' : null,
    }, fis ? $('#gFis') : $('#gRed'));
    aristaEl.set(e.id, p);
    incidentes.get(e.f).push(e); incidentes.get(e.t).push(e);
  }

  // nodos
  const nodoEl = new Map(), insignias = [];
  for (const n of ciudad.nodos) {
    const r = radio(n);
    const g = el('g', {
      class: `n c-${n.capa} k-${n.tipo}${n.casa ? ' casa' : ''}${actuadores.has(n.id) ? ' actuador' : ''}${n.tipo === 'zona' ? ' insignia' : ''}`,
      transform: `translate(${n.x} ${n.y})`, 'data-id': n.id, tabindex: n.casa ? null : 0, role: 'button', 'aria-label': n.tipo === 'zona' ? `${n.nombre}: ${fmt(n.personas)} personas` : n.nombre,
    }, $('#gNodos'));
    if (n.tipo === 'zona') {
      el('rect', { class: 'fondo cuerpo', rx: 4 }, g);
      el('use', { class: 'ico', href: '#i-personas' }, g);
      const t = el('text', { x: 0, y: 0 }, g);
      t.textContent = fmt(n.personas);
      insignias.push(g);
    } else {
      if (n.expuesto) el('circle', { class: 'halo', r: r + 3.5 }, g);
      if (n.capa === 'fisico') el('rect', { class: 'cuerpo', x: -r, y: -r, width: 2 * r, height: 2 * r, rx: 3 }, g);
      else el('circle', { class: 'cuerpo', r }, g);
      const s = r * 1.2;
      el('use', { class: 'ico', href: '#i-' + (ICONO_DE[n.tipo] || 'chip'), x: -s / 2, y: -s / 2, width: s, height: s }, g);
      const t = el('text', { class: 'lbl', x: 0, y: r + 4 }, g);
      t.textContent = n.casa ? (CASA_CORTO[n.tipo] || corto(n)) : corto(n);
    }
    nodoEl.set(n.id, g);
  }
  function ajustarInsignias() {
    const kk = 1 / vista.k;
    for (const g of insignias) {
      const t = g.querySelector('text'), u = g.querySelector('use'), f = g.querySelector('.fondo');
      const bb = t.getBBox(), s = 14 * kk, pad = 6 * kk;
      u.setAttribute('x', bb.x - s - 4 * kk); u.setAttribute('y', -s / 2); u.setAttribute('width', s); u.setAttribute('height', s);
      f.setAttribute('x', bb.x - s - 4 * kk - pad); f.setAttribute('y', bb.y - pad / 1.5);
      f.setAttribute('width', bb.width + s + 4 * kk + 2 * pad); f.setAttribute('height', bb.height + 2 * pad / 1.5);
    }
  }

  // ---------------------------------------------------------------- vista: zoom y desplazamiento
  const vista = { k: 1, tx: 0, ty: 0, k0: 1, tocada: false, anim: 0 };
  function aplicar() {
    mundo.setAttribute('transform', `translate(${vista.tx.toFixed(2)} ${vista.ty.toFixed(2)}) scale(${vista.k.toFixed(4)})`);
    svg.style.setProperty('--k', (1 / vista.k).toFixed(4));
    svg.classList.toggle('lod-casas', vista.k >= 1.25);
    svg.classList.toggle('lod-etiquetas', vista.k >= 1.45);
    svg.classList.toggle('lod-calles', vista.k >= 0.8);
    ajustarInsignias();
  }
  function encuadre(x, y, w, h, margen = 0.97) {
    const W = wrap.clientWidth, H = wrap.clientHeight, k = Math.min(W / w, H / h) * margen;
    return { k, tx: (W - w * k) / 2 - x * k, ty: (H - h * k) / 2 - y * k };
  }
  function encajar(animar) {
    const e = encuadre(0, 0, ciudad.meta.ancho, ciudad.meta.alto);
    vista.k0 = e.k; vista.tocada = false;
    irA(e, animar ? 400 : 0);
  }
  function irA(dest, ms = 450) {
    cancelAnimationFrame(vista.anim);
    if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) { Object.assign(vista, dest); aplicar(); return; }
    const ini = { k: vista.k, tx: vista.tx, ty: vista.ty }, t0 = performance.now();
    const paso = now => {
      // El instante de requestAnimationFrame puede ser anterior a t0: sin el max, u < 0 y la escala se dispara.
      const u = Math.max(0, Math.min(1, (now - t0) / ms)), q = 1 - Math.pow(1 - u, 3);
      vista.k = ini.k + (dest.k - ini.k) * q; vista.tx = ini.tx + (dest.tx - ini.tx) * q; vista.ty = ini.ty + (dest.ty - ini.ty) * q;
      aplicar();
      if (u < 1) vista.anim = requestAnimationFrame(paso);
    };
    vista.anim = requestAnimationFrame(paso);
  }
  function irAZona(id) {
    const z = ZONA[id]; if (!z) return;
    vista.tocada = true;
    irA(encuadre(z.x - 20, z.y - 20, z.w + 40, z.h + 40, 0.95));
  }
  function zoomEn(px, py, f) {
    cancelAnimationFrame(vista.anim);
    const k = Math.min(vista.k0 * 10, Math.max(vista.k0 * 0.8, vista.k * f));
    const wx = (px - vista.tx) / vista.k, wy = (py - vista.ty) / vista.k;
    vista.tx = px - wx * k; vista.ty = py - wy * k; vista.k = k; vista.tocada = true;
    aplicar();
  }
  const centro = () => [wrap.clientWidth / 2, wrap.clientHeight / 2];

  wrap.addEventListener('wheel', ev => {
    ev.preventDefault();
    const r = wrap.getBoundingClientRect();
    zoomEn(ev.clientX - r.left, ev.clientY - r.top, Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0015)));
  }, { passive: false });

  let arrastre = null;
  wrap.addEventListener('pointerdown', ev => {
    if (ev.button !== 0) return;
    arrastre = { x: ev.clientX, y: ev.clientY, tx: vista.tx, ty: vista.ty, movido: false };
    wrap.setPointerCapture(ev.pointerId);
  });
  wrap.addEventListener('pointermove', ev => {
    if (arrastre) {
      const dx = ev.clientX - arrastre.x, dy = ev.clientY - arrastre.y;
      if (!arrastre.movido && Math.hypot(dx, dy) > 4) { arrastre.movido = true; wrap.classList.add('arrastrando'); ocultarTip(); }
      if (arrastre.movido) { cancelAnimationFrame(vista.anim); vista.tx = arrastre.tx + dx; vista.ty = arrastre.ty + dy; vista.tocada = true; aplicar(); }
      return;
    }
    const g = ev.target.closest && ev.target.closest('.n');
    if (g) mostrarTip(g.dataset.id, ev); else ocultarTip();
  });
  wrap.addEventListener('pointerup', ev => {
    if (!arrastre) return;
    const movido = arrastre.movido;
    arrastre = null; wrap.classList.remove('arrastrando');
    if (movido) return;
    const hit = document.elementFromPoint(ev.clientX, ev.clientY);
    const g = hit && hit.closest('.n');
    if (g && ev.shiftKey && estado.modo === 'explorar') alternarParche(g.dataset.id);
    else if (g) seleccionar(g.dataset.id); else if (estado.sel || estado.ruta) seleccionar(null);
  });
  wrap.addEventListener('pointerleave', ocultarTip);
  wrap.addEventListener('dblclick', ev => {
    const r = wrap.getBoundingClientRect(), x = (ev.clientX - r.left - vista.tx) / vista.k, y = (ev.clientY - r.top - vista.ty) / vista.k;
    const z = ciudad.zonas.find(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
    if (z) irAZona(z.id); else zoomEn(ev.clientX - r.left, ev.clientY - r.top, 2);
  });
  new ResizeObserver(() => { if (!vista.tocada) encajar(false); }).observe(wrap);
  $('#zMas').onclick = () => zoomEn(...centro(), 1.5);
  $('#zMenos').onclick = () => zoomEn(...centro(), 1 / 1.5);
  $('#zEncajar').onclick = () => encajar(true);

  // ---------------------------------------------------------------- globo de ayuda
  const tip = $('#tip');
  function mostrarTip(id, ev) {
    const n = nodo(id), r = wrap.getBoundingClientRect();
    const marcas = [];
    if (n.defecto) marcas.push('contraseña de fábrica');
    if (n.expuesto) marcas.push('responde desde Internet');
    if (n.capa === 'fisico' && n.personas) marcas.push(fmt(n.personas) + ' personas');
    tip.innerHTML = `<b>${esc(n.casa ? corto(n) : n.nombre)}</b><span class="dim">${esc(TIPO[n.tipo] || n.tipo)}${marcas.length ? ' · ' + marcas.join(' · ') : ''}</span>`;
    tip.classList.remove('hidden');
    let x = ev.clientX - r.left + 14, y = ev.clientY - r.top + 14;
    if (x + tip.offsetWidth > r.width - 8) x = ev.clientX - r.left - tip.offsetWidth - 14;
    if (y + tip.offsetHeight > r.height - 8) y = ev.clientY - r.top - tip.offsetHeight - 14;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function ocultarTip() { tip.classList.add('hidden'); }

  // ---------------------------------------------------------------- capas y tipos de arista
  const OCULTOS_INICIO = ['nube', 'credencial', 'expuesto', 'demanda'];
  // modo: 'explorar' (panel con la ciudad y el inspector) o 'demo' (panel de la demo; el
  // inspector se abre encima al hacer clic en un nodo y «Volver a la demo» lo cierra).
  const estado = { capa: 'red', ocultos: new Set(OCULTOS_INICIO), sel: null, ruta: null, modo: 'explorar', parches: new Set() };
  function ponerCapa(c) {
    estado.capa = c;
    svg.classList.remove('capa-red', 'capa-fisica', 'capa-ambas');
    svg.classList.add('capa-' + c);
    document.querySelectorAll('[data-capa]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.capa === c)));
    if (!estado.sel && estado.modo === 'explorar') panelCiudad();
  }
  function alternarTipo(t, visible) {
    if (visible === undefined) visible = estado.ocultos.has(t);
    if (visible) estado.ocultos.delete(t); else estado.ocultos.add(t);
    svg.classList.toggle('oculta-' + t, !visible);
    document.querySelectorAll(`.tipo[data-tipo="${t}"]`).forEach(b => b.setAttribute('aria-pressed', String(visible)));
  }
  for (const t of estado.ocultos) svg.classList.add('oculta-' + t);
  document.querySelectorAll('[data-capa]').forEach(b => b.onclick = () => ponerCapa(b.dataset.capa));

  // ---------------------------------------------------------------- selección y rutas
  function limpiarClases(cls) { svg.querySelectorAll('.' + cls).forEach(x => x.classList.remove(cls)); }
  function seleccionar(id) {
    limpiarClases('sel'); limpiarClases('vec'); limpiarRuta();
    if (!id && caida.activa) { caida.tok++; caida.activa = false; limpiarEstados(); }
    estado.sel = id;
    svg.classList.toggle('foco', !!id && !caida.activa);
    if (!id) {
      if (estado.modo === 'jugar') { if (API.alJugar) API.alJugar(null); }
      else if (estado.modo === 'demo') { mostrarPanel('demo'); if (API.alSoltar) API.alSoltar(); }
      else panelCiudad();
      return;
    }
    if (estado.modo !== 'jugar') { mostrarPanel('inspector'); if (API.alSeleccionar) API.alSeleccionar(id); }
    nodoEl.get(id).classList.add('sel');
    for (const e of incidentes.get(id)) {
      aristaEl.get(e.id).classList.add('vec');
      nodoEl.get(e.f === id ? e.t : e.f).classList.add('vec');
    }
    if (estado.modo === 'jugar') { if (API.alJugar) API.alJugar(id); return; }
    panelNodo(id);
  }
  function limpiarRuta() {
    limpiarClases('en-ruta');
    svg.classList.remove('con-ruta');
    aristaEl.forEach(p => { if (p.getAttribute('marker-end') === 'url(#fl-ruta)') p.setAttribute('marker-end', 'url(#fl)'); });
    estado.ruta = null;
  }
  // arcos: [{e, f, t}] como los devuelve SIM (bfs, dijkstra, rutas)
  function resaltarRuta(arcos) {
    limpiarRuta();
    if (!arcos || !arcos.length) return;
    estado.ruta = arcos;
    svg.classList.add('con-ruta');
    for (const a of arcos) {
      const p = aristaEl.get(a.e);
      p.classList.add('en-ruta');
      if (p.getAttribute('marker-end')) p.setAttribute('marker-end', 'url(#fl-ruta)');
      nodoEl.get(a.f).classList.add('en-ruta'); nodoEl.get(a.t).classList.add('en-ruta');
    }
  }

  // ---------------------------------------------------------------- panel
  const body = $('#panelBody');
  const cuenta = (xs, f) => xs.filter(f).length;
  function muestraLinea(tipo) {
    const fis = !SIM.RED[tipo];
    const d = fis ? 'M2,10 Q16,2 34,8' : 'M2,6 L34,6';
    return `<svg width="36" height="12" viewBox="0 0 36 12"><path class="e t-${tipo}" d="${d}" ${dirigida(tipo) ? 'marker-end="url(#fl)"' : ''}/></svg>`;
  }
  function panelCiudad() {
    const N = ciudad.nodos, personas = N.filter(n => n.capa === 'fisico').reduce((s, n) => s + (n.personas || 0), 0);
    const porTipo = t => ciudad.aristas.filter(e => e.tipo === t).length;
    const lista = ARISTAS.filter(a => estado.capa === 'ambas' || (a.capa === 'red') === (estado.capa === 'red'));
    body.innerHTML = `
      <div class="k">Ciudad inventada</div>
      <h2>Henaria</h2>
      <p class="dim">Dos capas sobre los mismos nodos: la <b>red</b>, por donde se mueve un atacante, y la <b>física</b>, por donde se propaga el daño (luz, agua, frío).</p>
      <div class="resumen">
        <div><span class="cifra">${cuenta(N, n => n.capa === 'iot')}</span><span class="k">dispositivos IoT</span></div>
        <div><span class="cifra">${cuenta(N, n => n.capa === 'it')}</span><span class="k">equipos de informática</span></div>
        <div><span class="cifra">${cuenta(N, n => n.capa === 'ot')}</span><span class="k">equipos de control industrial</span></div>
        <div><span class="cifra">${cuenta(N, n => n.capa === 'fisico')}</span><span class="k">infraestructuras físicas</span></div>
        <div><span class="cifra">${ciudad.casas.length}</span><span class="k">viviendas</span></div>
        <div><span class="cifra">${fmt(personas)}</span><span class="k">personas</span></div>
      </div>
      <h3>Aristas · ${estado.capa === 'red' ? 'capa de red' : estado.capa === 'fisica' ? 'capa física' : 'las dos capas'}</h3>
      <div class="tipos">${lista.map(a => `
        <button class="tipo" data-tipo="${a.tipo}" aria-pressed="${!estado.ocultos.has(a.tipo)}">
          ${muestraLinea(a.tipo)}<span>${a.nombre}</span><span class="n">${porTipo(a.tipo)}</span>
        </button>`).join('')}
      </div>
      ${estado.modo === 'explorar' ? `<h3>Modo libre</h3><p class="dim">Haz clic en un aparato y suelta el gusano desde él. Con Mayúsculas + clic lo parcheas: el gusano ya no entra.${estado.parches.size ? ` Parcheados: <b>${fmt(estado.parches.size)}</b> · <button class="link" data-accion="sinparches">quitarlos todos</button>` : ''}</p>` : ''}
      <h3>Formas</h3>
      <div class="formas">
        <svg width="24" height="24" viewBox="-12 -12 24 24"><circle r="9" fill="#1a1a1a" stroke="rgba(255,255,255,.65)"/></svg><span>Dispositivo o equipo informático</span>
        <svg width="24" height="24" viewBox="-12 -12 24 24"><circle r="9" fill="#1a1a1a" stroke="#fff" stroke-width="2"/></svg><span>Control industrial (OT)</span>
        <svg width="24" height="24" viewBox="-12 -12 24 24"><rect x="-9" y="-9" width="18" height="18" rx="3" fill="#0f0f0f" stroke="rgba(255,255,255,.75)" stroke-width="1.5"/></svg><span>Infraestructura física</span>
        <svg width="24" height="24" viewBox="-12 -12 24 24"><circle r="6" fill="#1a1a1a" stroke="rgba(255,255,255,.65)"/><circle r="9.5" fill="none" stroke="rgba(255,255,255,.6)" stroke-dasharray="2 2"/></svg><span>Responde desde Internet</span>
      </div>
      <p class="dim" style="margin-top:var(--s-5)">Fabricantes, empresas y calles son inventados. Iconos: Lucide (ISC).</p>`;
    body.querySelectorAll('.tipo').forEach(b => b.onclick = () => alternarTipo(b.dataset.tipo));
    const sp = body.querySelector('[data-accion="sinparches"]');
    if (sp) sp.onclick = () => { for (const id of estado.parches) marcar(id, 'parch', false); estado.parches.clear(); panelCiudad(); };
  }

  const fila = (c, v) => `<li><span class="c">${c}</span><span class="v">${v}</span></li>`;
  const sn = (b, si = 'sí', no = 'no') => b ? `<span class="si">${si}</span>` : `<span class="no">${no}</span>`;
  const enlace = (id) => `<button data-ir="${esc(id)}">${esc(nodo(id).casa ? corto(nodo(id)) : nodo(id).nombre)}</button>`;
  const horas = t => t === 0 ? 'al instante' : `a las ${fmt(t)} h`;

  function panelNodo(id) {
    const n = nodo(id), z = ZONA[n.zona], fis = n.capa === 'fisico';
    let h = `<button class="link" data-accion="volver">${estado.modo === 'demo' ? '← Volver a la demo' : '← Toda la ciudad'}</button>
      <div class="k" style="margin-top:var(--s-4)">${esc(TIPO[n.tipo] || n.tipo)} · ${esc(z ? z.nombre : '')}${n.casa ? ' · vivienda ' + n.casa.toUpperCase() : ''}</div>
      <h2>${esc(n.nombre)}</h2><div class="k mono">${esc(n.id)}</div>
      <h3>Ficha</h3><ul class="filas">`;
    h += fila('Capa', CAPA[n.capa]);
    if (n.marca) h += fila('Fabricante', esc(n.marca));
    if (!fis && n.tipo !== 'internet') {
      h += fila('Contraseña de fábrica', sn(n.defecto, 'sí, sin cambiar', 'cambiada'));
      h += fila('Responde desde Internet', sn(n.expuesto));
      const v = n.vuln ?? 0.5;
      h += fila('Vulnerabilidad', `<span class="barra"><i style="width:${v * 100}%"></i></span>${fmt(Math.round(v * 100))} %`);
    }
    if (n.personas) h += fila(fis ? 'Personas' : 'Dependen de él', `${fmt(n.personas)}${n.servicio ? ' · ' + (SERV[n.servicio] || n.servicio) : ''}`);
    if (n.umbral) h += fila('Salta por sobrecarga', `si se encienden a la vez ${fmt(n.umbral)} de sus ${fmt((G.demanda.get(id) || []).length)} aparatos`);
    h += '</ul>';

    if (!fis && n.tipo !== 'internet') {
      const saltos = bfs.dist.get(id), ruido = djRuido.dist.get(id), p = alc.p.get(id);
      h += `<h3>Desde Internet</h3><ul class="filas">
        ${fila('Saltos', saltos === undefined ? 'inalcanzable' : `${saltos} <button class="link" data-ruta="saltos">ver ruta</button>`)}
        ${fila('Ruido mínimo', ruido === undefined ? '—' : `${fmt(ruido)} <button class="link" data-ruta="ruido">ver ruta</button>`)}
        ${fila('Probabilidad de llegar', p === undefined ? '—' : `${fmt(Math.round(p * 1000) / 10)} % <button class="link" data-ruta="prob">ver ruta</button>`)}
      </ul><div id="rutaTxt"></div>`;
      const imp = impacto(id);
      h += '<h3>Si cae</h3>';
      if (imp.dom.size > 1) h += `<p class="dim">Contando ${fmt(imp.dom.size - 1)} ${imp.dom.size === 2 ? 'nodo que recibe' : 'nodos que reciben'} sus órdenes o sus actualizaciones.</p>`;
      if (imp.cascada.caidos.length) {
        h += `<p><b>${fmt(imp.personas)}</b> personas afectadas en 24 h.</p><ul class="lista">` +
          imp.cascada.caidos.map(c => `<li><span class="t">${c.t === 0 ? '0 h' : fmt(c.t) + ' h'}</span>${enlace(c.id)}${c.manipulado ? '<span class="rel">manipulado</span>' : c.sobrecarga ? '<span class="rel">sobrecarga</span>' : ''}</li>`).join('') + '</ul>';
        if (estado.modo === 'explorar') h += `<button class="btn" data-accion="comprometer" style="margin-top:var(--s-3)">Comprometer y ver la cascada</button><div id="caidaTxt"></div>`;
      } else if (imp.propio) {
        h += `<p>No apaga ningún servicio, pero afecta a <b>${fmt(imp.propio)}</b> personas${n.servicio ? ` (${esc(SERV[n.servicio] || n.servicio)})` : ''}.</p>`;
      } else {
        const g = SIM.grado(G).get(id);
        h += `<p class="dim">No apaga ningún servicio por sí solo. Su valor para un atacante es de puente: tiene ${g} vecinos en la red.</p>`;
      }
      if (G.protege.size && [...G.protege.values()].some(l => l.some(x => x.f === id))) {
        h += '<p class="dim">Es un sensor independiente: mientras siga sano, neutraliza la manipulación de lo que vigila.</p>';
      }
      if (estado.modo === 'explorar') {
        const parch = estado.parches.has(id);
        h += `<h3>Modo libre</h3><div class="acciones">
          <button class="btn" data-accion="gusano"${parch ? ' disabled title="Está parcheado"' : ''}>Soltar el gusano aquí</button>
          <button class="btn" data-accion="parche" aria-pressed="${parch}">${parch ? 'Quitar el parche' : 'Parchear'}</button>
        </div><div id="libreTxt"></div>`;
      }
    }

    // conexiones
    const red = incidentes.get(id).filter(e => SIM.RED[e.tipo]);
    const fisE = incidentes.get(id).filter(e => !SIM.RED[e.tipo]);
    if (red.length) {
      const grupos = {};
      for (const e of red) (grupos[e.tipo] ||= []).push(e);
      h += `<h3>Conexiones de red · ${red.length}</h3><ul class="lista con">`;
      for (const a of ARISTAS) for (const e of grupos[a.tipo] || []) {
        const otro = e.f === id ? e.t : e.f;
        const rel = dirigida(e.tipo) ? (e.f === id ? `${esc(e.l)} →` : `← ${esc(e.l)}`) : esc(e.l);
        h += `<li>${enlace(otro)}<span class="rel">${rel}</span></li>`;
      }
      h += '</ul>';
    }
    if (fisE.length) {
      h += `<h3>Capa física · ${fisE.length}</h3><ul class="lista con">`;
      for (const e of fisE) {
        const otro = e.f === id ? e.t : e.f;
        let rel;
        if (e.tipo === 'alimenta') rel = e.f === id ? `da ${SERV[e.s] || e.s} a` : `recibe ${SERV[e.s] || e.s} de`;
        else if (e.tipo === 'controla') rel = e.f === id ? 'controla' : 'lo controla';
        else if (e.tipo === 'demanda') rel = e.f === id ? 'consume luz de' : 'le consume luz';
        else rel = e.f === id ? 'vigila' : 'lo vigila';
        const ret = e.retardo ? ` · aguanta ${fmt(e.retardo)} h` : '';
        h += `<li>${enlace(otro)}<span class="rel">${rel}${ret}</span></li>`;
      }
      h += '</ul>';
    }
    body.innerHTML = h;
    body.scrollTop = 0;
    body.querySelector('[data-accion="volver"]').onclick = () => seleccionar(null);
    const bc = body.querySelector('[data-accion="comprometer"]');
    if (bc) bc.onclick = () => simularCaida(id);
    const bg = body.querySelector('[data-accion="gusano"]');
    if (bg) bg.onclick = () => soltarGusano(id);
    const bp = body.querySelector('[data-accion="parche"]');
    if (bp) bp.onclick = () => alternarParche(id);
    body.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => seleccionar(b.dataset.ir));
    body.querySelectorAll('[data-ruta]').forEach(b => b.onclick = () => verRuta(id, b.dataset.ruta));
  }

  // «Comprometer y ver la cascada» (modo explorar): marca el nodo y lo que recibe sus
  // órdenes y anima, hora a hora, lo que deja de funcionar. Se limpia al volver a la ciudad.
  const caida = { tok: 0, activa: false };
  function simularCaida(id) {
    const tok = ++caida.tok;
    const { dom, cascada: cas } = impacto(id);
    limpiarEstados(); limpiarRuta();
    caida.activa = true;
    svg.classList.remove('foco');
    limpiarClases('vec');
    ponerCapa('ambas');
    for (const x of dom) marcar(x, 'inf');
    const fin = Math.max(0, ...cas.caidos.map(c => c.t));
    const hechos = new Set(), out = $('#caidaTxt');
    if (out) out.scrollIntoView({ block: 'nearest' });
    let h = 0;
    (function paso() {
      if (tok !== caida.tok) return;
      const nuevos = cas.caidos.filter(c => c.t <= h && !hechos.has(c.id));
      for (const c of nuevos) hechos.add(c.id);
      for (const c of nuevos) {
        marcar(c.id, 'caido'); pulso(c.id, 'warn');
        for (const x of G.controla.get(c.id) || []) if (dom.has(x.f)) marcarAristas(x.e, 'caida-e');
        for (const x of G.demanda.get(c.id) || []) if (dom.has(x.f)) marcarAristas(x.e, 'caida-e');
        for (const x of G.alimenta.get(c.id) || []) if (hechos.has(x.f)) marcarAristas(x.e, 'caida-e');
      }
      if (out && out.isConnected) out.innerHTML = `<p class="k" style="margin-top:var(--s-3)">Reloj: <b class="mono">${fmt(h)} h</b> · ${fmt(hechos.size)} de ${fmt(cas.caidos.length)} caídos${h >= fin ? ` · <b class="mono">${fmt(cas.personas)}</b> personas afectadas` : ''}</p>`;
      if (h++ < fin) setTimeout(paso, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700);
    })();
  }

  // ---------------------------------------------------------------- modo libre (explorar)
  // Parches que pone el público (Mayúsculas + clic o el botón del inspector) y gusano que
  // se suelta desde cualquier aparato. Cada suelta usa otra semilla: cae distinto cada vez.
  const libre = { semilla: 100 };
  function pintarParches() { for (const id of estado.parches) marcar(id, 'parch'); }
  function alternarParche(id) {
    if (!SIM.contagiable(G, id)) return;
    if (estado.parches.has(id)) { estado.parches.delete(id); marcar(id, 'parch', false); }
    else { estado.parches.add(id); marcar(id, 'inf', false); marcar(id, 'parch'); pulso(id, 'parch'); }
    if (estado.sel === id) panelNodo(id);
    else if (!estado.sel) panelCiudad();
  }
  function soltarGusano(id) {
    const tok = ++caida.tok;
    const P = (globalThis.GUION && GUION.PARAM) || { beta: 0.6, pasos: 10, tiposGusano: ['lan', 'credencial'] };
    const res = SIM.contagio(G, { semilla: ++libre.semilla, inicio: [id], beta: P.beta, pasos: P.pasos, tipos: P.tiposGusano, parcheados: estado.parches });
    limpiarEstados(); limpiarRuta();
    caida.activa = true;
    svg.classList.remove('foco');
    limpiarClases('vec');
    ponerCapa('red');
    const out = $('#libreTxt');
    if (out) out.scrollIntoView({ block: 'nearest' });
    let k = 0;
    (function paso() {
      if (tok !== caida.tok) return;
      const h = res.historia[k];
      for (const a of h.arcos) marcarAristas(a.e, 'contagio');
      for (const x of h.nuevos) { marcar(x, 'inf'); pulso(x, 'inf'); }
      const fin = k === res.historia.length - 1;
      if (out && out.isConnected) out.innerHTML = `<p class="k" style="margin-top:var(--s-3)">Paso <b class="mono">${h.paso}</b> · <b class="mono">${fmt(h.I)}</b> infectados${estado.parches.size ? ` · ${fmt(estado.parches.size)} parcheados` : ''}${fin ? '. Suéltalo otra vez: el azar cambia en cada intento.' : ''}</p>`;
      if (!fin) { k++; setTimeout(paso, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600); }
    })();
  }

  function verRuta(id, tipo) {
    const c = tipo === 'saltos' ? bfs.camino(id) : tipo === 'ruido' ? djRuido.camino(id) : alc.camino(id);
    if (!c) return;
    resaltarRuta(c.arcos);
    nodoEl.get(id).classList.add('sel');
    const titulo = { saltos: 'Ruta con menos saltos', ruido: 'Ruta más silenciosa', prob: 'Ruta más probable' }[tipo];
    const extra = tipo === 'ruido' ? ` · ruido ${fmt(djRuido.dist.get(id))}` : tipo === 'prob' ? ` · ${fmt(Math.round(alc.p.get(id) * 1000) / 10)} %` : '';
    $('#rutaTxt').innerHTML = `<p class="k" style="margin-top:var(--s-3)">${titulo} · ${c.arcos.length} saltos${extra}</p>
      <div class="ruta">${c.nodos.map(x => `<span>${esc(corto(nodo(x)))}</span>`).join('<span class="arr">→</span>')}</div>`;
  }

  // ---------------------------------------------------------------- teclado
  const CICLO = ['red', 'fisica', 'ambas'];
  document.addEventListener('keydown', ev => {
    if (ev.target.closest && ev.target.closest('input,textarea')) return;
    if (ev.key === 'Escape') seleccionar(null);
    else if (ev.key === '+' || ev.key === '=') zoomEn(...centro(), 1.5);
    else if (ev.key === '-') zoomEn(...centro(), 1 / 1.5);
    else if (ev.key === '0' && estado.modo === 'explorar') encajar(true);
    else if (ev.key === 'l' || ev.key === 'L') ponerCapa(CICLO[(CICLO.indexOf(estado.capa) + 1) % 3]);
    else if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('n')) { ev.preventDefault(); seleccionar(ev.target.dataset.id); }
  });

  // ---------------------------------------------------------------- inicio
  $('#hNodos').textContent = ciudad.nodos.length;
  $('#hAristas').textContent = ciudad.aristas.length;
  encajar(false);
  ponerCapa('red');

  // ---------------------------------------------------------------- API para las escenas
  function mostrarPanel(cual) {
    $('#panelBody').classList.toggle('hidden', cual === 'demo');
    $('#panelDemo').classList.toggle('hidden', cual !== 'demo');
  }
  function ponerModo(m) {
    estado.modo = m;
    seleccionar(null);
    mostrarPanel(m === 'demo' ? 'demo' : 'inspector');
    if (m === 'explorar') panelCiudad();
  }
  // Estados de los nodos que pintan las escenas: inf (infectado), parch (parcheado),
  // alc1 / alc2 (alcanzado a 1 o 2 saltos), dest (destacado).
  const ESTADOS = ['inf', 'parch', 'alc1', 'alc2', 'dest', 'caido'];
  function marcar(ids, clase, on = true) {
    for (const id of [].concat(ids)) { const g = nodoEl.get(id); if (g) g.classList.toggle(clase, on); }
  }
  // Onda que sale de un nodo cuando cambia de estado (no se dibuja con movimiento reducido).
  function pulso(id, clase = 'inf') {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const g = nodoEl.get(id); if (!g) return;
    const n = nodo(id), c = el('circle', { class: 'onda ' + clase, r: radio(n) }, g);
    setTimeout(() => c.remove(), 1000);
  }
  // Aristas que las escenas muestran aunque su tipo esté oculto: contagio (rojo) y dest (lima).
  function marcarAristas(ids, clase, on = true) {
    for (const id of [].concat(ids)) { const p = aristaEl.get(id); if (p) p.classList.toggle(clase, on); }
  }
  function irARect(x, y, w, h, ms) { vista.tocada = true; irA(encuadre(x, y, w, h, 0.95), ms); }
  function limpiarEstados() {
    for (const c of ESTADOS) limpiarClases(c);
    limpiarClases('contagio'); limpiarClases('dest-e'); limpiarClases('caida-e'); limpiarClases('cortada');
    svg.querySelectorAll('.onda').forEach(x => x.remove());
    if (estado.modo === 'explorar') pintarParches();
  }
  // Vuelve al estado de partida de cualquier escena.
  function restablecer() {
    seleccionar(null);
    limpiarEstados();
    for (const t of ARISTAS.map(a => a.tipo)) alternarTipo(t, !OCULTOS_INICIO.includes(t));
    ponerCapa('red');
  }

  const API = {
    ciudad, G, nodoEl, aristaEl, seleccionar, resaltarRuta, limpiarRuta, irAZona, irARect, encajar, ponerCapa, alternarTipo,
    ponerModo, marcar, pulso, marcarAristas, limpiarEstados, restablecer, corto, vista, estado,
    alSeleccionar: null, alSoltar: null, alJugar: null,   // alJugar(id | null): selección en el modo juego
    nombreTipo: t => TIPO[t] || t, zona: id => ZONA[id], servicio: s => SERV[s] || s,
  };
  globalThis.MAPA = API;
})();
