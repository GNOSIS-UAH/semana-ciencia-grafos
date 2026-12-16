// =========================================================================
//  Los atacantes piensan en grafos · API (Cloudflare Worker + D1)
//  Los ficheros estáticos (juego, admin, clasificación) los sirve [assets].
// =========================================================================
import {
  EDGES, CHALLENGES, PTS, PHASE_MIN, PHASE_NAME, START, TARGET,
  norm, emptyState, usableEdges, ownedNodes, challengePts, score, BEST_HOPS, BEST_COST, survivingPath, walk, DEBRIEF, DIJ,
  WAIT_MS, AVISOS, stegoBitmap, DIJ_SOL, ENVIOS, X8_ADMIN, X8_CODE,
} from './game.js';
import { ciudadApi } from './ciudad.js';

const ONLINE_MS = 15000;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      return await route(req, env, url);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: 'Error interno' }, 500);
    }
  },
};

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const now = () => Date.now();
async function body(req) { try { return await req.json(); } catch { return {}; } }

// ---------------------------------------------------------------- rutas
async function route(req, env, url) {
  const p = url.pathname, m = req.method;

  // «La ciudad conectada» (charla IoT): clasificación de su juego. Va aparte de las parejas y las fases.
  if (p.startsWith('/api/ciudad/')) return ciudadApi(req, env, url, { json, body, auth, HttpError });

  if (p === '/api/login' && m === 'POST') return teamLogin(req, env);
  if (p === '/api/ranking' && m === 'GET') return ranking(env);
  if (p === '/api/admin/login' && m === 'POST') return adminLogin(req, env);

  if (p.startsWith('/api/admin/')) {
    await auth(req, env, 'admin');
    if (p === '/api/admin/overview' && m === 'GET') return adminOverview(env);
    if (p === '/api/admin/game' && m === 'POST') return adminGame(req, env);
    if (p === '/api/admin/teams' && m === 'POST') return adminCreateTeams(req, env);
    const mt = p.match(/^\/api\/admin\/team\/(\d+)(?:\/(reset|password|name|challenge))?$/);
    if (mt) return adminTeam(req, env, +mt[1], mt[2], m);
    throw new HttpError(404, 'No encontrado');
  }

  const s = await auth(req, env, 'team');
  if (p === '/api/me' && m === 'GET') return me(env, s.team_id);
  if (p === '/api/name' && m === 'POST') return setName(req, env, s.team_id);
  if (p === '/api/answer' && m === 'POST') return answer(req, env, s.team_id);
  if (p === '/api/hint' && m === 'POST') return hint(req, env, s.team_id);
  if (p === '/api/route' && m === 'POST') return declareRoute(req, env, s.team_id);
  if (p === '/api/plan' && m === 'POST') return declarePlan(req, env, s.team_id);
  if (p === '/api/dijkstra' && m === 'POST') return dijkstraAnswer(req, env, s.team_id);
  if (p === '/api/sim' && m === 'POST') return sim(req, env, s.team_id);
  if (p === '/api/defense' && m === 'POST') return defense(req, env, s.team_id);
  throw new HttpError(404, 'No encontrado');
}

// ---------------------------------------------------------------- auth
async function auth(req, env, role) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) throw new HttpError(401, 'Sesión no válida');
  const s = await env.DB.prepare('SELECT * FROM sessions WHERE token=? AND role=?').bind(token, role).first();
  if (!s) throw new HttpError(401, 'Sesión no válida');
  return s;
}
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
async function hashPass(pass, saltB64) {
  const salt = Uint8Array.from(atob(saltB64), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 5000 }, key, 256);
  return b64(bits);
}
function newSalt() { return b64(crypto.getRandomValues(new Uint8Array(16))); }
function safeEqual(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

const WORDS = ['nube','lobo','faro','rayo','pino','luna','roca','gato','tren','mapa','sol','rio','foca','oso','puma','kiwi','lima','coco','cubo','dado'];
function newPassword() {
  const r = crypto.getRandomValues(new Uint32Array(2));
  return WORDS[r[0] % WORDS.length] + '-' + String(1000 + (r[1] % 9000));
}

async function teamLogin(req, env) {
  const { username, password } = await body(req);
  const t = await env.DB.prepare('SELECT * FROM teams WHERE username=?').bind(String(username || '').trim().toLowerCase()).first();
  if (!t) throw new HttpError(401, 'Usuario o contraseña incorrectos');
  const fails = await env.DB.prepare("SELECT COUNT(*) n FROM events WHERE team_id=? AND kind='login_fail' AND ts>?").bind(t.id, now() - 60000).first();
  if (fails.n >= 8) throw new HttpError(429, 'Demasiados intentos. Esperad un minuto.');
  if (!safeEqual(await hashPass(String(password || ''), t.pass_salt), t.pass_hash)) {
    await env.DB.prepare('INSERT INTO events (ts, team_id, kind, detail) VALUES (?,?,?,?)').bind(now(), t.id, 'login_fail', '').run();
    throw new HttpError(401, 'Usuario o contraseña incorrectos');
  }
  const token = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (token, role, team_id, created_at) VALUES (?,?,?,?)').bind(token, 'team', t.id, now()),
    env.DB.prepare('INSERT INTO events (ts, team_id, kind, detail) VALUES (?,?,?,?)').bind(now(), t.id, 'login', ''),
  ]);
  return json({ token });
}
async function adminLogin(req, env) {
  const { password } = await body(req);
  if (!env.ADMIN_PASSWORD || !safeEqual(String(password || ''), env.ADMIN_PASSWORD)) throw new HttpError(401, 'Contraseña incorrecta');
  const token = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO sessions (token, role, team_id, created_at) VALUES (?,?,?,?)').bind(token, 'admin', null, now()).run();
  return json({ token });
}

// ---------------------------------------------------------------- estado
async function getGame(env) {
  const g = await env.DB.prepare('SELECT * FROM game WHERE id=1').first();
  const t = now();
  let elapsed = 0;
  if (g.phase_started_at) elapsed = t - g.phase_started_at - g.paused_total - (g.paused && g.paused_at ? t - g.paused_at : 0);
  return {
    phase: g.phase, phaseName: PHASE_NAME[g.phase], paused: !!g.paused,
    elapsedMs: Math.max(0, elapsed), durationMs: (PHASE_MIN[g.phase] || 0) * 60000,
    updatedAt: g.updated_at, serverNow: t,
  };
}
async function loadProgress(env, teamId) {
  const r = await env.DB.prepare('SELECT * FROM progress WHERE team_id=?').bind(teamId).first();
  return r ? { ...emptyState(), ...JSON.parse(r.state) } : emptyState();
}
async function saveProgress(env, teamId, state, events = []) {
  const sc = score(state);
  const old = await env.DB.prepare('SELECT score FROM progress WHERE team_id=?').bind(teamId).first();
  const changed = !old || old.score !== sc;
  const stmts = [env.DB.prepare(
    `INSERT INTO progress (team_id, state, score, last_score_at, last_seen, updated_at) VALUES (?1,?2,?3,?4,?5,?5)
     ON CONFLICT(team_id) DO UPDATE SET state=?2, score=?3, last_score_at=CASE WHEN ?6 THEN ?4 ELSE last_score_at END, last_seen=?5, updated_at=?5`
  ).bind(teamId, JSON.stringify(state), sc, now(), now(), changed ? 1 : 0)];
  for (const [kind, detail] of events)
    stmts.push(env.DB.prepare('INSERT INTO events (ts, team_id, kind, detail) VALUES (?,?,?,?)').bind(now(), teamId, kind, detail || ''));
  await env.DB.batch(stmts);
  return sc;
}
async function rankOf(env, teamId) {
  const rows = (await env.DB.prepare(
    'SELECT t.id, COALESCE(p.score,0) s, COALESCE(p.last_score_at, 9e15) l FROM teams t LEFT JOIN progress p ON p.team_id=t.id ORDER BY s DESC, l ASC, t.id ASC'
  ).all()).results;
  return { pos: rows.findIndex(r => r.id === teamId) + 1, total: rows.length };
}
// El grafo se envía entero; `ok` indica si la pareja ya ha explotado la arista.
function publicEdges(state, phase) {
  return EDGES.map(e => {
    const c = e.r ? CHALLENGES.find(x => x.id === e.r) : null;
    return { id: e.id, f: e.f, t: e.t, l: e.l, ...(phase >= 2 ? { c: e.c } : {}),
      r: e.r, ok: !e.r || !!state.solved[e.r], ...(c ? { d: c.d, pts: PTS.reto[c.d] } : {}) };
  });
}
// Reto atacable: existe, vale en esta fase y la pareja controla el nodo del que sale su arista
// (o el nodo que pide el reto extra)
function findChallenge(ch, state, phase) {
  const c = CHALLENGES.find(x => x.id === ch);
  if (!c) throw new HttpError(400, 'Reto no disponible');
  if (c.x) {
    if (!c.ph.includes(phase)) throw new HttpError(409, 'Este reto extra no está disponible en esta fase');
    if (c.req && !state.solved[c.id] && !ownedNodes(state).has(c.req)) throw new HttpError(409, 'Todavía no controláis el nodo que necesita este reto');
    return { c, e: null };
  }
  const e = EDGES.find(x => x.r === c.id);
  if (!e) throw new HttpError(400, 'Reto no disponible');
  if (![1, 2].includes(phase)) throw new HttpError(409, 'En esta fase ya no se atacan flechas');
  if (!state.solved[c.id] && !ownedNodes(state).has(e.f)) throw new HttpError(409, 'Todavía no controláis el nodo del que sale esa flecha');
  return { c, e };
}
// Retos extra que ve la pareja
function publicExtras(state) {
  const own = ownedNodes(state);
  return CHALLENGES.filter(c => c.x).map(c => ({ id: c.id, t: c.t, d: c.d, pts: PTS.reto[c.d], ph: c.ph, req: c.req || null, ok: !!state.solved[c.id], open: !c.req || own.has(c.req) }));
}
// Pistas pedidas y lecciones de los retos resueltos (el texto solo sale del servidor cuando toca)
function revealed(state) {
  const hintText = {}, lessons = {};
  for (const c of CHALLENGES) {
    if (state.hints[c.id]) hintText[c.id] = c.h;
    if (state.solved[c.id] && c.w) lessons[c.id] = c.w;
  }
  return { hintText, lessons };
}
function requirePlaying(game, needPhase) {
  if (game.phase === 0) throw new HttpError(409, 'La partida todavía no ha empezado');
  if (game.phase >= 4) throw new HttpError(409, 'La partida ha terminado');
  if (game.paused) throw new HttpError(409, 'La partida está en pausa');
  if (needPhase && !needPhase.includes(game.phase)) throw new HttpError(409, 'Esto no se puede hacer en esta fase');
}

async function me(env, teamId) {
  const [game, team, state] = await Promise.all([
    getGame(env),
    env.DB.prepare('SELECT id, username, name FROM teams WHERE id=?').bind(teamId).first(),
    loadProgress(env, teamId),
  ]);
  if (!team) throw new HttpError(401, 'Sesión no válida');
  // marca de "conectado" (como mucho una escritura cada 10 s)
  await env.DB.prepare(
    `INSERT INTO progress (team_id, state, score, last_seen, updated_at) VALUES (?1,'{}',0,?2,0)
     ON CONFLICT(team_id) DO UPDATE SET last_seen=?2 WHERE COALESCE(last_seen,0) < ?3`
  ).bind(teamId, now(), now() - 10000).run();
  const { pos, total } = await rankOf(env, teamId);
  return json({
    team, game, rank: pos, teams: total,
    progress: { solved: state.solved, granted: state.granted || {}, hints: state.hints, plan: state.plan, planHops: state.planHops, dij: state.dij, dijLeft: DIJ.tries - (state.dijTries || 0), r1: state.r1, r1hops: state.r1hops, r2: state.r2, r2cost: state.r2cost, def: state.def, cut: state.cut, score: score(state) },
    edges: game.phase === 0 ? [] : publicEdges(state, game.phase),
    extras: game.phase === 0 ? [] : publicExtras(state),
    ...revealed(state),
    ...(state.dij || (state.dijTries || 0) >= DIJ.tries ? { dijSol: DIJ_SOL } : {}),
    pts: PTS,
    ...(game.phase >= 4 ? { debrief: DEBRIEF } : {}),
  });
}

async function setName(req, env, teamId) {
  const { name } = await body(req);
  const n = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  if (n.length < 2) throw new HttpError(400, 'El nombre es demasiado corto');
  const t = await env.DB.prepare('SELECT username, name FROM teams WHERE id=?').bind(teamId).first();
  if (t.name !== t.username) throw new HttpError(409, 'El nombre ya está elegido');
  const dup = await env.DB.prepare('SELECT id FROM teams WHERE lower(name)=lower(?) AND id<>?').bind(n, teamId).first();
  if (dup) throw new HttpError(409, 'Ese nombre ya lo usa otra pareja');
  await env.DB.batch([
    env.DB.prepare('UPDATE teams SET name=? WHERE id=?').bind(n, teamId),
    env.DB.prepare('INSERT INTO events (ts, team_id, kind, detail) VALUES (?,?,?,?)').bind(now(), teamId, 'name', n),
  ]);
  return json({ ok: true });
}

// ---------------------------------------------------------------- juego
async function answer(req, env, teamId) {
  const game = await getGame(env); requirePlaying(game, [1, 2, 3]);
  const { ch, answer: ans } = await body(req);
  const state = await loadProgress(env, teamId);
  const { c, e } = findChallenge(ch, state, game.phase);
  if (state.solved[c.id]) return json({ ok: true, already: true });
  // tras cada fallo en un mismo reto la espera crece (1,5 s, 5 s, 15 s, 30 s): tantear no compensa
  state.fails = state.fails || {}; state.lastFail = state.lastFail || {};
  const nf = state.fails[c.id] || 0, wait = WAIT_MS[Math.min(nf, WAIT_MS.length - 1)] - (now() - (state.lastFail[c.id] || 0));
  if (nf && wait > 0) throw new HttpError(429, `Más despacio: esperad ${Math.ceil(wait / 1000)} s y pensadlo bien antes de volver a probar`);
  const v = norm(ans);
  const eq = k => { const nk = norm(k); return c.suf ? v.endsWith(nk) : v === nk; };
  const ok = v !== '' && c.a.some(eq);
  let near = null;
  if (ok) state.solved[c.id] = true;
  else {
    state.fails[c.id] = nf + 1; state.lastFail[c.id] = now();
    if (c.n) for (const [k, m] of Object.entries(c.n)) if (eq(k)) { near = m; break; }
  }
  const sc = await saveProgress(env, teamId, state, [[ok ? 'solve' : 'wrong', c.id + (ok ? '' : ': ' + String(ans).slice(0, 40))]]);
  const next = ok ? 0 : WAIT_MS[Math.min(nf + 1, WAIT_MS.length - 1)];
  return json({ ok, score: sc, pts: ok ? challengePts(c, state.hints[c.id]) : 0, newEdges: ok && e ? [e.id] : [], near, lesson: ok ? c.w || null : null, waitMs: next });
}

// Material simulado que no puede ir en el código de la página
async function sim(req, env, teamId) {
  const game = await getGame(env); requirePlaying(game);
  const { ch, id } = await body(req);
  const state = await loadProgress(env, teamId);
  findChallenge(ch, state, game.phase);
  if (ch === 'R14') {
    const n = parseInt(String(id ?? '').replace(/[^0-9]/g, ''), 10);
    const a = AVISOS[n];
    return json(a ? { found: true, id: n, ...a } : { found: false, id: Number.isFinite(n) ? n : null });
  }
  if (ch === 'X4') return json(stegoBitmap());
  if (ch === 'X8') {
    // el cliente manda la dirección tal cual la ha escrito la pareja
    const q = new URLSearchParams(String(id ?? '').split('?')[1] || '');
    const rol = norm(q.get('rol') || ''), n = parseInt(String(q.get('id') ?? '').replace(/[^0-9]/g, ''), 10);
    if (X8_ADMIN.map(norm).includes(rol)) return json({ admin: true, code: X8_CODE, envios: Object.entries(ENVIOS).map(([k, v]) => ({ id: +k, ...v })) });
    if (rol && rol !== 'cliente') return json({ error: 'Rol desconocido: ' + String(q.get('rol')).slice(0, 20) });
    const e = ENVIOS[n];
    return json(e ? { id: n, ...e } : { notFound: true });
  }
  throw new HttpError(400, 'Este reto no tiene material simulado');
}

async function hint(req, env, teamId) {
  const game = await getGame(env); requirePlaying(game, [1, 2, 3]);
  const { ch } = await body(req);
  const state = await loadProgress(env, teamId);
  const { c } = findChallenge(ch, state, game.phase);
  if (!state.hints[c.id] && !state.solved[c.id]) {
    state.hints[c.id] = true;
    await saveProgress(env, teamId, state, [['hint', c.id]]);
  }
  return json({ ok: true, hint: c.h });
}

async function declareRoute(req, env, teamId) {
  const game = await getGame(env); requirePlaying(game, [1, 2]);
  const { path } = await body(req);
  const state = await loadProgress(env, teamId);
  if (!walk(path, EDGES)) throw new HttpError(400, 'La ruta debe ir de Juan a Domain Admins por flechas del grafo, sin repetir nodos');
  const w = walk(path, usableEdges(state));
  if (!w) throw new HttpError(400, 'La ruta usa una flecha que todavía no habéis explotado');
  const { hops, cost } = w;
  let best, msg;
  if (game.phase === 1) {
    // cualquier ruta explotada vale lo mismo: elegir la de retos más fáciles es legítimo
    best = true;
    state.r1 = PTS.r1;
    state.r1hops = state.r1hops === null ? hops : Math.min(state.r1hops, hops);
    msg = `Ruta explotada de ${hops} saltos. Para elegirla habéis comparado los saltos con la dificultad de cada reto, y eso ya es buscar un camino con pesos, como en la fase 2`;
  } else {
    best = cost <= BEST_COST;
    state.r2 = Math.max(state.r2, best ? PTS.r2best : PTS.r2ok);
    state.r2cost = state.r2cost === null ? cost : Math.min(state.r2cost, cost);
    msg = best ? `Ruido ${cost}. Es la ruta más silenciosa posible, aunque tenga ${hops} saltos` : `Ruta válida con ruido ${cost}. Existe una más silenciosa`;
  }
  const sc = await saveProgress(env, teamId, state, [['route' + game.phase, `${hops} saltos, ruido ${cost}${game.phase === 2 && best ? ' (óptima)' : ''}`]]);
  return json({ ok: true, best, hops, cost, msg, score: sc });
}

// Fase 1, parte 1: identificar la ruta con menos saltos (no hace falta haberla explotado)
async function declarePlan(req, env, teamId) {
  const game = await getGame(env); requirePlaying(game, [1]);
  const { path } = await body(req);
  const state = await loadProgress(env, teamId);
  const w = walk(path, EDGES);
  if (!w) throw new HttpError(400, 'La ruta debe ir de Juan a Domain Admins por flechas del grafo, sin repetir nodos');
  const best = w.hops <= BEST_HOPS;
  if (state.plan && best) return json({ ok: true, best, hops: w.hops, msg: 'Ya teníais identificada la ruta más corta', score: score(state) });
  if (best) { state.plan = PTS.plan; state.planHops = w.hops; }
  const msg = best
    ? `Correcto: ${w.hops} saltos, no existe ninguna ruta más corta (+${PTS.plan}). Ahora explotad la ruta que queráis, aunque sea otra`
    : `Es una ruta válida de ${w.hops} saltos, pero en el grafo hay una más corta`;
  const sc = await saveProgress(env, teamId, state, [[best ? 'plan_ok' : 'plan_fail', `${w.hops} saltos`]]);
  return json({ ok: true, best, hops: w.hops, msg, score: sc });
}

// Fase 2: reto «Encuentra el camino más corto» (3 intentos, para que no se pueda ir probando números)
async function dijkstraAnswer(req, env, teamId) {
  const game = await getGame(env); requirePlaying(game, [2]);
  const { answer: ans } = await body(req);
  const state = await loadProgress(env, teamId);
  if (state.dij) return json({ ok: true, already: true, score: score(state) });
  if ((state.dijTries || 0) >= DIJ.tries) throw new HttpError(409, 'Ya no os quedan intentos');
  const v = parseInt(String(ans ?? '').replace(/[^0-9]/g, ''), 10);
  if (!Number.isFinite(v)) throw new HttpError(400, 'Escribid un número');
  const ok = v === DIJ.answer;
  if (ok) state.dij = PTS.dij; else state.dijTries = (state.dijTries || 0) + 1;
  const sc = await saveProgress(env, teamId, state, [[ok ? 'dij_ok' : 'dij_fail', String(v)]]);
  const left = DIJ.tries - (state.dijTries || 0);
  return json({ ok, left, score: sc, ...(ok || left <= 0 ? { sol: DIJ_SOL } : {}) });
}

async function defense(req, env, teamId) {
  const game = await getGame(env); requirePlaying(game, [3]);
  const { cut } = await body(req);
  if (!Array.isArray(cut) || cut.length !== 2 || cut[0] === cut[1]) throw new HttpError(400, 'Elegid exactamente 2 flechas');
  for (const id of cut) {
    const e = EDGES.find(x => x.id === id);
    if (!e) throw new HttpError(400, 'Flecha desconocida');
    if (e.f === START) throw new HttpError(400, 'Las flechas que salen de Juan no se pueden eliminar');
  }
  const state = await loadProgress(env, teamId);
  const alive = survivingPath(EDGES.filter(e => !cut.includes(e.id)));
  if (!alive) { state.def = PTS.def; state.cut = cut; }
  const sc = await saveProgress(env, teamId, state, [[alive ? 'defense_fail' : 'defense_ok', cut.join('+')]]);
  return json({ ok: !alive, alive, score: sc });
}

// ---------------------------------------------------------------- clasificación pública
async function ranking(env) {
  const game = await getGame(env);
  const rows = (await env.DB.prepare(
    `SELECT t.id, t.name, COALESCE(p.score,0) score, p.state, p.last_score_at, p.last_seen
     FROM teams t LEFT JOIN progress p ON p.team_id=t.id ORDER BY score DESC, COALESCE(p.last_score_at, 9e15) ASC, t.id ASC`
  ).all()).results;
  const t = now();
  return json({
    game,
    teams: rows.map(r => {
      const s = r.state ? { ...emptyState(), ...JSON.parse(r.state) } : emptyState();
      return { name: r.name, score: r.score, solved: Object.keys(s.solved).length, plan: !!s.plan, r1: !!s.r1, r2: !!s.r2, r2best: s.r2 === PTS.r2best, def: !!s.def, online: !!r.last_seen && t - r.last_seen < ONLINE_MS };
    }),
    totalChallenges: CHALLENGES.length,
  });
}

// ---------------------------------------------------------------- administración
async function adminOverview(env) {
  const game = await getGame(env);
  const rows = (await env.DB.prepare(
    `SELECT t.id, t.username, t.name, COALESCE(p.score,0) score, p.state, p.last_score_at, p.last_seen
     FROM teams t LEFT JOIN progress p ON p.team_id=t.id ORDER BY score DESC, COALESCE(p.last_score_at, 9e15) ASC, t.id ASC`
  ).all()).results;
  const events = (await env.DB.prepare(
    `SELECT e.ts, e.kind, e.detail, t.name FROM events e LEFT JOIN teams t ON t.id=e.team_id ORDER BY e.id DESC LIMIT 80`
  ).all()).results;
  const t = now();
  return json({
    game, serverNow: t, challenges: CHALLENGES.map(c => ({ id: c.id, d: c.d, t: c.t, x: !!c.x })), pts: PTS, bestHops: BEST_HOPS, bestCost: BEST_COST,
    teams: rows.map(r => {
      const s = r.state ? { ...emptyState(), ...JSON.parse(r.state) } : emptyState();
      return { id: r.id, username: r.username, name: r.name, score: r.score, solved: s.solved, granted: s.granted || {}, fails: s.fails || {}, hints: s.hints, plan: s.plan, dij: s.dij, dijTries: s.dijTries, r1: s.r1, r1hops: s.r1hops, r2: s.r2, r2cost: s.r2cost, def: s.def, lastSeen: r.last_seen, online: !!r.last_seen && t - r.last_seen < ONLINE_MS };
    }),
    events,
  });
}

async function adminGame(req, env) {
  const { action, phase } = await body(req);
  const g = await env.DB.prepare('SELECT * FROM game WHERE id=1').first();
  const t = now();
  let sql, args, ev;
  if (action === 'phase') {
    const ph = Number(phase);
    if (![0, 1, 2, 3, 4].includes(ph)) throw new HttpError(400, 'Fase no válida');
    sql = 'UPDATE game SET phase=?, paused=0, paused_at=NULL, paused_total=0, phase_started_at=?, updated_at=? WHERE id=1';
    args = [ph, ph >= 1 && ph <= 3 ? t : null, t]; ev = ['phase', PHASE_NAME[ph]];
  } else if (action === 'pause') {
    if (g.paused) return json({ ok: true });
    sql = 'UPDATE game SET paused=1, paused_at=?, updated_at=? WHERE id=1'; args = [t, t]; ev = ['pause', ''];
  } else if (action === 'resume') {
    if (!g.paused) return json({ ok: true });
    sql = 'UPDATE game SET paused=0, paused_total=paused_total+?, paused_at=NULL, updated_at=? WHERE id=1';
    args = [g.paused_at ? t - g.paused_at : 0, t]; ev = ['resume', ''];
  } else if (action === 'reset') {
    await env.DB.batch([
      env.DB.prepare('UPDATE game SET phase=0, paused=0, paused_at=NULL, paused_total=0, phase_started_at=NULL, updated_at=? WHERE id=1').bind(t),
      env.DB.prepare("UPDATE progress SET state='{}', score=0, last_score_at=NULL, updated_at=?").bind(t),
      env.DB.prepare('DELETE FROM events'),
      env.DB.prepare('INSERT INTO events (ts, team_id, kind, detail) VALUES (?,?,?,?)').bind(t, null, 'reset', 'Partida reiniciada'),
    ]);
    return json({ ok: true });
  } else throw new HttpError(400, 'Acción desconocida');
  await env.DB.batch([
    env.DB.prepare(sql).bind(...args),
    env.DB.prepare('INSERT INTO events (ts, team_id, kind, detail) VALUES (?,?,?,?)').bind(t, null, ev[0], ev[1]),
  ]);
  return json({ ok: true });
}

async function adminCreateTeams(req, env) {
  const { count, prefix, names } = await body(req);
  const pre = norm(prefix || 'pareja').replace(/[^a-z0-9]/g, '') || 'pareja';
  const list = Array.isArray(names) && names.length ? names.map(n => String(n).trim()).filter(Boolean)
    : Array.from({ length: Math.min(Math.max(+count || 0, 0), 60) }, () => null);
  if (!list.length) throw new HttpError(400, 'Indica cuántas parejas crear');
  const existing = new Set((await env.DB.prepare('SELECT username FROM teams').all()).results.map(r => r.username));
  const created = []; let i = 1;
  for (const nm of list) {
    let u; do { u = pre + String(i++).padStart(2, '0'); } while (existing.has(u));
    existing.add(u);
    const pass = newPassword(), salt = newSalt();
    const r = await env.DB.prepare('INSERT INTO teams (username, name, pass_salt, pass_hash, created_at) VALUES (?,?,?,?,?)')
      .bind(u, nm ? nm.slice(0, 30) : u, salt, await hashPass(pass, salt), now()).run();
    await env.DB.prepare("INSERT INTO progress (team_id, state, score, updated_at) VALUES (?, '{}', 0, 0)").bind(r.meta.last_row_id).run();
    created.push({ username: u, password: pass, name: nm || u });
  }
  return json({ created });
}

async function adminTeam(req, env, id, sub, method) {
  const t = await env.DB.prepare('SELECT * FROM teams WHERE id=?').bind(id).first();
  if (!t) throw new HttpError(404, 'Pareja no encontrada');
  if (method === 'DELETE' && !sub) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE team_id=?').bind(id),
      env.DB.prepare('DELETE FROM progress WHERE team_id=?').bind(id),
      env.DB.prepare('DELETE FROM events WHERE team_id=?').bind(id),
      env.DB.prepare('DELETE FROM teams WHERE id=?').bind(id),
    ]);
    return json({ ok: true });
  }
  if (method === 'POST' && sub === 'reset') {
    await env.DB.prepare("UPDATE progress SET state='{}', score=0, last_score_at=NULL, updated_at=? WHERE team_id=?").bind(now(), id).run();
    return json({ ok: true });
  }
  // Desbloquear un reto de una pareja: grant = darlo por resuelto con sus puntos; free = abrir la flecha
  // sin puntos; reset = borrar resuelto, pista, fallos y espera para que lo repitan. DIJ = «Encuentra el camino más corto».
  if (method === 'POST' && sub === 'challenge') {
    const { ch, action } = await body(req);
    const state = await loadProgress(env, id);
    state.granted = state.granted || {}; state.fails = state.fails || {}; state.lastFail = state.lastFail || {};
    if (ch === 'DIJ') {
      if (action === 'grant') state.dij = PTS.dij;
      else if (action === 'reset') { state.dij = 0; state.dijTries = 0; }
      else throw new HttpError(400, 'Acción no válida');
    } else {
      const c = CHALLENGES.find(x => x.id === ch);
      if (!c) throw new HttpError(400, 'Reto no válido');
      if (action === 'grant' || action === 'free') {
        if (action === 'free' && c.x) throw new HttpError(400, 'Los retos extra no tienen flecha que abrir');
        state.solved[c.id] = true;
        if (action === 'free') state.granted[c.id] = true; else delete state.granted[c.id];
      } else if (action === 'reset') {
        for (const k of ['solved', 'hints', 'fails', 'lastFail', 'granted']) delete state[k][c.id];
      } else throw new HttpError(400, 'Acción no válida');
    }
    const sc = await saveProgress(env, id, state, [['adm_' + action, ch]]);
    return json({ ok: true, score: sc });
  }
  if (method === 'POST' && sub === 'password') {
    const pass = newPassword(), salt = newSalt();
    await env.DB.batch([
      env.DB.prepare('UPDATE teams SET pass_salt=?, pass_hash=? WHERE id=?').bind(salt, await hashPass(pass, salt), id),
      env.DB.prepare('DELETE FROM sessions WHERE team_id=?').bind(id),
    ]);
    return json({ username: t.username, password: pass });
  }
  if (method === 'POST' && sub === 'name') {
    const { name } = await body(req);
    const n = String(name || '').trim().slice(0, 30);
    if (!n) throw new HttpError(400, 'Nombre vacío');
    await env.DB.prepare('UPDATE teams SET name=? WHERE id=?').bind(n, id).run();
    return json({ ok: true });
  }
  throw new HttpError(405, 'Método no permitido');
}
