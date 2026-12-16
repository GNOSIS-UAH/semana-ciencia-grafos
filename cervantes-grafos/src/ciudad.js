// =========================================================================
//  «La ciudad conectada» · clasificación del juego «Guardia en Henaria»
//  El juego corre entero en el navegador. Al terminar, la página manda la lista
//  de órdenes de la partida; aquí se repite con el mismo motor (determinista) y
//  se guarda la puntuación que sale, no la que diga el navegador.
//  El motor es el de la charla IoT, copiado en public/ciudad/ por su `npm run deploy`.
// =========================================================================
import '../public/ciudad/sim.js';
import '../public/ciudad/ciudad.js';
import '../public/ciudad/partida.js';

const MAX_ORDENES = 400, MAX_INTENTOS = 12, MAX_EQUIPOS = 80, MAX_NOMBRE = 24;
let ciudad = null, tablaLista = false;

async function tabla(env) {
  if (tablaLista) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ciudad_partidas (
      id INTEGER PRIMARY KEY AUTOINCREMENT, mision TEXT NOT NULL, semilla INTEGER NOT NULL,
      equipo TEXT NOT NULL, clave TEXT NOT NULL, puntos INTEGER NOT NULL, estrellas INTEGER NOT NULL,
      registro TEXT NOT NULL, ts INTEGER NOT NULL)`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_ciudad_grupo ON ciudad_partidas(mision, semilla, clave)'),
  ]);
  tablaLista = true;
}
const limpio = s => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NOMBRE);
const claveDe = nombre => nombre.toLowerCase();
function grupo(J, mision, semilla, error) {
  const s = Number(semilla);
  if (!Object.hasOwn(J.MISIONES, mision) || !Number.isInteger(s) || s < 1 || s > 9999) throw error(400, 'Misión o código no válidos');
  return s;
}

// Clasificación de un grupo (misión + código): cuenta el primer intento de cada equipo.
async function filas(env, mision, semilla) {
  const r = (await env.DB.prepare(
    `SELECT p.equipo, p.puntos, p.estrellas, p.ts, g.mejor, g.intentos
     FROM ciudad_partidas p JOIN (
       SELECT clave, MIN(id) primero, MAX(puntos) mejor, COUNT(*) intentos FROM ciudad_partidas WHERE mision=? AND semilla=? GROUP BY clave
     ) g ON p.id = g.primero
     ORDER BY p.puntos DESC, p.ts ASC`
  ).bind(mision, semilla).all()).results;
  return r.map(x => ({ nombre: x.equipo, puntos: x.puntos, estrellas: x.estrellas, mejor: x.mejor, intentos: x.intentos }));
}

export async function ciudadApi(req, env, url, { json, body, auth, HttpError }) {
  const error = (st, msg) => new HttpError(st, msg);
  const J = globalThis.PARTIDA, p = url.pathname, m = req.method;
  await tabla(env);

  if (p === '/api/ciudad/partida' && m === 'POST') {
    const b = await body(req);
    const nombre = limpio(b.nombre);
    if (!nombre) throw error(400, 'Falta el nombre del equipo');
    const semilla = grupo(J, b.mision, b.semilla, error);
    const reg = b.registro;
    if (!Array.isArray(reg) || reg.length > MAX_ORDENES) throw error(400, 'Partida no válida');
    const registro = reg.map(r => ({ h: Number(r && r.h), a: String(r && r.a), o: r && r.o != null ? String(r.o) : null }));
    if (registro.some(r => !Number.isInteger(r.h) || r.h < 0 || r.a.length > 20 || (r.o && r.o.length > 80))) throw error(400, 'Partida no válida');
    if (!ciudad) ciudad = globalThis.HENARIA.construir();
    let res;
    try { res = J.resumen(J.reproducir(ciudad, b.mision, semilla, registro)); }
    catch (e) { throw error(400, 'Esa partida no se puede repetir: ' + e.message); }

    const clave = claveDe(nombre), texto = JSON.stringify(registro);
    const prev = (await env.DB.prepare('SELECT registro FROM ciudad_partidas WHERE mision=? AND semilla=? AND clave=? ORDER BY id').bind(b.mision, semilla, clave).all()).results;
    const repetida = prev.some(x => x.registro === texto);
    if (!repetida) {
      if (prev.length >= MAX_INTENTOS) throw error(429, 'Demasiados intentos con este código');
      if (!prev.length) {
        const n = await env.DB.prepare('SELECT COUNT(DISTINCT clave) n FROM ciudad_partidas WHERE mision=? AND semilla=?').bind(b.mision, semilla).first();
        if (n.n >= MAX_EQUIPOS) throw error(429, 'La clasificación de este código está llena');
      }
      await env.DB.prepare('INSERT INTO ciudad_partidas (mision, semilla, equipo, clave, puntos, estrellas, registro, ts) VALUES (?,?,?,?,?,?,?,?)')
        .bind(b.mision, semilla, nombre, clave, res.puntos, res.estrellas, texto, Date.now()).run();
    }
    const tabla_ = await filas(env, b.mision, semilla);
    const puesto = tabla_.findIndex(x => claveDe(x.nombre) === clave) + 1;
    return json({ puntos: res.puntos, estrellas: res.estrellas, puesto, equipos: tabla_.length,
      cuenta: !prev.length, intentos: prev.length + (repetida ? 0 : 1), primero: tabla_[puesto - 1].puntos });
  }

  if (p === '/api/ciudad/ranking' && m === 'GET') {
    const recientes = (await env.DB.prepare(
      'SELECT mision, semilla, COUNT(DISTINCT clave) equipos, MAX(ts) ts FROM ciudad_partidas GROUP BY mision, semilla ORDER BY ts DESC LIMIT 8'
    ).all()).results.map(g => ({ ...g, nombre: J.MISIONES[g.mision] ? J.MISIONES[g.mision].nombre : g.mision }));
    let mision = url.searchParams.get('m'), semilla = url.searchParams.get('c');
    if (!mision || !semilla) {
      if (!recientes.length) return json({ grupo: null, filas: [], recientes });
      ({ mision, semilla } = recientes[0]);
    }
    semilla = grupo(J, mision, semilla, error);
    const M = J.MISIONES[mision];
    return json({ grupo: { mision, semilla, nombre: M.nombre, estrellas: M.estrellas, maximo: J.REGLAS.puntos }, filas: await filas(env, mision, semilla), recientes });
  }

  // Borrar un equipo (o todo un grupo) de la clasificación: solo con la sesión de /admin.
  if (p === '/api/ciudad/borrar' && m === 'POST') {
    await auth(req, env, 'admin');
    const b = await body(req);
    const semilla = grupo(J, b.mision, b.semilla, error);
    const nombre = limpio(b.nombre);
    if (nombre) await env.DB.prepare('DELETE FROM ciudad_partidas WHERE mision=? AND semilla=? AND clave=?').bind(b.mision, semilla, claveDe(nombre)).run();
    else await env.DB.prepare('DELETE FROM ciudad_partidas WHERE mision=? AND semilla=?').bind(b.mision, semilla).run();
    return json({ ok: true });
  }
  throw error(404, 'No encontrado');
}
