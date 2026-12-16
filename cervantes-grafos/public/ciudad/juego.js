/* =========================================================================
   Interfaz del modo juego, «Guardia en Henaria». Usa PARTIDA (partida.js) para
   las reglas y MAPA para pintar. El jugador solo ve lo que devuelve
   PARTIDA.vista: ni la hora del ataque ni al atacante, hasta el final.

   Se entra con el botón «Jugar». Mientras se juega, <body> lleva las clases
   `explorar` (la demo queda en pausa y sin teclas) y `jugar`.
   ========================================================================= */
(function () {
  'use strict';
  const { SIM, MAPA, DEMO, PARTIDA: J } = globalThis;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('es-ES');
  const G = MAPA.G, ciudad = MAPA.ciudad;
  const nodo = id => G.nodo.get(id);
  const panel = $('#panelJuego'), barra = $('#barraJuego'), capa = $('#juegoCapa');
  const ORDEN = ['gusano', 'proveedor', 'agua', 'subestacion', 'noche'];
  const RESUMEN = {
    gusano: 'Un gusano va a probar las contraseñas de fábrica de las cámaras. Tienes pocas horas y poco dinero.',
    proveedor: 'Alguien quiere entrar por la empresa que mantiene el frío del supermercado y la climatización del hospital.',
    agua: 'La potabilizadora tiene tres entradas y no hay dinero para cerrarlas todas.',
    subestacion: 'Un intruso con paciencia va a por el centro de control eléctrico. Sus pasos casi no hacen ruido.',
    noche: 'Tres días al cargo de toda la ciudad: el gusano, el intruso y una bandeja llena.',
  };
  const CAUSA = {
    luz: 'Personas sin luz', agua: 'Personas sin agua', hospital: 'Hospital sin servicio', frio: 'Comida echada a perder',
    movilidad: 'Semáforos en ámbar', privacidad: 'Imágenes y datos expuestos', gusano: 'Aparatos usados por el gusano',
    aislamiento: 'Equipos aislados', manual: 'Instalaciones operadas a mano', molestias: 'Molestias de los cambios', confianza: 'Aviso a la población', clima: 'Sin climatización',
  };
  // Lo que busca el intruso en cada objetivo y por dónde da cada salto (para la apuesta y la repetición).
  const OBJ = {
    scada: 'apagar la ciudad desde el centro de control', agua: 'cortar el agua', veneno: 'alterar el tratamiento del agua',
    frio: 'estropear el frío del supermercado', hospital: 'dejar los quirófanos sin climatización',
    semaforos: 'poner los semáforos en ámbar', caja: 'robar las tarjetas de la caja del supermercado',
  };
  const VIA = {
    expuesto: 'un acceso abierto a Internet', phishing: 'un correo falso', secreto: 'una contraseña guardada', proveedor: 'la cuenta del proveedor',
    'it-ot': 'un paso sin cortafuegos', ot: 'la red de control', lan: 'la red local', credencial: 'la contraseña de fábrica', nube: 'la nube del fabricante',
  };
  const API = location.protocol.startsWith('http') ? '/api/ciudad/' : null;   // la clasificación solo existe con servidor
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const leer = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const E = { P: null, mision: null, semilla: 0, sel: null, novedades: [], ocupado: false, marcas: [], aristas: [], revelado: false,
    equipo: leer('henaria-equipo'), ap: {}, fin: null, rep: null };
  const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);

  // ---------------------------------------------------------------- textos
  const nom = id => nodo(id) ? nodo(id).nombre : id;
  const zonaNom = id => (MAPA.zona(id) || {}).nombre || id;
  const arista = e => ciudad.aristas.find(x => x.id === e);
  function etiqueta(a, o) {
    switch (a) {
      case 'parchear': return `Parchear: ${nom(o)}`;
      case 'limpiar': return `Limpiar: ${nom(o)}`;
      case 'campana': return `Campaña «cambia tu contraseña» en ${zonaNom(o)}`;
      case 'actualizacion': return `Pedir una actualización a ${o}`;
      case 'separar': return `Sacar a otra red: ${nom(o)}`;
      case 'sonda': return `Poner una sonda en ${zonaNom(o)}`;
      case 'auditar': return `Auditar ${zonaNom(o)}`;
      case 'respaldo': return o === 'deposito' ? 'Llenar el depósito al máximo' : 'Reserva de frío para el supermercado';
      case 'cuadrilla': return 'Contratar otra cuadrilla';
      case 'aislar': return `Aislar: ${nom(o)}`;
      case 'reconectar': return `Reconectar: ${nom(o)}`;
      case 'manual': return `Operar a mano: ${nom(o)}`;
      case 'aviso': return 'Avisar a la población: no beber agua del grifo';
      case 'cortar': {
        const e = arista(o); if (!e) return 'Cortar un acceso';
        if (e.tipo === 'expuesto') return `Cerrar el acceso desde Internet a ${nom(e.t)}`;
        if (e.tipo === 'phishing') return `Filtrar el correo de fuera en ${nom(e.t)}`;
        if (e.tipo === 'secreto') return `Borrar la contraseña guardada en ${nom(e.f)}`;
        if (e.tipo === 'proveedor') return `Doble factor para ${nom(e.f).split(' (')[0]} en ${nom(e.t)}`;
        if (e.tipo === 'it-ot') return `Cortafuegos entre ${nom(e.f)} y ${nom(e.t)}`;
        return `Cortar las órdenes de ${nom(e.f)} a ${nom(e.t)}`;
      }
    }
    return a;
  }
  const precio = c => c.coste === undefined ? '' : `${c.coste ? fmt(c.coste) + ' monedas' : 'gratis'} · ${c.horas ? c.horas + ' h' : 'al momento'}`;
  function boton(a, o, texto) {
    const c = J.coste(E.P, a, o);
    const enCurso = E.P.tareas.some(t => t.a === a && t.o === o);
    if (c.error && c.coste === undefined && !enCurso) return '';   // no se puede y no hay nada que enseñar
    return `<button class="jg-acc" data-a="${esc(a)}" data-o="${esc(o ?? '')}" ${c.error || enCurso ? 'disabled' : ''}>
      <span>${esc(texto || etiqueta(a, o))}</span>
      <span class="k">${enCurso ? 'En curso' : esc(precio(c))}${c.error && !enCurso ? ' · ' + esc(c.error) : ''}</span></button>`;
  }

  // ---------------------------------------------------------------- mapa
  function limpiarMarcas() {
    for (const [id, cls] of E.marcas) MAPA.marcar(id, cls, false);
    E.marcas = [];
  }
  function marca(id, cls) { MAPA.marcar(id, cls); E.marcas.push([id, cls]); }
  // Personas sin luz y sin agua ahora mismo.
  function sinServicio(P) {
    const r = { luz: 0, agua: 0 };
    for (const [id, e] of P.fis) {
      const n = nodo(id);
      if (!e.caido || !n.personas) continue;
      if (e.perdidos.has('luz')) r.luz += n.personas;
      if (e.perdidos.has('agua')) r.agua += n.personas;
    }
    return r;
  }
  // Foto de la partida, con lo oculto: la usan el mapa en directo y cada hora de la repetición.
  function estadoDe(P) {
    return {
      hora: P.hora, puntos: J.puntos(P), presupuesto: P.presupuesto, sin: sinServicio(P),
      parcheados: [...P.parcheados], cortadas: [...P.cortadas], aislados: [...P.aislados], manual: [...P.manual],
      caidos: [...P.fis].filter(([, e]) => e.caido).map(([id]) => id),
      alertas: P.alertas.filter(a => a.nodo && P.hora - a.h <= 6 && !P.parcheados.has(a.nodo)).map(a => a.nodo),
      obra: P.tareas.map(t => t.o).filter(o => nodo(o)),
      atacante: [...P.infectados, ...P.tomados],
      saltos: P.oculto.filter(x => x.tipo === 'intruso').map(x => x.arista),
      plan: [],
    };
  }
  function pintarMapa(S, revelado) {
    MAPA.limpiarEstados(); limpiarMarcas();
    MAPA.marcarAristas(E.aristas, 'intento', false); E.aristas = [];
    if (!S && E.P) { S = estadoDe(E.P); revelado = E.revelado; }
    if (!S) return;
    MAPA.marcar(S.parcheados, 'parch');
    MAPA.marcarAristas(S.cortadas, 'cortada');
    for (const id of S.aislados) marca(id, 'aislado');
    for (const id of S.manual) marca(id, 'manual');
    MAPA.marcar(S.caidos, 'caido');
    for (const id of S.alertas) marca(id, 'alerta');
    for (const id of S.obra) marca(id, 'obra');
    if (revelado) {
      MAPA.marcar(S.atacante, 'inf');
      MAPA.marcarAristas(S.saltos, 'contagio');
      MAPA.marcarAristas(S.plan, 'intento'); E.aristas = S.plan.slice();
    }
  }

  // ---------------------------------------------------------------- barra inferior
  function pintarBarra() {
    const P = E.P;
    if (!P) { barra.innerHTML = ''; return; }
    if (E.rep) return pintarBarraRep();
    const v = J.vista(P), sin = sinServicio(P);
    const ocupadas = v.tareas.map(t => `${etiqueta(t.a, t.o)} (${t.fin - v.hora} h)`);
    barra.innerHTML = `
      <div class="jg-dato jg-reloj"><span class="k">Hora</span><b class="mono">${v.hora}</b><span class="k">de ${v.fin}</span>
        <span class="jg-pista"><i style="width:${100 * v.hora / v.fin}%"></i></span></div>
      <div class="jg-dato"><span class="k">Presupuesto</span><b class="mono">${fmt(v.presupuesto)}</b></div>
      <div class="jg-dato"><span class="k">Puntos</span><b class="mono">${fmt(v.puntos)}</b></div>
      ${['luz', 'agua'].map(s => `<div class="jg-dato jg-sin${sin[s] ? ' mal' : ''}"><span class="k">Sin ${s}</span><b class="mono">${fmt(sin[s])}</b></div>`).join('')}
      <div class="jg-dato jg-cuad" title="${esc(ocupadas.join(' · '))}"><span class="k">${v.cuadrillas.length > 1 ? 'Cuadrillas' : 'Cuadrilla'}</span>
        <span>${v.cuadrillas.map(h => h ? `ocupada ${h} h` : 'libre').join(' · ')}</span></div>
      <span class="spacer"></span>
      <span class="k jg-codigo">${esc(v.nombre)} · código ${E.semilla}</span>
      ${v.terminada ? '<button class="btn primario" id="jgFinal">Ver el resultado</button>'
        : `<button class="btn" id="jgMas1" title="Tecla Espacio">Esperar 1 h</button>
           <button class="btn primario" id="jgSeguir" title="Hasta que pase algo (tecla A)">Avanzar</button>`}`;
    const b1 = $('#jgMas1'), b2 = $('#jgSeguir'), bf = $('#jgFinal');
    if (b1) b1.onclick = () => esperar(1);
    if (b2) b2.onclick = () => esperar(Infinity);
    if (bf) bf.onclick = final;
  }

  // ---------------------------------------------------------------- panel
  function pintarPanel() {
    const P = E.P;
    if (!P) { panel.innerHTML = ''; return; }
    if (E.rep) return pintarPanelRep();
    panel.innerHTML = E.sel ? htmlNodo(E.sel) : htmlInicio();
    panel.querySelectorAll('[data-a]').forEach(b => b.onclick = () => ordenar(b.dataset.a, b.dataset.o || null));
    const apE = panel.querySelector('#jgApE'), apO = panel.querySelector('#jgApO'), apB = panel.querySelector('#jgApostar'), apA = panel.querySelector('#jgApAqui');
    if (apE) apE.onchange = () => { E.ap.entrada = apE.value; };
    if (apO) apO.onchange = () => { E.ap.objetivo = apO.value; };
    if (apB) apB.onclick = () => ordenar('apuesta', apE.value + '|' + apO.value);
    if (apA) apA.onclick = () => { E.ap.entrada = apA.dataset.id; MAPA.seleccionar(null); };
    panel.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => MAPA.seleccionar(b.dataset.ir));
    panel.querySelectorAll('[data-zona]').forEach(b => b.onclick = () => MAPA.irAZona(b.dataset.zona));
    const volver = panel.querySelector('[data-volver]');
    if (volver) volver.onclick = () => MAPA.seleccionar(null);
    const sel = panel.querySelector('#jgZona');
    if (sel) sel.onchange = () => { E.zona = sel.value; pintarPanel(); };
  }
  const enlace = id => `<button class="link" data-ir="${esc(id)}">${esc(nom(id))}</button>`;

  function htmlInicio() {
    const P = E.P, v = J.vista(P), M = P.mision;
    let h = '';
    if (E.novedades.length) {
      h += `<section class="jg-nov"><h3>Acaba de pasar</h3><ul class="lista">${E.novedades.map(n => `<li class="${n.cls || ''}"><span class="t">h ${n.h}</span><span>${n.html}</span></li>`).join('')}</ul></section>`;
    }
    if (v.caidos.length) {
      const zonas = v.caidos.filter(c => nodo(c.id).personas || ['semaforos', 'camara-frigorifica'].includes(nodo(c.id).tipo));
      if (zonas.length) h += `<section><h3>Servicios caídos</h3><ul class="lista">${zonas.map(c =>
        `<li class="mal"><span class="t">h ${c.desde}</span><span>${enlace(c.id)}${c.perdidos.length ? ' · sin ' + c.perdidos.map(MAPA.servicio).join(' ni ') : ''}</span></li>`).join('')}</ul></section>`;
    }
    h += htmlApuesta(v);
    // Bandeja
    const pend = v.informes.filter(I => !I.resuelto), hechos = v.informes.length - pend.length;
    h += `<section><h3>Bandeja · ${pend.length} ${pend.length === 1 ? 'informe' : 'informes'}${hechos ? ` · ${hechos} resuelto${hechos === 1 ? '' : 's'}` : ''}</h3>`;
    if (!pend.length) h += '<p class="dim">No queda nada en la bandeja. Eso no quiere decir que no quede nada por arreglar.</p>';
    for (const I of pend) {
      h += `<article class="jg-inf"><div class="k"><button class="link" data-zona="${esc(I.zona)}">${esc(zonaNom(I.zona))}</button></div>
        <b>${esc(I.titulo)}</b><p>${esc(I.detalle)}</p>${I.acciones.map(x => boton(x.a, x.o)).join('')}</article>`;
    }
    h += '</section>';
    // Alertas
    const alertas = v.alertas.slice().reverse();
    h += `<section><h3>Alertas · ${alertas.length}</h3>`;
    h += alertas.length ? `<ul class="lista">${alertas.slice(0, 12).map(a =>
      `<li><span class="t">h ${a.h}</span><span>${a.nodo ? `Actividad sospechosa en ${enlace(a.nodo)}` : esc(a.texto)}</span></li>`).join('')}</ul>${alertas.length > 12 ? `<p class="k">y ${alertas.length - 12} más antiguas</p>` : ''}`
      : '<p class="dim">Sin novedades. Un paso silencioso del atacante solo se ve si hay una sonda en esa zona.</p>';
    h += '</section>';
    // Acciones sobre la ciudad
    const tiene = a => M.acciones.includes(a);
    let ac = '';
    if (tiene('actualizacion')) for (const m of ['CamYa', 'CasaLista', 'FríoNet']) ac += boton('actualizacion', m);
    if (tiene('campana')) for (const z of ['norte', 'sur']) ac += boton('campana', z);
    if (tiene('respaldo')) for (const r of ['deposito', 'sm-frio']) ac += boton('respaldo', r);
    if (tiene('aviso')) ac += boton('aviso', null);
    if (tiene('cuadrilla')) ac += boton('cuadrilla', null);
    if (tiene('sonda') || tiene('auditar')) {
      const zs = ciudad.zonas.filter(z => z.id !== 'fuera');
      E.zona = E.zona || zs[0].id;
      ac += `<label class="jg-zona"><span class="k">Zona</span><select id="jgZona">${zs.map(z => `<option value="${z.id}"${z.id === E.zona ? ' selected' : ''}>${esc(z.nombre)}</option>`).join('')}</select></label>`;
      if (tiene('sonda')) ac += boton('sonda', E.zona);
      if (tiene('auditar')) ac += boton('auditar', E.zona);
    }
    if (ac) h += `<section><h3>Sobre la ciudad</h3>${ac}</section>`;
    h += '<p class="k jg-pie">Haz clic en un aparato del mapa para ver qué puedes hacer con él.</p>';
    return h;
  }

  // La apuesta: por dónde entraría el intruso y a por qué iría si nadie tocara nada. Solo en la hora 0.
  const textoApuesta = a => `entra por ${nom(a.entrada)} para ${OBJ[a.objetivo]}`;
  function htmlApuesta(v) {
    if (!v.hayApuesta) return '';
    if (v.hora > 0) return v.apuesta ? `<section><h3>Vuestra apuesta</h3><p class="dim">El intruso ${esc(textoApuesta(v.apuesta))}. Se comprueba al final.</p></section>` : '';
    const M = E.P.mision, ap = { ...(v.apuesta || {}), ...E.ap };
    const puertas = [...new Set(G.sal.get('internet').map(a => a.t))].filter(id => !['norte', 'sur'].includes(nodo(id).zona) || id === ap.entrada);
    const op = (val, txt, sel) => `<option value="${esc(val)}"${val === sel ? ' selected' : ''}>${esc(txt)}</option>`;
    return `<section class="jg-apuesta"><h3>Antes de empezar: la apuesta</h3>
      <p>Si nadie tocara nada, ¿por dónde entraría el intruso y qué buscaría? Va por el camino que menos ruido hace, a por lo que más daño causa por hora de trabajo. Cada acierto son ${fmt(E.P.R.apuesta.entrada)} puntos al final.</p>
      <label class="jg-zona"><span class="k">Entra por</span><select id="jgApE">${puertas.map(id => op(id, nom(id), ap.entrada)).join('')}</select></label>
      <label class="jg-zona"><span class="k">Para</span><select id="jgApO">${M.objetivos.map(k => op(k, OBJ[k], ap.objetivo)).join('')}</select></label>
      <button class="jg-acc" id="jgApostar"><span>${v.apuesta ? 'Cambiar la apuesta' : 'Apostar'}</span><span class="k">gratis · solo antes de que corra el reloj</span></button>
      ${v.apuesta ? `<p class="jg-ok">Apostado: ${esc(textoApuesta(v.apuesta))}.</p>` : ''}</section>`;
  }

  function htmlNodo(id) {
    const P = E.P, n = nodo(id), fis = n.capa === 'fisico', z = MAPA.zona(n.zona);
    let h = `<button class="link" data-volver>← Bandeja y alertas</button>
      <div class="k" style="margin-top:var(--s-4)">${esc(MAPA.nombreTipo(n.tipo))}${z ? ' · ' + esc(z.nombre) : ''}</div><h2>${esc(n.nombre)}</h2>`;
    const estados = [];
    if (P.parcheados.has(id)) estados.push('parcheado');
    if (P.aislados.has(id)) estados.push('aislado');
    if (P.manual.has(id)) estados.push('se opera a mano');
    if (fis && P.fis.get(id) && P.fis.get(id).caido) estados.push('fuera de servicio');
    const al = P.alertas.filter(a => a.nodo === id);
    if (al.length) estados.push(`alerta en la hora ${al[al.length - 1].h}`);
    if (E.revelado && (P.infectados.has(id) || P.tomados.has(id))) estados.push('en manos del atacante');
    if (estados.length) h += `<p class="jg-estado">${estados.map(esc).join(' · ')}</p>`;

    if (id === 'internet') return h + '<p class="dim">De aquí salen los ataques. No se puede hacer nada sobre Internet, pero sí sobre lo que le responde.</p>';
    if (!fis) {
      const grave = SIM.impacto(G, [...SIM.dominio(G, [id])]);
      h += `<p>${grave.personas ? `Si el atacante lo controla, afecta a <b>${fmt(grave.personas)}</b> personas.` : 'Por sí solo no deja a nadie sin servicio, pero puede servir de puente.'}</p>`;
    }
    let ac = '';
    const CORTA = { manual: 'Operar a mano', parchear: 'Parchear', limpiar: 'Limpiar', separar: 'Sacar a otra red', aislar: 'Aislar', reconectar: 'Reconectar' };
    if (!fis && P.hora === 0 && P.pronostico && G.ent.get(id).some(a => a.f === 'internet')) {
      ac += `<button class="jg-acc" id="jgApAqui" data-id="${esc(id)}"><span>Apostar que el intruso entra por aquí</span><span class="k">se elige el objetivo en el panel</span></button>`;
    }
    if (fis) ac += boton('manual', id, CORTA.manual);
    else for (const a of ['parchear', 'limpiar', 'separar', P.aislados.has(id) ? 'reconectar' : 'aislar']) if (P.mision.acciones.includes(a)) ac += boton(a, id, CORTA[a]);
    if (ac) h += `<h3>Qué puedes hacer</h3>${ac}`;

    if (!fis) {
      // Accesos: por dónde se entra y adónde se llega desde aquí.
      const vistos = new Set(), entra = [], sale = [];
      let lan = 0;
      for (const a of [...G.ent.get(id), ...G.sal.get(id)]) {
        if (vistos.has(a.e)) continue;
        vistos.add(a.e);
        if (a.tipo === 'lan') { lan++; continue; }
        if (a.tipo === 'credencial' || a.tipo === 'nube') continue;
        const e = arista(a.e);
        (e.t === id ? entra : sale).push(e);
      }
      const ruido = e => { const a = G.arcos.find(x => x.e === e.id); return a ? ` <span class="k">ruido ${a.ruido}</span>` : ''; };
      const li = (e, otro, texto) => `<li><span>${texto} ${enlace(otro)}${ruido(e)}${P.cortadas.has(e.id) ? ' <span class="jg-ok">cortado</span>' : ''}</span>${P.cortadas.has(e.id) ? '' : boton('cortar', e.id)}</li>`;
      if (entra.length) h += `<h3>Por dónde se llega aquí</h3><ul class="lista con">${entra.map(e => li(e, e.f, 'Desde')).join('')}</ul>`;
      if (sale.length) h += `<h3>Adónde se llega desde aquí</h3><ul class="lista con">${sale.map(e => li(e, e.t, 'Hasta')).join('')}</ul>`;
      const vivos = G.sal.get(id).filter(a => a.tipo === 'lan' && !P.cortadas.has(a.e));
      if (entra.length || sale.length) h += '<p class="k" style="margin-top:var(--s-2)">Ruido: cuanto más alto, más fácil es que ese paso haga saltar una alerta.</p>';
      if (lan) h += `<p class="dim" style="margin-top:var(--s-3)">${vivos.length ? `Comparte red con ${vivos.length} ${vivos.length === 1 ? 'equipo' : 'equipos'}: ${vivos.slice(0, 6).map(a => enlace(a.t)).join(', ')}${vivos.length > 6 ? '…' : ''}.` : 'Ya está en una red aparte.'}</p>`;
      if (n.marca) h += `<p class="dim">Recibe actualizaciones de la nube de ${esc(n.marca)}.</p>`;
    } else {
      const ctl = (G.controla.get(id) || []).map(c => enlace(c.f));
      if (ctl.length) h += `<p class="dim">Lo controla: ${ctl.join(', ')}.</p>`;
      const guard = (G.protege.get(id) || []).map(c => enlace(c.f));
      if (guard.length) h += `<p class="dim">Lo vigilan por su cuenta: ${guard.join(', ')}.</p>`;
    }
    return h;
  }

  // ---------------------------------------------------------------- acciones y reloj
  function pintar() { pintarMapa(); pintarBarra(); pintarPanel(); }
  function ordenar(a, o) {
    if (E.ocupado || !E.P) return;
    const r = J.ordenar(E.P, a, o);
    if (r.error) return;
    if (a === 'apuesta') { E.ap = {}; E.novedades = []; }
    else E.novedades = [{ h: E.P.hora, html: `${r.horas ? 'En marcha' : 'Hecho'}: ${esc(etiqueta(a, o))}` }];
    if (a === 'aviso') titular(E.P.hora, 'El ayuntamiento pide no beber agua del grifo hasta nuevo aviso');
    pintar();
  }
  // Lo que ha cambiado a la vista del jugador entre dos horas.
  function diferencias(antes, ahora) {
    const out = [], h = ahora.hora;
    for (const t of antes.tareas) if (!ahora.tareas.some(x => x.a === t.a && x.o === t.o)) out.push({ h, cls: 'bien', html: `Terminado: ${esc(etiqueta(t.a, t.o))}` });
    for (const a of ahora.alertas.slice(antes.alertas.length)) {
      out.push({ h, cls: 'aviso', html: a.nodo ? `Actividad sospechosa en ${enlace(a.nodo)}` : esc(a.texto) });
      if (a.nodo) MAPA.pulso(a.nodo, 'warn');
    }
    const previos = new Set(antes.caidos.map(c => c.id)), actuales = new Set(ahora.caidos.map(c => c.id));
    const interesa = id => nodo(id).personas || ['semaforos', 'camara-frigorifica', 'deposito'].includes(nodo(id).tipo);
    for (const c of ahora.caidos) if (!previos.has(c.id) && interesa(c.id)) out.push({ h, cls: 'mal', html: `Deja de funcionar: ${enlace(c.id)}` });
    for (const c of antes.caidos) if (!actuales.has(c.id) && interesa(c.id)) out.push({ h, cls: 'bien', html: `Vuelve a funcionar: ${enlace(c.id)}` });
    for (const I of ahora.informes) if (!antes.informes.some(x => x.id === I.id)) out.push({ h, cls: 'aviso', html: `Informe nuevo: ${esc(I.titulo)}` });
    return out;
  }
  // ---------------------------------------------------------------- titulares
  // «Henaria Hoy»: lo que cuenta la prensa de lo que el jugador ya puede ver (nunca del atacante).
  const lugar = n => n.nombre.replace(/^Vecinos del /, 'el ');
  const TRAMO = { 12: 'doce horas', 24: 'un día entero', 48: 'dos días' };
  function titulares(antes, ahora) {
    const out = [], h = ahora.hora;
    const prev = new Map(antes.caidos.map(c => [c.id, c])), act = new Map(ahora.caidos.map(c => [c.id, c]));
    const dep = act.get('deposito'), sinTratar = dep && dep.perdidos.includes('potable');
    const barrios = ciudad.nodos.filter(n => n.tipo === 'zona').length;
    // Los barrios que pierden lo mismo a la vez salen en un solo titular.
    const juntar = (zs, uno, varios) => {
      if (!zs.length) return;
      const gente = zs.reduce((t, n) => t + n.personas, 0);
      out.push({ g: gente, t: zs.length === 1 ? uno(lugar(zs[0]), gente) : varios(zs.length >= barrios ? 'toda Henaria' : `${zs.length} barrios`, gente) });
    };
    const luz = [], agua = [], largo = {};
    let camaras = 0;
    for (const c of ahora.caidos) {
      const n = nodo(c.id), p = prev.get(c.id), nuevo = s => c.perdidos.includes(s) && !(p && p.perdidos.includes(s));
      if (n.tipo === 'zona') {
        if (nuevo('luz')) luz.push(n);
        if (nuevo('agua')) agua.push(n);
        const clave = (h - c.desde) + '|' + c.perdidos.map(MAPA.servicio).join(' ni ');
        if (p && TRAMO[h - c.desde]) (largo[clave] = largo[clave] || []).push(n);
      } else if (n.tipo === 'hospital') {
        if (c.perdidos.some(nuevo)) out.push({ g: 1e5, t: `El hospital suspende las operaciones: está sin ${c.perdidos.map(MAPA.servicio).join(' ni ')}` });
      } else if (n.tipo === 'semaforos') { if (!p) out.push({ g: 900, t: 'Todos los semáforos en ámbar: atascos en el centro' }); }
      else if (n.tipo === 'camara-frigorifica') { if (!p) camaras++; }
    }
    juntar(luz, (L, g) => `Apagón en ${L}: ${fmt(g)} vecinos a oscuras`, (L, g) => `Apagón en ${L}: ${fmt(g)} vecinos a oscuras`);
    juntar(agua, (L, g) => sinTratar ? `No se puede beber del grifo en ${L}: el agua llega sin tratar` : `${mayus(L)} se queda sin agua`,
      (L, g) => sinTratar ? `El agua llega sin tratar a ${L}: ${fmt(g)} vecinos no pueden beber del grifo` : `${mayus(L)} se queda sin agua: ${fmt(g)} vecinos afectados`);
    for (const [clave, zs] of Object.entries(largo)) {
      const [horas, serv] = clave.split('|');
      juntar(zs, L => `${mayus(L)} lleva ${TRAMO[horas]} sin ${serv}`, L => `${mayus(L)} lleva ${TRAMO[horas]} sin ${serv}`);
    }
    if (camaras) out.push({ g: 500, t: `El supermercado tira la comida de ${camaras === 1 ? 'una cámara' : camaras + ' cámaras'} de frío` });
    const vuelven = [];
    for (const c of antes.caidos) if (!act.has(c.id)) {
      const n = nodo(c.id);
      if (n.tipo === 'zona') vuelven.push(n);
      else if (n.tipo === 'hospital') out.push({ g: 2, bien: true, t: 'El hospital vuelve a operar' });
      else if (n.tipo === 'semaforos') out.push({ g: 1, bien: true, t: 'Los semáforos vuelven a funcionar' });
    }
    if (vuelven.length) out.push({ g: 3, bien: true, t: `${mayus(vuelven.length === 1 ? lugar(vuelven[0]) : vuelven.length >= barrios ? 'toda Henaria' : vuelven.length + ' barrios')} recupera el servicio` });
    return out.sort((a, b) => b.g - a.g);
  }
  let cartel = null, cartelT = 0;
  function titular(h, texto, bien) {
    if (!cartel) { cartel = document.createElement('div'); cartel.className = 'jg-titular'; cartel.setAttribute('role', 'status'); $('#mapaWrap').appendChild(cartel); }
    cartel.innerHTML = `<span class="k">Henaria Hoy · hora ${h}</span><b>${esc(texto)}</b>`;
    cartel.classList.toggle('bien', !!bien);
    cartel.classList.add('visible');
    clearTimeout(cartelT);
    cartelT = setTimeout(quitarTitular, 12000);
  }
  function quitarTitular() { clearTimeout(cartelT); if (cartel) cartel.classList.remove('visible'); }

  const pausa = ms => new Promise(r => setTimeout(r, ms));
  // Avanza `horas` (o hasta que pase algo, con Infinity), hora a hora.
  async function esperar(horas) {
    if (E.ocupado || !E.P || E.P.terminada) return;
    E.ocupado = true; E.novedades = [];
    const P = E.P;
    for (let k = 0; k < horas && !P.terminada; k++) {
      const antes = J.vista(P);
      J.avanzar(P, 1);
      const ahora = J.vista(P), nov = diferencias(antes, ahora), tit = titulares(antes, ahora);
      E.novedades.push(...nov);
      if (tit.length) titular(ahora.hora, tit[0].t, tit[0].bien);
      pintarMapa(); pintarBarra();
      if (nov.length) break;
      if (horas > 1) await pausa(140);
      if (E.P !== P) return;             // han salido o reiniciado mientras tanto
    }
    E.ocupado = false;
    pintar();
    if (P.terminada) final();
  }

  // ---------------------------------------------------------------- pantallas
  function abrirCapa(html, ancha) {
    capa.innerHTML = `<div class="vn-card lamina${ancha ? ' ancha' : ''} jg-card">${html}</div>`;
    capa.classList.remove('hidden');
    requestAnimationFrame(() => capa.classList.add('abierta'));
  }
  function cerrarCapa() { capa.classList.remove('abierta'); capa.classList.add('hidden'); capa.innerHTML = ''; }
  const guardado = () => { try { return JSON.parse(localStorage.getItem('henaria-juego') || '{}'); } catch (e) { return {}; } };
  const estrellas = n => `<span class="jg-estrellas" aria-label="${n} de 3 estrellas">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;

  function elegirMision() {
    salirRep();
    E.P = null; E.sel = null; E.revelado = false; E.novedades = []; E.fin = null;
    quitarTitular();
    pintar();
    const g = guardado();
    const codigo = E.semilla || 1 + Math.floor(Math.random() * 999);
    abrirCapa(`<div class="k">Guardia en Henaria</div><h3>Elige una misión</h3>
      <p class="jg-intro">Te encargas de la seguridad de la ciudad. Tienes un presupuesto y una cuadrilla que solo puede hacer una cosa a la vez. El ataque llegará, pero no sabes a qué hora.</p>
      <div class="jg-misiones">${ORDEN.map((id, i) => {
        const M = J.MISIONES[id], r = g[id];
        return `<button class="jg-mision" data-m="${id}"><span class="k">Misión ${i + 1} · ${M.horas} h · ${fmt(M.presupuesto)} monedas</span>
          <b>${esc(M.nombre)}</b><span class="jg-res">${esc(RESUMEN[id])}</span>
          <span class="k">${r ? `${estrellas(r.estrellas)} mejor: ${fmt(r.puntos)} puntos` : 'Sin jugar'}</span></button>`;
      }).join('')}</div>
      <div class="jg-fila"><label class="jg-codigo-in"><span class="k">Código de partida</span><input id="jgCodigo" type="number" min="1" max="9999" value="${codigo}" inputmode="numeric"></label>
        <span class="k">Con el mismo código, todos los equipos juegan la misma partida.</span></div>
      ${API ? `<div class="jg-fila jg-fila2"><label class="jg-codigo-in"><span class="k">Nombre del equipo</span><input id="jgEquipo" type="text" maxlength="24" value="${esc(E.equipo)}" autocomplete="off" placeholder="sin nombre"></label>
        <span class="k">Con nombre, el resultado va a la <a class="link" href="ranking.html" target="_blank" rel="noopener">clasificación</a> de ese código. Cuenta el primer intento.</span></div>` : ''}`, true);
    capa.querySelectorAll('.jg-mision').forEach(b => b.onclick = () => {
      const s = Math.max(1, Math.min(9999, parseInt($('#jgCodigo').value, 10) || 1));
      const eq = $('#jgEquipo');
      if (eq) { E.equipo = eq.value.replace(/\s+/g, ' ').trim().slice(0, 24); guardar('henaria-equipo', E.equipo); }
      empezar(b.dataset.m, s);
    });
  }

  function empezar(mision, semilla) {
    salirRep();
    E.mision = mision; E.semilla = semilla; E.sel = null; E.revelado = false; E.ocupado = false; E.ap = {}; E.fin = null;
    E.P = J.nueva(ciudad, mision, semilla);
    const M = E.P.mision;
    E.novedades = [{ h: 0, html: `Empieza tu guardia. Tienes ${fmt(M.presupuesto)} monedas y ${M.horas} horas por delante.` }];
    cerrarCapa(); quitarTitular();
    MAPA.seleccionar(null);
    MAPA.encajar(true);
    MAPA.ponerCapa('ambas');
    pintar();
  }

  // Lo que más habría ayudado: la misma partida con cada informe pendiente resuelto desde el principio.
  function ayudas(P, r) {
    const out = [];
    for (const I of r.informesPendientes.slice(0, 8)) {
      const inf = P.informes.find(x => x.id === I.id);
      const gana = J.puntos(J.ysi(ciudad, E.mision, E.semilla, P.registro, inf.acciones)) - r.puntos;
      if (gana > 0) out.push({ ...I, gana });
    }
    return out.sort((a, b) => b.gana - a.gana).slice(0, 3);
  }

  // Manda la partida a la clasificación: el servidor la repite y guarda los puntos que le salen.
  async function enviar() {
    const F = E.fin;
    if (!API || !E.equipo || !F || F.envio) return;
    F.envio = { estado: 'enviando' }; pintarEnvio();
    try {
      const res = await fetch(API + 'partida', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nombre: E.equipo, mision: E.mision, semilla: E.semilla, registro: E.P.registro }) });
      const d = await res.json();
      F.envio = res.ok ? { estado: 'ok', ...d } : { estado: 'error', error: d.error || 'no se ha podido guardar' };
    } catch (e) { F.envio = { estado: 'error', error: 'no hay conexión con el servidor' }; }
    if (E.fin === F) pintarEnvio();
  }
  function pintarEnvio() {
    const el = $('#jgClasif'), v = E.fin && E.fin.envio;
    if (!el || !v) return;
    const ver = `<a class="link" href="ranking.html?m=${encodeURIComponent(E.mision)}&c=${E.semilla}" target="_blank" rel="noopener">Ver la clasificación</a>`;
    el.innerHTML = v.estado === 'enviando' ? 'Enviando a la clasificación…'
      : v.estado === 'error' ? `<span class="jg-mal">Clasificación: ${esc(v.error)}.</span>`
      : v.cuenta ? `${esc(E.equipo)}: puesto <b>${v.puesto}</b> de ${v.equipos} con este código. ${ver}`
      : `${esc(E.equipo)}: en la clasificación cuenta vuestro primer intento (${fmt(v.primero)} puntos, puesto ${v.puesto} de ${v.equipos}). Este ha sido el intento ${v.intentos}. ${ver}`;
  }

  function final() {
    const P = E.P; if (!P) return;
    salirRep(); quitarTitular();
    E.revelado = true; E.sel = null;
    if (!E.fin) {
      const r = J.resumen(P);
      E.fin = { r, ayudas: ayudas(P, r), envio: null };
      const g = guardado();
      if (!g[E.mision] || r.puntos > g[E.mision].puntos) {
        g[E.mision] = { puntos: r.puntos, estrellas: r.estrellas, codigo: E.semilla };
        guardar('henaria-juego', JSON.stringify(g));
      }
    }
    const r = E.fin.r, M = P.mision;
    const perdidas = Object.entries(r.perdidas).sort((a, b) => b[1] - a[1]);
    const maxP = Math.max(1, ...perdidas.map(x => x[1]));
    const saltos = r.linea.filter(x => x.tipo === 'intruso');
    const gus = r.linea.filter(x => x.tipo === 'gusano');
    const vistas = new Set(r.alertas.filter(a => a.real).map(a => a.nodo + '|' + a.h));
    const falsas = r.alertas.filter(a => a.real === false).length;
    let atq = `<li><span class="t">h ${r.inicioAtaque}</span><span>Empieza el ataque.</span></li>`;
    if (gus.length) atq += `<li><span class="t">h ${gus[0].h}</span><span>El gusano entra por ${esc(nom(gus[0].nodo))} y llega a ${gus.length} ${gus.length === 1 ? 'aparato' : 'aparatos'}.</span></li>`;
    else if (M.gusano) atq += '<li><span class="t">—</span><span>El gusano no encontró ningún aparato con la contraseña de fábrica.</span></li>';
    for (const s of saltos) atq += `<li><span class="t">h ${s.h}</span><span>El intruso pasa de ${esc(nom(s.desde))} a ${esc(nom(s.nodo))}. ${vistas.has(s.nodo + '|' + s.h) ? 'Saltó una alerta.' : '<span class="jg-mal">No lo viste.</span>'}</span></li>`;
    if (M.objetivos.length && !saltos.length) atq += '<li><span class="t">—</span><span>El intruso no consiguió dar ni un paso.</span></li>';
    // La apuesta
    let ap = '';
    const pr = r.pronostico, a = r.apuesta;
    if (pr) {
      const verdad = `Sin tocar nada, el intruso habría entrado por ${esc(nom(pr.entrada))} para ${esc(OBJ[pr.objetivo])}.`;
      const marca2 = (ok, t) => `<span class="${ok ? 'jg-ok' : 'jg-mal'}">${t}: ${ok ? 'acertada' : 'fallada'}</span>`;
      ap = `<h4>La apuesta</h4><p>${a ? `${marca2(a.entrada, 'Entrada')} · ${marca2(a.objetivo, 'Objetivo')}${a.puntos ? ` · suma ${fmt(a.puntos)} puntos` : ''}. ` : 'No apostasteis. '}${verdad}</p>`;
    }
    const ay = E.fin.ayudas;
    abrirCapa(`<div class="k">${esc(M.nombre)} · código ${E.semilla}</div>
      <h3>${fmt(r.puntos)} puntos ${estrellas(r.estrellas)}</h3>
      <p class="k" id="jgClasif"></p>
      <div class="jg-final">
        <section><h4>Dónde se fueron los puntos</h4>
          ${perdidas.length ? `<div class="barras">${perdidas.map(([k, v]) => `<div class="fila"><span class="nom">${esc(CAUSA[k] || k)}</span><span class="pista"><i style="width:${100 * v / maxP}%"></i></span><span class="val mono">−${fmt(v)}</span></div>`).join('')}</div>` : '<p>No has perdido ni un punto.</p>'}
          <p class="k">Te sobraron ${fmt(r.sobrante)} monedas${r.sobrante ? `, que suman ${fmt(r.sobrante * P.R.sobra)} puntos` : ''}. ${falsas ? `${falsas} de las alertas ${falsas === 1 ? 'era falsa' : 'eran falsas'}.` : ''}</p>
          ${ap}
        </section>
        <section><h4>Lo que hizo el atacante</h4><ul class="lista">${atq}</ul>
          ${ay.length ? `<h4>Lo que más habría ayudado</h4><ul class="lista">${ay.map(I => `<li><span class="t jg-ok">+${fmt(I.gana)}</span><span>${esc(I.titulo)}${I.visible ? '' : ' <span class="k">(solo salía con una auditoría)</span>'}</span></li>`).join('')}</ul>
          <p class="k">Puntos que habría sumado esta misma partida con ese problema resuelto desde el principio.</p>` : ''}
        </section>
      </div>
      <div class="jg-fila"><button class="btn primario" id="jgRep">Ver la repetición</button><button class="btn" id="jgOtra">Otro código</button><button class="btn" id="jgMisma">Repetir la misma</button>
        <button class="btn" id="jgMisiones">Otra misión</button><button class="btn" id="jgVer">Ver el mapa</button></div>`, true);
    $('#jgRep').onclick = repeticion;
    $('#jgOtra').onclick = () => empezar(E.mision, 1 + Math.floor(Math.random() * 999));
    $('#jgMisma').onclick = () => empezar(E.mision, E.semilla);
    $('#jgMisiones').onclick = elegirMision;
    $('#jgVer').onclick = () => { cerrarCapa(); pintar(); };
    pintar();
    pintarEnvio();
    enviar();
  }

  // ---------------------------------------------------------------- repetición comentada
  // La partida se vuelve a simular hora a hora con las mismas órdenes, y de cada hora se guarda
  // una foto (para pintar el mapa) y lo que pasó contado desde el lado del atacante.
  const arco = e => G.arcos.find(x => x.e === e);
  const camino = es => ['Internet', ...es.map(e => nom(arco(e).t))].map(esc).join(' → ');
  // La acción más barata que habría cerrado un salto del intruso, y hasta qué hora daba tiempo a pedirla.
  function parada(M, s) {
    const A = J.ACCIONES, n = nodo(s.nodo), op = [];
    const tiene = a => M.acciones.includes(a);
    if (tiene('cortar') && A.cortar.porTipo[s.via]) op.push(['cortar', s.arista, A.cortar.porTipo[s.via]]);
    if (tiene('parchear') && n.tipo !== 'nube' && n.tipo !== 'proveedor') op.push(['parchear', s.nodo, A.parchear.porCapa[n.capa]]);
    if (tiene('separar') && s.via === 'lan') op.push(['separar', s.nodo, [A.separar.coste, A.separar.horas]]);
    if (!op.length) return '';
    const [a, o, [coste, horas]] = op.sort((x, y) => x[2][0] - y[2][0] || x[2][1] - y[2][1])[0];
    const limite = s.h - horas;
    return ` Este salto lo paraba «${esc(etiqueta(a, o))}» (${fmt(coste)} monedas, ${horas} h)${limite >= 0 ? `, pedido en la hora ${limite} o antes` : ', pero no daba tiempo'}.`;
  }
  function construirRep() {
    const P0 = E.P, M = P0.mision, reg = P0.registro;
    const P = J.nueva(ciudad, E.mision, E.semilla);
    const frames = [];
    let vistos = 0, nAlertas = 0, plan = [], objetivo = null, cerrado = false;
    const lista = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1];
    const interesa = id => nodo(id).personas || ['semaforos', 'camara-frigorifica', 'deposito'].includes(nodo(id).tipo);
    for (let k = 0; k <= P.fin; k++) {
      // `leve`: notas que no merecen parar la reproducción (el goteo del gusano, avisos).
      const notas = [], nota = (cls, html, id, leve) => notas.push({ cls, html, ids: [].concat(id || []), leve: !!leve });
      if (k > 0) {
        J.avanzar(P, 1);
        const ev = P.oculto.slice(vistos), al = P.alertas.slice(nAlertas);
        vistos = P.oculto.length; nAlertas = P.alertas.length;
        for (const a of al) if (a.tipo === 'aviso') nota('aviso', `Ves un aviso: ${esc(a.texto.charAt(0).toLowerCase() + a.texto.slice(1))}.`, null, true);
        if (k === P.T) nota('mal', 'Empieza el ataque.');
        for (const x of ev) if (x.tipo === 'hecho') nota('tu', `Tu cuadrilla termina: ${esc(etiqueta(x.a, x.o))}.`);
        const gus = ev.filter(x => x.tipo === 'gusano');
        if (gus.length) {
          const viste = gus.filter(x => al.some(a => a.real && a.nodo === x.nodo)).length;
          const alerta = viste ? ` ${viste === 1 ? 'Saltó una alerta' : `Saltaron ${viste} alertas`}.` : ' No saltó ninguna alerta.';
          if (gus[0].desde === 'internet') nota('mal', `El gusano entra por ${esc(nom(gus[0].nodo))}: responde desde Internet con la contraseña de fábrica.${alerta}`, gus[0].nodo);
          else nota('mal', `El gusano salta a ${gus.length === 1 ? esc(nom(gus[0].nodo)) : gus.length + ' aparatos más'} y ya tiene ${P.infectados.size}.${alerta}`, gus.map(x => x.nodo), true);
        }
        for (const x of ev) {
          if (x.tipo === 'bloqueo') { plan = []; cerrado = true; nota('tu', `Le cierras el paso hacia ${esc(nom(x.nodo))}: el intruso tiene que buscar otro camino.`, x.nodo); }
          else if (x.tipo === 'plan') {
            plan = x.ruta.slice();
            const primero = objetivo === null, pr = P.pronostico;
            const que = primero ? 'El intruso elige objetivo' : cerrado ? 'El intruso cambia de plan' : x.objetivo !== objetivo ? 'El intruso va a por lo siguiente' : 'El intruso encuentra un camino mejor';
            let t = `${que}: ${esc(OBJ[x.objetivo])}. Su camino con menos ruido: ${camino(x.ruta)} (ruido ${x.ruido}, unas ${x.horas} h).`;
            if (primero && pr && (pr.objetivo !== x.objetivo || pr.ruta[0] !== x.ruta[0])) t += ` Sin tus cambios habría entrado por ${esc(nom(pr.entrada))} para ${esc(OBJ[pr.objetivo])}.`;
            objetivo = x.objetivo; cerrado = false;
            nota('mal', t);
          } else if (x.tipo === 'intruso') {
            if (plan[0] === x.arista) plan.shift();
            const visto = al.some(a => a.real && a.quien === 'intruso' && a.nodo === x.nodo);
            const hecho = J.OBJETIVOS[x.objetivo].every(id => P.tomados.has(id));
            nota('mal', `El intruso toma ${esc(nom(x.nodo))} desde ${esc(nom(x.desde))} por ${VIA[x.via] || x.via}, tras ${x.h - x.inicio} h de trabajo. Ruido ${x.ruido}: ${visto ? 'saltó una alerta' : '<b>no saltó ninguna alerta</b>'}.${hecho ? ` Con esto ya puede ${esc(OBJ[x.objetivo])}.` : ''}${parada(M, x)}`, x.nodo);
          }
        }
        for (const [tipo, cls, uno, varios] of [['cae', 'cae', 'Deja de funcionar', 'Dejan de funcionar'], ['vuelve', 'tu', 'Vuelve a funcionar', 'Vuelven a funcionar']]) {
          const ids = [...new Set(ev.filter(x => x.tipo === tipo && interesa(x.nodo)).map(x => x.nodo))];
          const frio = ids.filter(id => nodo(id).tipo === 'camara-frigorifica'), resto = ids.filter(id => !frio.includes(id)).map(id => esc(lugar(nodo(id)).replace(/^el /, 'el ')));
          if (frio.length) resto.unshift(frio.length === 1 ? esc(nom(frio[0])) : `${frio.length} cámaras de frío del supermercado`);
          if (ids.length) nota(cls, `${resto.length === 1 && frio.length < 2 ? uno : varios}: ${lista(resto)}.`, ids);
        }
        for (const a of al) if (a.real === false) nota('aviso', `Falsa alarma en ${esc(nom(a.nodo))}: ahí no había nadie.`, a.nodo, true);
      }
      for (const r of reg) if (r.h === k) {
        J.ordenar(P, r.a, r.o);
        nota('tu', r.a === 'apuesta' ? `Apostáis: el intruso ${esc(textoApuesta(P.apuesta))}.` : `Ordenas: ${esc(etiqueta(r.a, r.o))}.`, nodo(r.o) ? r.o : null);
      }
      frames.push({ ...estadoDe(P), plan: plan.slice(), notas,
        tipo: (f => f('mal') ? 'mal' : f('cae') ? 'cae' : f('tu') ? 'tu' : notas.length ? 'leve' : '')(c => notas.some(n => n.cls === c && !n.leve)) });
    }
    return frames;
  }
  function repeticion() {
    if (!E.P || !E.P.terminada) return;
    E.rep = { frames: construirRep(), k: 0, play: true, t: 0 };
    E.sel = null;
    cerrarCapa(); quitarTitular();
    MAPA.seleccionar(null);
    pintarRep(); repTic();
  }
  function salirRep() { if (E.rep) { clearTimeout(E.rep.t); E.rep = null; } }
  function repTic() {
    const R = E.rep; if (!R) return;
    clearTimeout(R.t);
    if (!R.play) return;
    const notas = R.frames[R.k].notas, n = notas.filter(x => !x.leve).length;
    R.t = setTimeout(() => {
      if (E.rep !== R) return;
      if (R.k >= R.frames.length - 1) { R.play = false; pintarRep(); return; }
      R.k++; pintarRep(true); repTic();
    }, n ? Math.min(10000, 2400 + 1800 * n) : notas.length ? 700 : 240);
  }
  function repIr(k, play) {
    const R = E.rep; if (!R) return;
    R.k = Math.max(0, Math.min(R.frames.length - 1, k));
    if (play !== undefined) R.play = play;
    pintarRep(true); repTic();
  }
  function pintarRep(pulsos) {
    const R = E.rep, f = R.frames[R.k];
    pintarMapa(f, true);
    if (pulsos) for (const n of f.notas) if (n.cls === 'mal' || n.cls === 'cae') for (const id of n.ids) MAPA.pulso(id, n.cls === 'mal' ? 'inf' : 'warn');
    pintarBarraRep(); pintarPanelRep();
  }
  function pintarBarraRep() {
    const R = E.rep, f = R.frames[R.k], fin = R.frames.length - 1;
    barra.innerHTML = `
      <div class="grupo"><button class="btn" id="rpAtras" aria-label="Hora anterior" title="Hora anterior (←)">←</button>
        <button class="btn primario" id="rpPlay" title="Espacio">${R.play ? 'Pausa' : R.k >= fin ? 'Otra vez' : 'Seguir'}</button>
        <button class="btn" id="rpSig" aria-label="Hora siguiente" title="Hora siguiente (→)">→</button></div>
      <div class="jg-dato"><span class="k">Hora</span><b class="mono">${f.hora}</b><span class="k">de ${fin}</span></div>
      <div class="jg-linea" id="rpLinea" title="Haz clic para ir a una hora">${R.frames.map((x, i) => x.tipo ? `<i class="${x.tipo}" style="left:${100 * i / fin}%"></i>` : '').join('')}<b style="left:${100 * R.k / fin}%"></b></div>
      <div class="jg-dato"><span class="k">Puntos</span><b class="mono">${fmt(f.puntos)}</b></div>
      ${['luz', 'agua'].map(s => `<div class="jg-dato jg-sin${f.sin[s] ? ' mal' : ''}"><span class="k">Sin ${s}</span><b class="mono">${fmt(f.sin[s])}</b></div>`).join('')}
      <button class="btn" id="rpSalir">Volver al resultado</button>`;
    $('#rpAtras').onclick = () => repIr(R.k - 1, false);
    $('#rpSig').onclick = () => repIr(R.k + 1, false);
    $('#rpPlay').onclick = repAlternar;
    $('#rpSalir').onclick = final;
    $('#rpLinea').onclick = ev => { const b = ev.currentTarget.getBoundingClientRect(); repIr(Math.round(fin * (ev.clientX - b.left) / b.width), false); };
  }
  function repAlternar() {
    const R = E.rep; if (!R) return;
    if (!R.play && R.k >= R.frames.length - 1) return repIr(0, true);
    R.play = !R.play; pintarBarraRep(); repTic();
  }
  function pintarPanelRep() {
    const R = E.rep, f = R.frames[R.k];
    const li = n => `<li class="${n.cls}"><span>${n.html}</span></li>`;
    let antes = '';
    for (let i = R.k - 1, n = 0; i >= 0 && n < 14; i--) for (const x of R.frames[i].notas.slice().reverse()) {
      antes += `<li class="${x.cls}"><button class="t link" data-k="${i}">h ${i}</button><span>${x.html}</span></li>`; n++;
    }
    panel.innerHTML = `<div class="k">Repetición · ${esc(E.P.mision.nombre)} · código ${E.semilla}</div><h2>Hora ${f.hora}</h2>
      ${f.notas.length ? `<ul class="lista jg-rep">${f.notas.map(li).join('')}</ul>` : '<p class="dim">Sin novedades.</p>'}
      ${antes ? `<h3>Antes</h3><ul class="lista jg-rep antes">${antes}</ul>` : ''}
      <p class="k jg-pie">En rojo, lo que tiene el atacante y los pasos que ha dado; a trazos, el camino que piensa seguir. <kbd>Espacio</kbd> pausa · <kbd>←</kbd> <kbd>→</kbd> hora</p>`;
    panel.querySelectorAll('[data-k]').forEach(b => b.onclick = () => repIr(+b.dataset.k, false));
    panel.scrollTop = 0;
  }

  // ---------------------------------------------------------------- entrar y salir
  function entrar() {
    DEMO.ponerModo('explorar');                 // pausa la demo, limpia el mapa y desactiva sus teclas
    document.body.classList.add('jugar');
    MAPA.estado.modo = 'jugar';
    $('#bJugar').textContent = 'Salir del juego';
    elegirMision();
  }
  function salir() {
    salirRep();
    E.P = null; E.sel = null; E.revelado = false; E.fin = null;
    cerrarCapa(); quitarTitular(); pintarMapa();
    document.body.classList.remove('jugar');
    $('#bJugar').textContent = 'Jugar';
    panel.innerHTML = ''; barra.innerHTML = '';
    DEMO.ponerModo('demo');
  }
  $('#bJugar').onclick = () => document.body.classList.contains('jugar') ? salir() : entrar();
  MAPA.alJugar = id => { if (E.rep) return; E.sel = id; if (E.P) pintarPanel(); panel.scrollTop = 0; };
  document.addEventListener('keydown', ev => {
    if (!document.body.classList.contains('jugar') || !E.P || !capa.classList.contains('hidden')) return;
    if (ev.target.closest && ev.target.closest('input,select,textarea,button')) return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (E.rep) {
      if (ev.key === ' ') { ev.preventDefault(); repAlternar(); }
      else if (ev.key === 'ArrowLeft') repIr(E.rep.k - 1, false);
      else if (ev.key === 'ArrowRight') repIr(E.rep.k + 1, false);
      return;
    }
    if (ev.key === ' ') { ev.preventDefault(); esperar(1); }
    else if (ev.key === 'a' || ev.key === 'A') esperar(Infinity);
  });
  if (location.hash === '#jugar') entrar();

  globalThis.JUEGO = { E, entrar, salir, empezar, esperar, ordenar, final, repeticion };
})();
