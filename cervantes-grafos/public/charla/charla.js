// Charla «Los atacantes piensan en grafos»: grafos dibujados en SVG y animados con los fragmentos de reveal.js.
// Cada diapositiva con <div class="stage" data-r="nombre"> se redibuja con R.nombre(paso), donde «paso» es el
// número de fragmentos .st visibles. Ningún grafo de aquí es el del juego.

const C = { navy: "#10213a", soft: "#59647a", track: "#d6dae1", bg: "#ffffff", surface: "#f2f4f7",
  l1: "#e4002b", l2: "#f2a900", l3: "#0067b1", l4: "#00994d", l5: "#a0522d", lime: "#dafa9c", game: "#0f0f0f" };
const F = "Overpass, 'Arial Narrow', Arial, sans-serif", FM = "'Overpass Mono', 'Courier New', monospace";
const ICON = {
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  group: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  pc: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  server: '<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01"/><path d="M6 18h.01"/>',
  svc: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  unlock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
};
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const icon = (n, x, y, s, col, sw = 2) => `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 24})" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</g>`;
const svg = (inner, label) => `<svg viewBox="0 0 1600 900" role="img" aria-label="${esc(label)}">${inner}</svg>`;
const txt = (x, y, t, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || "start"}" font-family="${o.ff || F}" font-weight="${o.w || 600}" font-size="${o.s || 26}" fill="${o.c || C.navy}"${o.halo ? ` stroke="${o.halo}" stroke-width="10" paint-order="stroke" stroke-linejoin="round"` : ""}${o.op != null ? ` opacity="${o.op}"` : ""}>${esc(t)}</text>`;
const lines = (x, y, arr, o, lh) => arr.map((t, i) => txt(x, y + i * lh, t, o)).join("");
const bullet = (x, y, r, col, t, dark) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>` + txt(x, y + r * 0.38, t, { a: "middle", w: 800, s: r * 1.1, c: dark ? C.navy : "#fff" });

// Flecha: línea + punta dibujada a mano (sin <marker>, así toma cualquier color)
function arrow(x1, y1, x2, y2, o = {}) {
  const col = o.color || C.navy, w = o.w || 6, L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const ah = o.arrow === false ? 0 : Math.max(20, w * 2.8), aw = ah * 0.8;
  const ex = x2 - ux * ah * 0.85, ey = y2 - uy * ah * 0.85;
  let s = `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="${w}" stroke-linecap="${o.dash ? "butt" : "round"}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.op != null ? ` opacity="${o.op}"` : ""}/>`;
  if (ah) {
    const bx = x2 - ux * ah, by = y2 - uy * ah;
    s += `<polygon points="${x2},${y2} ${bx - uy * aw / 2},${by + ux * aw / 2} ${bx + uy * aw / 2},${by - ux * aw / 2}" fill="${col}"${o.op != null ? ` opacity="${o.op}"` : ""}/>`;
  }
  return s;
}

// Grafo genérico. Nodo: {x,y,r,l,s,icon,letter,st,lp,ring,badge}. Arista: {f,t,color,w,dash,arrow,op,label,lx,ly,la,wt,cut,halo}
function graph(N, E, o = {}) {
  const R = o.r || 34;
  let s = "";
  for (const e of E) {
    const A = N[e.f], B = N[e.t], ra = (A.r || R) + 8, rb = (B.r || R) + (e.arrow === false ? 8 : 10);
    const L = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L;
    const x1 = A.x + ux * ra, y1 = A.y + uy * ra, x2 = B.x - ux * rb, y2 = B.y - uy * rb;
    if (e.halo) s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${e.halo}" stroke-width="${(e.w || 6) + 22}" stroke-linecap="round" opacity="0.45"/>`;
    s += arrow(x1, y1, x2, y2, e);
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    if (e.label) s += txt(e.lx ?? mx, e.ly ?? my - 22, e.label, { a: e.la || "middle", s: e.ls || 24, w: 600, c: e.lc || C.navy, halo: o.bg || C.bg, ff: e.lf });
    if (e.wt !== undefined) {
      const b = 48, col = e.wc || e.color || C.navy;
      s += `<rect x="${mx - b / 2}" y="${my - b / 2}" width="${b}" height="${b}" rx="6" fill="${o.bg || C.bg}" stroke="${col}" stroke-width="4"${e.op != null ? ` opacity="${Math.max(e.op, 0.5)}"` : ""}/>`;
      s += txt(mx, my + 10, e.wt, { a: "middle", w: 800, s: 28, c: col, op: e.op != null ? Math.max(e.op, 0.5) : null });
    }
    if (e.cut) {
      const b = 52;
      s += `<rect x="${mx - b / 2}" y="${my - b / 2}" width="${b}" height="${b}" rx="6" fill="${C.l2}"/><path d="M${mx - 12} ${my - 12}L${mx + 12} ${my + 12}M${mx + 12} ${my - 12}L${mx - 12} ${my + 12}" stroke="${C.navy}" stroke-width="6" stroke-linecap="round"/>`;
    }
  }
  for (const [id, n] of Object.entries(N)) {
    const r = n.r || R, st = n.st;
    const own = st === "own", dim = st === "dim", hl = st === "hl";
    const stroke = own ? C.navy : dim ? C.track : hl ? (n.hc || C.l1) : C.navy;
    if (n.ring) s += `<circle cx="${n.x}" cy="${n.y}" r="${r + 18}" fill="none" stroke="${n.ring}" stroke-width="8"/>`;
    s += `<circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${own ? C.navy : (n.fill || o.bg || C.bg)}" stroke="${stroke}" stroke-width="${hl ? 10 : (n.sw || 7)}"/>`;
    if (n.icon) s += icon(n.icon, n.x, n.y, r * 1.05, own ? "#fff" : dim ? C.soft : C.navy);
    if (n.letter) s += txt(n.x, n.y + r * 0.36, n.letter, { a: "middle", w: 800, s: r * 0.95, c: own ? "#fff" : C.navy });
    if (n.l) {
      const lp = n.lp || "b", ls = n.ls || 26, col = dim ? C.soft : C.navy;
      if (lp === "b") { s += txt(n.x, n.y + r + ls + 8 + (n.lo || 0), n.l, { a: "middle", w: 800, s: ls, c: col }); if (n.s) s += txt(n.x, n.y + r + ls + 38, n.s, { a: "middle", s: 21, c: C.soft }); }
      if (lp === "t") { s += txt(n.x, n.y - r - (n.s ? 44 : 16), n.l, { a: "middle", w: 800, s: ls, c: col }); if (n.s) s += txt(n.x, n.y - r - 16, n.s, { a: "middle", s: 21, c: C.soft }); }
      if (lp === "l" || lp === "r") { const a = lp === "l" ? "end" : "start", xx = lp === "l" ? n.x - r - 16 : n.x + r + 16; s += txt(xx, n.y + (n.s ? -2 : 9), n.l, { a, w: 800, s: ls, c: col }); if (n.s) s += txt(xx, n.y + 26, n.s, { a, s: 21, c: C.soft }); }
    }
    if (n.badge) {
      const b = n.badge, p = b.pos || "tr";
      if (b.bullet) { const dn = n.lp === "t"; const bx = n.x + r * 0.95, by = dn ? n.y + r * 0.95 : n.y - r * 0.95; s += bullet(bx, by, 22, b.color, b.t, b.dark); }
      else {
        const pos = { t: [n.x, n.y - r - 22, "middle"], l: [n.x - r - 22, n.y + 12, "end"], r: [n.x + r + 22, n.y + 12, "start"], b: [n.x, n.y + r + 44, "middle"] }[p];
        s += `<text x="${pos[0]}" y="${pos[1]}" text-anchor="${pos[2]}" font-family="${FM}" font-weight="600" font-size="36">${b.runs.map(([t, c, strike]) => `<tspan fill="${c}"${strike ? ` text-decoration="line-through"` : ""}>${esc(t)}</tspan>`).join("")}</text>`;
      }
    }
  }
  return s;
}
const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------------- grafos de ejemplo ----------------
const METRO = {
  nor: { x: 180, y: 340, l: "Norte", lp: "t" }, mer: { x: 180, y: 760, l: "Mercado" },
  pla: { x: 420, y: 550, l: "Plaza", lp: "l" }, uni: { x: 700, y: 340, l: "Universidad", lp: "t" },
  cat: { x: 700, y: 760, l: "Catedral" }, hos: { x: 940, y: 550, l: "Hospital", lp: "r" },
  est: { x: 1120, y: 340, l: "Estadio", lp: "t" },
};
const METRO_E = [["mer", "pla", "l1"], ["pla", "uni", "l1"], ["uni", "est", "l1"], ["nor", "pla", "l3"], ["pla", "cat", "l3"], ["cat", "hos", "l3"], ["hos", "est", "l3"], ["nor", "uni", "l4"]];

const VES = {
  I: { x: 150, y: 560, icon: "user", l: "Iván", s: "cajero" },
  T: { x: 400, y: 380, icon: "pc", l: "TABLET-CAJA", lp: "t" },
  P: { x: 400, y: 740, icon: "user", l: "Pablo", s: "encargado" },
  N: { x: 700, y: 380, icon: "user", l: "Nora", s: "informática", lp: "t" },
  G: { x: 610, y: 740, icon: "group", l: "Encargados" },
  S: { x: 820, y: 740, icon: "server", l: "SRV-PEDIDOS" },
  K: { x: 1030, y: 740, icon: "svc", l: "svc_horarios" },
  D: { x: 1030, y: 380, icon: "group", l: "Domain Admins", lp: "t" },
};
const VES_E = [["I", "T", 4], ["I", "P", 1], ["T", "N", 6], ["P", "N", 9], ["N", "D", 5], ["P", "G", 1], ["G", "S", 2], ["S", "K", 1], ["K", "D", 2]];
const DIST = { I: 0, T: 1, P: 1, N: 2, G: 2, D: 3, S: 3, K: 4 };
const LAYER = [C.navy, C.l1, C.l3, C.l4];

// Grafo «al estilo de BloodHound» (58 nodos). Generado con tools/bh_grafo.mjs (semilla 7); la ruta más corta (BFS) es única.
const BH = { bg: "#1b1d21", field: "#2b2f36", edge: "#5d6472", label: "#a7aebb", u: "#17e625", g: "#dbe617", c: "#e67873", d: "#17e6b9" };
const BH_N = {lucia:["u","LUCIA.R",215,575],da:["g","DOMAIN ADMINS",1395,545],reparto:["g","REPARTO",345,545],pcrep2:["c","PC-REPARTO-02",485,585],oscar:["u","OSCAR.M",625,540],soporte:["g","SOPORTE",770,585],admsrv:["g","ADMIN-SERVIDORES",915,540],srvbak:["c","SRV-BACKUP",1065,585],ruiz:["u","ADM.RUIZ",1225,545],vpn:["g","VPN-EXTERNOS",330,790],srvimp:["c","SRV-IMPRESION",1105,800],garcia:["u","ADM.GARCIA",1290,745],du:["g","DOMAIN USERS",800,360],dom:["d","VESUBIO.LOCAL",1400,340],dc01:["c","DC01",1450,452],admdc:["u","ADM.DC",1423,396],admeq:["g","ADMIN-EQUIPOS",848,484],cocina:["g","COCINA",1190,660],caja:["g","CAJA",1016,417],oficina:["g","OFICINA",816,815],encarg:["g","ENCARGADOS",870,428],rrhh:["g","RRHH",520,700],srvped:["c","SRV-PEDIDOS",915,634],srvcor:["c","SRV-CORREO",880,690],ana:["u","ANA.P",280,378],beto:["u","BETO.S",228,446],carla:["u","CARLA.V",368,436],dani:["u","DANI.F",528,525],elena:["u","ELENA.G",1385,744],fede:["u","FEDE.L",1300,640],gema:["u","GEMA.T",1293,801],hugo:["u","HUGO.B",1420,690],ines:["u","INES.C",1010,700],jose:["u","JOSE.A",1087,305],kike:["u","KIKE.N",966,484],laura:["u","LAURA.D",904,372],mario:["u","MARIO.E",1163,305],nuria:["u","NURIA.O",735,815],olga:["u","OLGA.H",784,756],pepe:["u","PEPE.J",724,688],rosa:["u","ROSA.K",550,815],sara:["u","SARA.Q",720,469],teo:["u","TEO.U",761,305],vero:["u","VERO.W",659,596],xavi:["u","XAVI.Y",190,700],zoe:["u","ZOE.I",330,650],yago:["u","YAGO.Z",744,529],pcreparto01:["c","PC-REPARTO-01",319,305],pccocina01:["c","PC-COCINA-01",1440,800],pccocina02:["c","PC-COCINA-02",1400,634],pccaja01:["c","PC-CAJA-01",999,361],pccaja02:["c","PC-CAJA-02",1108,383],pccaja03:["c","PC-CAJA-03",963,305],pcofi01:["c","PC-OFI-01",684,744],pcofi02:["c","PC-OFI-02",638,676],portatilenc01:["c","PORTATIL-ENC-01",606,454],portatilenc02:["c","PORTATIL-ENC-02",652,305],pcrrhh01:["c","PC-RRHH-01",640,800]};
const BH_E = [["lucia","vpn","MemberOf"],["vpn","srvimp","AdminTo"],["srvimp","garcia","HasSession"],["garcia","da","MemberOf"],["lucia","reparto","MemberOf"],["reparto","pcrep2","CanRDP"],["pcrep2","oscar","HasSession"],["oscar","soporte","MemberOf"],["soporte","admsrv","AddMember"],["admsrv","srvbak","AdminTo"],["srvbak","ruiz","HasSession"],["ruiz","da","MemberOf"],["ana","reparto","MemberOf"],["ana","du","MemberOf"],["beto","reparto","MemberOf"],["beto","du","MemberOf"],["carla","reparto","MemberOf"],["carla","du","MemberOf"],["dani","reparto","MemberOf"],["dani","du","MemberOf"],["elena","cocina","MemberOf"],["elena","du","MemberOf"],["fede","cocina","MemberOf"],["fede","du","MemberOf"],["gema","cocina","MemberOf"],["gema","du","MemberOf"],["hugo","cocina","MemberOf"],["hugo","du","MemberOf"],["ines","cocina","MemberOf"],["ines","du","MemberOf"],["jose","caja","MemberOf"],["jose","du","MemberOf"],["kike","caja","MemberOf"],["kike","du","MemberOf"],["laura","caja","MemberOf"],["laura","du","MemberOf"],["mario","caja","MemberOf"],["mario","du","MemberOf"],["nuria","oficina","MemberOf"],["nuria","du","MemberOf"],["olga","oficina","MemberOf"],["olga","du","MemberOf"],["pepe","oficina","MemberOf"],["pepe","du","MemberOf"],["rosa","oficina","MemberOf"],["rosa","du","MemberOf"],["sara","encarg","MemberOf"],["sara","du","MemberOf"],["teo","encarg","MemberOf"],["teo","du","MemberOf"],["vero","encarg","MemberOf"],["vero","du","MemberOf"],["xavi","rrhh","MemberOf"],["xavi","du","MemberOf"],["zoe","rrhh","MemberOf"],["zoe","du","MemberOf"],["yago","soporte","MemberOf"],["yago","du","MemberOf"],["lucia","du","MemberOf"],["oscar","du","MemberOf"],["ruiz","du","MemberOf"],["garcia","du","MemberOf"],["admdc","du","MemberOf"],["ruiz","admsrv","MemberOf"],["admdc","da","MemberOf"],["yago","admeq","MemberOf"],["teo","admeq","MemberOf"],["admeq","pcreparto01","AdminTo"],["admeq","pccocina01","AdminTo"],["admeq","pccocina02","AdminTo"],["admeq","pccaja01","AdminTo"],["admeq","pccaja02","AdminTo"],["admeq","pccaja03","AdminTo"],["admeq","pcofi01","AdminTo"],["admeq","pcofi02","AdminTo"],["admeq","portatilenc01","AdminTo"],["admeq","portatilenc02","AdminTo"],["admeq","pcrrhh01","AdminTo"],["admeq","pcrep2","AdminTo"],["pcreparto01","ana","HasSession"],["pcreparto01","carla","HasSession"],["pccocina01","elena","HasSession"],["pccocina01","gema","HasSession"],["pccocina02","fede","HasSession"],["pccocina02","hugo","HasSession"],["pccaja01","jose","HasSession"],["pccaja01","laura","HasSession"],["pccaja02","kike","HasSession"],["pccaja02","mario","HasSession"],["pccaja03","laura","HasSession"],["pccaja03","jose","HasSession"],["pcofi01","nuria","HasSession"],["pcofi01","pepe","HasSession"],["pcofi02","olga","HasSession"],["pcofi02","rosa","HasSession"],["portatilenc01","sara","HasSession"],["portatilenc01","vero","HasSession"],["portatilenc02","teo","HasSession"],["portatilenc02","sara","HasSession"],["pcrrhh01","xavi","HasSession"],["caja","pccaja01","CanRDP"],["caja","pccaja02","CanRDP"],["cocina","pccocina02","CanRDP"],["oficina","pcofi01","CanRDP"],["pcofi02","sara","HasSession"],["portatilenc01","yago","HasSession"],["pcrrhh01","nuria","HasSession"],["admsrv","srvped","AdminTo"],["admsrv","srvcor","AdminTo"],["srvped","kike","HasSession"],["srvcor","olga","HasSession"],["srvcor","yago","HasSession"],["dc01","admdc","HasSession"],["da","dc01","AdminTo"],["da","dom","GenericAll"],["admdc","dom","DCSync"],["encarg","caja","AddMember"],["encarg","cocina","AddMember"],["rrhh","vero","ForceChangePassword"],["rrhh","pepe","ForceChangePassword"],["soporte","kike","ForceChangePassword"],["soporte","laura","ForceChangePassword"],["soporte","dani","ForceChangePassword"],["oficina","srvped","CanRDP"],["pepe","encarg","GenericWrite"],["ines","srvcor","CanRDP"],["pcrep2","carla","HasSession"]];
const BH_SHORT = ["lucia","vpn","srvimp","garcia","da"], BH_EYE = ["lucia","reparto","pcrep2","oscar","soporte","admsrv","srvbak","ruiz","da"];

// ---------------- renderizadores ----------------
const R = {
  cover() {
    let s = "";
    const seg = (d, col) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<g transform="translate(110 0)">`;
    s += seg("M160 520 H460", C.l1) + seg("M460 520 H760", C.l2) + seg("M760 520 H1060", C.l3);
    s += seg("M1060 520 H1250 Q1320 520 1320 590 V700 Q1320 770 1250 770 H1060", C.l4);
    s += seg("M1060 770 H760", C.l5) + seg("M760 770 H440", C.l6 || C.navy);
    const st = [[160, 520, "1", C.l1, "Por qué importa", "t"], [460, 520, "2", C.l2, "Ciberseguridad", "t", true], [760, 520, "3", C.l3, "Qué es un grafo", "t"],
      [1060, 520, "4", C.l4, "La empresa", "t"], [1060, 770, "5", C.l5, "Tres ideas", "b"], [760, 770, "6", C.navy, "Antes de jugar", "b"]];
    for (const [x, y, n, col, l, p, dark] of st) {
      s += `<circle cx="${x}" cy="${y}" r="34" fill="#fff" stroke="${C.navy}" stroke-width="8"/>` + bullet(x, y, 22, col, n, dark);
      s += txt(x, p === "t" ? y - 58 : y + 84, l, { a: "middle", w: 800, s: 30 });
    }
    s += `<rect x="330" y="738" width="150" height="64" rx="32" fill="${C.navy}"/>`;
    s += txt(405, 852, "Operación Cervantes", { a: "middle", w: 800, s: 34 }) + "</g>";
    return svg(s, "Plano de metro con las seis partes de la charla, que termina en la estación Operación Cervantes");
  },

  hook(k) {
    let s = txt(800, 300, "Lo que imaginamos", { ff: FM, s: 22, c: C.soft });
    s += graph({ a: { x: 840, y: 390, r: 24, l: "Fuera", ls: 24 }, b: { x: 1490, y: 390, r: 24, l: "Dentro", ls: 24 } },
      [{ f: "a", t: "b", color: C.track, w: 8, dash: "18 14", cut: true, label: "atacar el servidor de frente", ly: 360, lc: C.soft }]);
    s += txt(800, 580, "Lo que pasa de verdad", { ff: FM, s: 22, c: C.soft });
    if (k >= 1) {
      const N = { a: { x: 840, l: "Fuera" }, c1: { x: 1002, l: "correo" }, c2: { x: 1165, l: "contraseña" }, c3: { x: 1327, l: "permiso" }, b: { x: 1490, l: "Dentro", st: "own" } };
      for (const n of Object.values(N)) { n.y = 670; n.r = 24; n.ls = 24; }
      s += graph(N, [["a", "c1"], ["c1", "c2"], ["c2", "c3"], ["c3", "b"]].map(([f, t]) => ({ f, t, color: C.l1, w: 8 })));
    }
    return svg(s, "Entrar de frente frente a una cadena de pasos pequeños");
  },

  target(k) {
    const N = {
      a: { x: 170, y: 390, icon: "user", l: "Atacantes" },
      b: { x: 502, y: 390, icon: "group", l: "Climatización", s: "proveedor de Target" },
      c: { x: 835, y: 390, icon: "server", l: "Portal", s: "de proveedores" },
      d: { x: 1167, y: 390, icon: "server", l: "Red interna", s: "de Target" },
      e: { x: 1490, y: 390, icon: "pc", l: "Cajas", s: "registradoras" },
    };
    const ids = Object.keys(N), labels = ["phishing", "su contraseña", "salto al interior", "malware"];
    ids.forEach((id, i) => { if (i > 0 && k >= i) N[id].st = i === 4 ? "own" : "hl"; });
    const E = labels.map((l, i) => ({ f: ids[i], t: ids[i + 1], color: k > i ? C.l1 : C.track, w: k > i ? 9 : 5, dash: k > i ? null : "4 12", label: k > i ? l : null, lc: C.l1, ly: 350 }));
    return svg(graph(N, E, { r: 40 }), "Cadena del ataque a Target en 2013");
  },

  lambert() {
    const N = { a: { x: 640, y: 780, st: "own", r: 20 }, b: { x: 730, y: 640, r: 20 }, c: { x: 850, y: 770, r: 20 }, d: { x: 900, y: 610, r: 20 }, e: { x: 1020, y: 720, r: 20 } };
    const E = [{ f: "a", t: "b", color: C.l1, w: 7 }, { f: "b", t: "d", color: C.l1, w: 7 }, { f: "d", t: "e", color: C.l1, w: 7 },
      { f: "a", t: "c", color: C.track, w: 5 }, { f: "c", t: "d", color: C.track, w: 5 }, { f: "b", t: "c", color: C.track, w: 5 }];
    return svg(graph(N, E), "Cinco elementos conectados en un grafo, con un camino destacado");
  },

  metro(k) {
    const N = clone(METRO);
    for (const n of Object.values(N)) { n.r = 20; n.sw = 8; }
    if (k >= 1) N.pla.ring = C.l2;
    const E = METRO_E.map(([f, t, l]) => ({ f, t, color: C[l], w: 14, arrow: false, halo: k >= 2 && f === "pla" && t === "uni" ? C.l2 : null }));
    return svg(graph(N, E), "Plano de metro: estaciones unidas por tramos");
  },

  camino(k) {
    const N = clone(METRO);
    const p3 = ["mer-pla", "pla-uni", "uni-est"], p4 = ["mer-pla", "pla-cat", "cat-hos", "hos-est"];
    const onN = new Set(["mer", "pla", "uni", "est", ...(k >= 2 ? ["cat", "hos"] : [])]);
    for (const [id, n] of Object.entries(N)) { n.r = 20; n.sw = 8; if (k >= 1 && !onN.has(id)) n.st = "dim"; }
    if (k >= 1) N.mer.st = "own";
    let s = graph(N, METRO_E.map(([f, t, l]) => {
      const key = f + "-" + t, on = k === 0 || p3.includes(key) || (k >= 2 && p4.includes(key));
      return { f, t, arrow: false, w: 14, color: on ? C[l] : C.track, op: on ? 1 : 0.6 };
    }));
    const hop = (path, col, dark) => path.forEach((key, i) => { const [f, t] = key.split("-"); const a = METRO[f], b = METRO[t]; s += bullet((a.x + b.x) / 2, (a.y + b.y) / 2, 22, col, String(i + 1), dark); });
    if (k >= 2) p4.slice(1).forEach((key, i) => { const [f, t] = key.split("-"); const a = METRO[f], b = METRO[t]; s += bullet((a.x + b.x) / 2, (a.y + b.y) / 2, 22, C.l3, String(i + 2)); }); // el primer tramo es común
    if (k >= 1) hop(p3, C.l1);
    return svg(s, "Dos caminos de Mercado a Estadio: 3 y 4 saltos");
  },

  direccion(k) {
    let s = graph({ a: { x: 260, y: 400, icon: "user", l: "Sara" }, b: { x: 620, y: 400, icon: "user", l: "Hugo" } },
      [{ f: "a", t: "b", arrow: false, w: 7, label: "amigos", ly: 375 }], { bg: C.surface });
    if (k >= 1) s += graph({ a: { x: 980, y: 400, icon: "user", l: "Sara" }, b: { x: 1340, y: 400, icon: "user", l: "Hugo" } },
      [{ f: "a", t: "b", w: 7, color: C.l1, label: "sigue a", lc: C.l1, ly: 375 }], { bg: C.surface });
    return svg(s, "Relación sin dirección y relación con dirección");
  },

  flechas(k) {
    const N = {
      ire: { x: 170, y: 600, icon: "user", l: "Iván", s: "cajero" },
      pab: { x: 580, y: 360, icon: "user", l: "Pablo", s: "encargado", lp: "t" },
      nor: { x: 580, y: 720, icon: "user", l: "Nora", s: "informática" },
      enc: { x: 1000, y: 360, icon: "group", l: "Encargados", s: "grupo", lp: "t" },
      srv: { x: 1420, y: 360, icon: "server", l: "SRV-PEDIDOS", s: "servidor", lp: "t" },
      svc: { x: 1420, y: 720, icon: "svc", l: "svc_horarios", s: "cuenta de servicio" },
    };
    const E = [
      { f: "ire", t: "pab", label: "conoce la contraseña de", lx: 340, ly: 440, la: "end" },
      { f: "pab", t: "enc", label: "es miembro de", ly: 410 },
      { f: "enc", t: "srv", label: "es administrador de", ly: 410 },
      { f: "srv", t: "svc", label: "tiene una sesión abierta de", lx: 1390, ly: 550, la: "end" },
      { f: "nor", t: "pab", label: "puede cambiar la contraseña de", lx: 610, ly: 550, la: "start" },
    ].slice(0, k).map((e, i, a) => ({ ...e, w: 7, color: i === a.length - 1 ? C.l1 : C.navy, lc: i === a.length - 1 ? C.l1 : C.navy }));
    return svg(graph(N, E), "Grafo de una pizzería con flechas etiquetadas");
  },

  bloodhound(k) {
    const N = {
      u: { x: 870, y: 600, icon: "user", l: "USUARIO", ls: 20, st: "own" },
      p: { x: 1060, y: 460, icon: "pc", l: "EQUIPO-07", ls: 20 },
      g: { x: 1250, y: 460, icon: "group", l: "GRUPO-IT", ls: 20 },
      d: { x: 1420, y: 600, icon: "group", l: "DOMAIN ADMINS", ls: 20 },
      a: { x: 1060, y: 730, icon: "user", l: "ADMIN-2", ls: 20, st: "dim" },
      v: { x: 1250, y: 730, icon: "server", l: "SERVIDOR", ls: 20, st: "dim" },
    };
    const on = k >= 1;
    const E = [
      { f: "u", t: "p", label: "AdminTo", lx: 950, ly: 500, la: "end" }, { f: "p", t: "g", label: "HasSession", ly: 435 },
      { f: "g", t: "d", label: "MemberOf", lx: 1350, ly: 500, la: "start" },
    ].map((e) => ({ ...e, color: on ? C.l1 : C.navy, w: on ? 8 : 5, ls: 20, lf: FM, lc: on ? C.l1 : C.soft }))
      .concat([{ f: "u", t: "a", color: C.track, w: 5 }, { f: "a", t: "v", color: C.track, w: 5 }, { f: "v", t: "d", color: C.track, w: 5 }]);
    return svg(graph(N, E, { r: 30, bg: C.surface }), "Esquema al estilo de BloodHound con la ruta más corta a Domain Admins");
  },

  // Grafo grande «al estilo de BloodHound» (datos en BH_N/BH_E, generados aparte). Paso 0: el grafo;
  // 1: el camino que parece directo (8 saltos); 2: la ruta más corta (4 saltos), animada.
  bhreal(k) {
    const P = (id) => { const [t, l, x, y] = BH_N[id]; return { id, t, l, x, y, r: id === "da" ? 24 : id === "lucia" ? 20 : t === "g" || t === "d" ? 17 : 15 }; };
    const kind = (f, t) => BH_E.find((e) => e[0] === f && e[1] === t)[2];
    const pairs = (seq) => seq.slice(0, -1).map((f, i) => [f, seq[i + 1]]);
    const edge = (f, t, o = {}) => {
      const a = P(f), b = P(t), w = o.w || 1.6, col = o.col || BH.edge, hs = w > 2 ? 15 : 8;
      const L = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
      const x1 = a.x + ux * (a.r + 4), y1 = a.y + uy * (a.r + 4), x2 = b.x - ux * (b.r + 4), y2 = b.y - uy * (b.r + 4);
      const ex = x2 - ux * hs * 0.8, ey = y2 - uy * hs * 0.8, hw = hs * 0.55;
      const anim = o.delay != null ? ` class="bh-draw" pathLength="1" style="animation-delay:${o.delay}s;--d:${o.dur || 0.5}s"` : "";
      let s = `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"${anim}/>`;
      const head = `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${(x2 - ux * hs - uy * hw).toFixed(1)},${(y2 - uy * hs + ux * hw).toFixed(1)} ${(x2 - ux * hs + uy * hw).toFixed(1)},${(y2 - uy * hs - ux * hw).toFixed(1)}" fill="${col}"/>`;
      s += o.delay != null ? `<g class="bh-pop" style="animation-delay:${o.delay + (o.dur || 0.5)}s">${head}</g>` : head;
      if (o.label) {
        // a un lado de la flecha: el que quede más lejos de los nombres de los nodos de la ruta
        const far = (x, y) => Math.min(...o.avoid.map((id) => { const q = P(id); return Math.hypot(q.x - x, q.y + q.r + 16 - y); }));
        const [mx, my] = [1, -1].map((sg) => [(a.x + b.x) / 2 - uy * 22 * sg, (a.y + b.y) / 2 + ux * 22 * sg + 6]).sort((p, q) => far(...q) - far(...p))[0];
        const lab = txt(mx, my, o.label, { a: "middle", ff: FM, s: 19, w: 600, c: "#fff", halo: BH.bg });
        s += o.delay != null ? `<g class="bh-pop" style="animation-delay:${o.delay + (o.dur || 0.5)}s">${lab}</g>` : lab;
      }
      return s;
    };
    const node = (id, o = {}) => {
      const n = P(id), big = id === "lucia" || id === "da", ic = n.t === "u" ? "user" : n.t === "g" ? "group" : n.t === "d" ? "shield" : /^(SRV|DC)/.test(n.l) ? "server" : "pc";
      let s = big ? `<circle cx="${n.x}" cy="${n.y}" r="${n.r + 9}" fill="none" stroke="#fff" stroke-width="3"/>` : "";
      s += `<circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="${BH[n.t]}" stroke="${BH.bg}" stroke-width="2"/>` + icon(ic, n.x, n.y, n.r * 1.15, BH.bg, 2.4);
      s += txt(n.x, n.y + n.r + (big ? 34 : 20), n.l, { a: "middle", s: big ? 22 : o.hot ? 18 : 15, w: big || o.hot ? 800 : 600, c: big || o.hot ? "#fff" : BH.label, halo: BH.bg });
      return o.delay != null ? `<g class="bh-pop" style="animation-delay:${o.delay}s">${s}</g>` : s;
    };
    const EYE = pairs(BH_EYE), SHORT = pairs(BH_SHORT), onEye = new Set(BH_EYE), onShort = new Set(BH_SHORT);

    let s = `<rect x="100" y="200" width="1400" height="660" rx="12" fill="${BH.bg}"/>`;
    s += `<rect x="124" y="218" width="430" height="40" rx="6" fill="${BH.field}"/>` + txt(140, 245, "Inicio", { ff: FM, s: 17, c: BH.label, w: 500 }) + txt(220, 245, "LUCIA.R@VESUBIO.LOCAL", { ff: FM, s: 17, c: "#fff", w: 600 });
    s += `<rect x="566" y="218" width="500" height="40" rx="6" fill="${BH.field}"/>` + txt(582, 245, "Destino", { ff: FM, s: 17, c: BH.label, w: 500 }) + txt(672, 245, "DOMAIN ADMINS@VESUBIO.LOCAL", { ff: FM, s: 17, c: "#fff", w: 600 });
    if (k === 0) s += lines(1476, 236, ["58 nodos · 127 relaciones"], { a: "end", ff: FM, s: 15, c: BH.label, w: 500 }, 22);
    if (k === 1) s += txt(1476, 250, "A ojo: 8 saltos", { a: "end", s: 30, w: 800, c: C.l2 });
    if (k === 2) s += `<g class="bh-pop" style="animation-delay:2.9s">${txt(1476, 250, "Ruta más corta: 4 saltos", { a: "end", s: 30, w: 800, c: "#ff4d6a" })}</g>`;

    // fondo: todo el grafo; se apaga en los pasos 1 y 2
    let base = BH_E.map(([f, t]) => edge(f, t)).join("") + Object.keys(BH_N).map((id) => node(id)).join("");
    const op = [1, 0.38, 0.13][k], from = [1, 1, 0.38][k];
    s += k ? `<g class="bh-dim" opacity="${op}" style="--from:${from};--to:${op}">${base}</g>` : base;

    if (k === 1) {
      s += EYE.map(([f, t], i) => edge(f, t, { w: 6, col: C.l2, delay: 0.4 + i * 0.35, dur: 0.35 })).join("");
      s += BH_EYE.map((id, i) => node(id, { hot: true, delay: i ? 0.4 + i * 0.35 : 0 })).join("");
    }
    if (k === 2) {
      s += `<g opacity="0.3">${EYE.map(([f, t]) => edge(f, t, { w: 5, col: C.l2 })).join("")}</g>`;
      s += SHORT.map(([f, t], i) => edge(f, t, { w: 7, col: "#ff4d6a", label: kind(f, t), avoid: BH_SHORT, delay: 0.5 + i * 0.6, dur: 0.6 })).join("");
      s += BH_SHORT.map((id, i) => node(id, { hot: true, delay: i ? 0.5 + i * 0.6 : 0 })).join("");
      s += BH_EYE.filter((id) => !onShort.has(id)).map((id) => `<g opacity="0.45">${node(id)}</g>`).join("");
    }
    return svg(s, ["Grafo de 58 nodos al estilo de BloodHound, de Lucía a Domain Admins", "El camino que parece directo: 8 saltos", "La ruta más corta: 4 saltos, por VPN-EXTERNOS, SRV-IMPRESION y ADM.GARCIA"][k]);
  },

  bfs(k) {
    const N = clone(VES);
    for (const [id, n] of Object.entries(N)) {
      if (DIST[id] === 0) n.st = "own";
      else if (DIST[id] <= k) { n.st = "hl"; n.hc = LAYER[DIST[id]]; n.badge = { bullet: true, color: LAYER[DIST[id]], t: String(DIST[id]) }; }
      else n.st = "dim";
    }
    const E = VES_E.map(([f, t]) => {
      const tree = DIST[t] === DIST[f] + 1 && DIST[t] <= k, path = k === 3 && ["I-T", "T-N", "N-D"].includes(f + "-" + t);
      return { f, t, color: tree ? LAYER[DIST[t]] : C.track, w: path ? 14 : tree ? 9 : 6 };
    });
    let s = graph(N, E);
    const P = [["Capa 0", ["Empezamos en Iván.", "Todavía no hemos", "dado ningún salto."]],
      ["Capa 1", ["Con un salto llego", "a la tablet y a Pablo."]],
      ["Capa 2", ["Lo nuevo desde la capa 1:", "Nora y el grupo", "Encargados. Lo que ya", "he visto no se repite."]],
      ["Capa 3", ["Aparece Domain Admins.", "El camino más corto", "tiene 3 saltos."]]][k];
    s += bullet(1230, 300, 32, LAYER[k], String(k)) + txt(1280, 318, P[0], { w: 800, s: 50 });
    s += lines(1200, 400, P[1], { s: 30 }, 44);
    s += lines(1200, 760, ["Explorar por capas se llama", "búsqueda en anchura (BFS)."], { s: 24, c: C.soft }, 34);
    return svg(s, `Búsqueda en anchura, capa ${k}`);
  },

  pesos(k) {
    const N = clone(VES); N.I.st = "own";
    const short = ["I-T", "T-N", "N-D"], quiet = ["I-P", "P-G", "G-S", "S-K", "K-D"];
    const E = VES_E.map(([f, t, w]) => {
      const key = f + "-" + t, sh = k >= 1 && short.includes(key), qu = k >= 2 && quiet.includes(key);
      const col = qu ? C.l1 : sh ? C.navy : k >= 1 ? C.track : C.navy;
      return { f, t, wt: w, color: col, wc: qu ? C.l1 : (k >= 1 && !sh ? C.soft : C.navy), w: qu ? 10 : sh ? 9 : 5, dash: sh ? "20 12" : null };
    });
    return svg(graph(N, E), "Grafo con el ruido de cada flecha");
  },

  corte(k) {
    const G = (ox) => ({
      A: { x: ox + 20, y: 520, icon: "user", l: "Atacante", st: "own", lo: 16 },
      M1: { x: ox + 220, y: 340 }, M2: { x: ox + 220, y: 520 }, M3: { x: ox + 220, y: 700 },
      C: { x: ox + 470, y: 520, icon: "server", l: "SRV-CENTRAL", ls: 22, lo: 22 },
      D: { x: ox + 640, y: 520, icon: "group", l: "Domain Admins", lp: "t" },
    });
    const E0 = [["A", "M1"], ["A", "M2"], ["A", "M3"], ["M1", "C"], ["M2", "C"], ["M3", "C"], ["C", "D"]];
    const cutL = ["A-M1", "M1-C", "M3-C"], pathL = ["A-M2", "M2-C", "C-D"];
    let s = graph(G(80), E0.map(([f, t]) => {
      const key = f + "-" + t;
      if (k >= 1 && cutL.includes(key)) return { f, t, color: C.track, w: 6, dash: "14 10", cut: true };
      if (k >= 1 && pathL.includes(key)) return { f, t, color: C.l1, w: 10 };
      return { f, t, w: 6 };
    }), { r: 32 });
    const N2 = G(840); if (k >= 2) N2.C.ring = C.l2;
    s += graph(N2, E0.map(([f, t]) => (k >= 2 && f === "C" ? { f, t, color: C.track, w: 6, dash: "14 10", cut: true } : { f, t, w: 6 })), { r: 32 });
    return svg(s, "Quitar flechas al azar frente a quitar la del punto de estrangulamiento");
  },

  leyenda() {
    const lime = C.lime, ink = "#ffffff", bg = C.game;
    const N = { a: { x: 260, y: 400, icon: "user" }, b: { x: 640, y: 400, icon: "pc" }, c: { x: 1020, y: 400, icon: "user" }, d: { x: 1400, y: 400, icon: "server" } };
    let s = "";
    const seg = (A, B, dash) => { const x1 = A.x + 44, x2 = B.x - 46; return arrow(x1, A.y, x2, B.y, { color: ink, w: 4, dash }); };
    s += seg(N.a, N.b) + seg(N.b, N.c, "16 10") + seg(N.c, N.d, "3 8");
    for (const [id, n] of Object.entries(N)) {
      const own = id === "a" || id === "b";
      s += `<circle cx="${n.x}" cy="${n.y}" r="36" fill="${own ? lime : bg}" stroke="${own ? lime : ink}" stroke-width="3"/>` + icon(n.icon, n.x, n.y, 38, own ? bg : ink, 1.6);
    }
    const lab = (x, t) => txt(x, 360, t, { a: "middle", s: 26, w: 600, c: ink });
    s += lab(450, "explotada") + lab(830, "atacable") + lab(1210, "bloqueada");
    return svg(s, "Leyenda del grafo del juego: flecha continua, discontinua y punteada");
  },
};



// ---------------- Kill Chain (Lockheed Martin, 2011) ----------------
const KC = ["Reconocimiento", "Preparación", "Entrega", "Explotación", "Instalación", "Mando y control", "Acciones"];
const kcX = (i) => 170 + i * 210, KCY = 300;
// map[k-1] = última estación (0-6) alcanzada en el paso k; así un paso puede cubrir varias fases
function kcDraw(k, map, label) {
  const at = (j) => (j < 1 ? -1 : map[Math.min(j, map.length) - 1]);
  const cur = at(k), prev = at(k - 1);
  let s = `<line x1="${kcX(0)}" y1="${KCY}" x2="${kcX(6)}" y2="${KCY}" stroke="${C.track}" stroke-width="18" stroke-linecap="round"/>`;
  if (cur > 0) s += `<line x1="${kcX(0)}" y1="${KCY}" x2="${kcX(cur)}" y2="${KCY}" stroke="${C.l1}" stroke-width="18" stroke-linecap="round"/>`;
  KC.forEach((l, i) => {
    const done = i <= prev, now = i > prev && i <= cur, x = kcX(i);
    s += `<circle cx="${x}" cy="${KCY}" r="30" fill="${done ? C.l1 : "#fff"}" stroke="${done || now ? C.l1 : C.navy}" stroke-width="7"/>`;
    s += txt(x, KCY + 11, String(i + 1), { a: "middle", w: 800, s: 30, c: done ? "#fff" : now ? C.l1 : C.navy });
    s += txt(x, KCY - 58, l, { a: "middle", w: 800, s: 25, c: now ? C.l1 : k >= 1 && i > cur ? C.soft : C.navy });
  });
  if (k >= 1) {
    const from = prev >= 0 ? kcX(prev) : kcX(0) - 120, to = kcX(cur);
    const anim = from === to ? `<animateMotion dur="0.01s" fill="freeze" begin="indefinite" path="M${to},${KCY + 62} H${to}"/>` :
      `<animateMotion dur="${0.6 + 0.3 * (cur - Math.max(prev, 0))}s" fill="freeze" begin="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".3 0 .2 1" path="M${from},${KCY + 62} H${to}"/>`;
    s += `<g><rect x="-34" y="-20" width="68" height="40" rx="14" fill="${C.navy}"/><rect x="14" y="-11" width="12" height="12" rx="2" fill="${C.l2}"/>${anim}</g>`;
  }
  return svg(s, `${label}: paso ${k}`);
}
R.killchain = (k) => kcDraw(k, [0, 1, 2, 3, 4, 5, 6], "Cyber Kill Chain");
R.colonial = (k) => kcDraw(k, [1, 3, 5, 6, 6, 6], "Kill Chain del ataque a Colonial Pipeline");
// ---------------- Kill Chain extendida (Unified Kill Chain simplificada) ----------------
const HOPS = ["Iván", "Pablo", "Encargados", "SRV-PEDIDOS", "svc_horarios", "Domain Admins"];
R.ukc = (k) => {
  const cy = 520, cx = 800, rr = 170, L = cx - rr, Rr = cx + rr, d = rr * 0.7071;
  let s = "";
  const seg = (dd, col) => `<path d="${dd}" fill="none" stroke="${col}" stroke-width="20" stroke-linecap="round"/>`;
  s += seg(`M150 ${cy} H${L}`, C.l1) + `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="${C.l2}" stroke-width="20"/>` + seg(`M${Rr} ${cy} H1440`, C.l4);
  const st = (x, y, l, a, lx, ly) => `<circle cx="${x}" cy="${y}" r="20" fill="#fff" stroke="${C.navy}" stroke-width="7"/>` + txt(lx ?? x, ly ?? y - 40, l, { a: a || "middle", w: 800, s: 24 });
  s += st(180, cy, "Reconocer") + st(320, cy, "Entregar") + st(460, cy, "Explotar");
  s += st(cx - d, cy - d, "Descubrir qué hay", "end", cx - d - 30, cy - d - 18);
  s += st(cx + d, cy - d, "Robar credenciales", "start", cx + d + 30, cy - d - 18);
  s += st(cx + d, cy + d, "Movimiento lateral", "start", cx + d + 30, cy + d + 36);
  s += st(cx - d, cy + d, "Escalar privilegios", "end", cx - d - 30, cy + d + 36);
  s += st(1250, cy, "Robar o cifrar") + `<rect x="1390" y="${cy - 30}" width="100" height="60" rx="30" fill="${C.navy}"/>` + txt(1440, cy + 70, "Objetivo", { a: "middle", w: 800, s: 24 });
  s += txt(320, 300, "1 · Entrar", { a: "middle", w: 800, s: 32, c: C.l1 }) + txt(cx, 300, "2 · Moverse por dentro", { a: "middle", w: 800, s: 32, c: "#b07a00" }) + txt(1300, 300, "3 · Actuar", { a: "middle", w: 800, s: 32, c: C.l4 });
  const loop = `M${L},${cy} A${rr},${rr} 0 1,1 ${Rr},${cy} A${rr},${rr} 0 1,1 ${L},${cy}`;
  const train = (anim) => `<g><rect x="-30" y="-18" width="60" height="36" rx="13" fill="${C.navy}"/><rect x="12" y="-9" width="11" height="11" rx="2" fill="${C.l2}"/>${anim}</g>`;
  if (k === 1) s += train(`<animateMotion dur="1.4s" fill="freeze" begin="indefinite" rotate="auto" path="M150,${cy} H${L}"/>`);
  if (k === 2) s += train(`<animateMotion dur="2.6s" repeatCount="indefinite" begin="indefinite" rotate="auto" path="${loop}"/>`);
  if (k >= 3) s += train(`<animateMotion dur="1.4s" fill="freeze" begin="indefinite" rotate="auto" path="M${Rr},${cy} H1390"/>`);
  s += txt(100, 760, "Saltos dentro de la red", { ff: FM, s: 22, c: C.soft });
  s += `<text class="hoplist" x="100" y="806" font-family="${F}" font-weight="800" font-size="32" fill="${C.navy}"></text>`;
  return svg(s, `Kill Chain extendida, paso ${k}`);
};
const hopHTML = (n) => HOPS.slice(0, n).map((h, i) => `<tspan fill="${i === n - 1 && n > 1 ? C.l1 : C.navy}">${i ? "  →  " : ""}${esc(h)}</tspan>`).join("");
let hopTimer = null;
const AFTER = {
  killchain(st) { st.querySelectorAll("animateMotion").forEach((a) => a.beginElement()); },
  colonial(st) { st.querySelectorAll("animateMotion").forEach((a) => a.beginElement()); },
  ukc(st, k) {
    st.querySelectorAll("animateMotion").forEach((a) => a.beginElement());
    clearInterval(hopTimer);
    const el = st.querySelector(".hoplist");
    const show = (n) => { el.innerHTML = hopHTML(n); };
    if (k < 2) show(k === 1 ? 1 : 0);
    else if (k === 2) { let n = 1; show(n); hopTimer = setInterval(() => { if (n < HOPS.length) show(++n); else clearInterval(hopTimer); }, 2600); }
    else show(HOPS.length);
  },
};
window.ukcFinish = () => { clearInterval(hopTimer); document.querySelectorAll(".stage[data-r=ukc] .hoplist").forEach((el) => { el.innerHTML = hopHTML(HOPS.length); }); };


// ---------------- Una vuelta del círculo (Kill Chain extendida, a cámara lenta) ----------------
const VU = { cx: 330, cy: 450, r: 140 };
const vuPt = (i) => { const a = (-90 + 90 * i) * Math.PI / 180; return [VU.cx + VU.r * Math.cos(a), VU.cy + VU.r * Math.sin(a)]; };
const VU_L = ["Descubrir", "Robar credenciales", "Movimiento lateral", "Escalar privilegios"];
R.vuelta = (k) => {
  let s = `<circle cx="${VU.cx}" cy="${VU.cy}" r="${VU.r}" fill="none" stroke="${C.l2}" stroke-width="20"/>`;
  const cur = k >= 1 && k <= 4 ? k - 1 : -1;
  for (let i = 0; i < 4; i++) {
    const [x, y] = vuPt(i), on = i === cur, done = k >= 5 || (cur >= 0 && i < cur);
    s += `<circle cx="${x}" cy="${y}" r="30" fill="${done ? C.l1 : "#fff"}" stroke="${on || done ? C.l1 : C.navy}" stroke-width="7"/>`;
    s += txt(x, y + 11, String(i + 1), { a: "middle", w: 800, s: 30, c: done ? "#fff" : on ? C.l1 : C.navy });
    const ly = 690 + i * 46;
    s += bullet(132, ly - 9, 18, on || done ? C.l1 : C.track, String(i + 1)) + txt(166, ly, VU_L[i], { w: on ? 800 : 600, s: 27, c: on ? C.l1 : C.navy });
  }
  const who = k >= 3 && k <= 4 ? "Pablo" : k >= 5 ? "…" : "Iván";
  s += txt(VU.cx, VU.cy - 8, "ahora soy", { a: "middle", s: 22, c: C.soft }) + txt(VU.cx, VU.cy + 30, who, { a: "middle", w: 800, s: 36, c: C.l1 });
  const train = (anim) => `<g><rect x="-30" y="-18" width="60" height="36" rx="13" fill="${C.navy}"/><rect x="12" y="-9" width="11" height="11" rx="2" fill="${C.l2}"/>${anim}</g>`;
  const arc = (a, b) => { const [x1, y1] = vuPt(a), [x2, y2] = vuPt(b); return `M${x1},${y1} A${VU.r},${VU.r} 0 0,1 ${x2},${y2}`; };
  if (k >= 1 && k <= 4) s += train(`<animateMotion dur="1s" fill="freeze" begin="indefinite" rotate="auto" path="${arc((k + 2) % 4, k - 1)}"/>`);
  if (k >= 5) { const [wx, wy] = vuPt(3), [ex, ey] = vuPt(1); s += train(`<animateMotion dur="1.6s" repeatCount="indefinite" begin="indefinite" rotate="auto" path="M${wx},${wy} A${VU.r},${VU.r} 0 1,1 ${ex},${ey} A${VU.r},${VU.r} 0 1,1 ${wx},${wy}"/>`); }
  return svg(s, `Una vuelta del círculo, paso ${k}`);
};
AFTER.vuelta = (st) => st.querySelectorAll("animateMotion").forEach((a) => a.beginElement());


// ---------------- Vulnerabilidad simulada: cambiar la dirección (control de acceso roto) ----------------
R.web = (k) => {
  const typed = (v) => `<span class="typed" style="--n:${v.length}">${esc(v)}</span>`;
  const id = k === 0 ? "1041" : k === 1 ? typed("1042") : "1042";
  const rol = k >= 2 ? (k === 2 ? typed("admin") : "admin") : "cliente";
  const url = `<span class="dim">https://</span>vesubio.example/pedido?id=<b class="${k === 1 ? "chg" : ""}">${id}</b>&amp;rol=<b class="${k === 2 ? "chg" : ""}">${rol}</b>`;
  let page;
  if (k === 0) page = `<div class="pg"><p class="h">Mi pedido nº 1041</p><dl><dt>Cliente</dt><dd>Tú</dd><dt>Pedido</dt><dd>2 pizzas margarita</dd><dt>Total</dt><dd>18,50 €</dd><dt>Estado</dt><dd>En el horno</dd></dl></div>`;
  else if (k === 1) page = `<div class="pg late"><p class="h">Pedido nº 1042</p><dl><dt>Cliente</dt><dd class="leak2">Carmen R.</dd><dt>Dirección</dt><dd class="leak2">C/ del Olmo 12, 3.º B</dd><dt>Teléfono</dt><dd class="leak2">6•• ••• 214</dd><dt>Pedido</dt><dd>1 pizza cuatro quesos</dd></dl><p class="warn2">Este pedido no es tuyo… y la web te lo enseña.</p></div>`;
  else page = `<div class="pg admin late"><p class="h">Panel de administración</p><table><tr><th>Pedido</th><th>Cliente</th><th>Teléfono</th><th>Total</th></tr><tr><td>1040</td><td>Luis P.</td><td>6•• ••• 781</td><td>22,00 €</td></tr><tr><td>1041</td><td>Tú</td><td>6•• ••• 102</td><td>18,50 €</td></tr><tr><td>1042</td><td>Carmen R.</td><td>6•• ••• 214</td><td>11,90 €</td></tr><tr><td>1043</td><td>Andrés M.</td><td>6•• ••• 655</td><td>31,20 €</td></tr></table><div class="btns"><span>Cambiar precios</span><span>Exportar todos los clientes</span></div><p class="warn2">Sin pedir ninguna contraseña.</p></div>`;
  const side = [
    ["1", "Entramos como un cliente cualquiera y vemos nuestro pedido.", "Fijaos en la dirección: lleva un número de pedido y nuestro «rol»."],
    ["2", "Cambiamos 1041 por 1042…", "…y la web nos enseña el pedido de otra persona, con su dirección y su teléfono."],
    ["3", "Cambiamos «cliente» por «admin»…", "…y la web nos trata como administradores."],
    ["!", "El fallo: la web se fía de lo que dice la dirección.", "No comprueba en el servidor quién eres ni qué puedes ver."],
  ][Math.min(k, 3)];
  return `<div class="browser"><div class="bbar"><i></i><i></i><i></i><div class="url">${url}</div></div>${page}</div>
    <div class="wside"><span class="bul" style="--c:${k === 3 ? C.l1 : C.navy}">${side[0]}</span><p class="a">${side[1]}</p><p class="b">${side[2]}</p></div>`;
};

// ---------------- apertura: terminal que escribe solo ----------------
// Simulación inventada (Pizzerías Vesubio). Empieza al entrar en la diapositiva; la flecha → abre el escritorio remoto.
const TERM = [
  { cmd: "grep vesubio filtracion-2025.txt" },
  { out: "ivan.martin@vesubio.example : Verano2024!", c: "warn" },
  { cmd: "nmap -p 3389 --open 10.20.0.0/24" },
  { out: "Nmap scan report for TABLET-CAJA (10.20.0.23)", c: "plain" },
  { out: "PORT     STATE SERVICE", c: "dim" },
  { out: "3389/tcp open  ms-wbt-server      ← escritorio remoto", c: "plain" },
  { cmd: "xfreerdp /v:10.20.0.23 /u:ivan.martin" },
  { out: "[*] Conectando con TABLET-CAJA (10.20.0.23)...", c: "dim" },
  { out: "[*] Contraseña: ***********", c: "dim" },
  { out: "[+] Sesión iniciada como VESUBIO\\ivan.martin", c: "ok" },
];
const PROMPT = '<span class="pr">rojo@portatil</span><span class="dim">:~$</span> ';
let termRun = 0;
function termRender(n, partial) {
  // n líneas completas; partial = texto a medio escribir de la línea n
  let h = "";
  TERM.slice(0, n).forEach((l) => { h += l.cmd ? `<div>${PROMPT}${esc(l.cmd)}</div>` : `<div class="${l.c}">${esc(l.out)}</div>`; });
  if (partial != null) h += `<div>${PROMPT}${esc(partial)}<span class="cur"></span></div>`;
  else if (n >= TERM.length) h += `<div>${PROMPT}<span class="cur"></span></div>`;
  return h;
}
function termPlay(sec) {
  const body = sec.querySelector(".term-body"); if (!body) return;
  const run = ++termRun;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { body.innerHTML = termRender(TERM.length); return; }
  let i = 0;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  (async () => {
    body.innerHTML = termRender(0, "");
    await wait(700);
    while (i < TERM.length && run === termRun) {
      const l = TERM[i];
      if (l.cmd) {
        for (let c = 1; c <= l.cmd.length && run === termRun; c++) { body.innerHTML = termRender(i, l.cmd.slice(0, c)); await wait(38 + Math.random() * 40); }
        await wait(350);
      } else await wait(l.c === "ok" ? 900 : 260);
      if (run !== termRun) return;
      i++; body.innerHTML = termRender(i, TERM[i] && TERM[i].cmd ? "" : null);
      if (TERM[i] && TERM[i].cmd) await wait(600);
    }
  })();
}
window.termSkip = () => { termRun++; document.querySelectorAll(".term-body").forEach((b) => (b.innerHTML = termRender(TERM.length))); };

// ---------------- tiempos en las notas ----------------
function stampNotes() {
  let t = 0;
  const mmss = (m) => { const s = Math.round(m * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  document.querySelectorAll(".reveal .slides > section").forEach((sec) => {
    const min = parseFloat(sec.dataset.min || "1");
    sec.dataset.timing = String(Math.round(min * 60));
    const aside = sec.querySelector("aside.notes");
    if (aside) aside.insertAdjacentHTML("afterbegin", `<p><strong>[${mmss(t)} – ${mmss(t + min)}]</strong></p>`);
    t += min;
  });
  return t;
}

// ---------------- arranque ----------------
const total = stampNotes();
function drawSlide(sec) {
  if (!sec) return;
  const k = sec.querySelectorAll(".fragment.st.visible").length;
  sec.querySelectorAll(".stage[data-r]").forEach((st) => { st.innerHTML = R[st.dataset.r](k); if (AFTER[st.dataset.r]) AFTER[st.dataset.r](st, k); });
  if (!sec.querySelector(".stage[data-r=ukc]")) clearInterval(hopTimer);
}
document.querySelectorAll(".stage[data-r]").forEach((st) => { st.innerHTML = R[st.dataset.r](0); });
const deck = new Reveal({
  width: 1600, height: 900, margin: 0.03, center: false, hash: true, controls: true, controlsTutorial: false,
  progress: true, slideNumber: "c/t", transition: "fade", transitionSpeed: "fast", backgroundTransition: "none",
  pdfSeparateFragments: true, totalTime: Math.round(total * 60), plugins: [RevealNotes],
});
const onSlide = () => { const s = deck.getCurrentSlide(); if (s && s.querySelector(".term-body")) termPlay(s); else termRun++; };
deck.initialize().then(() => { drawSlide(deck.getCurrentSlide()); onSlide(); });
deck.on("slidechanged", onSlide);
for (const ev of ["slidechanged", "fragmentshown", "fragmenthidden"]) deck.on(ev, () => drawSlide(deck.getCurrentSlide()));
window.deck = deck;
