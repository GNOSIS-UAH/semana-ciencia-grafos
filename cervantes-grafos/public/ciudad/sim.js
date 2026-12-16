/* =========================================================================
   Motor de «La ciudad conectada». Sin dependencias ni interfaz: lo usan la
   página (navegador, script clásico) y tools/check.mjs (Node).
   Expone globalThis.SIM.

   Dos capas sobre los mismos nodos:
   - red: aristas que puede usar el atacante (alcanzabilidad, contagio, rutas)
   - física: dependencias (quién da luz, agua o frío a quién) por las que se
     propaga el daño (cascada)
   ========================================================================= */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- azar
  // Generador con semilla (mulberry32), para todo lo que se elige al azar.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mix(h) {
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16; return h >>> 0;
  }
  // «Moneda» fija para (semilla, paso, índice). El contagio la usa para que dos
  // simulaciones con la misma semilla lancen las mismas monedas: así, al comparar
  // estrategias de defensa, la diferencia se debe solo a la estrategia.
  function moneda(seed, a, b) {
    return mix(mix(mix(seed ^ 0x9e3779b9) ^ Math.imul(a + 1, 0x632be5ab)) ^ Math.imul(b + 1, 0x2c1b3c6d)) / 4294967296;
  }

  // ---------------------------------------------------------------- tipos
  // w: facilidad de usar la arista (0-1). La probabilidad de explotarla es
  // w · vuln(destino). ruido: lo que se nota (para Dijkstra).
  const RED = {
    expuesto:   { w: 0.7,  ruido: 4, bi: false, l: 'responde desde Internet' },
    phishing:   { w: 0.3,  ruido: 2, bi: false, l: 'recibe correos de' },
    lan:        { w: 0.6,  ruido: 2, bi: true,  l: 'está en la misma red que' },
    credencial: { w: 0.5,  ruido: 3, bi: true,  l: 'tiene la misma contraseña de fábrica que' },
    secreto:    { w: 0.9,  ruido: 1, bi: false, l: 'guarda la contraseña de' },
    nube:       { w: 0.9,  ruido: 1, bi: false, l: 'manda actualizaciones a' },
    proveedor:  { w: 0.5,  ruido: 1, bi: false, l: 'mantiene en remoto' },
    'it-ot':    { w: 0.25, ruido: 6, bi: false, l: 'llega a la red de control de' },
    ot:         { w: 0.8,  ruido: 2, bi: false, l: 'da órdenes a' },
  };
  const FISICA = {
    alimenta: { l: 'da servicio a' },   // f da el servicio s a t (con retardo en horas)
    controla: { l: 'controla' },        // si f está comprometido, t falla (salvo protección)
    protege:  { l: 'vigila' },          // si f está sano, neutraliza la manipulación de t
    demanda:  { l: 'consume luz de' },  // si se encienden a la vez al menos `umbral` de los f comprometidos, t salta
  };
  const CAPAS_RED = new Set(['iot', 'it', 'ot']); // las que se pueden comprometer

  // ---------------------------------------------------------------- grafo
  function grafo(ciudad) {
    const nodo = new Map(), idx = new Map();
    ciudad.nodos.forEach((n, i) => { nodo.set(n.id, n); idx.set(n.id, i); });
    const sal = new Map(), ent = new Map();
    for (const n of ciudad.nodos) { sal.set(n.id, []); ent.set(n.id, []); }
    const arcos = [];
    const alimenta = new Map(), controla = new Map(), protege = new Map(), demanda = new Map();
    const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };

    for (const e of ciudad.aristas) {
      const def = RED[e.tipo];
      if (def) {
        const w = e.w ?? def.w, ruido = e.ruido ?? def.ruido;
        const add = (f, t, rev) => {
          const a = { i: arcos.length, id: rev ? e.id + '~' : e.id, e: e.id, f, t, tipo: e.tipo, w, ruido };
          arcos.push(a); sal.get(f).push(a); ent.get(t).push(a);
        };
        add(e.f, e.t, false);
        if (def.bi) add(e.t, e.f, true);
      } else if (e.tipo === 'alimenta') push(alimenta, e.t, { f: e.f, s: e.s, retardo: e.retardo || 0, modo: e.modo || 'fallo', e: e.id });
      else if (e.tipo === 'controla') push(controla, e.t, { f: e.f, retardo: e.retardo || 0, e: e.id });
      else if (e.tipo === 'protege') push(protege, e.t, { f: e.f, e: e.id });
      else if (e.tipo === 'demanda') push(demanda, e.t, { f: e.f, e: e.id });
      else throw new Error('Tipo de arista desconocido: ' + e.tipo + ' (' + e.id + ')');
    }
    const fisicos = ciudad.nodos.filter(n => n.capa === 'fisico' || alimenta.has(n.id) || controla.has(n.id)).map(n => n.id);
    return { ciudad, nodo, idx, sal, ent, arcos, alimenta, controla, protege, demanda, fisicos };
  }

  const vuln = (G, id) => G.nodo.get(id).vuln ?? 0.5;
  const prob = (G, a) => a.w * vuln(G, a.t);
  const contagiable = (G, id) => CAPAS_RED.has(G.nodo.get(id).capa);

  // Opciones comunes de filtrado:
  //   tipos:      solo estos tipos de arista de red (por defecto, todos)
  //   cortadas:   Set de ids de arista (sin ~) que se han eliminado (defensa)
  //   parcheados: Set de nodos en los que ya no se puede entrar
  function filtro(opt = {}) {
    const tipos = opt.tipos ? new Set(opt.tipos) : null;
    const cortadas = opt.cortadas instanceof Set ? opt.cortadas : new Set(opt.cortadas || []);
    const parcheados = opt.parcheados instanceof Set ? opt.parcheados : new Set(opt.parcheados || []);
    return a => (!tipos || tipos.has(a.tipo)) && !cortadas.has(a.e) && !parcheados.has(a.t);
  }

  // ---------------------------------------------------------------- BFS
  // Capas de alcanzabilidad: niveles[k] = nodos a k saltos de `inicio`.
  function bfs(G, inicio, opt = {}) {
    const ok = filtro(opt), dist = new Map([[inicio, 0]]), prev = new Map(), niveles = [[inicio]];
    let frente = [inicio];
    while (frente.length) {
      const sig = [];
      for (const u of frente) for (const a of G.sal.get(u)) {
        if (!ok(a) || dist.has(a.t)) continue;
        dist.set(a.t, dist.get(u) + 1); prev.set(a.t, a); sig.push(a.t);
      }
      if (sig.length) niveles.push(sig);
      frente = sig;
    }
    return { dist, prev, niveles, camino: t => reconstruir(prev, inicio, t) };
  }

  function reconstruir(prev, inicio, t) {
    if (t !== inicio && !prev.has(t)) return null;
    const arcos = [];
    for (let v = t; v !== inicio; v = prev.get(v).f) arcos.unshift(prev.get(v));
    return { nodos: [inicio, ...arcos.map(a => a.t)], arcos };
  }

  // ---------------------------------------------------------------- Dijkstra
  // peso: 'ruido' (sigilo), 'saltos' o 'prob' (camino más probable: -log p).
  function dijkstra(G, inicio, opt = {}) {
    const ok = filtro(opt), peso = opt.peso || 'ruido';
    const coste = a => peso === 'ruido' ? a.ruido : peso === 'saltos' ? 1 : -Math.log(Math.max(prob(G, a), 1e-12));
    const dist = new Map([[inicio, 0]]), prev = new Map(), hecho = new Set();
    // Con unos 200 nodos basta con una búsqueda lineal del mínimo.
    const abiertos = new Set([inicio]);
    while (abiertos.size) {
      let u = null;
      for (const v of abiertos) if (u === null || dist.get(v) < dist.get(u) || (dist.get(v) === dist.get(u) && G.idx.get(v) < G.idx.get(u))) u = v;
      abiertos.delete(u); hecho.add(u);
      for (const a of G.sal.get(u)) {
        if (!ok(a) || hecho.has(a.t)) continue;
        const d = dist.get(u) + coste(a);
        if (!dist.has(a.t) || d < dist.get(a.t) - 1e-12) { dist.set(a.t, d); prev.set(a.t, a); abiertos.add(a.t); }
      }
    }
    return { dist, prev, camino: t => reconstruir(prev, inicio, t) };
  }

  // Alcanzabilidad probabilística: probabilidad del camino más probable desde `inicio`.
  function alcanzabilidad(G, inicio, opt = {}) {
    const d = dijkstra(G, inicio, { ...opt, peso: 'prob' });
    const p = new Map();
    for (const [k, v] of d.dist) p.set(k, Math.exp(-v));
    return { p, camino: d.camino };
  }

  // Todos los caminos simples de s a t (hasta maxSaltos), con saltos y ruido.
  function rutas(G, s, t, opt = {}) {
    const ok = filtro(opt), max = opt.maxSaltos ?? 8, res = [];
    const visto = new Set([s]), pila = [];
    (function dfs(u) {
      if (u === t) {
        res.push({ nodos: [s, ...pila.map(a => a.t)], arcos: pila.slice(), saltos: pila.length, ruido: pila.reduce((x, a) => x + a.ruido, 0) });
        return;
      }
      if (pila.length >= max) return;
      for (const a of G.sal.get(u)) {
        if (!ok(a) || visto.has(a.t)) continue;
        visto.add(a.t); pila.push(a); dfs(a.t); pila.pop(); visto.delete(a.t);
      }
    })(s);
    return res.sort((x, y) => x.ruido - y.ruido || x.saltos - y.saltos);
  }

  // ---------------------------------------------------------------- contagio
  // Modelo SIR por pasos sobre la capa de red.
  //   inicio: ids infectados al empezar      beta: contagiosidad (0-1)
  //   gamma: probabilidad de que un infectado se limpie en cada paso
  //   tipos: aristas por las que se propaga (por defecto, lan + credencial: un gusano como Mirai)
  //   parcheados: nodos ya parcheados al empezar (estado R)
  //   intervenciones: [{paso, parchear: ids | (estado, G) => ids}], al empezar ese paso
  // En cada paso, cada infectado intenta entrar en cada vecino sano con
  // probabilidad beta · w · vuln(vecino).
  function contagio(G, cfg = {}) {
    const seed = cfg.semilla ?? 1, beta = cfg.beta ?? 0.6, gamma = cfg.gamma ?? 0, pasos = cfg.pasos ?? 15;
    const ok = filtro({ tipos: cfg.tipos || ['lan', 'credencial'], cortadas: cfg.cortadas });
    const estado = new Map();
    for (const n of G.ciudad.nodos) if (contagiable(G, n.id)) estado.set(n.id, 'S');
    for (const id of cfg.parcheados || []) if (estado.has(id)) estado.set(id, 'R');
    for (const id of cfg.inicio || []) if (estado.get(id) === 'S') estado.set(id, 'I');
    const cuenta = () => { const c = { S: 0, I: 0, R: 0 }; for (const v of estado.values()) c[v]++; return c; };
    const historia = [{ paso: 0, ...cuenta(), nuevos: (cfg.inicio || []).slice(), arcos: [], limpios: [], parcheados: [] }];
    const intervs = cfg.intervenciones || [];
    const infectadosAlguna = new Set(cfg.inicio || []);

    for (let paso = 1; paso <= pasos; paso++) {
      const parcheadosAhora = [];
      for (const iv of intervs) if (iv.paso === paso) {
        const ids = typeof iv.parchear === 'function' ? iv.parchear(estado, G) : iv.parchear;
        for (const id of ids) if (estado.has(id) && estado.get(id) !== 'R') { estado.set(id, 'R'); parcheadosAhora.push(id); }
      }
      const nuevos = [], arcos = [], limpios = []; // arcos: por qué arista entró cada infección
      for (const n of G.ciudad.nodos) {
        if (estado.get(n.id) !== 'I') continue;
        for (const a of G.sal.get(n.id)) {
          if (!ok(a) || estado.get(a.t) !== 'S' || nuevos.includes(a.t)) continue;
          if (moneda(seed, paso, a.i) < beta * prob(G, a)) { nuevos.push(a.t); arcos.push({ e: a.e, f: a.f, t: a.t }); }
        }
        if (gamma > 0 && moneda(seed, paso, 1e6 + G.idx.get(n.id)) < gamma) limpios.push(n.id);
      }
      for (const id of nuevos) { estado.set(id, 'I'); infectadosAlguna.add(id); }
      for (const id of limpios) estado.set(id, 'R');
      historia.push({ paso, ...cuenta(), nuevos, arcos, limpios, parcheados: parcheadosAhora });
    }
    return { historia, estado, infectadosAlguna, final: historia[historia.length - 1] };
  }

  // Estrategias de parcheo para comparar (devuelven funciones para `intervenciones`).
  const estrategias = {
    // k nodos al azar entre los que aún no están parcheados
    aleatoria: (k, semilla) => (estado) => {
      const r = rng(semilla), cand = [...estado.keys()].filter(id => estado.get(id) !== 'R');
      const out = [];
      while (out.length < k && cand.length) out.push(cand.splice(Math.floor(r() * cand.length), 1)[0]);
      return out;
    },
    // los k nodos con más vecinos por las aristas de contagio
    hubs: (k, tipos = ['lan', 'credencial']) => (estado, G) => {
      const g = grado(G, { tipos });
      return [...estado.keys()].filter(id => estado.get(id) !== 'R')
        .sort((a, b) => g.get(b) - g.get(a) || G.idx.get(a) - G.idx.get(b)).slice(0, k);
    },
    // una actualización desde la nube del fabricante: todos sus dispositivos
    marca: (marca) => (estado, G) => [...estado.keys()].filter(id => G.nodo.get(id).marca === marca),
  };

  // ---------------------------------------------------------------- centralidad
  // Grado: número de vecinos distintos por las aristas indicadas.
  function grado(G, opt = {}) {
    const ok = filtro(opt), g = new Map();
    for (const n of G.ciudad.nodos) {
      const v = new Set();
      for (const a of G.sal.get(n.id)) if (ok(a)) v.add(a.t);
      for (const a of G.ent.get(n.id)) if (ok(a)) v.add(a.f);
      g.set(n.id, v.size);
    }
    return g;
  }

  // Intermediación (Brandes, sin pesos, dirigida): cuántos caminos más cortos pasan por cada nodo.
  function intermediacion(G, opt = {}) {
    const ok = filtro(opt), ids = G.ciudad.nodos.map(n => n.id), cb = new Map(ids.map(id => [id, 0]));
    for (const s of ids) {
      const S = [], P = new Map(), sigma = new Map(ids.map(id => [id, 0])), d = new Map();
      sigma.set(s, 1); d.set(s, 0);
      const Q = [s];
      while (Q.length) {
        const v = Q.shift(); S.push(v);
        for (const a of G.sal.get(v)) {
          if (!ok(a)) continue;
          const w = a.t;
          if (!d.has(w)) { d.set(w, d.get(v) + 1); Q.push(w); }
          if (d.get(w) === d.get(v) + 1) { sigma.set(w, sigma.get(w) + sigma.get(v)); if (!P.has(w)) P.set(w, []); P.get(w).push(v); }
        }
      }
      const delta = new Map(ids.map(id => [id, 0]));
      while (S.length) {
        const w = S.pop();
        for (const v of P.get(w) || []) delta.set(v, delta.get(v) + sigma.get(v) / sigma.get(w) * (1 + delta.get(w)));
        if (w !== s) cb.set(w, cb.get(w) + delta.get(w));
      }
    }
    return cb;
  }

  // ---------------------------------------------------------------- cascada
  // Tiempo (horas) en que falla cada nodo físico si el atacante controla
  // `comprometidos`. Reglas:
  // - Un nodo está manipulado si lo controla un nodo comprometido y ninguno de
  //   los que lo vigilan (protege) sigue sano. Falla tras el retardo del control.
  // - Para cada servicio que necesita (aristas alimenta), lo pierde cuando han
  //   fallado TODOS sus proveedores de ese servicio (+ retardo de la arista).
  //   Dos proveedores del mismo servicio = respaldo (p. ej., generador).
  // - Sobrecarga: si al menos `umbral` de los aparatos que consumen de un nodo
  //   (aristas demanda) están comprometidos, el atacante los enciende a la vez y
  //   la protección del nodo salta al instante (como una manipulación).
  // - Falla en cuanto lo manipulan o pierde cualquiera de sus servicios.
  // - Una arista con modo 'manipulacion' solo transmite la manipulación del
  //   proveedor, no su parada: si la dosificación se queda sin luz, la planta
  //   deja de tratar agua, pero el depósito no se envenena.
  function cascada(G, comprometidos, opt = {}) {
    const C = comprometidos instanceof Set ? comprometidos : new Set(comprometidos);
    const horizonte = opt.horizonte ?? 24;
    const t = new Map(), perdido = new Map(), manip = new Map(), sobrecarga = new Set();
    for (const id of G.fisicos) {
      t.set(id, Infinity); perdido.set(id, {});
      let m = Infinity;
      const guardias = G.protege.get(id) || [];
      const protegido = guardias.some(g => !C.has(g.f));
      for (const c of G.controla.get(id) || []) if (C.has(c.f) && !protegido) m = Math.min(m, c.retardo);
      const dem = G.demanda.get(id);
      if (dem && dem.filter(d => C.has(d.f)).length >= (G.nodo.get(id).umbral ?? Infinity)) { m = 0; sobrecarga.add(id); }
      manip.set(id, m);
      t.set(id, m);
    }
    // Relajación hasta punto fijo (los tiempos solo bajan; la capa física es un DAG).
    for (let iter = 0, cambio = true; cambio && iter < 1000; iter++) {
      cambio = false;
      for (const id of G.fisicos) {
        const porServicio = {};
        for (const al of G.alimenta.get(id) || []) {
          const tp = (al.modo === 'manipulacion' ? manip.get(al.f) : t.get(al.f) ?? Infinity) + al.retardo;
          porServicio[al.s] = Math.max(porServicio[al.s] ?? -Infinity, tp);
        }
        let tn = manip.get(id);
        for (const s in porServicio) tn = Math.min(tn, porServicio[s]);
        perdido.set(id, porServicio);
        if (tn < t.get(id) - 1e-12) { t.set(id, tn); cambio = true; }
      }
    }
    // Resumen por servicio y personas afectadas (dentro del horizonte).
    const servicios = {}, caidos = [];
    const srv = s => (servicios[s] ||= { personas: 0, nodos: [], desde: Infinity });
    let personas = 0;
    for (const id of G.fisicos) {
      const tn = t.get(id);
      if (!(tn <= horizonte)) continue;
      const n = G.nodo.get(id);
      caidos.push({ id, t: tn, manipulado: manip.get(id) <= horizonte && !sobrecarga.has(id), sobrecarga: sobrecarga.has(id) });
      personas += n.personas || 0;
      if (n.servicio) { const o = srv(n.servicio); o.nodos.push(id); o.desde = Math.min(o.desde, tn); if (!n.necesita) o.personas += n.personas || 0; }
      // Las zonas (personas que dependen de varios servicios) se cuentan por servicio perdido.
      if (n.necesita && n.personas) for (const s of n.necesita) {
        const ts = perdido.get(id)[s];
        if (ts <= horizonte) { const o = srv(s); o.personas += n.personas || 0; o.desde = Math.min(o.desde, ts); if (!o.nodos.includes(id)) o.nodos.push(id); }
      }
    }
    caidos.sort((a, b) => a.t - b.t || G.idx.get(a.id) - G.idx.get(b.id));
    return { t, perdido, caidos, servicios, personas, manip, sobrecarga };
  }

  // Lo que controla de verdad quien entra en `ids`: esos nodos y todos los que reciben
  // sus órdenes (aristas `ot`: la central manda en los cruces; el SCADA, en las RTU).
  // Y por las aristas `nube`: una nube comprometida arrastra a todos los aparatos de su marca.
  function dominio(G, ids, tipos = ['ot', 'nube']) {
    const vistos = new Set([].concat(ids)), Q = [...vistos];
    while (Q.length) {
      const u = Q.shift();
      for (const a of G.sal.get(u)) if (tipos.includes(a.tipo) && !vistos.has(a.t)) { vistos.add(a.t); Q.push(a.t); }
    }
    return vistos;
  }

  // Impacto directo de comprometer un nodo (o un conjunto): personas afectadas por
  // la cascada + las que dependen del propio dispositivo (privacidad, salud…).
  function impacto(G, ids, opt) {
    const set = new Set(Array.isArray(ids) ? ids : [ids]);
    const c = cascada(G, set, opt);
    let propio = 0;
    for (const id of set) { const n = G.nodo.get(id); if (n.capa !== 'fisico') propio += n.personas || 0; }
    return { personas: c.personas + propio, cascada: c, propio };
  }

  // ---------------------------------------------------------------- corte mínimo
  // Mínimo número de aristas de red que hay que eliminar para que no quede ningún
  // camino de `fuente` a ninguno de `destinos` (Edmonds-Karp, capacidad 1 por arista;
  // cortar una arista bidireccional la corta en los dos sentidos).
  // noCortables: ids de arista que no se pueden eliminar (capacidad infinita).
  function corteMinimo(G, fuente, destinos, opt = {}) {
    const ok = filtro(opt), noCort = new Set(opt.noCortables || []);
    const SUM = '__sumidero__';
    // Cada arista da capacidad 1 en su sentido (y en los dos si es bidireccional, que
    // es el modelo estándar de una arista no dirigida en un problema de flujo).
    const aristas = new Map(); // e -> {cap, arcos:[...] }
    for (const a of G.arcos) if (ok(a)) {
      if (!aristas.has(a.e)) aristas.set(a.e, { cap: noCort.has(a.e) ? Infinity : 1, arcos: [] });
      aristas.get(a.e).arcos.push(a);
    }
    const res = new Map(); // clave "u|v" -> capacidad residual
    const ady = new Map();
    const addCap = (u, v, c) => {
      const k = u + '|' + v; res.set(k, (res.get(k) || 0) + c);
      if (!res.has(v + '|' + u)) res.set(v + '|' + u, 0);
      if (!ady.has(u)) ady.set(u, new Set()); if (!ady.has(v)) ady.set(v, new Set());
      ady.get(u).add(v); ady.get(v).add(u);
    };
    for (const [, A] of aristas) for (const a of A.arcos) addCap(a.f, a.t, A.cap);
    for (const d of destinos) addCap(d, SUM, Infinity);
    let flujo = 0;
    for (;;) {
      const prev = new Map([[fuente, null]]), Q = [fuente];
      while (Q.length && !prev.has(SUM)) {
        const u = Q.shift();
        for (const v of ady.get(u) || []) if (!prev.has(v) && res.get(u + '|' + v) > 0) { prev.set(v, u); Q.push(v); }
      }
      if (!prev.has(SUM)) break;
      let f = Infinity;
      for (let v = SUM; prev.get(v) !== null; v = prev.get(v)) f = Math.min(f, res.get(prev.get(v) + '|' + v));
      if (f === Infinity) return { valor: Infinity, aristas: [] };
      for (let v = SUM; prev.get(v) !== null; v = prev.get(v)) {
        const u = prev.get(v);
        res.set(u + '|' + v, res.get(u + '|' + v) - f);
        res.set(v + '|' + u, res.get(v + '|' + u) + f);
      }
      flujo += f;
    }
    // Lado de la fuente en la red residual; el corte son las aristas que lo cruzan.
    const lado = new Set([fuente]), Q = [fuente];
    while (Q.length) {
      const u = Q.shift();
      for (const v of ady.get(u) || []) if (!lado.has(v) && res.get(u + '|' + v) > 0) { lado.add(v); Q.push(v); }
    }
    const corte = new Set();
    for (const [e, A] of aristas) for (const a of A.arcos) if (lado.has(a.f) && !lado.has(a.t)) corte.add(e);
    return { valor: flujo, aristas: [...corte], lado };
  }

  // ---------------------------------------------------------------- exportar
  root.SIM = {
    RED, FISICA, CAPAS_RED, rng, moneda, grafo, prob, contagiable,
    bfs, dijkstra, alcanzabilidad, rutas, contagio, estrategias,
    grado, intermediacion, cascada, dominio, impacto, corteMinimo,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
