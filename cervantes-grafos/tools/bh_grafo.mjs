// Genera el grafo «al estilo de BloodHound» de la charla (diapositiva «¿Cuál es el camino más corto?»).
// Uso: node tools/bh_grafo.mjs 7 salida.js  → sustituir las líneas BH_N, BH_E y BH_SHORT de public/charla/charla.js. La semilla 7 es la publicada.
// Salida: líneas JS para pegar en charla.js. Comprueba con BFS que la ruta más corta es la prevista y es única.
import fs from "node:fs";

let seed = Number(process.argv[2] || 7);
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// tipo: u usuario, g grupo, c equipo, d dominio
const N = {};
const add = (id, t, l, pin) => { N[id] = { id, t, l, pin }; };

// --- nodos de las dos rutas (fijados)
add("lucia", "u", "LUCIA.R", [215, 575]);
add("da", "g", "DOMAIN ADMINS", [1395, 545]);
// la que parece directa (8 saltos), recta por el centro
add("reparto", "g", "REPARTO", [345, 545]);
add("pcrep2", "c", "PC-REPARTO-02", [485, 585]);
add("oscar", "u", "OSCAR.M", [625, 540]);
add("soporte", "g", "SOPORTE", [770, 585]);
add("admsrv", "g", "ADMIN-SERVIDORES", [915, 540]);
add("srvbak", "c", "SRV-BACKUP", [1065, 585]);
add("ruiz", "u", "ADM.RUIZ", [1225, 545]);
// la más corta (4 saltos), por abajo
add("vpn", "g", "VPN-EXTERNOS", [330, 790]);
add("srvimp", "c", "SRV-IMPRESION", [1105, 800]);
add("garcia", "u", "ADM.GARCIA", [1290, 745]);

// --- relleno
add("du", "g", "DOMAIN USERS", [800, 360]);
add("dom", "d", "VESUBIO.LOCAL", [1400, 340]);
add("dc01", "c", "DC01", null);
add("admdc", "u", "ADM.DC", null);
add("admeq", "g", "ADMIN-EQUIPOS", null);
add("cocina", "g", "COCINA", [1190, 660]);
add("caja", "g", "CAJA", null);
add("oficina", "g", "OFICINA", null);
add("encarg", "g", "ENCARGADOS", null);
add("rrhh", "g", "RRHH", [520, 700]);
add("srvped", "c", "SRV-PEDIDOS", null);
add("srvcor", "c", "SRV-CORREO", null);
const dept = {
  reparto: ["ANA.P", "BETO.S", "CARLA.V", "DANI.F"],
  cocina: ["ELENA.G", "FEDE.L", "GEMA.T", "HUGO.B", "INES.C"],
  caja: ["JOSE.A", "KIKE.N", "LAURA.D", "MARIO.E"],
  oficina: ["NURIA.O", "OLGA.H", "PEPE.J", "ROSA.K"],
  encarg: ["SARA.Q", "TEO.U", "VERO.W"],
  rrhh: ["XAVI.Y", "ZOE.I"],
  soporte: ["YAGO.Z"],
};
const users = {};
for (const [g, list] of Object.entries(dept)) users[g] = list.map((l) => { const id = l.split(".")[0].toLowerCase(); add(id, "u", l, null); return id; });
const pcs = { reparto: ["PC-REPARTO-01"], cocina: ["PC-COCINA-01", "PC-COCINA-02"], caja: ["PC-CAJA-01", "PC-CAJA-02", "PC-CAJA-03"], oficina: ["PC-OFI-01", "PC-OFI-02"], encarg: ["PORTATIL-ENC-01", "PORTATIL-ENC-02"], rrhh: ["PC-RRHH-01"] };
const pcid = {};
for (const [g, list] of Object.entries(pcs)) pcid[g] = list.map((l) => { const id = l.toLowerCase().replace(/\W/g, ""); add(id, "c", l, null); return id; });


// relleno fijado en las zonas vacías, para que la ruta corta no quede aislada
const PIN = { xavi: [190, 700], zoe: [330, 650], pcrrhh01: [640, 800], hugo: [1420, 690], fede: [1300, 640], pccocina01: [1440, 800], ines: [1010, 700], srvcor: [880, 690] };
for (const [id, xy] of Object.entries(PIN)) N[id].pin = xy;
// --- aristas [desde, hasta, tipo]
const E = [];
const e = (f, t, k) => { if (!N[f] || !N[t]) throw new Error(`${f}->${t}`); E.push([f, t, k]); };
// ruta corta
e("lucia", "vpn", "MemberOf"); e("vpn", "srvimp", "AdminTo"); e("srvimp", "garcia", "HasSession"); e("garcia", "da", "MemberOf");
// ruta «a ojo»
e("lucia", "reparto", "MemberOf"); e("reparto", "pcrep2", "CanRDP"); e("pcrep2", "oscar", "HasSession"); e("oscar", "soporte", "MemberOf");
e("soporte", "admsrv", "AddMember"); e("admsrv", "srvbak", "AdminTo"); e("srvbak", "ruiz", "HasSession"); e("ruiz", "da", "MemberOf");
// pertenencia a departamentos y a DOMAIN USERS
for (const [g, list] of Object.entries(users)) for (const u of list) { e(u, g, "MemberOf"); e(u, "du", "MemberOf"); }
for (const u of ["lucia", "oscar", "ruiz", "garcia", "admdc"]) e(u, "du", "MemberOf");
e("ruiz", "admsrv", "MemberOf"); e("admdc", "da", "MemberOf");
// equipos: admins de equipos, sesiones, RDP
e("yago", "admeq", "MemberOf"); e("teo", "admeq", "MemberOf");
for (const list of Object.values(pcid)) for (const p of list) e("admeq", p, "AdminTo");
e("admeq", "pcrep2", "AdminTo");
for (const [g, list] of Object.entries(pcid)) list.forEach((p, i) => { const us = users[g]; e(p, us[i % us.length], "HasSession"); if (us.length > 2) e(p, us[(i + 2) % us.length], "HasSession"); });
e("caja", "pccaja01", "CanRDP"); e("caja", "pccaja02", "CanRDP"); e("cocina", "pccocina02", "CanRDP"); e("oficina", "pcofi01", "CanRDP");
e("pcofi02", "sara", "HasSession"); e("portatilenc01", "yago", "HasSession"); e("pcrrhh01", "nuria", "HasSession");
// servidores
e("admsrv", "srvped", "AdminTo"); e("admsrv", "srvcor", "AdminTo");
e("srvped", "kike", "HasSession"); e("srvcor", "olga", "HasSession"); e("srvcor", "yago", "HasSession");
e("dc01", "admdc", "HasSession"); e("da", "dc01", "AdminTo"); e("da", "dom", "GenericAll"); e("admdc", "dom", "DCSync");
e("encarg", "caja", "AddMember"); e("encarg", "cocina", "AddMember");
e("rrhh", "vero", "ForceChangePassword"); e("rrhh", "pepe", "ForceChangePassword");
e("soporte", "kike", "ForceChangePassword"); e("soporte", "laura", "ForceChangePassword"); e("soporte", "dani", "ForceChangePassword");
e("oficina", "srvped", "CanRDP"); e("pepe", "encarg", "GenericWrite"); e("ines", "srvcor", "CanRDP");
e("pcrep2", "carla", "HasSession");

// --- BFS desde lucia
const out = {}; for (const [f, t] of E) (out[f] ||= []).push(t);
const bfs = (s) => { const d = { [s]: 0 }, cnt = { [s]: 1 }, q = [s]; while (q.length) { const v = q.shift(); for (const w of out[v] || []) { if (d[w] === undefined) { d[w] = d[v] + 1; cnt[w] = 0; q.push(w); } if (d[w] === d[v] + 1) cnt[w] += cnt[v]; } } return { d, cnt }; };
const { d, cnt } = bfs("lucia");
console.error(`nodos ${Object.keys(N).length}, aristas ${E.length}; dist(DA)=${d.da}, caminos más cortos=${cnt.da}`);
if (d.da !== 4 || cnt.da !== 1) { console.error("¡la ruta corta no es la prevista!"); process.exit(1); }
// la «a ojo» sin el atajo de VPN: ¿cuánto mide lo mejor por arriba?
const E2 = E.filter(([f, t]) => !(f === "lucia" && t === "vpn")); const o2 = {}; for (const [f, t] of E2) (o2[f] ||= []).push(t);
{ const dd = { lucia: 0 }, q = ["lucia"]; while (q.length) { const v = q.shift(); for (const w of o2[v] || []) if (dd[w] === undefined) { dd[w] = dd[v] + 1; q.push(w); } } console.error(`sin VPN-EXTERNOS: dist(DA)=${dd.da}`); }

// --- layout de fuerzas
const X0 = 150, X1 = 1450, Y0 = 305, Y1 = 815;
const ids = Object.keys(N);
for (const id of ids) { const n = N[id]; if (n.pin) [n.x, n.y] = n.pin; else { n.x = X0 + rnd() * (X1 - X0); n.y = Y0 + rnd() * (Y1 - Y0); } }
const hub = new Set(["du", "admeq"]);
const K = 78;
for (let it = 0; it < 900; it++) {
  const T = 30 * (1 - it / 900) + 0.5;
  const D = {}; for (const id of ids) D[id] = [0, 0];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = N[ids[i]], b = N[ids[j]]; let dx = a.x - b.x, dy = a.y - b.y; let dist = Math.hypot(dx, dy) || 0.1;
    const f = (K * K) / dist; dx /= dist; dy /= dist;
    D[a.id][0] += dx * f; D[a.id][1] += dy * f; D[b.id][0] -= dx * f; D[b.id][1] -= dy * f;
  }
  for (const [f, t] of E) {
    const a = N[f], b = N[t]; let dx = a.x - b.x, dy = a.y - b.y; const dist = Math.hypot(dx, dy) || 0.1;
    const w = hub.has(f) || hub.has(t) ? 0.08 : (a.pin && b.pin) ? 0 : 1;
    const F = (dist * dist) / K * w; dx /= dist; dy /= dist;
    D[a.id][0] -= dx * F; D[a.id][1] -= dy * F; D[b.id][0] += dx * F; D[b.id][1] += dy * F;
  }
  for (const id of ids) {
    const n = N[id]; if (n.pin) continue;
    const [dx, dy] = D[id]; const L = Math.hypot(dx, dy) || 1;
    n.x += (dx / L) * Math.min(L, T); n.y += (dy / L) * Math.min(L, T);
    n.x = Math.max(X0, Math.min(X1, n.x)); n.y = Math.max(Y0, Math.min(Y1, n.y));
  }
}
// separación: cada nodo ocupa una caja (círculo + etiqueta debajo); se empujan hasta que no se solapen
const big = (id) => id === "lucia" || id === "da";
for (const id of ids) { const n = N[id], fs = big(id) ? 22 : 15; n.hw = Math.max(30, n.l.length * fs * 0.62) / 2 + 8; n.up = big(id) ? 34 : 22; n.dn = big(id) ? 48 : 34; }
const clampN = (n) => { n.x = Math.max(115 + n.hw, Math.min(1485 - n.hw, n.x)); n.y = Math.max(Y0, Math.min(Y1, n.y)); };
for (const id of ids) if (!N[id].pin) clampN(N[id]);
let bad = 0;
for (let it = 0; it < 400; it++) {
  bad = 0;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = N[ids[i]], b = N[ids[j]];
    const ox = a.hw + b.hw - Math.abs(a.x - b.x);
    const oy = (a.y < b.y ? a.dn + b.up : b.dn + a.up) - Math.abs(a.y - b.y);
    if (ox <= 0 || oy <= 0) continue;
    bad++;
    const sx = Math.sign(a.x - b.x) || 1, sy = Math.sign(a.y - b.y) || 1;
    const mv = (n, dx, dy) => { if (!n.pin) { n.x += dx; n.y += dy; clampN(n); } };
    const share = a.pin || b.pin ? 1 : 0.5;
    if (ox < oy * 1.2) { mv(a, sx * ox * share, 0); mv(b, -sx * ox * share, 0); } else { mv(a, 0, sy * oy * share); mv(b, 0, -sy * oy * share); }
  }
  if (!bad) break;
}
console.error(`solapes que quedan: ${bad}`);

const SHORT = ["lucia", "vpn", "srvimp", "garcia", "da"];
const EYE = ["lucia", "reparto", "pcrep2", "oscar", "soporte", "admsrv", "srvbak", "ruiz", "da"];
const js = `const BH_N = {${ids.map((id) => `${id}:["${N[id].t}","${N[id].l}",${Math.round(N[id].x)},${Math.round(N[id].y)}]`).join(",")}};\n` +
  `const BH_E = [${E.map(([f, t, k]) => `["${f}","${t}","${k}"]`).join(",")}];\n` +
  `const BH_SHORT = ${JSON.stringify(SHORT)}, BH_EYE = ${JSON.stringify(EYE)};\n`;
fs.writeFileSync(process.argv[3] || "/dev/stdout", js);
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const a = N[ids[i]], b = N[ids[j]]; const ox = a.hw + b.hw - Math.abs(a.x - b.x), oy = (a.y < b.y ? a.dn + b.up : b.dn + a.up) - Math.abs(a.y - b.y);
  if (ox > 3 && oy > 3) console.error(`  ${a.l} / ${b.l}: ox ${ox.toFixed(0)} oy ${oy.toFixed(0)}${a.pin ? " [a fija]" : ""}${b.pin ? " [b fija]" : ""}`);
}
