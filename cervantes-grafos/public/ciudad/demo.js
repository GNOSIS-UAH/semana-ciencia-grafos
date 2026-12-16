/* =========================================================================
   Motor de la demostración: reproduce las escenas de escenas.js sobre el mapa.
   Teclas: Espacio pausa · D detiene · Intro avanza (salta la espera actual) · → ← escena
   siguiente / anterior · R repite · 0-9 ir a la escena · V velocidad · K kiosco.
   ========================================================================= */
(function () {
  'use strict';
  const { MAPA, SIM, GUION } = globalThis;
  const { ESCENAS } = GUION;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => n.toLocaleString('es-ES');
  const VELOCIDADES = [1, 1.5, 2, 0.5];

  const D = { i: 0, gen: 0, pausado: true, vel: 1, kiosco: false, saltar: false, enCurso: false, pausaInspector: false, enVineta: false, saltarVineta: false };
  class Cancelado extends Error {}

  // ---------------------------------------------------------------- tiempo
  // Espera `ms` de demo: se congela en pausa, va más rápido con la velocidad,
  // se corta si cambia la escena (gen) y termina antes si se pulsa Intro.
  async function esperar(gen, ms, tick) {
    let rest = ms, last = performance.now();
    while (rest > 0) {
      await new Promise(r => setTimeout(r, 40));
      if (gen !== D.gen) throw new Cancelado();
      const now = performance.now();
      if (!D.pausado) rest -= (now - last) * D.vel;
      last = now;
      if (D.saltar) { D.saltar = false; rest = 0; }
      if (tick) tick(Math.max(0, rest), ms);
    }
  }
  // Tiempo de lectura de una línea (a velocidad 1).
  const lectura = t => Math.min(9000, Math.max(2800, 1000 + 52 * t.length));

  // ---------------------------------------------------------------- panel
  const P = {
    num: $('#dmNum'), titulo: $('#dmTitulo'), narr: $('#dmNarr'),
    preg: $('#dmPregunta'), datos: $('#dmDatos'), real: $('#dmReal'),
  };
  function narrar(texto) {
    P.narr.innerHTML = `<p>${esc(texto)}</p>`;
    // Cada frase nueva se lee arriba del panel, aunque una gráfica lo hubiera bajado.
    const pd = $('#panelDemo');
    if (pd.scrollTop > 0) pd.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    avisarOrador();
  }
  function limpiarPanel() {
    D.pregunta = null;
    P.narr.innerHTML = ''; P.preg.innerHTML = ''; P.preg.classList.add('hidden');
    P.datos.innerHTML = ''; P.real.innerHTML = ''; P.real.classList.add('hidden');
  }

  async function preguntar(gen, q) {
    const segundos = D.kiosco ? Math.min(q.segundos ?? 20, 10) : (q.segundos ?? 20);
    const ops = q.opciones || [];
    D.pregunta = { texto: q.texto, opciones: ops, correcta: q.correcta, explicacion: q.explicacion || '' };
    avisarOrador();
    P.preg.classList.remove('hidden');
    P.preg.innerHTML = `
      <div class="k">Pregunta al público</div>
      <p class="q">${esc(q.texto)}</p>
      ${ops.length ? `<ol class="ops">${ops.map((o, i) => `<li data-i="${i}"><span class="letra">${'ABCD'[i]}</span><span>${esc(o)}</span></li>`).join('')}</ol>` : ''}
      <div class="cuenta"><div class="barra-t"><i></i></div><span class="segs mono"></span></div>
      <p class="expl hidden"></p>`;
    // Que la pregunta quede a la vista aunque el panel no tenga sitio para todo.
    const pd = $('#panelDemo');
    pd.scrollTo({ top: Math.max(0, P.preg.offsetTop - pd.offsetTop - 16), behavior: sinMovimiento() ? 'auto' : 'smooth' });
    const barra = P.preg.querySelector('.barra-t i'), seg = P.preg.querySelector(".segs");
    await esperar(gen, segundos * 1000, (rest, total) => {
      barra.style.width = (rest / total * 100) + '%';
      seg.textContent = Math.ceil(rest / 1000) + ' s';
    });
    const cuenta = P.preg.querySelector('.cuenta');
    if (q.revelar) {
      cuenta.innerHTML = '<span class="k">Veamos…</span>';
      await q.revelar();
    }
    cuenta.remove();
    P.preg.querySelectorAll('.ops li').forEach(li => li.classList.add(+li.dataset.i === q.correcta ? 'ok' : 'mal'));
    const expl = P.preg.querySelector('.expl');
    expl.textContent = q.explicacion || '';
    expl.classList.remove('hidden');
    // Que se vean la explicación y la gráfica, aunque el principio del panel quede arriba.
    const panel = $('#panelDemo');
    panel.scrollTo({ top: panel.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    await esperar(gen, lectura(q.explicacion || '') + 1000);
  }

  // ---------------------------------------------------------------- viñetas
  // Abre una viñeta de vinetas.js sobre el mapa, con su pie (que también va a la
  // narración). Intro la lleva hasta el final; luego se cierra sola.
  const capaV = $('#vineta');
  const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  async function vineta(gen, id, pie, datos = {}) {
    const V = globalThis.VINETAS[id];
    if (!V) throw new Error('Viñeta desconocida: ' + id);
    const html = typeof V.html === 'function' ? V.html(datos) : V.html;
    capaV.innerHTML = `<div class="vn-card"><div class="k">${esc(datos.etiqueta || 'Así funciona')}</div><h3>${esc(V.titulo)}</h3><div class="vn-escena">${html}</div><p class="vn-pie">${esc(pie)}</p></div>`;
    capaV.dataset.gen = gen;
    capaV.style.setProperty('--vel', D.vel);
    capaV.classList.remove('hidden');
    requestAnimationFrame(() => capaV.classList.add('abierta'));
    narrar(pie);
    const raiz = capaV.querySelector('.vn-escena');
    const sel = s => s ? [...raiz.querySelectorAll(s)] : [raiz];
    let usado = 0;
    const v = {
      esperar: async ms => { if (D.saltarVineta || sinMovimiento()) return; usado += ms; await esperar(gen, ms); },
      clase: (s, c, on = true) => sel(s).forEach(e => e.classList.toggle(c, on)),
      mover: (s, x, y) => sel(s).forEach(e => { e.style.transform = `translate(${x}px,${y}px)`; }),
      texto: (s, t) => sel(s).forEach(e => { e.textContent = t; }),
      el: s => sel(s)[0],
      escribir: async (s, t, ms = 60, mascara) => {
        const e = sel(s)[0]; e.textContent = '';
        for (const ch of t) { e.textContent += mascara || ch; await v.esperar(ms); }
      },
    };
    D.enVineta = true; D.saltarVineta = false;
    try {
      await V.correr(v, datos);
      // Que dé tiempo a leer el pie, aunque la animación sea corta.
      await esperar(gen, D.saltarVineta ? 500 : Math.max(800, lectura(pie) - usado));
    } finally {
      D.enVineta = false; D.saltarVineta = false;
      if (capaV.dataset.gen === String(gen)) cerrarVineta();
    }
  }
  function cerrarVineta() {
    capaV.classList.remove('abierta');
    setTimeout(() => { if (!capaV.classList.contains('abierta')) { capaV.classList.add('hidden'); capaV.innerHTML = ''; } }, sinMovimiento() ? 0 : 250);
  }

  // ---------------------------------------------------------------- láminas
  // Como una viñeta, pero se queda abierta hasta que la escena la cierra (o cambia la
  // escena). Sirve para gráficos grandes y para el cierre. Devuelve su contenedor.
  function lamina(gen, { titulo, etiqueta = '', html = '', ancha = false }) {
    capaV.innerHTML = `<div class="vn-card lamina${ancha ? ' ancha' : ''}">${etiqueta ? `<div class="k">${esc(etiqueta)}</div>` : ''}${titulo ? `<h3>${esc(titulo)}</h3>` : ''}<div class="lam-cuerpo">${html}</div></div>`;
    capaV.dataset.gen = gen;
    capaV.classList.remove('hidden');
    requestAnimationFrame(() => capaV.classList.add('abierta'));
    return capaV.querySelector('.lam-cuerpo');
  }

  // Dispersión: cada punto, un dispositivo (o un grupo con las mismas coordenadas).
  // Una sola serie en tinta; los grupos que se señalan llevan una letra (A, B, C) y el
  // correcto se pinta en lima. Cuadrantes por la mitad de cada eje y, opcionalmente, la
  // curva de «mismo riesgo» (x · y = constante). escalaX: 'lineal' | 'log'.
  function dispersion(caja, { ejeX, ejeY, puntos, minX = 0, maxX, maxY, escalaX = 'lineal', fmtX = v => fmt(v), cuadrantes = [] }) {
    const W = 720, H = 400, m = { l: 64, r: 24, t: 28, b: 48 };
    const log = escalaX === 'log', L = Math.log10;
    const fx = v => log ? (L(v) - L(minX)) / (L(maxX) - L(minX)) : (v - minX) / (maxX - minX);
    const x = v => m.l + fx(v) * (W - m.l - m.r), y = v => H - m.b - v / maxY * (H - m.t - m.b);
    const ticksX = log ? [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5].filter(v => v >= minX && v <= maxX)
      : Array.from({ length: Math.floor((maxX - minX) / pasoTicks(maxX - minX)) + 1 }, (_, k) => minX + k * pasoTicks(maxX - minX));
    const midX = log ? Math.pow(10, (L(minX) + L(maxX)) / 2) : (minX + maxX) / 2;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'disp');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${ejeY} frente a ${ejeX}`);
    let g = '';
    for (let v = 0, st = pasoTicks(maxY); v <= maxY + 1e-9; v += st) g += `<line class="rej" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="eje" x="${m.l - 8}" y="${y(v)}" text-anchor="end" dominant-baseline="central">${fmt(v)}</text>`;
    for (const v of ticksX) g += `<line class="rej" x1="${x(v)}" x2="${x(v)}" y1="${H - m.b}" y2="${H - m.b + 5}"/><text class="eje" x="${x(v)}" y="${H - m.b + 20}" text-anchor="middle">${fmtX(v)}</text>`;
    g += `<text class="eje-t" x="${(m.l + W - m.r) / 2}" y="${H - 6}" text-anchor="middle">${esc(ejeX)} →</text>`;
    g += `<text class="eje-t" x="14" y="${(m.t + H - m.b) / 2}" text-anchor="middle" transform="rotate(-90 14 ${(m.t + H - m.b) / 2})">${esc(ejeY)} →</text>`;
    g += `<line class="cuad" x1="${x(midX)}" x2="${x(midX)}" y1="${m.t}" y2="${H - m.b}"/><line class="cuad" x1="${m.l}" x2="${W - m.r}" y1="${y(maxY / 2)}" y2="${y(maxY / 2)}"/>`;
    const esquinas = [[m.l + 8, m.t - 10, 'start'], [W - m.r - 8, m.t - 10, 'end'], [m.l + 8, y(maxY / 2) + 20, 'start'], [W - m.r - 8, y(maxY / 2) + 20, 'end']];
    cuadrantes.forEach((t, i) => { const [cx, cy, a] = esquinas[i]; g += `<text class="cuad-t" x="${cx}" y="${cy}" text-anchor="${a}">${esc(t)}</text>`; });
    g += '<path class="iso hidden"/><text class="iso-t hidden"></text>';
    g += puntos.map((p, i) => `<g class="pt" data-i="${i}" transform="translate(${x(p.x).toFixed(1)} ${y(p.y).toFixed(1)})"><circle r="${p.n > 1 ? 7.5 : 5.5}"/><circle class="hit" r="14"/></g>`).join('');
    g += '<g class="letras"></g>';
    svg.innerHTML = g;
    caja.appendChild(svg);
    svg.querySelectorAll('.pt').forEach(el => {
      const p = puntos[+el.dataset.i];
      el.addEventListener('mousemove', ev => tipEn(ev, `<b>${esc(p.nombre)}</b><span class="dim">${esc(ejeX)}: <b class="mono">${fmtX(p.x)}</b><br>${esc(ejeY)}: <b class="mono">${fmt(p.y)}</b></span>`));
      el.addEventListener('mouseleave', tipFuera);
    });
    const letras = svg.querySelector('.letras');
    return {
      // Señala con una letra los puntos que cumplen `pred`; con ok, en lima (la respuesta).
      marcar(pred, letra, ok = false) {
        const sel = puntos.map((p, i) => [p, i]).filter(([p]) => pred(p));
        sel.forEach(([, i]) => { const el = svg.querySelector(`.pt[data-i="${i}"]`); el.classList.add('marcado'); if (ok) el.classList.add('sel'); });
        if (!sel.length) return;
        // Recuadro alrededor del grupo y, encima, su letra.
        const px = sel.map(([p]) => x(p.x)), py = sel.map(([p]) => y(p.y));
        const x0 = Math.min(...px) - 13, x1 = Math.max(...px) + 13, y0 = Math.min(...py) - 13, y1 = Math.max(...py) + 13;
        let t = letras.querySelector(`[data-l="${letra}"]`);
        if (!t) {
          t = document.createElementNS(NS, 'g'); t.dataset.l = letra;
          t.innerHTML = `<rect class="grupo" rx="8"/><g class="chapa"><rect x="-13" y="-13" width="26" height="26" rx="4"/><text text-anchor="middle" dominant-baseline="central">${esc(letra)}</text></g>`;
          letras.appendChild(t);
        }
        const r = t.querySelector('.grupo');
        r.setAttribute('x', x0); r.setAttribute('y', y0); r.setAttribute('width', x1 - x0); r.setAttribute('height', y1 - y0);
        const cx = Math.min(W - m.r - 14, Math.max(m.l + 14, (x0 + x1) / 2));
        t.querySelector('.chapa').setAttribute('transform', `translate(${cx.toFixed(1)} ${(y0 - 16).toFixed(1)})`);
        t.classList.toggle('ok', ok);
      },
      // Curva x · y = r (mismo riesgo), desde donde entra en el gráfico.
      iso(r, texto) {
        const a = Math.max(minX || 1e-6, r / maxY), pts = [];
        for (let k = 0; k <= 60; k++) {
          const vx = log ? Math.pow(10, L(a) + (L(maxX) - L(a)) * k / 60) : a + (maxX - a) * k / 60;
          pts.push(`${k ? 'L' : 'M'}${x(vx).toFixed(1)},${y(r / vx).toFixed(1)}`);
        }
        const path = svg.querySelector('.iso'), t = svg.querySelector('.iso-t');
        path.setAttribute('d', pts.join(' ')); path.classList.remove('hidden');
        t.textContent = texto; t.setAttribute('x', x(maxX) - 4); t.setAttribute('y', y(r / maxX) - 8); t.setAttribute('text-anchor', 'end'); t.classList.remove('hidden');
      },
    };
  }

  // ---------------------------------------------------------------- contagio
  async function animarContagio(gen, res, o = {}) {
    const M = MAPA, ms = o.msPaso ?? 900;
    for (const h of res.historia) {
      if (h.paso > 0) {
        await esperar(gen, ms);
        if (o.antesDePaso) await o.antesDePaso(h);
      }
      for (const id of h.parcheados || []) { M.marcar(id, 'inf', false); M.marcar(id, 'parch'); M.pulso(id, 'parch'); }
      for (const a of h.arcos || []) M.marcarAristas(a.e, 'contagio');
      for (const id of h.nuevos) { M.marcar(id, 'inf'); M.pulso(id, 'inf'); }
      for (const id of h.limpios || []) { M.marcar(id, 'inf', false); M.marcar(id, 'parch'); }
      if (o.alPaso) o.alPaso(h);
      pintarContador(h);
    }
  }
  function pintarContador(h) {
    let el = P.datos.querySelector('.vivo');
    if (!el) { el = document.createElement('p'); el.className = 'vivo k'; P.datos.prepend(el); }
    el.innerHTML = `Paso <b class="mono">${h.paso}</b> · infectados${h.R ? ' ahora' : ''} <b class="mono">${fmt(h.I)}</b>${h.R ? ` · parcheados <b class="mono">${fmt(h.R)}</b>` : ''}`;
  }

  // ---------------------------------------------------------------- rutas y cascadas
  // Recorre una ruta salto a salto (arcos como los devuelve SIM).
  async function recorrer(gen, arcos, ms = 650) {
    for (let k = 1; k <= arcos.length; k++) {
      MAPA.resaltarRuta(arcos.slice(0, k));
      MAPA.pulso(arcos[k - 1].t, 'alc');
      await esperar(gen, ms);
    }
  }

  const SERVICIO = {
    luz: 'Luz', agua: 'Agua del grifo', potable: 'Agua potable', frio: 'Frío del supermercado', movilidad: 'Semáforos',
    clima: 'Climatización de los quirófanos', salud: 'Hospital', privacidad: 'Privacidad', seguridad: 'Cerraduras',
  };
  const SIN = { luz: 'luz', agua: 'agua', potable: 'agua potable', clima: 'climatización' };
  // Reloj de consecuencias en el panel: la hora y, debajo, lo que va cayendo.
  function reloj(titulo) {
    const caja = document.createElement('figure');
    caja.className = 'graf reloj';
    caja.innerHTML = `<figcaption class="k">${esc(titulo)}</figcaption><div class="hora"><span class="cifra">0 h</span></div><ol class="cron"><li class="cab"><span>Hora</span><span>Qué cae</span><span>Personas</span></li></ol>`;
    P.datos.appendChild(caja);
    const cron = caja.querySelector('.cron');
    const fila = (t, texto, v = '', cls = '') => {
      const li = document.createElement('li');
      li.className = cls;
      li.innerHTML = `<span class="t mono">${t}</span><span>${esc(texto)}</span><span class="v mono">${v}</span>`;
      cron.appendChild(li);
      const panel = $('#panelDemo');
      panel.scrollTo({ top: panel.scrollHeight, behavior: sinMovimiento() ? 'auto' : 'smooth' });
    };
    return {
      hora: h => { caja.querySelector('.cifra').textContent = fmt(h) + ' h'; },
      fila,
      total: n => fila('', 'Personas afectadas', fmt(n), 'total'),
    };
  }
  // Anima la cascada de `ids` comprometidos: hora a hora, los nodos físicos que fallan
  // se pintan en ámbar y las aristas por las que les llega el fallo, también.
  // o: { titulo, horas, msHora, alHora(h, nuevos) }. Devuelve el resultado de SIM.cascada.
  async function animarCascada(gen, ids, o = {}) {
    const M = MAPA, G = M.G;
    const comp = ids instanceof Set ? ids : new Set(ids);
    const cas = SIM.cascada(G, comp);
    M.ponerCapa('ambas');
    for (const id of comp) M.marcar(id, 'inf');
    const finitos = cas.caidos.map(x => x.t);
    const hasta = o.horas ?? Math.min(24, (finitos.length ? Math.max(...finitos) : 0) + 1);
    const R = reloj(o.titulo || 'Reloj desde el ataque');
    const caidos = new Set(), vistos = new Set();
    for (let h = 0; h <= hasta; h++) {
      if (h > 0) await esperar(gen, o.msHora ?? 800);
      R.hora(h);
      const nuevos = cas.caidos.filter(x => x.t <= h && !caidos.has(x.id));
      for (const x of nuevos) caidos.add(x.id);
      for (const x of nuevos) {
        M.marcar(x.id, 'caido'); M.pulso(x.id, 'warn');
        for (const c of G.controla.get(x.id) || []) if (comp.has(c.f)) M.marcarAristas(c.e, 'caida-e');
        for (const d of G.demanda.get(x.id) || []) if (comp.has(d.f)) M.marcarAristas(d.e, 'caida-e');
        for (const a of G.alimenta.get(x.id) || []) if (caidos.has(a.f)) M.marcarAristas(a.e, 'caida-e');
      }
      // Una fila por servicio la primera vez que cae, y una por cada sitio con gente.
      const filas = [];
      for (const x of nuevos) {
        const n = G.nodo.get(x.id);
        if (n.personas) {
          const sin = Object.entries(cas.perdido.get(x.id)).filter(([, t]) => t <= h).map(([sv]) => SIN[sv] || sv);
          filas.push([`${n.nombre}: ${x.manipulado ? 'manipulado' : sin.length ? 'sin ' + sin.join(' ni ') : 'falla'}`, fmt(n.personas), n.personas]);
        } else if (n.servicio && !vistos.has(n.servicio)) {
          vistos.add(n.servicio);
          filas.push([(SERVICIO[n.servicio] || n.servicio) + (x.sobrecarga ? ' · sobrecarga' : x.manipulado ? ' · manipulado' : ''), '', Infinity]);
        }
      }
      filas.sort((a, b) => b[2] - a[2]).forEach(([t, v]) => R.fila(fmt(h) + ' h', t, v));
      if (o.alHora) await o.alHora(h, nuevos);
    }
    // Lo que tiene gente, ha perdido algún proveedor y sigue en pie: lo salva un respaldo.
    for (const id of G.fisicos) {
      const n = G.nodo.get(id);
      if (!n.personas || cas.t.get(id) !== Infinity) continue;
      if ((G.alimenta.get(id) || []).some(a => caidos.has(a.f))) { M.marcar(id, 'dest'); R.fila('—', `${n.nombre}: resiste con su respaldo`, '', 'resiste'); }
    }
    if (!cas.caidos.length) R.fila('—', 'No cae ningún servicio', '', 'resiste');
    else if (cas.personas) R.total(cas.personas);
    return cas;
  }

  // ---------------------------------------------------------------- gráficas
  // Globo compartido por las gráficas del panel.
  const tipG = document.createElement('div');
  tipG.className = 'tip hidden'; document.body.appendChild(tipG);
  function tipEn(ev, html) {
    tipG.innerHTML = html; tipG.classList.remove('hidden');
    tipG.style.left = Math.min(ev.clientX + 14, innerWidth - tipG.offsetWidth - 8) + 'px';
    tipG.style.top = (ev.clientY + 14) + 'px';
  }
  const tipFuera = () => tipG.classList.add('hidden');
  function pasoTicks(max) {
    const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }

  // Una serie en el tiempo (infectados por paso). Una sola serie: el título la nombra.
  function linea({ titulo, max, pasos }) {
    const caja = document.createElement('figure');
    caja.className = 'graf';
    caja.innerHTML = `<figcaption class="k">${esc(titulo)}</figcaption>`;
    P.datos.appendChild(caja);
    const W = Math.max(260, caja.clientWidth || 340), H = 150, m = { l: 34, r: 34, t: 10, b: 24 };
    const x = i => m.l + i / pasos * (W - m.l - m.r), y = v => H - m.b - v / max * (H - m.t - m.b);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', titulo);
    let g = '';
    for (let v = 0, st = pasoTicks(max); v <= max; v += st) g += `<line class="rej" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="eje" x="${m.l - 6}" y="${y(v)}" text-anchor="end" dominant-baseline="central">${fmt(v)}</text>`;
    for (let i = 0; i <= pasos; i += 2) g += `<text class="eje" x="${x(i)}" y="${H - 6}" text-anchor="middle">${i}</text>`;
    svg.innerHTML = g + `<path class="serie"/><line class="cruz hidden" y1="${m.t}" y2="${H - m.b}"/><circle class="punto" r="4"/><text class="fin" dominant-baseline="central"></text><rect class="zona" x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent"/>`;
    caja.appendChild(svg);
    let vals = [];
    const path = svg.querySelector('.serie'), pt = svg.querySelector('.punto'), fin = svg.querySelector('.fin'), cruz = svg.querySelector('.cruz');
    const zona = svg.querySelector('.zona');
    zona.addEventListener('mousemove', ev => {
      if (!vals.length) return;
      const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * W / r.width;
      const i = Math.max(0, Math.min(vals.length - 1, Math.round((px - m.l) / (W - m.l - m.r) * pasos)));
      cruz.setAttribute('x1', x(i)); cruz.setAttribute('x2', x(i)); cruz.classList.remove('hidden');
      tipEn(ev, `Paso <b class="mono">${i}</b> · <b class="mono">${fmt(vals[i])}</b> infectados`);
    });
    zona.addEventListener('mouseleave', () => { cruz.classList.add('hidden'); tipFuera(); });
    return {
      poner(v) {
        vals = v;
        path.setAttribute('d', v.map((val, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(val).toFixed(1)}`).join(' '));
        const i = v.length - 1;
        pt.setAttribute('cx', x(i)); pt.setAttribute('cy', y(v[i]));
        fin.setAttribute('x', x(i) + 8); fin.setAttribute('y', y(v[i])); fin.textContent = fmt(v[i]);
      },
    };
  }

  // Barras horizontales de un solo tono: cada fila lleva su nombre y su valor.
  function barras({ titulo, max, filas, unidad = 'infectados' }) {
    const caja = document.createElement('figure');
    caja.className = 'graf';
    caja.innerHTML = `<figcaption class="k">${esc(titulo)}</figcaption>
      <div class="barras">${filas.map(f => `<div class="fila" data-id="${f.id}"><span class="nom">${esc(f.nombre)}</span><span class="pista"><i></i></span><span class="val mono">—</span></div>`).join('')}</div>`;
    P.datos.appendChild(caja);
    caja.querySelectorAll('.fila').forEach(fl => {
      fl.addEventListener('mousemove', ev => { const v = fl.dataset.v; if (v) tipEn(ev, `${esc(fl.querySelector('.nom').textContent)} · <b class="mono">${fmt(+v)}</b> ${esc(unidad)}`); });
      fl.addEventListener('mouseleave', tipFuera);
    });
    return {
      poner(id, v) {
        const fl = caja.querySelector(`.fila[data-id="${id}"]`);
        fl.dataset.v = v;
        fl.querySelector('i').style.width = (v / max * 100) + '%';
        fl.querySelector('.val').textContent = fmt(v);
        caja.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      },
      activa(id) { caja.querySelectorAll('.fila').forEach(fl => fl.classList.toggle('activa', fl.dataset.id === id)); },
    };
  }

  // ---------------------------------------------------------------- contexto de cada escena
  function contexto(gen) {
    return {
      mapa: MAPA, sim: SIM, G: MAPA.G, ciudad: MAPA.ciudad,
      esperar: ms => esperar(gen, ms),
      decir: async (texto, ms) => { narrar(texto); await esperar(gen, ms ?? lectura(texto)); },
      preguntar: q => preguntar(gen, q),
      datos: html => { P.datos.innerHTML = html; return P.datos; },
      real: t => { P.real.innerHTML = `<b>En la vida real:</b> ${esc(t)}`; P.real.classList.remove('hidden'); },
      animarContagio: (res, o) => animarContagio(gen, res, o),
      vineta: (id, pie, datos) => vineta(gen, id, pie, datos),
      recorrer: (arcos, ms) => recorrer(gen, arcos, ms),
      cascada: (ids, o) => animarCascada(gen, ids, o),
      lamina: o => lamina(gen, o),
      cerrarLamina: () => cerrarVineta(),
      dispersion: (caja, o) => dispersion(caja, o),
      linea: o => linea(o),
      barras: o => barras(o),
    };
  }

  // ---------------------------------------------------------------- reproducción
  const disponibles = ESCENAS.map((e, i) => e.pendiente ? -1 : i).filter(i => i >= 0);
  async function ir(i) {
    if (!ESCENAS[i] || ESCENAS[i].pendiente) return;
    const gen = ++D.gen;
    D.i = i; D.saltar = false; D.detenido = false; D.inicioEscena = Date.now();
    $('#bDetener').disabled = false;
    MAPA.restablecer();
    MAPA.encajar(true);
    limpiarPanel();
    cerrarVineta();
    pintarBarra();
    const e = ESCENAS[i];
    P.num.textContent = `Escena ${i} de ${ESCENAS.length - 1}`;
    P.titulo.textContent = e.titulo;
    try {
      await e.correr(contexto(gen));
      // En kiosco, cada pocas escenas, un «¿Y si cae…?» con un sistema distinto.
      D.hechas = (D.hechas || 0) + 1;
      if (D.kiosco && GUION.INTERLUDIO && D.hechas % GUION.PARAM.interludioCada === 0) await interludio(gen);
      const sig = disponibles.find(j => j > i);
      if (sig !== undefined) {
        const t = ESCENAS[sig].titulo;
        narrar(`Siguiente: ${t}${/[.?!]$/.test(t) ? '' : '.'}`);
        await esperar(gen, 3500);
        ir(sig);
      } else if (D.kiosco) {
        await esperar(gen, 5000);
        ir(disponibles[0]);
      } else {
        const pend = ESCENAS.map((x, j) => x.pendiente ? j : -1).filter(j => j >= 0);
        narrar(pend.length ? `Fin de la parte preparada de la demostración. Las escenas ${pend[0]} a ${pend[pend.length - 1]} están en preparación.` : 'Fin de la demostración. Pulsa ← o elige una escena para repetirla; K, para dejarla en bucle.');
        ponerPausa(true);
      }
    } catch (err) {
      if (!(err instanceof Cancelado)) { console.error(err); narrar('Error en la escena: ' + err.message); }
    }
  }
  async function interludio(gen) {
    const I = GUION.INTERLUDIO;
    MAPA.restablecer(); MAPA.encajar(true); limpiarPanel(); cerrarVineta();
    P.num.textContent = 'Entre escenas';
    P.titulo.textContent = I.titulo;
    await I.correr(contexto(gen), D.vueltas = (D.vueltas ?? -1) + 1);
    await esperar(gen, 3000);
  }
  function ponerPausa(p) {
    D.pausado = p;
    $('#bPlay').textContent = p ? (D.empezado && !D.detenido ? 'Seguir' : 'Empezar') : 'Pausa';
    $('#bPlay').setAttribute('aria-pressed', String(!p));
    document.body.classList.toggle('en-pausa', p);
    if (!p) D.empezado = true;
    avisarOrador();
  }
  // Detener: corta la presentación (no es una pausa). Cierra viñetas, apaga el kiosco
  // y deja el mapa limpio; «Empezar» vuelve al principio de la escena en la que estaba.
  function detener() {
    if (D.detenido) return;
    D.gen++;
    Object.assign(D, { detenido: true, empezado: false, saltar: false, enVineta: false, saltarVineta: false, pausaInspector: false });
    ponerKiosco(false);
    ponerPausa(true);
    cerrarVineta();
    MAPA.restablecer();
    MAPA.encajar(true);
    limpiarPanel();
    P.num.textContent = `Escena ${D.i} de ${ESCENAS.length - 1}`;
    P.titulo.textContent = 'Presentación detenida';
    narrar(`Pulsa Empezar para volver al principio de «${ESCENAS[D.i].titulo}», o elige otra escena en la barra de abajo.`);
    $('#bDetener').disabled = true;
  }
  // Empezar o seguir: si estaba detenida, reinicia la escena actual.
  function reproducir() {
    if (D.detenido) { ir(D.i); ponerPausa(false); }
    else ponerPausa(!D.pausado);
  }
  function anterior() { const j = [...disponibles].reverse().find(k => k < D.i); ir(j ?? D.i); }
  function siguiente() { const j = disponibles.find(k => k > D.i); if (j !== undefined) ir(j); }

  // ---------------------------------------------------------------- barra inferior
  function pintarBarra() {
    $('#escenas').innerHTML = ESCENAS.map((e, i) => `
      <button class="chip" data-i="${i}" title="${esc(e.titulo)}${e.pendiente ? ' (en preparación)' : ''}" ${e.pendiente ? 'disabled' : ''} ${i === D.i ? 'aria-current="step"' : ''}>
        <span class="num">${i}</span>${e.pendiente ? '' : `<span>${esc(e.corto)}</span>`}
      </button>`).join('');
    $('#escenas').querySelectorAll('.chip:not(:disabled)').forEach(b => b.onclick = () => ir(+b.dataset.i));
    const actual = $('#escenas [aria-current]');
    if (actual) actual.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  $('#bPlay').onclick = reproducir;
  $('#bDetener').onclick = detener;
  $('#bVel').onclick = cambiarVelocidad;
  $('#bKiosco').onclick = () => ponerKiosco(!D.kiosco);
  function cambiarVelocidad() {
    D.vel = VELOCIDADES[(VELOCIDADES.indexOf(D.vel) + 1) % VELOCIDADES.length];
    capaV.style.setProperty('--vel', D.vel);
    $('#bVel').textContent = fmt(D.vel) + '×';
  }
  function ponerKiosco(k) {
    D.kiosco = k;
    $('#bKiosco').setAttribute('aria-pressed', String(k));
    if (k && D.pausado) ponerPausa(false);
  }

  // ---------------------------------------------------------------- modos: demo y explorar
  function ponerModo(m) {
    document.body.classList.toggle('explorar', m === 'explorar');
    $('#bModo').textContent = m === 'demo' ? 'Explorar' : 'Volver a la demo';
    MAPA.ponerModo(m);
    if (m === 'explorar') { D.gen++; ponerPausa(true); cerrarVineta(); MAPA.restablecer(); MAPA.ponerModo('explorar'); }
    else ir(D.i);
  }
  $('#bModo').onclick = () => ponerModo(document.body.classList.contains('explorar') ? 'demo' : 'explorar');
  // Si se inspecciona un nodo durante la demo, se pausa; al volver, sigue.
  MAPA.alSeleccionar = () => { if (!D.pausado) { D.pausaInspector = true; ponerPausa(true); } };
  MAPA.alSoltar = () => { if (D.pausaInspector) { D.pausaInspector = false; ponerPausa(false); } };

  // ---------------------------------------------------------------- teclado
  document.addEventListener('keydown', ev => {
    if (document.body.classList.contains('explorar')) return;
    if (ev.target.closest && ev.target.closest('input,textarea')) return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const k = ev.key;
    if (k === ' ') { ev.preventDefault(); reproducir(); }
    else if (k === 'd' || k === 'D') detener();
    else if (k === 'Enter' && D.detenido) { ev.preventDefault(); reproducir(); }
    else if (k === 'Enter' && !(ev.target.classList && ev.target.classList.contains('n'))) { ev.preventDefault(); avanzar(); }
    else if (k === 'n' || k === 'N') abrirOrador();
    else if (k === 'ArrowRight') siguiente();
    else if (k === 'ArrowLeft') anterior();
    else if (k === 'r' || k === 'R') ir(D.i);
    else if (/^[0-9]$/.test(k)) ir(+k);
    else if (k === 'v' || k === 'V') cambiarVelocidad();
    else if (k === 'k' || k === 'K') ponerKiosco(!D.kiosco);
  });

  // Intro: salta la espera actual (y lleva la viñeta abierta a su final).
  function avanzar() { D.saltar = true; if (D.enVineta) D.saltarVineta = true; if (D.pausado) ponerPausa(false); }

  // ---------------------------------------------------------------- vista del orador
  // notas.html (tecla N) recibe el estado por postMessage, que funciona abriendo la página
  // como fichero, y por BroadcastChannel si se abre aparte con servidor. Devuelve órdenes.
  let orador = null;
  const canal = 'BroadcastChannel' in window ? new BroadcastChannel('ciudad-conectada') : null;
  function avisarOrador() {
    if (!(orador && !orador.closed) && !canal) return;
    const e = ESCENAS[D.i] || {}, sig = disponibles.find(j => j > D.i);
    const msg = {
      tipo: 'ciudad-estado', escena: D.i, total: ESCENAS.length - 1, titulo: P.titulo.textContent, notas: e.notas || '',
      narr: P.narr.textContent, pregunta: D.pregunta || null, siguiente: sig !== undefined ? `${sig} · ${ESCENAS[sig].titulo}` : '',
      pausado: D.pausado, detenido: !!D.detenido, kiosco: D.kiosco, inicio: D.inicioEscena || 0,
    };
    try { if (orador && !orador.closed) orador.postMessage(msg, '*'); } catch (err) { /* ventana cerrada */ }
    if (canal) canal.postMessage(msg);
  }
  function abrirOrador() { orador = window.open('notas.html', 'orador-ciudad', 'width=1000,height=720'); }
  const ORDENES = {
    hola: avisarOrador, pausa: () => reproducir(), avanzar: () => avanzar(), siguiente: () => siguiente(),
    anterior: () => anterior(), repetir: () => ir(D.i), detener: () => detener(),
  };
  function ordenOrador(d) {
    if (!d || d.tipo !== 'ciudad-orden' || !Object.prototype.hasOwnProperty.call(ORDENES, d.orden)) return;
    if (document.body.classList.contains('explorar')) return;
    ORDENES[d.orden]();
  }
  window.addEventListener('message', ev => { if (orador && ev.source === orador) ordenOrador(ev.data); });
  if (canal) canal.onmessage = ev => ordenOrador(ev.data);

  // ---------------------------------------------------------------- inicio
  // Con #kiosco en la dirección, arranca solo y en bucle (para un stand).
  ponerModo('demo');
  ponerPausa(true);
  if (location.hash === '#kiosco') ponerKiosco(true);
  // probarVineta: abre una viñeta suelta (para revisarlas sin reproducir la escena).
  globalThis.DEMO = { D, ir, ponerPausa, ponerKiosco, detener, reproducir, ponerModo,
    probarInterludio: () => { D.gen++; ponerPausa(false); return interludio(D.gen).catch(e => { if (!(e instanceof Cancelado)) throw e; }); },
    probarVineta: (id, pie = '', datos) => { D.gen++; ponerPausa(false); return vineta(D.gen, id, pie, datos).catch(e => { if (!(e instanceof Cancelado)) throw e; }); } };
})();
