// Genera la presentación introductoria del taller «Los atacantes piensan en grafos»
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");
const path = require("path");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const OUT = process.argv[2] || "presentacion.pptx";

const THEME = {
  name: "Cervantes",
  headFontFace: "Host Grotesk Medium",
  bodyFontFace: "Host Grotesk",
  colors: {
    dk1: "0F0F0F", lt1: "FFFFFF", dk2: "1A1A1A", lt2: "8F8F8F",
    accent1: "DAFA9C", accent2: "FF6B5E", accent3: "3A3A3A", accent4: "262626",
    accent5: "5C5C5C", accent6: "B8B8B8", hlink: "DAFA9C", folHlink: "DAFA9C",
  },
};
const MONO = "JetBrains Mono";
const CSK = "2 · Ciberseguridad en cinco minutos";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "Los atacantes piensan en grafos";
pres.author = "Enrique de la Hoz";
pres.subject = "Semana de la Ciencia, Universidad de Alcalá";
pres.lang = "es-ES";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };

const C = pres.SchemeColor;
const INK = C.background1, BG = C.text1, SURF = C.text2, MUTED = C.background2;
const LIME = C.accent1, RED = C.accent2, LINE = C.accent3, DIM = C.accent5, SOFT = C.accent6;
const HEX = { ink: "FFFFFF", bg: "0F0F0F", lime: "DAFA9C", muted: "8F8F8F", dim: "5C5C5C" };

// ---------- Layouts ----------
pres.defineSlideMaster({
  title: "CONTENIDO",
  background: { color: HEX.bg },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.6, y: 0.32, w: 9, h: 0.3, fontFace: MONO, fontSize: 13, color: MUTED, margin: 0, valign: "top" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.66, w: 12.1, h: 0.8, fontSize: 32, color: INK, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
  slideNumber: { x: 12.1, y: 6.98, w: 0.6, h: 0.3, fontFace: MONO, fontSize: 11, color: MUTED, align: "right" },
});
pres.defineSlideMaster({
  title: "TRANSICION",
  background: { color: HEX.bg },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 1.3, w: 12.1, h: 1.2, fontSize: 48, color: INK, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "PORTADA",
  background: { color: HEX.bg },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 2.0, w: 7.6, h: 2.5, fontSize: 54, color: INK, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
});

// ---------- Iconos (mismos glifos que el juego) ----------
const IC = {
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
const ICONS = {};
async function buildIcons() {
  for (const [k, p] of Object.entries(IC)) for (const [cn, hex] of Object.entries(HEX)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 24 24" fill="none" stroke="#${hex}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    ICONS[k + ":" + cn] = "image/png;base64," + buf.toString("base64");
  }
}

// ---------- Utilidades ----------
let objN = 0;
const oname = (p) => `${p}-${++objN}`;
function T(s, text, o) {
  s.addText(text, Object.assign({ isTextBox: true, margin: 0, color: INK, fontSize: 18, valign: "top", objectName: oname("texto") }, o));
}
function box(s, x, y, w, h, o = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: 0.06,
    fill: { color: o.fill || SURF }, line: { color: o.line || LINE, width: o.lw || 1 },
    objectName: o.name || oname("tarjeta"),
  });
}
function head(s, kicker, title, section) {
  if (kicker) s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
}

const p0 = (p) => p === "b";
// Dibuja un grafo con figuras nativas (editables)
function graph(s, nodes, edges, o = {}) {
  const R = o.r ?? 0.33;
  for (const e of edges) {
    const A = nodes[e.f], B = nodes[e.t];
    const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const ra = (A.r ?? R) + 0.05, rb = (B.r ?? R) + (e.arrow === false ? 0.05 : 0.08);
    const x1 = A.x + ux * ra, y1 = A.y + uy * ra, x2 = B.x - ux * rb, y2 = B.y - uy * rb;
    const line = { color: e.color || INK, width: e.w || 1.5, dashType: e.dash || "solid" };
    if (e.arrow !== false) line.endArrowType = "triangle";
    s.addShape(pres.shapes.LINE, {
      x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(Math.abs(x2 - x1), 0.001), h: Math.max(Math.abs(y2 - y1), 0.001),
      flipH: x2 < x1, flipV: y2 < y1, line, objectName: oname(`flecha ${e.f}-${e.t}`),
    });
    const mx = (A.x + B.x) / 2 + (e.mo || 0) * ux, my = (A.y + B.y) / 2 + (e.mo || 0) * uy;
    if (e.label) {
      const lw = e.lw || 2.6;
      const lx = e.lx ?? mx - lw / 2, ly = e.ly ?? my - 0.42;
      T(s, e.label, { x: lx, y: ly, w: lw, h: 0.32, fontSize: e.ls || 14, color: e.lc || SOFT, align: e.la || "center", valign: "middle", objectName: oname("etiqueta") });
    }
    if (e.wt !== undefined) {
      const b = 0.4;
      s.addShape(pres.shapes.RECTANGLE, { x: mx - b / 2, y: my - b / 2, w: b, h: b, fill: { color: BG }, line: { color: e.color || INK, width: 1 }, objectName: oname("ruido") });
      T(s, String(e.wt), { x: mx - b / 2, y: my - b / 2, w: b, h: b, fontFace: MONO, fontSize: 16, color: e.color || INK, align: "center", valign: "middle", objectName: oname("ruido-num") });
    }
    if (e.cut) {
      const b = 0.42;
      s.addShape(pres.shapes.RECTANGLE, { x: mx - b / 2, y: my - b / 2, w: b, h: b, fill: { color: BG }, line: { color: RED, width: 1.25 }, objectName: oname("corte") });
      T(s, "×", { x: mx - b / 2, y: my - b / 2 - 0.02, w: b, h: b, fontSize: 24, color: RED, align: "center", valign: "middle", objectName: oname("corte-x") });
    }
  }
  for (const [id, n] of Object.entries(nodes)) {
    const r = n.r ?? R;
    const own = n.st === "own", hl = n.st === "hl", dim = n.st === "dim";
    s.addShape(pres.shapes.OVAL, {
      x: n.x - r, y: n.y - r, w: 2 * r, h: 2 * r,
      fill: { color: own ? LIME : (n.fill || o.fill || BG) },
      line: { color: own || hl ? LIME : dim ? DIM : INK, width: hl ? 2.5 : (n.lw || 1.5) },
      objectName: oname(`nodo ${id}`),
    });
    if (n.icon) {
      const sz = r * 1.1, cn = own ? "bg" : dim ? "dim" : "ink";
      s.addImage({ data: ICONS[n.icon + ":" + cn], x: n.x - sz / 2, y: n.y - sz / 2, w: sz, h: sz, altText: n.alt || n.label || id, objectName: oname(`icono ${id}`) });
    } else if (n.letter) {
      T(s, n.letter, { x: n.x - r, y: n.y - r, w: 2 * r, h: 2 * r, fontFace: MONO, fontSize: n.ls || 20, color: own ? BG : dim ? MUTED : INK, align: "center", valign: "middle" });
    }
    if (n.label) {
      const lw = (n.lbox && n.lbox.w) || n.lw2 || 2.2, pos = n.lp || "b";
      const runs = [{ text: n.label, options: { fontSize: n.lfs || 15, color: dim ? MUTED : INK, breakLine: !!n.sub } }];
      if (n.sub) runs.push({ text: n.sub, options: { fontSize: 13, color: MUTED } });
      let bx = n.x - lw / 2, by = n.y + r + 0.08, al = "center", va = "top";
      if (pos === "t") { by = n.y - r - 0.08 - 0.62; va = "bottom"; }
      if (pos === "l") { bx = n.x - r - 0.12 - lw; by = n.y - 0.31; al = "right"; va = "middle"; }
      if (pos === "r") { bx = n.x + r + 0.12; by = n.y - 0.31; al = "left"; va = "middle"; }
      if (n.lbox) { bx = n.lbox.x; by = n.lbox.y; al = n.lbox.al || "left"; va = "bottom"; }
      T(s, runs, { x: bx, y: by, w: lw, h: 0.62, align: al, valign: va, objectName: oname(`etiqueta ${id}`) });
    }
    if (n.badge !== undefined) {
      const p = n.bp || "tr";
      const bw = p0(p) ? 0.5 : 1.0, bh = 0.42; let bx, by, al = "center";
      if (p === "tr") { bx = n.x + r * 0.55; by = n.y - r - 0.42; al = "left"; }
      if (p === "t") { bx = n.x - bw / 2; by = n.y - r - 0.48; }
      if (p === "l") { bx = n.x - r - 0.12 - bw; by = n.y - bh / 2; al = "right"; }
      if (p === "r") { bx = n.x + r + 0.12; by = n.y - bh / 2; al = "left"; }
      if (p === "b") { bx = n.x - bw / 2; by = n.y + r + 0.04; }
      const runs = typeof n.badge === "string" ? [{ text: n.badge, options: {} }] : n.badge;
      T(s, runs, { x: bx, y: by, w: bw, h: bh, fontFace: MONO, fontSize: 20, color: n.bc || LIME, align: al, valign: "middle", objectName: oname(`valor ${id}`) });
    }
  }
}
const clone = (o) => JSON.parse(JSON.stringify(o));
// Minutos por diapositiva (en orden). La suma es la duración total.
const DUR = [0.5, 1.5, 1.5, 1.5, 1.25, 1.25, 1.5, 1,
  1, 1, 1.5, 1.5, 1.5, 1.5,
  0.5, 0.5, 0.5, 1.25, 0.75, 0.5, 0.5, 0.5, 0.5, 0.5, 1.5,
  0.5, 1, 0.5, 0.75, 0.5];
let nIdx = 0;
const mmss = (m) => { const t = Math.round(m * 60); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
function notes(s, txt) {
  const i = nIdx++, st = DUR.slice(0, i).reduce((a, b) => a + b, 0);
  s.addNotes(`[${mmss(st)} – ${mmss(st + DUR[i])}] ` + txt.replace(/^\[[^\]]*\]\s*/, ""));
}

// =====================================================================
async function main() {
  await buildIcons();
  let s;

  // ---------------- 1. Portada ----------------
  pres.addSection({ title: "Gancho" });
  s = pres.addSlide({ masterName: "PORTADA", sectionTitle: "Gancho" });
  T(s, "Semana de la Ciencia 2026 · Universidad de Alcalá", { x: 0.6, y: 0.6, w: 8, h: 0.3, fontFace: MONO, fontSize: 13, color: MUTED });
  s.addText("Los atacantes piensan en grafos", { placeholder: "title" });
  T(s, "Teoría de grafos aplicada a la ciberseguridad", { x: 0.6, y: 4.65, w: 7.2, h: 0.5, fontSize: 22, color: MUTED });
  T(s, "Enrique de la Hoz", { x: 0.6, y: 6.6, w: 6, h: 0.3, fontFace: MONO, fontSize: 13, color: MUTED });
  graph(s, {
    a: { x: 8.9, y: 5.7, st: "own" }, b: { x: 9.7, y: 4.0 }, c: { x: 11.1, y: 5.5 },
    d: { x: 10.5, y: 2.4 }, e: { x: 12.1, y: 3.8 }, f: { x: 12.2, y: 1.6 }, g: { x: 8.7, y: 2.2 },
  }, [
    { f: "a", t: "b", color: LIME, w: 2 }, { f: "b", t: "d", color: LIME, w: 2 }, { f: "d", t: "f", color: LIME, w: 2 },
    { f: "a", t: "c", color: DIM }, { f: "c", t: "e", color: DIM }, { f: "b", t: "e", color: DIM },
    { f: "e", t: "f", color: DIM }, { f: "g", t: "d", color: DIM }, { f: "b", t: "g", color: DIM },
  ], { r: 0.2 });
  notes(s, 
`[0:00 – 0:30] Presentación.

Buenos días. Soy Enrique de la Hoz, profesor de la Universidad de Alcalá. Durante la próxima hora y media vais a ser hackers, pero hackers con permiso: un equipo contratado por una empresa para descubrir por dónde podrían atacarla.

Antes de jugar, media hora para daros las herramientas. Y la herramienta principal no es un programa: son las matemáticas, en concreto una parte que se llama teoría de grafos.`);

  // ---------------- 2. ¿Cómo entraríais? ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Gancho" });
  head(s, "1 · Por qué importa", "¿Cómo entraríais en una empresa?");
  T(s, "Casi nunca se entra «por la puerta principal».", { x: 0.6, y: 2.0, w: 5.2, h: 1.3, fontSize: 26 });
  T(s, "Se encadenan pasos pequeños: un correo, una contraseña, un permiso de más. Cada uno parece inofensivo. Juntos llegan al centro.", { x: 0.6, y: 3.5, w: 5.0, h: 2.0, fontSize: 19, color: SOFT });
  T(s, "Lo que imaginamos", { x: 6.5, y: 1.95, w: 4, h: 0.3, fontFace: MONO, fontSize: 13, color: MUTED });
  graph(s, {
    f1: { x: 6.9, y: 3.0, label: "Fuera", lfs: 14, lw2: 1.3 }, d1: { x: 12.2, y: 3.0, label: "Dentro", lfs: 14, lw2: 1.3 },
  }, [{ f: "f1", t: "d1", color: RED, dash: "dash", label: "atacar el servidor de frente", lc: RED, lw: 3.6 }], { r: 0.22 });
  T(s, "Lo que pasa de verdad", { x: 6.5, y: 4.35, w: 4, h: 0.3, fontFace: MONO, fontSize: 13, color: MUTED });
  graph(s, {
    f2: { x: 6.9, y: 5.4, label: "Fuera", lfs: 14, lw2: 1.3 },
    c1: { x: 8.225, y: 5.4, label: "correo", lfs: 14, lw2: 1.3 },
    c2: { x: 9.55, y: 5.4, label: "contraseña", lfs: 14, lw2: 1.3 },
    c3: { x: 10.875, y: 5.4, label: "permiso", lfs: 14, lw2: 1.3 },
    d2: { x: 12.2, y: 5.4, label: "Dentro", lfs: 14, lw2: 1.3, st: "own" },
  }, [
    { f: "f2", t: "c1", color: LIME, w: 2 }, { f: "c1", t: "c2", color: LIME, w: 2 },
    { f: "c2", t: "c3", color: LIME, w: 2 }, { f: "c3", t: "d2", color: LIME, w: 2 },
  ], { r: 0.22 });
  notes(s, 
`[0:30 – 2:30] Gancho.

Pregunta a la sala y deja que contesten: si tuvierais que entrar en los ordenadores de una empresa, ¿cómo lo haríais?

Suelen salir respuestas de película: «adivinar la contraseña del jefe», «un virus», «atacar el servidor». Recógelas.

La realidad es menos espectacular y más interesante. Casi nunca se entra de frente. Se entra por algo pequeño: un correo que alguien abre, una contraseña apuntada donde no debía, un permiso que alguien dio hace años y nadie quitó. Cada paso, por separado, no parece grave. El problema es que se pueden encadenar. Y lo que vamos a aprender hoy es a ver esas cadenas.

Transición: antes de hablar de grafos, cinco minutos para saber quién ataca, quién defiende y por dónde se suele entrar.`);


  // ---------------- Ciberseguridad en cinco minutos ----------------
  pres.addSection({ title: "Ciberseguridad" });
  // Dos bandos
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Ciberseguridad" });
  head(s, CSK, "Dos bandos");
  const bando = (x, titulo, col, sub, filas, equipo, eqTxt) => {
    box(s, x, 1.8, 5.925, 4.95);
    T(s, titulo, { x: x + 0.3, y: 2.0, w: 5.3, h: 0.5, fontSize: 26, color: col });
    T(s, sub, { x: x + 0.3, y: 2.5, w: 5.3, h: 0.3, fontFace: MONO, fontSize: 13, color: MUTED });
    filas.forEach(([k, v], i) => {
      const y = 3.0 + i * 0.68;
      T(s, k, { x: x + 0.3, y, w: 1.45, h: 0.6, fontFace: MONO, fontSize: 14, color: col });
      T(s, v, { x: x + 1.8, y, w: 3.85, h: 0.6, fontSize: 16, color: SOFT });
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.3, y: 5.2, w: 5.325, h: 1.3, rectRadius: 0.06, fill: { color: BG }, line: { color: col, width: 1.25 }, objectName: oname("equipo") });
    T(s, [{ text: equipo, options: { fontSize: 20, color: col, breakLine: true } }, { text: eqTxt, options: { fontSize: 16, color: INK } }], { x: x + 0.55, y: 5.35, w: 4.9, h: 1.05 });
  };
  bando(0.6, "Atacantes", RED, "quiénes son y qué buscan",
    [["Dinero", "Ciberdelincuentes: secuestran datos y piden un rescate."], ["Secretos", "Espías, a veces de otros países: roban información."], ["Ruido", "Activistas: quieren llamar la atención."]],
    "Equipo rojo", "Ataca con permiso, para encontrar los fallos antes que los malos.");
  bando(6.775, "Defensores", LIME, "qué hacen",
    [["Prevenir", "Contraseñas fuertes, actualizaciones y los permisos justos."], ["Detectar", "Alarmas y registros que avisan de lo raro."], ["Responder", "Cortar el ataque y recuperar lo perdido."]],
    "Equipo azul", "Defiende la empresa cada día: prevenir, detectar y responder.");
  notes(s, `Dos bandos.

Atacantes: no son el chico de la sudadera con capucha. Hoy la mayoría son organizaciones que buscan dinero: entran, cifran los datos de la empresa y piden un rescate para devolverlos (ransomware). También hay espías, a veces pagados por otros países, que buscan secretos, y activistas que quieren llamar la atención.

Defensores: su trabajo tiene tres partes. Prevenir (contraseñas fuertes, actualizar, dar a cada uno solo los permisos que necesita), detectar (vigilar alarmas y registros para notar lo raro) y responder (cortar el ataque y recuperar).

En las empresas, estos dos papeles tienen nombre:
- Equipo rojo (red team): profesionales contratados para atacar a la empresa con permiso, como lo haría un atacante real, y contar luego qué fallos han encontrado.
- Equipo azul (blue team): quienes defienden la empresa día a día.
(Cuando trabajan juntos, compartiendo lo que aprenden, se habla de equipo morado, purple team.)

Hoy vais a ser primero equipo rojo y, al final del juego, equipo azul.`);

  // Por dónde se entra
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Ciberseguridad" });
  head(s, CSK, "Por dónde se suele entrar");
  const vias = [
    ["svc", "22 %", "Credenciales robadas", "Contraseñas filtradas, repetidas en varias webs o fáciles de adivinar."],
    ["unlock", "20 %", "Vulnerabilidades", "Fallos de un programa que nadie ha actualizado."],
    ["mail", "16 %", "Phishing", "Engañar a una persona para que dé su contraseña o abra algo."],
  ];
  const vw = (12.1 - 2 * 0.275) / 3;
  vias.forEach(([ic, n, t, d], i) => {
    const x = 0.6 + i * (vw + 0.275), y = 1.85;
    box(s, x, y, vw, 3.65);
    graph(s, { n: { x: x + 0.3 + 0.3, y: y + 0.3 + 0.3, icon: ic, alt: t } }, [], { r: 0.3, fill: SURF });
    T(s, n, { x: x + 0.3, y: y + 1.0, w: vw - 0.6, h: 0.9, fontSize: 54, color: LIME, fontFace: "Host Grotesk Medium" });
    T(s, t, { x: x + 0.3, y: y + 1.95, w: vw - 0.6, h: 0.45, fontSize: 21 });
    T(s, d, { x: x + 0.3, y: y + 2.45, w: vw - 0.6, h: 1.0, fontSize: 16, color: SOFT });
  });
  T(s, "Y hay más: un USB que alguien conecta, o un proveedor con acceso a la empresa.", { x: 0.6, y: 5.8, w: 12.1, h: 0.45, fontSize: 18 });
  T(s, "Vía de entrada inicial en más de 12.000 brechas analizadas. Fuente: Verizon, Data Breach Investigations Report 2025.", { x: 0.6, y: 6.4, w: 11.2, h: 0.35, fontFace: MONO, fontSize: 11, color: MUTED });
  notes(s, `Por dónde se entra.

Cada año la empresa Verizon analiza miles de ataques reales y cuenta por dónde empezaron. En su informe de 2025 (más de 12.000 brechas), las tres vías más habituales fueron:
- Credenciales robadas (22 %): contraseñas que se filtraron de otra web, que la gente repite en todas partes o que son fáciles de adivinar. Pregunta: ¿quién usa la misma contraseña en más de un sitio? (Se levantan muchas manos.) Ese es el problema.
- Explotar vulnerabilidades (20 %): fallos en programas que nadie ha actualizado. Ahora vemos qué es un exploit.
- Phishing (16 %): engañar a una persona. Lo vemos en la siguiente.

Fijaos en que dos de las tres no atacan a la máquina, sino a las personas o a sus contraseñas.

En el juego, Lucía, la becaria, es el ejemplo de la primera vía: su contraseña apareció en una filtración.

Fuente: Verizon, 2025 Data Breach Investigations Report (datos de noviembre de 2023 a octubre de 2024). https://www.verizon.com/business/resources/reports/dbir/
Nota: los porcentajes se refieren a las brechas en las que se pudo identificar la vía de entrada inicial.`);

  // Phishing
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Ciberseguridad" });
  head(s, CSK, "Phishing: pescar contraseñas");
  T(s, "Un mensaje que se hace pasar por alguien de confianza para robarte la contraseña o hacer que abras algo.", { x: 0.6, y: 1.7, w: 12.1, h: 0.5, fontSize: 19, color: SOFT });
  box(s, 0.6, 2.45, 6.7, 4.3);
  T(s, [{ text: "De:  ", options: { color: MUTED } }, { text: "Soporte Vesubio <soporte@vesubi0.example>", options: {} }], { x: 0.9, y: 2.7, w: 5.6, h: 0.35, fontSize: 15 });
  T(s, [{ text: "Asunto:  ", options: { color: MUTED } }, { text: "URGENTE: tu cuenta se bloqueará hoy", options: {} }], { x: 0.9, y: 3.1, w: 5.6, h: 0.35, fontSize: 15 });
  s.addShape(pres.shapes.LINE, { x: 0.9, y: 3.6, w: 6.1, h: 0, line: { color: LINE, width: 1 }, objectName: "separador correo" });
  T(s, "Hola, Irene: hemos detectado un acceso extraño a tu cuenta. Si no confirmas tu contraseña antes de las 18:00, quedará bloqueada.", { x: 0.9, y: 3.8, w: 5.5, h: 1.2, fontSize: 16 });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.9, y: 5.2, w: 2.7, h: 0.5, rectRadius: 0.04, fill: { color: LIME }, line: { color: LIME, width: 1 }, objectName: "botón falso" });
  T(s, "Confirmar contraseña", { x: 0.9, y: 5.2, w: 2.7, h: 0.5, fontSize: 15, color: BG, align: "center", valign: "middle" });
  T(s, "http://vesubi0-login.example/acceso", { x: 0.9, y: 5.85, w: 5.5, h: 0.3, fontFace: MONO, fontSize: 12, color: MUTED });
  const mark = (n, x, y) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: 0.36, h: 0.36, fill: { color: LIME }, line: { color: LIME, width: 1 }, objectName: oname("marca") });
    T(s, String(n), { x, y, w: 0.36, h: 0.36, fontFace: MONO, fontSize: 14, color: BG, align: "center", valign: "middle" });
  };
  mark(1, 6.75, 2.7); mark(2, 6.75, 3.1); mark(3, 6.75, 4.05); mark(4, 3.75, 5.27);
  [["Remitente raro", "«vesubi0», con un cero. Se parece, pero no es."], ["Prisa y miedo", "«Urgente», «hoy», «bloqueada»: quieren que no pienses."], ["Te pide la contraseña", "Ningún servicio de verdad te la pide por correo."], ["Un enlace trampa", "Lleva a una web falsa que copia la auténtica."]].forEach(([t, d], i) => {
    const y = 2.5 + i * 1.07;
    mark(i + 1, 7.7, y + 0.05);
    T(s, [{ text: t, options: { fontSize: 19, breakLine: true } }, { text: d, options: { fontSize: 15, color: SOFT } }], { x: 8.25, y, w: 4.45, h: 0.95 });
  });
  notes(s, `Phishing.

Viene de «fishing», pescar: el atacante lanza un anzuelo y espera a que alguien pique. Puede llegar por correo, por SMS (smishing) o por mensajería.

Este correo es inventado (la empresa y el dominio .example no existen). Buscad las cuatro trampas:
1. El remitente: «vesubi0», con un cero en vez de una o. Se parece mucho, pero no es.
2. Prisa y miedo: «urgente», «hoy», «bloqueada». La prisa es para que no penséis.
3. Os piden la contraseña. Ningún servicio legítimo os la va a pedir por correo.
4. El botón lleva a una web falsa que copia la de verdad. Si pasáis el ratón por encima del enlace, sin pulsar, veréis la dirección real.

Si Irene pica y escribe su contraseña, el atacante ya tiene el primer nodo del grafo. A partir de ahí empieza a saltar.

Pregunta rápida: ¿os ha llegado alguna vez un mensaje así? (Paquetes de Correos que no esperabais, el banco, Netflix…)`);

  // Exploit
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Ciberseguridad" });
  head(s, CSK, "Vulnerabilidad, exploit y parche");
  const vx = [["unlock", "Vulnerabilidad", "Un fallo en un programa que permite hacer algo que no debería.", "Una cerradura que se abre con un clip."],
    ["svc", "Exploit", "El programa que aprovecha ese fallo para entrar o tomar el control.", "El clip, ya doblado y listo."],
    ["shield", "Parche", "La actualización que corrige el fallo. Por eso hay que actualizar.", "Cambiar la cerradura."]];
  const ew = 3.6, eg = (12.1 - 3 * ew) / 2;
  vx.forEach(([ic, t, d, a], i) => {
    const x = 0.6 + i * (ew + eg), y = 1.8;
    box(s, x, y, ew, 3.15);
    graph(s, { n: { x: x + 0.6, y: y + 0.6, icon: ic, alt: t, st: i === 1 ? "own" : undefined } }, [], { r: 0.3, fill: SURF });
    T(s, t, { x: x + 0.3, y: y + 1.05, w: ew - 0.6, h: 0.45, fontSize: 22, color: i === 1 ? LIME : INK });
    T(s, d, { x: x + 0.3, y: y + 1.55, w: ew - 0.6, h: 0.85, fontSize: 16, color: SOFT });
    T(s, a, { x: x + 0.3, y: y + 2.4, w: ew - 0.6, h: 0.65, fontSize: 15, color: MUTED, italic: true });
    if (i < 2) s.addShape(pres.shapes.LINE, { x: x + ew + 0.06, y: y + 1.55, w: eg - 0.12, h: 0, line: { color: LIME, width: 2, endArrowType: "triangle" }, objectName: oname("flecha") });
  });
  box(s, 0.6, 5.2, 12.1, 1.5);
  T(s, "WannaCry, 2017", { x: 0.9, y: 5.4, w: 3.4, h: 0.5, fontSize: 26, color: LIME, fontFace: "Host Grotesk Medium" });
  T(s, "Un exploit para un fallo de Windows que ya tenía parche desde hacía dos meses. Más de 200.000 ordenadores en 150 países, entre ellos hospitales del Reino Unido.", { x: 4.4, y: 5.4, w: 8.0, h: 1.2, fontSize: 17 });
  notes(s, `Vulnerabilidad, exploit y parche.

Tres palabras que van juntas:
- Vulnerabilidad: un fallo en un programa. Los programas los escriben personas y tienen errores; algunos permiten hacer cosas que no deberían, como entrar sin contraseña. Es como una cerradura que se abre con un clip.
- Exploit (del inglés «explotar», aprovechar): el programa o la técnica que aprovecha ese fallo. Es el clip ya doblado.
- Parche: la actualización que arregla el fallo. Es cambiar la cerradura. Por eso es tan importante actualizar el móvil y el ordenador.

Caso real: WannaCry, mayo de 2017. Era un ransomware que usaba un exploit llamado EternalBlue para un fallo de Windows. Microsoft había publicado el parche dos meses antes (14 de marzo de 2017), pero muchísimos ordenadores no se habían actualizado. Afectó a más de 200.000 ordenadores en unos 150 países; en el Reino Unido, parte de la sanidad pública (NHS) tuvo que cancelar citas y operaciones.

Enlace con el juego: cuando hablemos de «explotar una flecha», usamos la palabra en este sentido. Cada flecha es un fallo, y vosotros tendréis que aprovecharlo.

Fuentes:
- Microsoft Security Bulletin MS17-010, 14 de marzo de 2017. https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010
- Europol, declaraciones del 14 de mayo de 2017 (más de 200.000 víctimas en al menos 150 países).
- National Audit Office (Reino Unido), «Investigation: WannaCry cyber attack and the NHS», abril de 2018.`);

  // ---------------- 3. Target 2013 ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Ciberseguridad" });
  head(s, "2 · Ciberseguridad en cinco minutos", "Un caso real: Target, 2013");
  graph(s, {
    a: { x: 1.3, y: 2.9, icon: "user", label: "Atacantes", lw2: 2.2 },
    b: { x: 4.0, y: 2.9, icon: "group", label: "Empresa de", sub: "climatización (proveedor)", lw2: 2.3 },
    c: { x: 6.7, y: 2.9, icon: "server", label: "Portal de", sub: "proveedores de Target", lw2: 2.3 },
    d: { x: 9.4, y: 2.9, icon: "server", label: "Red interna", sub: "de Target", lw2: 2.2 },
    e: { x: 12.0, y: 2.9, icon: "pc", label: "Cajas", sub: "registradoras", lw2: 1.9, st: "own" },
  }, [
    { f: "a", t: "b", color: LIME, w: 2, label: "phishing", lw: 2.2, ls: 13 },
    { f: "b", t: "c", color: LIME, w: 2, label: "su contraseña", lw: 2.2, ls: 13 },
    { f: "c", t: "d", color: LIME, w: 2, label: "salto al interior", lw: 2.2, ls: 13 },
    { f: "d", t: "e", color: LIME, w: 2, label: "malware en cajas", lw: 2.2, ls: 13 },
  ], { r: 0.36 });
  T(s, "40 millones", { x: 0.6, y: 4.65, w: 5.6, h: 1.0, fontSize: 60, color: LIME, fontFace: "Host Grotesk Medium" });
  T(s, "de tarjetas robadas, en plena campaña de Navidad.", { x: 0.6, y: 5.7, w: 5.4, h: 0.8, fontSize: 19, color: SOFT });
  T(s, "Nadie atacó las cajas de frente. Entraron por la empresa que mantenía la climatización, y desde ahí fueron saltando.", { x: 6.7, y: 4.8, w: 6.0, h: 1.2, fontSize: 19 });
  T(s, "Fuente: Senado de EE. UU., «A “Kill Chain” Analysis of the 2013 Target Data Breach», 2014", { x: 6.7, y: 6.3, w: 6.0, h: 0.5, fontFace: MONO, fontSize: 11, color: MUTED });
  notes(s, 
`[2:30 – 4:30] Caso real.

Target es una de las cadenas de grandes almacenes más grandes de Estados Unidos. En noviembre y diciembre de 2013, en plena campaña de Navidad, robaron los datos de unos 40 millones de tarjetas de crédito y débito (y datos personales de unos 70 millones de clientes).

¿Cómo? No atacaron las cajas directamente:
1. Phishing: enviaron un correo con malware a una pequeña empresa de climatización (Fazio Mechanical) que trabajaba para Target.
2. Ese malware les dio la contraseña que la empresa usaba para entrar en el portal de proveedores de Target (facturas, contratos).
3. Desde esa zona poco importante consiguieron moverse hacia la red interna.
4. Llegaron a las cajas registradoras e instalaron un programa que copiaba los datos de las tarjetas.

Fijaos en que aparecen las vías que acabamos de ver: phishing, una credencial robada y entrar por un proveedor. Ningún paso era espectacular. Fue una cadena. Y una cadena de pasos «A me lleva a B, B me lleva a C» es exactamente lo que en matemáticas llamamos un camino en un grafo.

Fuentes (verificables):
- U.S. Senate Committee on Commerce, Science and Transportation, Majority Staff Report, «A “Kill Chain” Analysis of the 2013 Target Data Breach», 26 de marzo de 2014. https://www.commerce.senate.gov/2014/3/rockefeller-staff-report-details-target-s-missed-opportunities-to-stop-massive-data-breach
- Brian Krebs, «Target Hackers Broke in Via HVAC Company», Krebs on Security, 5 de febrero de 2014. https://krebsonsecurity.com/2014/02/target-hackers-broke-in-via-hvac-company/
Nota: el informe del Senado reconoce que el detalle completo dependía de la investigación forense de Target; el relato de los cuatro pasos es el que da el propio informe.`);

  // ---------------- 4. Lambert ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Ciberseguridad" });
  head(s, "2 · Ciberseguridad en cinco minutos", "Una frase para guardar");
  T(s, "«Los defensores piensan en listas. Los atacantes piensan en grafos. Mientras sea así, ganarán los atacantes.»", { x: 0.6, y: 1.8, w: 11.6, h: 1.6, fontSize: 30, fontFace: "Host Grotesk Medium" });
  T(s, "John Lambert, Microsoft, 2015", { x: 0.6, y: 3.5, w: 6, h: 0.3, fontFace: MONO, fontSize: 14, color: MUTED });
  // Lista
  T(s, "Lista", { x: 0.6, y: 4.3, w: 3, h: 0.3, fontFace: MONO, fontSize: 13, color: MUTED });
  ["PC-01", "PC-02", "Servidor de ficheros", "Cuenta de Irene", "Grupo Encargados"].forEach((t, i) => {
    box(s, 0.6, 4.7 + i * 0.4, 3.2, 0.34, { fill: SURF, line: LINE, name: oname("fila") });
    T(s, t, { x: 0.75, y: 4.7 + i * 0.4, w: 3.0, h: 0.34, fontSize: 14, valign: "middle", color: SOFT });
  });
  // Grafo
  T(s, "Grafo", { x: 4.5, y: 4.3, w: 3, h: 0.3, fontFace: MONO, fontSize: 13, color: MUTED });
  graph(s, {
    n1: { x: 4.8, y: 6.3, st: "own" }, n2: { x: 5.6, y: 5.0 }, n3: { x: 6.5, y: 6.3 },
    n4: { x: 7.1, y: 4.9 }, n5: { x: 8.0, y: 6.0 },
  }, [
    { f: "n1", t: "n2", color: LIME, w: 2 }, { f: "n2", t: "n4", color: LIME, w: 2 }, { f: "n4", t: "n5", color: LIME, w: 2 },
    { f: "n1", t: "n3", color: DIM }, { f: "n3", t: "n4", color: DIM }, { f: "n2", t: "n3", color: DIM },
  ], { r: 0.16 });
  T(s, "¿Por qué ganan los que piensan en grafos?", { x: 8.9, y: 4.6, w: 3.8, h: 1.1, fontSize: 24, color: LIME });
  T(s, "Guardad la pregunta. Al acabar el juego tendréis la respuesta.", { x: 8.9, y: 5.8, w: 3.8, h: 0.9, fontSize: 17, color: SOFT });
  notes(s, 
`[4:30 – 5:30] La frase de Lambert.

John Lambert dirige el centro de inteligencia de amenazas de Microsoft. En 2015 escribió esta frase, que hoy es casi un lema en ciberseguridad.

Un defensor suele tener una lista: estos son mis ordenadores, estos mis servidores, estas mis cuentas. Va uno por uno, poniendo parches. Un atacante no ve una lista: ve cómo están conectadas las cosas. Le da igual que un ordenador sea poco importante si desde él se llega a otro que sí lo es.

No la expliques más. Déjala como pregunta: ¿por qué ganan los que piensan en grafos? El juego termina con esta misma frase, y para entonces la habrán vivido.

Fuente: John Lambert, «Defenders think in lists. Attackers think in graphs. As long as this is true, attackers win.», blog «Defender Mindset» (Microsoft TechNet), 26 de abril de 2015. Archivo: https://learn.microsoft.com/en-us/archive/blogs/johnla/defenders-think-in-lists-attackers-think-in-graphs-as-long-as-this-is-true-attackers-win`);

  // ---------------- 5. Qué es un grafo ----------------
  pres.addSection({ title: "Qué es un grafo" });
  const METRO = {
    nor: { x: 1.2, y: 2.6, label: "Norte", lp: "t" }, mer: { x: 1.2, y: 6.0, label: "Mercado" },
    pla: { x: 3.2, y: 4.3, label: "Plaza", lp: "l", lw2: 1.2 }, uni: { x: 5.6, y: 2.6, label: "Universidad", lp: "t" },
    cat: { x: 5.6, y: 6.0, label: "Catedral" }, hos: { x: 7.6, y: 4.3, label: "Hospital", lp: "r", lw2: 1.4 },
    est: { x: 9.2, y: 2.6, label: "Estadio", lp: "t" },
  };
  const METRO_E = [["nor", "pla"], ["mer", "pla"], ["pla", "uni"], ["pla", "cat"], ["uni", "est"], ["cat", "hos"], ["hos", "est"], ["nor", "uni"]];
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Qué es un grafo" });
  head(s, "3 · Qué es un grafo", "Un grafo: puntos y líneas");
  {
    const N = clone(METRO); N.pla.st = "hl";
    graph(s, N, METRO_E.map(([f, t]) => ({ f, t, arrow: false, w: 3, color: f === "pla" && t === "uni" ? LIME : INK })), { r: 0.2 });
  }
  T(s, [{ text: "Nodo", options: { color: LIME, fontSize: 26, breakLine: true } }, { text: "cada estación", options: { fontSize: 19, color: SOFT } }], { x: 10.2, y: 2.0, w: 2.6, h: 1.0 });
  T(s, [{ text: "Arista", options: { color: LIME, fontSize: 26, breakLine: true } }, { text: "cada tramo que une dos estaciones", options: { fontSize: 19, color: SOFT } }], { x: 10.2, y: 3.3, w: 2.6, h: 1.3 });
  T(s, "Con eso ya podemos preguntar: ¿cómo llego de aquí a allí?", { x: 10.2, y: 5.0, w: 2.6, h: 1.3, fontSize: 17, color: MUTED });
  notes(s, 
`[5:30 – 7:00] Qué es un grafo.

Un grafo es lo más sencillo del mundo: puntos unidos por líneas. A los puntos los llamamos nodos (o vértices) y a las líneas, aristas.

El ejemplo de siempre es el plano del metro. A nadie le importa la forma real del túnel ni cuántos metros mide: solo importa qué estación está unida con cuál. Eso es un grafo. (Este metro es inventado.)

Señala la Plaza (nodo, en lima) y el tramo Plaza–Universidad (arista, en lima).

Otros grafos que usáis todos los días: los mapas del GPS (cruces y calles), las redes sociales (personas y amistades), internet (páginas y enlaces).`);

  // ---------------- 6. Dirección ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Qué es un grafo" });
  head(s, "3 · Qué es un grafo", "La dirección importa");
  box(s, 0.6, 1.8, 5.9, 3.4); box(s, 6.8, 1.8, 5.9, 3.4);
  T(s, "Ser amigos", { x: 0.95, y: 2.05, w: 5, h: 0.4, fontSize: 22 });
  T(s, "Seguir en una red social", { x: 7.15, y: 2.05, w: 5, h: 0.4, fontSize: 22 });
  graph(s, { a: { x: 1.8, y: 3.25, icon: "user", label: "Sara", lp: "l", lw2: 0.8 }, b: { x: 5.0, y: 3.25, icon: "user", label: "Hugo", lp: "r", lw2: 0.8 } },
    [{ f: "a", t: "b", arrow: false, w: 2, label: "amigos", ly: 2.85 }], { fill: SURF });
  graph(s, { a: { x: 8.0, y: 3.25, icon: "user", label: "Sara", lp: "l", lw2: 0.8 }, b: { x: 11.2, y: 3.25, icon: "user", label: "Hugo", lp: "r", lw2: 0.8 } },
    [{ f: "a", t: "b", w: 2, color: LIME, label: "sigue a", lc: LIME, ly: 2.85 }], { fill: SURF });
  T(s, "Si Sara es amiga de Hugo, Hugo es amigo de Sara. La línea no tiene flecha.", { x: 0.95, y: 4.1, w: 5.2, h: 0.9, fontSize: 16, color: SOFT });
  T(s, "Sara sigue a Hugo, pero Hugo no tiene por qué seguir a Sara. Es un grafo dirigido.", { x: 7.15, y: 4.1, w: 5.2, h: 0.9, fontSize: 16, color: SOFT });
  T(s, [{ text: "En una empresa, igual: ", options: {} }, { text: "«Sara es administradora del PC»", options: { color: LIME } }, { text: " no es lo mismo que «el PC es administrador de Sara».", options: {} }],
    { x: 0.6, y: 5.6, w: 12.1, h: 1.0, fontSize: 22 });
  notes(s, 
`[7:00 – 8:30] Grafos dirigidos.

A veces la relación va en los dos sentidos: si Sara es amiga de Hugo, Hugo es amigo de Sara. Se dibuja con una línea sin flecha.

Pero en Instagram o TikTok seguir a alguien no es recíproco: tú sigues a un famoso y él no te sigue a ti. Ahí la arista tiene flecha. Es un grafo dirigido.

Pregunta rápida: ¿el grafo de WhatsApp (tener el número de alguien) es dirigido o no? (Dirigido: yo puedo tener tu número sin que tú tengas el mío.)

En seguridad casi todo es dirigido. Que Sara sea administradora de un ordenador significa que Sara puede hacer lo que quiera en ese ordenador. Al revés no tiene ningún sentido. En el juego todas las aristas serán flechas, y hay que leerlas en su sentido.`);

  // ---------------- 7. Camino y saltos ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Qué es un grafo" });
  head(s, "3 · Qué es un grafo", "Camino y saltos");
  {
    const N = clone(METRO); const onP = ["mer", "pla", "uni", "est"];
    for (const k of Object.keys(N)) if (!onP.includes(k)) N[k].st = "dim";
    N.mer.st = "own"; N.pla.st = "hl"; N.uni.st = "hl"; N.est.st = "hl";
    const isP = (f, t) => [["mer", "pla"], ["pla", "uni"], ["uni", "est"]].some(([a, b]) => a === f && b === t);
    graph(s, N, METRO_E.map(([f, t]) => ({ f, t, arrow: false, w: isP(f, t) ? 4 : 2, color: isP(f, t) ? LIME : DIM })), { r: 0.2 });
  }
  T(s, "Un camino es una sucesión de tramos de un sitio a otro.", { x: 10.2, y: 1.9, w: 2.6, h: 1.0, fontSize: 17, color: SOFT });
  T(s, [{ text: "3 saltos", options: { fontSize: 40, color: LIME, breakLine: true } }, { text: "Mercado → Plaza → Universidad → Estadio", options: { fontSize: 15, color: SOFT } }], { x: 10.2, y: 3.0, w: 2.6, h: 1.5 });
  T(s, [{ text: "4 saltos", options: { fontSize: 28, breakLine: true } }, { text: "por Catedral y Hospital", options: { fontSize: 15, color: MUTED } }], { x: 10.2, y: 4.7, w: 2.6, h: 1.0 });
  T(s, "Saltos: cuántas aristas tiene el camino.", { x: 10.2, y: 5.95, w: 2.6, h: 0.8, fontSize: 16, color: MUTED });
  notes(s, 
`[8:30 – 10:00] Camino y número de saltos.

Un camino es ir de un nodo a otro siguiendo aristas. Para ir de Mercado a Estadio hay varios caminos. Pregunta: ¿cuántas paradas hay por el de arriba? ¿Y por el de abajo?

Mercado → Plaza → Universidad → Estadio: 3 saltos. Por Catedral y Hospital: 4 saltos.

A cada arista que recorremos la llamamos salto. Contar saltos es la primera forma de medir lo largo que es un camino, y es lo primero que vais a hacer en el juego.

Transición: ahora cambiamos el metro por una empresa.`);

  // ---------------- 8. Grafo de una empresa ----------------
  pres.addSection({ title: "El grafo de una empresa" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "El grafo de una empresa" });
  head(s, "4 · El grafo de una empresa", "Qué hay en el grafo de una empresa");
  const cards = [
    ["user", "Persona", "Cada empleado tiene su cuenta: Irene, la cajera."],
    ["pc", "Equipo", "El portátil de Irene o la tablet de la caja."],
    ["server", "Servidor", "Un ordenador que da servicio a todos: pedidos, ficheros…"],
    ["group", "Grupo", "Lo que puede el grupo lo pueden todos sus miembros."],
    ["svc", "Cuenta de servicio", "La cuenta de un programa, no de una persona: svc_pedidos."],
  ];
  const cw = (12.1 - 4 * 0.25) / 5;
  cards.forEach(([ic, t, d], i) => {
    const x = 0.6 + i * (cw + 0.25), y = 1.75;
    box(s, x, y, cw, 3.0);
    graph(s, { n: { x: x + 0.25 + 0.32, y: y + 0.25 + 0.32, icon: ic, alt: t } }, [], { r: 0.32, fill: SURF });
    T(s, t, { x: x + 0.25, y: y + 1.0, w: cw - 0.4, h: 0.7, fontSize: 18, valign: "bottom" });
    T(s, d, { x: x + 0.25, y: y + 1.8, w: cw - 0.4, h: 1.15, fontSize: 15, color: SOFT });
  });
  box(s, 0.6, 5.0, 5.925, 1.7); box(s, 6.775, 5.0, 5.925, 1.7);
  T(s, [{ text: "Dominio", options: { fontSize: 21, color: LIME, breakLine: true } }, { text: "Todos los usuarios, grupos y equipos de la empresa, gestionados desde un mismo sitio.", options: { fontSize: 17, color: SOFT } }], { x: 0.85, y: 5.2, w: 5.45, h: 1.4 });
  T(s, [{ text: "Domain Admins", options: { fontSize: 21, color: LIME, breakLine: true } }, { text: "El grupo que manda en todo el dominio. Llegar hasta él es controlar la empresa: es el objetivo.", options: { fontSize: 17, color: SOFT } }], { x: 7.025, y: 5.2, w: 5.45, h: 1.4 });
  notes(s, 
`[10:00 – 12:00] Los nodos de una empresa.

Pensad en una empresa inventada: Pizzerías Vesubio. ¿Qué cosas hay en su red?
- Personas: cada empleado tiene su usuario y su contraseña.
- Equipos: portátiles, ordenadores, la tablet de la caja.
- Servidores: ordenadores que no usa nadie en concreto y dan servicio a todos.
- Grupos: en vez de dar permisos persona a persona, se dan a un grupo (Encargados) y todos sus miembros los heredan.
- Cuentas de servicio: cuentas que no son de una persona sino de un programa (el que gestiona los pedidos, el que hace copias de seguridad). Suelen tener muchos permisos y una contraseña que nadie cambia en años. Por eso a los atacantes les encantan. Sus nombres suelen empezar por svc_.

Dos palabras más, solo con una frase:
- Dominio: el conjunto de usuarios, grupos y equipos de una empresa que se gestionan desde un mismo sitio.
- Domain Admins: el grupo de administradores del dominio. Quien está en él puede hacer cualquier cosa en cualquier equipo. Es la meta de cualquier atacante, y será la vuestra.

En el juego veréis estos mismos cinco dibujos para cada tipo de nodo.`);

  // ---------------- 9. Flechas ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "El grafo de una empresa" });
  head(s, "4 · El grafo de una empresa", "Las flechas dicen quién puede qué");
  graph(s, {
    ire: { x: 1.3, y: 4.5, icon: "user", label: "Irene", sub: "cajera" },
    pab: { x: 4.7, y: 2.6, icon: "user", label: "Pablo", sub: "encargado", lp: "t" },
    nor: { x: 4.7, y: 5.3, icon: "user", label: "Nora", sub: "informática" },
    enc: { x: 8.2, y: 2.6, icon: "group", label: "Encargados", sub: "grupo", lp: "t" },
    srv: { x: 11.6, y: 2.6, icon: "server", label: "SRV-PEDIDOS", sub: "servidor", lp: "t" },
    svc: { x: 11.6, y: 5.3, icon: "svc", label: "svc_horarios", sub: "cuenta de servicio" },
  }, [
    { f: "ire", t: "pab", label: "conoce la contraseña de", lx: 0.6, ly: 3.1, lw: 2.6, la: "right", lc: INK },
    { f: "pab", t: "enc", label: "es miembro de", lc: INK, ly: 2.72 },
    { f: "enc", t: "srv", label: "es administrador de", lc: INK, ly: 2.72 },
    { f: "srv", t: "svc", label: "tiene una sesión abierta de", lx: 8.55, ly: 3.8, lw: 2.85, la: "right", lc: INK },
    { f: "nor", t: "pab", label: "puede cambiar la contraseña de", lx: 4.95, ly: 3.8, lw: 3.3, la: "left", lc: INK },
  ]);
  T(s, "Se leen en su dirección: origen, verbo, destino. Si controláis el origen, podéis intentar llegar al destino.", { x: 0.6, y: 6.45, w: 12.1, h: 0.4, fontSize: 17, color: MUTED });
  notes(s, 
`[12:00 – 14:00] Las aristas de una empresa.

Ahora, las flechas. Cada flecha es una frase con sujeto, verbo y complemento. Leedlas en voz alta conmigo:
- Irene conoce la contraseña de Pablo (se la dijo un día para que le cubriera un turno).
- Pablo es miembro del grupo Encargados.
- Encargados es administrador del servidor SRV-PEDIDOS.
- En SRV-PEDIDOS hay una sesión abierta de la cuenta svc_horarios: quien controla ese servidor puede actuar como esa cuenta.
- Nora, de informática, puede cambiar la contraseña de Pablo.

La idea clave: si yo controlo el nodo de donde sale una flecha, puedo intentar «saltar» al nodo al que llega. Si soy Irene, puedo llegar a ser Pablo. Si soy Pablo, soy Encargados. Y así sucesivamente.

Estas son las mismas etiquetas que veréis en el juego. Fijaos en que la flecha de «es miembro de» es casi gratis: si eres Pablo, ya eres del grupo.`);

  // ---------------- 10. BloodHound ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "El grafo de una empresa" });
  head(s, "4 · El grafo de una empresa", "BloodHound: el grafo, dibujado por una máquina");
  T(s, "Un programa que lee los usuarios, grupos, equipos y permisos de una empresa, dibuja el grafo y busca caminos hasta Domain Admins.", { x: 0.6, y: 1.85, w: 4.9, h: 1.9, fontSize: 19 });
  T(s, [{ text: "Lo usan los atacantes", options: { color: RED, breakLine: true } }, { text: "para encontrar el camino más corto.", options: { color: SOFT } }], { x: 0.6, y: 3.85, w: 4.9, h: 0.8, fontSize: 17 });
  T(s, [{ text: "Y los defensores", options: { color: LIME, breakLine: true } }, { text: "para encontrarlo antes y cortarlo.", options: { color: SOFT } }], { x: 0.6, y: 4.75, w: 4.9, h: 0.8, fontSize: 17 });
  T(s, "Creado por Andy Robbins, Rohan Vazarkar y Will Schroeder. Presentado en DEF CON 24 (2016).", { x: 0.6, y: 5.8, w: 4.9, h: 0.7, fontSize: 13, fontFace: MONO, color: MUTED });
  // Esquema propio al estilo BloodHound
  box(s, 6.0, 1.8, 6.7, 5.0, { fill: SURF });
  T(s, "Esquema inspirado en BloodHound (no es una captura)", { x: 6.25, y: 1.95, w: 6.2, h: 0.3, fontFace: MONO, fontSize: 11, color: MUTED });
  T(s, "Ruta más corta a Domain Admins", { x: 6.25, y: 2.3, w: 6.2, h: 0.35, fontSize: 15, color: SOFT });
  graph(s, {
    u: { x: 6.85, y: 4.5, icon: "user", label: "USUARIO", lfs: 12, lw2: 1.3, st: "own" },
    p: { x: 8.35, y: 3.3, icon: "pc", label: "EQUIPO-07", lfs: 12, lw2: 1.3 },
    a: { x: 8.35, y: 5.6, icon: "user", label: "ADMIN-2", lfs: 12, lw2: 1.3, st: "dim" },
    g: { x: 9.95, y: 3.3, icon: "group", label: "GRUPO-IT", lfs: 12, lw2: 1.3 },
    v: { x: 9.95, y: 5.6, icon: "server", label: "SERVIDOR", lfs: 12, lw2: 1.3, st: "dim" },
    d: { x: 11.75, y: 4.5, icon: "group", label: "DOMAIN ADMINS", lfs: 12, lw2: 1.6 },
  }, [
    { f: "u", t: "p", color: LIME, w: 2, label: "AdminTo", ls: 11, lc: LIME, lw: 1.2, lx: 6.7, ly: 3.45 },
    { f: "p", t: "g", color: LIME, w: 2, label: "HasSession", ls: 11, lc: LIME, lw: 1.4, ly: 2.85 },
    { f: "g", t: "d", color: LIME, w: 2, label: "MemberOf", ls: 11, lc: LIME, lw: 1.3, lx: 11.1, ly: 3.45, la: "left" },
    { f: "u", t: "a", color: DIM }, { f: "a", t: "v", color: DIM }, { f: "v", t: "d", color: DIM },
  ], { r: 0.28, fill: SURF });
  notes(s, 
`[14:00 – 16:00] BloodHound.

En una empresa real no hay 6 nodos: hay miles de personas, miles de ordenadores y cientos de miles de permisos. Nadie puede dibujar eso a mano.

BloodHound es un programa gratuito que lo hace solo: pregunta a la red de la empresa quién es miembro de qué, quién tiene sesión dónde y quién administra qué, construye el grafo y responde a preguntas como «¿cuál es el camino más corto desde este usuario hasta Domain Admins?». Las flechas tienen nombres en inglés: AdminTo (es administrador de), HasSession (tiene una sesión abierta de), MemberOf (es miembro de)… Son las mismas que veréis en el juego, traducidas.

Lo crearon tres investigadores (Andy Robbins, Rohan Vazarkar y Will Schroeder) y lo presentaron en 2016 en DEF CON, el congreso de hackers más famoso del mundo. Su charla se llamaba «Six Degrees of Domain Admin», un guiño a los «seis grados de separación».

Lo importante: lo usan los dos bandos. Los equipos rojos y los atacantes, para encontrar el camino. Los defensores, para encontrarlo antes que ellos y cortarlo. Es la frase de Lambert hecha programa.

El dibujo de la derecha es un esquema propio con el estilo de BloodHound (nodos con iconos, flechas con nombre y la ruta resaltada), no una captura real. Si quieres enseñar la herramienta de verdad, su documentación oficial tiene capturas: https://bloodhound.specterops.io

Fuentes:
- DEF CON 24 (agosto de 2016), «Six Degrees of Domain Admin – Using Graph Theory to Accelerate Red Team Operations», Robbins, Vazarkar y Schroeder.
- Repositorio oficial (SpecterOps): https://github.com/SpecterOps/BloodHound`);

  // ---------------- 11-13. BFS ----------------
  pres.addSection({ title: "Tres ideas" });
  const VES = {
    I: { x: 1.1, y: 4.25, icon: "user", label: "Irene", sub: "cajera", lw2: 1.6, bp: "t" },
    T: { x: 3.3, y: 2.65, icon: "pc", label: "TABLET-CAJA", lw2: 1.7, lp: "t", bp: "b" },
    P: { x: 3.3, y: 5.85, icon: "user", label: "Pablo", sub: "encargado", lw2: 1.6, bp: "l" },
    N: { x: 6.0, y: 2.65, icon: "user", label: "Nora", sub: "informática", lw2: 1.6, lp: "t", bp: "b" },
    G: { x: 5.1, y: 5.85, icon: "group", label: "Encargados", lw2: 1.6 },
    S: { x: 6.9, y: 5.85, icon: "server", label: "SRV-PEDIDOS", lw2: 1.7 },
    K: { x: 8.7, y: 5.85, icon: "svc", label: "svc_horarios", lw2: 1.7 },
    D: { x: 8.7, y: 2.65, icon: "group", label: "Domain Admins", lw2: 1.9, lp: "t", bp: "r" },
  };
  const VES_E = [
    ["I", "T", 4], ["I", "P", 1], ["T", "N", 6], ["P", "N", 9], ["N", "D", 5],
    ["P", "G", 1], ["G", "S", 2], ["S", "K", 1], ["K", "D", 2],
  ];
  const layers = [["I"], ["T", "P"], ["N", "G"], ["D", "S"]];
  const panels = [
    ["Capa 1", "Desde Irene, ¿adónde llego con un solo salto? A la tablet y a Pablo."],
    ["Capa 2", "Desde la capa 1, solo lo nuevo: Nora y el grupo Encargados. Lo que ya he visto no se vuelve a contar."],
    ["Capa 3", "Aparece Domain Admins. El camino más corto tiene 3 saltos, y no ha hecho falta probar todos los caminos."],
  ];
  const bfsNotes = [
`[16:00 – 18:00] Idea 1: búsqueda en anchura (BFS). Tres diapositivas seguidas.

Primera pregunta que nos haremos en el juego: ¿cuál es el camino con menos saltos desde donde estoy hasta Domain Admins?

En un grafo pequeño se ve a ojo. En uno grande hace falta un método, y el más sencillo es explorar por capas, como las ondas cuando tiras una piedra al agua.

Capa 0: Irene, donde empezamos. Capa 1: todo lo que alcanzo con un salto: la tablet y Pablo. Les ponemos un 1.`,
`Capa 2: desde los nodos de la capa 1, ¿qué hay nuevo? Desde la tablet, Nora. Desde Pablo, Nora (ya la tengo, no la cuento dos veces) y el grupo Encargados. Les ponemos un 2.

Pregunta a la sala: ¿qué saldrá en la capa 3?`,
`Capa 3: desde Nora llego a Domain Admins, y desde Encargados a SRV-PEDIDOS. En cuanto Domain Admins aparece en una capa, ya sé la respuesta: 3 saltos, por ejemplo Irene → TABLET-CAJA → Nora → Domain Admins.

Este método se llama búsqueda en anchura (en inglés, BFS). Lo bueno es que garantiza el camino de menos saltos sin tener que probar todos los caminos posibles, que en una empresa real serían millones.

En la fase 1 del juego tendréis que encontrar así la ruta más corta. Ojo: la más corta no siempre será la más fácil de atacar.`,
  ];
  for (let k = 1; k <= 3; k++) {
    s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Tres ideas" });
    head(s, "5 · Tres ideas", "Idea 1: el camino con menos saltos");
    const N = clone(VES);
    const dist = {};
    layers.forEach((L, i) => L.forEach((id) => (dist[id] = i)));
    for (const id of Object.keys(N)) {
      if (dist[id] === 0) { N[id].st = "own"; N[id].badge = "0"; N[id].bc = MUTED; }
      else if (dist[id] <= k) { N[id].st = "hl"; N[id].badge = String(dist[id]); N[id].bc = dist[id] === k ? LIME : MUTED; }
    }
    const E = VES_E.map(([f, t]) => {
      const tree = dist[t] === dist[f] + 1 && dist[t] <= k;
      const onPath = k === 3 && ["I-T", "T-N", "N-D"].includes(f + "-" + t);
      return { f, t, color: tree ? LIME : DIM, w: onPath ? 3 : tree ? 1.75 : 1.25 };
    });
    graph(s, N, E);
    T(s, panels[k - 1][0], { x: 10.0, y: 1.95, w: 2.8, h: 0.6, fontSize: 30, color: LIME });
    T(s, panels[k - 1][1], { x: 10.0, y: 2.7, w: 2.8, h: 2.4, fontSize: 18 });
    T(s, "Explorar por capas se llama búsqueda en anchura (BFS).", { x: 10.0, y: 5.7, w: 2.8, h: 1.0, fontSize: 15, color: MUTED });
    notes(s, bfsNotes[k - 1]);
  }

  // ---------------- 14. Pesos ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Tres ideas" });
  head(s, "5 · Tres ideas", "Idea 2: no todos los saltos valen lo mismo");
  {
    const N = clone(VES); N.I.st = "own";
    const quiet = ["I-P", "P-G", "G-S", "S-K", "K-D"], short = ["I-T", "T-N", "N-D"];
    const E = VES_E.map(([f, t, w]) => {
      const k = f + "-" + t;
      return { f, t, wt: w, color: quiet.includes(k) ? LIME : short.includes(k) ? INK : DIM, w: quiet.includes(k) ? 2.5 : short.includes(k) ? 2 : 1.25, dash: short.includes(k) ? "dash" : "solid" };
    });
    graph(s, N, E);
  }
  T(s, "Cada flecha tiene un ruido: lo que llama la atención del equipo de seguridad.", { x: 10.0, y: 1.9, w: 2.8, h: 1.3, fontSize: 17, color: SOFT });
  T(s, [{ text: "3 saltos", options: { fontSize: 26, breakLine: true } }, { text: "ruido 4 + 6 + 5 = 15", options: { fontSize: 15, fontFace: MONO, color: SOFT } }], { x: 10.0, y: 3.35, w: 2.8, h: 0.95 });
  T(s, [{ text: "5 saltos", options: { fontSize: 26, color: LIME, breakLine: true } }, { text: "ruido 1+1+2+1+2 = 7", options: { fontSize: 15, fontFace: MONO, color: LIME } }], { x: 10.0, y: 4.5, w: 2.8, h: 0.95 });
  T(s, "El camino más corto ya no es el de menos saltos.", { x: 10.0, y: 5.75, w: 2.8, h: 0.9, fontSize: 16, color: MUTED });
  notes(s, 
`[18:00 – 19:30] Idea 2: grafos con pesos.

Contar saltos supone que todos los saltos valen lo mismo. En la vida real no es así. Si vais de casa al instituto, no os importa cuántas calles cruzáis sino cuánto tardáis: cada calle tiene un «peso» distinto.

En seguridad el peso que nos importa es el ruido: lo que llama la atención del equipo de seguridad. Cambiar la contraseña de alguien hace mucho ruido (9): esa persona no podrá entrar y llamará a informática. Usar que Pablo ya es del grupo Encargados apenas hace ruido (1).

El camino de 3 saltos suma 4 + 6 + 5 = 15. El de abajo tiene 5 saltos, pero suma 1 + 1 + 2 + 1 + 2 = 7. Un atacante que no quiere que lo pillen prefiere el de abajo, aunque sea más largo.

Cuando las flechas tienen peso, el camino «más corto» es el que menos suma, no el que menos saltos tiene. En un grafo pequeño se puede mirar a ojo, pero en uno grande hay demasiadas combinaciones. Para eso hay un algoritmo: Dijkstra.`);

  // ---------------- 15. Receta Dijkstra ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Tres ideas" });
  head(s, "5 · Tres ideas", "Dijkstra: la receta");
  const receta = [
    "Apunta 0 junto al origen e ∞ junto a los demás.",
    "Elige el nodo sin visitar con el número más pequeño y márcalo.",
    "Para cada flecha que sale de él: si «su número + el peso de la flecha» es menor que lo apuntado en el destino, apunta el nuevo valor.",
    "Repite hasta llegar al destino.",
  ];
  receta.forEach((r, i) => {
    const y = 1.85 + i * 1.2;
    T(s, String(i + 1), { x: 0.6, y, w: 0.7, h: 0.6, fontFace: MONO, fontSize: 34, color: LIME });
    T(s, r, { x: 1.45, y: y + 0.06, w: 6.9, h: 1.1, fontSize: 21 });
  });
  box(s, 8.9, 1.85, 3.8, 4.7);
  T(s, [
    { text: "El truco", options: { fontSize: 21, color: LIME, breakLine: true } },
    { text: "Un nodo marcado ya no cambia nunca: su número es el ruido mínimo para llegar a él.", options: { fontSize: 17, color: SOFT, breakLine: true } },
    { text: " ", options: { fontSize: 10, breakLine: true } },
    { text: "Edsger Dijkstra la ideó en 1956 en unos veinte minutos, tomando café en una terraza de Ámsterdam.", options: { fontSize: 15, color: MUTED } },
  ], { x: 9.15, y: 2.1, w: 3.3, h: 4.2 });
  notes(s, 
`[19:30 – 20:30] La receta de Dijkstra.

Esta es la receta tal cual la tendréis en el juego. Leedla conmigo. No hay fórmulas: solo apuntar números al lado de los nodos y quedarse con el más pequeño.

La idea de fondo: vamos «fijando» nodos de menor a mayor distancia. Cuando un nodo es el más barato de los que quedan, ya no hay forma de llegar a él más barato por otro sitio (porque todos los pesos son positivos), así que su número es definitivo.

Anécdota (verificable): Dijkstra contó que lo inventó en unos veinte minutos, en 1956, sentado en la terraza de un café de Ámsterdam con su prometida, sin papel ni lápiz. Fuente: T. J. Misa y P. L. Frana, «An interview with Edsger W. Dijkstra», Communications of the ACM, 53(8), 2010, pp. 41-47.

Vamos a hacerlo paso a paso con un ejemplo. Si quieres que participen, pide que lo copien en un papel y lo hagan a la vez.`);

  // ---------------- 16-20. Dijkstra paso a paso ----------------
  const DJ = {
    O: { x: 1.3, y: 4.3, letter: "O", bp: "l" }, P: { x: 3.9, y: 2.5, letter: "P", bp: "t" },
    Q: { x: 3.9, y: 6.1, letter: "Q", bp: "l" }, R: { x: 6.5, y: 2.5, letter: "R", bp: "t" },
    X: { x: 7.9, y: 4.3, letter: "X", bp: "r" },
  };
  const DJ_E = [["O", "P", 2], ["O", "Q", 7], ["P", "Q", 4], ["P", "R", 2], ["Q", "X", 1], ["R", "X", 1]];
  const strike = (a, b, fin) => [{ text: a, options: { strike: "sngStrike", color: MUTED } }, { text: " " + b, options: { color: fin ? LIME : INK } }];
  const steps = [
    { vis: [], cur: null, val: { O: ["0"], P: ["∞"], Q: ["∞"], R: ["∞"], X: ["∞"] }, act: [],
      h: "Paso 1", t: "Apuntamos 0 junto al origen, O, e ∞ junto a los demás. Todavía no sabemos llegar a ningún sitio.",
      n: `[20:30 – 24:00] Dijkstra paso a paso (cinco diapositivas).

Queremos ir de O a X haciendo el menor ruido posible. Paso 1 de la receta: 0 junto a O (estar en O no cuesta nada) e infinito junto a los demás, porque aún no sabemos llegar.

Pregunta antes de empezar: a ojo, ¿qué camino elegiríais? Mucha gente dice O → Q → X porque son solo 2 saltos. Apuntad su ruido: 7 + 1 = 8. Vamos a ver si Dijkstra encuentra algo mejor.` },
    { vis: ["O"], cur: "O", val: { O: ["0"], P: ["2"], Q: ["7"], R: ["∞"], X: ["∞"] }, act: ["O-P", "O-Q"],
      h: "Pasos 2 y 3", t: "El más pequeño sin marcar es O (0). Lo marcamos.\nO → P: 0 + 2 = 2. Apuntamos 2.\nO → Q: 0 + 7 = 7. Apuntamos 7.",
      n: `El nodo sin marcar con el número más pequeño es O, con 0. Lo marcamos (en lima).

Miramos sus flechas: a P con peso 2 → 0 + 2 = 2, menor que infinito, apuntamos 2. A Q con peso 7 → 7, apuntamos 7.` },
    { vis: ["O", "P"], cur: "P", val: { O: ["0"], P: ["2"], Q: ["7", "6"], R: ["4"], X: ["∞"] }, act: ["P-Q", "P-R"],
      h: "Repetimos", t: "Ahora el más pequeño es P (2). Lo marcamos.\nP → Q: 2 + 4 = 6, menor que 7: tachamos y apuntamos 6.\nP → R: 2 + 2 = 4.",
      n: `Repetimos. Sin marcar quedan P (2), Q (7), R y X (infinito). El más pequeño es P. Lo marcamos.

Desde P: a Q, 2 + 4 = 6. ¡Es menor que el 7 que teníamos! Tachamos el 7 y apuntamos 6. Este es el paso clave: hemos encontrado un camino mejor a Q dando un rodeo. A R, 2 + 2 = 4.` },
    { vis: ["O", "P", "R"], cur: "R", val: { O: ["0"], P: ["2"], Q: ["6"], R: ["4"], X: ["5"] }, act: ["R-X"],
      h: "Repetimos", t: "El más pequeño sin marcar es R (4). Lo marcamos.\nR → X: 4 + 1 = 5. Apuntamos 5.",
      n: `Quedan Q (6), R (4) y X (infinito). El más pequeño es R. Lo marcamos. Desde R: a X, 4 + 1 = 5. Apuntamos 5.` },
    { vis: ["O", "P", "R", "X"], cur: "X", val: { O: ["0"], P: ["2"], Q: ["6"], R: ["4"], X: ["5"] }, act: [], path: ["O-P", "P-R", "R-X"],
      h: "Hemos llegado", t: "X tiene 5, menos que Q (6): lo marcamos. Es el destino.",
      n: `Quedan Q (6) y X (5). El más pequeño es X, y es el destino: hemos terminado. El ruido mínimo es 5, por O → P → R → X.

Comparad: el camino «evidente», O → Q → X, tenía 2 saltos pero ruido 8. Dijkstra encuentra uno de 3 saltos con ruido 5.

Para saber cuál es el camino, basta con mirar de dónde vino cada número: el 5 de X vino de R, el 4 de R vino de P, el 2 de P vino de O.

En la fase 2 tendréis un reto de Dijkstra sobre otro grafo un poco más grande, con 3 intentos. Haced la tabla en papel: a ojo se falla.` },
  ];
  steps.forEach((st, i) => {
    s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Tres ideas" });
    head(s, "5 · Tres ideas", "Dijkstra, paso a paso");
    const N = clone(DJ);
    for (const id of Object.keys(N)) {
      const fin = st.vis.includes(id);
      if (fin) N[id].st = "own";
      const v = st.val[id];
      N[id].badge = v.length === 2 ? strike(v[0], v[1], fin) : [{ text: v[0], options: { color: fin ? LIME : v[0] === "∞" ? MUTED : INK } }];
    }
    const E = DJ_E.map(([f, t, w]) => {
      const k = f + "-" + t, on = st.act.includes(k) || (st.path || []).includes(k);
      return { f, t, wt: w, color: on ? LIME : INK, w: on ? 2.75 : 1.5 };
    });
    graph(s, N, E);
    T(s, st.h, { x: 9.0, y: 1.95, w: 3.8, h: 0.6, fontSize: 28, color: LIME });
    T(s, st.t.split("\n").map((l, j, a) => ({ text: l, options: { breakLine: j < a.length - 1, paraSpaceAfter: 8, fontSize: j === 0 ? 19 : 17, color: j === 0 ? INK : SOFT } })),
      { x: 9.0, y: 2.75, w: 3.8, h: 2.6, color: INK });
    if (st.path) {
      T(s, [{ text: "Ruido mínimo: 5", options: { fontSize: 26, color: LIME, breakLine: true } }, { text: "O → P → R → X, 3 saltos", options: { fontSize: 15, fontFace: MONO, color: SOFT, breakLine: true } }, { text: "El de menos saltos, O → Q → X, hace ruido 8.", options: { fontSize: 15, color: MUTED } }],
        { x: 9.0, y: 4.2, w: 3.8, h: 1.7 });
    }
    T(s, "Lima: nodo marcado (su número ya no cambia).", { x: 9.0, y: 6.25, w: 3.8, h: 0.5, fontSize: 13, color: MUTED });
    notes(s, st.n);
  });

  // ---------------- 21. Cortar ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Tres ideas" });
  head(s, "5 · Tres ideas", "Idea 3: defender cortando");
  const cutG = (ox) => ({
    A: { x: ox + 0.55, y: 4.2, icon: "user", label: "Atacante", lw2: 1.4, st: "own" },
    M1: { x: ox + 2.2, y: 2.75 }, M2: { x: ox + 2.2, y: 4.2 }, M3: { x: ox + 2.2, y: 5.65 },
    Cc: { x: ox + 3.85, y: 4.2, icon: "server", label: "SRV-CENTRAL", lbox: { x: ox + 3.55, y: 3.0, w: 0 } },
    D: { x: ox + 5.3, y: 4.2, icon: "group", label: "Domain Admins", lw2: 1.6 },
  });
  const cutE = [["A", "M1"], ["A", "M2"], ["A", "M3"], ["M1", "Cc"], ["M2", "Cc"], ["M3", "Cc"], ["Cc", "D"]];
  T(s, "Quitar 3 flechas al azar", { x: 0.6, y: 1.8, w: 5.6, h: 0.45, fontSize: 22 });
  T(s, "Quitar 1 flecha bien elegida", { x: 6.95, y: 1.8, w: 5.6, h: 0.45, fontSize: 22 });
  {
    const cutL = ["A-M1", "M1-Cc", "M3-Cc"], pathL = ["A-M2", "M2-Cc", "Cc-D"];
    graph(s, cutG(0.6), cutE.map(([f, t]) => { const k = f + "-" + t; return cutL.includes(k) ? { f, t, color: RED, dash: "dash", cut: true } : pathL.includes(k) ? { f, t, color: LIME, w: 2.5 } : { f, t, color: INK }; }), { r: 0.3 });
    const N = cutG(6.95); N.Cc.st = "hl";
    graph(s, N, cutE.map(([f, t]) => (f === "Cc" ? { f, t, color: RED, dash: "dash", cut: true } : { f, t, color: INK })), { r: 0.3 });
  }
  T(s, "Sigue habiendo camino.", { x: 0.6, y: 6.25, w: 5.6, h: 0.45, fontSize: 19, color: RED });
  T(s, "No queda ningún camino: SRV-CENTRAL es un punto de estrangulamiento.", { x: 6.95, y: 6.1, w: 5.75, h: 0.8, fontSize: 19, color: LIME });
  notes(s, 
`[24:00 – 25:30] Idea 3: corte mínimo.

Ahora cambiamos de bando. Si sois los defensores y solo tenéis tiempo de arreglar unas pocas cosas, ¿cuáles arregláis?

Izquierda: un defensor «de listas» arregla tres cosas al azar. Ha trabajado mucho… y el atacante sigue teniendo camino por el centro.

Derecha: un defensor «de grafos» mira por dónde pasan todos los caminos. Todos pasan por SRV-CENTRAL. Quitando una sola flecha, la de SRV-CENTRAL a Domain Admins, no queda ningún camino.

A ese sitio por donde pasa todo lo llamamos punto de estrangulamiento (en inglés, chokepoint). Y el menor número de flechas que hay que quitar para desconectar dos nodos se llama corte mínimo.

Aquí tenéis la respuesta a la frase de Lambert: quien piensa en listas se cansa arreglando cosas que no importan; quien piensa en grafos arregla las que cortan todos los caminos.

En la fase 3 seréis el equipo azul y podréis quitar solo 2 flechas. Pensad dónde.`);

  // ---------------- 22. Ética ----------------
  pres.addSection({ title: "Antes de jugar" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Antes de jugar" });
  head(s, "6 · Antes de jugar", "Esto solo se hace con permiso");
  box(s, 0.6, 1.8, 5.925, 2.9, { line: LIME, lw: 1.5 });
  box(s, 6.775, 1.8, 5.925, 2.9, { line: RED, lw: 1.5 });
  T(s, [{ text: "Con permiso", options: { fontSize: 26, color: LIME, breakLine: true } }, { text: " ", options: { fontSize: 8, breakLine: true } }, { text: "La empresa contrata a un equipo rojo y firma por escrito qué se puede atacar y cuándo. Es un trabajo: auditoría, pentest.", options: { fontSize: 19, color: SOFT } }],
    { x: 0.9, y: 2.1, w: 5.3, h: 3.0 });
  T(s, [{ text: "Sin permiso", options: { fontSize: 26, color: RED, breakLine: true } }, { text: " ", options: { fontSize: 8, breakLine: true } }, { text: "Entrar en un sistema ajeno es delito, aunque no rompas nada.", options: { fontSize: 19, color: SOFT, breakLine: true } }, { text: " ", options: { fontSize: 8, breakLine: true } }, { text: "Código Penal, art. 197 bis: de 6 meses a 2 años de prisión.", options: { fontSize: 16, fontFace: MONO, color: SOFT } }],
    { x: 7.075, y: 2.1, w: 5.3, h: 3.0 });
  T(s, "Hoy: una empresa inventada, con permiso y solo dentro del juego.", { x: 0.6, y: 5.2, w: 12.1, h: 0.6, fontSize: 24 });
  notes(s, 
`[25:30 – 26:30] Ética. Breve pero sin bromas.

Todo lo que vais a hacer hoy lo hacen profesionales cada día, y es un trabajo muy demandado. La diferencia entre un profesional y un delincuente es una sola: el permiso. Un equipo rojo tiene un contrato que dice qué puede atacar, cuándo y cómo.

Sin ese permiso, entrar en el ordenador, el correo o la cuenta de otra persona es delito en España, aunque no robes ni rompas nada. Lo castiga el artículo 197 bis del Código Penal con penas de 6 meses a 2 años de prisión. Y sí: probar la contraseña de un compañero «para ver si funciona» también cuenta.

Hoy atacamos Cervantes Logística, que no existe, con mi permiso, y solo dentro del juego. No toquéis nada que no esté en la página del juego.

Fuente: Código Penal (Ley Orgánica 10/1995), art. 197 bis.1, introducido por la Ley Orgánica 1/2015. Texto consolidado en el BOE: https://www.boe.es/buscar/act.php?id=BOE-A-1995-25444`);

  // ---------------- 23. Operación Cervantes ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Antes de jugar" });
  head(s, "6 · Antes de jugar", "Operación Cervantes");
  T(s, [
    { text: "Cervantes Logística S.A. os contrata como equipo rojo.", options: { breakLine: true } },
    { text: " ", options: { fontSize: 8, breakLine: true } },
    { text: "Empezáis con la cuenta de Lucía, la becaria: su contraseña apareció en una filtración.", options: { color: SOFT } },
  ], { x: 0.6, y: 1.85, w: 5.4, h: 2.2, fontSize: 20 });
  graph(s, {
    L: { x: 1.2, y: 4.85, icon: "user", label: "Lucía", sub: "becaria", st: "own", lw2: 1.6 },
    D: { x: 5.2, y: 4.85, icon: "group", label: "Domain Admins", sub: "objetivo", lw2: 1.9 },
  }, [{ f: "L", t: "D", dash: "sysDot", color: SOFT, label: "¿por dónde?", lc: LIME, ls: 16 }], { r: 0.36 });
  T(s, "13 nodos y 15 flechas. Vosotros elegís el camino.", { x: 0.6, y: 6.15, w: 5.4, h: 0.5, fontSize: 16, color: MUTED });
  const fases = [
    ["Fase 1 · 25 min", "Contar saltos", "Pensad: ¿cuál es la ruta con menos saltos? Atacad: explotad la ruta que os resulte más fácil."],
    ["Fase 2 · 15 min", "Sigilo", "Cada flecha muestra su ruido. Gana la ruta más silenciosa. Y un reto de Dijkstra a mano."],
    ["Fase 3 · 10 min", "Cambio de bando", "Sois el equipo azul: quitad solo 2 flechas y dejad a la atacante sin camino."],
    ["Fin", "Puntos y repaso", "La clasificación final y las tres ideas, en el grafo del juego."],
  ];
  fases.forEach(([k, t, d], i) => {
    const y = 1.8 + i * 1.25;
    box(s, 6.6, y, 6.1, 1.1);
    T(s, k, { x: 6.85, y: y + 0.15, w: 2.0, h: 0.3, fontFace: MONO, fontSize: 13, color: LIME });
    T(s, t, { x: 6.85, y: y + 0.45, w: 2.3, h: 0.5, fontSize: 18 });
    T(s, d, { x: 9.2, y: y + 0.1, w: 3.35, h: 0.9, fontSize: 14, color: SOFT, valign: "middle" });
  });
  notes(s, 
`[26:30 – 27:30] La historia y las fases.

Vuestra misión: Cervantes Logística, una empresa de transporte inventada, os ha contratado para auditar su red. Empezáis con la cuenta de Lucía, la becaria, cuya contraseña apareció en una filtración de datos. Tenéis que llegar a Domain Admins.

Veréis el grafo completo desde el principio, como en BloodHound: 13 nodos y 15 flechas. Pero ver una flecha no basta: para recorrerla hay que explotarla, resolviendo un reto corto (un hash, una foto con metadatos, un cifrado, un perfil de una red social…).

Fases (las cambio yo; el cronómetro es orientativo):
1. Contar saltos, 25 minutos. Dos tareas: pensar (marcar la ruta con menos saltos, aunque no la hayáis explotado) y atacar (explotar una ruta completa, la que os resulte más fácil, y declararla). Pista: la ruta más corta no tiene por qué ser la más fácil.
2. Sigilo, 15 minutos. Aparece el ruido de cada flecha. Gana la ruta más silenciosa. Además hay un reto para aplicar Dijkstra a mano.
3. Cambio de bando, 10 minutos. Sois el equipo azul: podéis quitar solo 2 flechas y tenéis que dejar a la atacante sin ningún camino.
4. Fin: puntuación y repaso.`);

  // ---------------- 24. Puntos ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Antes de jugar" });
  head(s, "6 · Antes de jugar", "Cómo se ganan puntos");
  box(s, 0.6, 1.8, 4.6, 4.0); box(s, 5.5, 1.8, 7.2, 4.0);
  T(s, "Retos (uno por flecha)", { x: 0.9, y: 2.05, w: 4.0, h: 0.4, fontSize: 20 });
  [["★", "100"], ["★★", "150"], ["★★★", "200"]].forEach(([st, p], i) => {
    const y = 2.75 + i * 0.7;
    T(s, st, { x: 0.9, y, w: 2.0, h: 0.5, fontSize: 24, color: SOFT, valign: "middle", fontFace: "Arial" });
    T(s, p, { x: 3.0, y, w: 1.9, h: 0.5, fontFace: MONO, fontSize: 26, color: LIME, align: "right", valign: "middle" });
  });
  T(s, "Con pista, 30 puntos menos.", { x: 0.9, y: 4.95, w: 4.0, h: 0.4, fontSize: 15, color: MUTED });
  T(s, "Rutas, Dijkstra y defensa", { x: 5.8, y: 2.05, w: 6.6, h: 0.4, fontSize: 20 });
  [["Fase 1 · pensar: identificar la ruta más corta", "150"], ["Fase 1 · atacar: declarar una ruta explotada", "150"], ["Fase 2 · la ruta más silenciosa (otra ruta: 150)", "400"], ["Fase 2 · reto de Dijkstra", "150"], ["Fase 3 · defensa", "300"]].forEach(([t, p], i) => {
    const y = 2.7 + i * 0.58;
    T(s, t, { x: 5.8, y, w: 5.3, h: 0.45, fontSize: 16, color: SOFT, valign: "middle" });
    T(s, p, { x: 11.1, y, w: 1.3, h: 0.45, fontFace: MONO, fontSize: 22, color: LIME, align: "right", valign: "middle" });
  });
  T(s, "Máximo: 2.700 puntos. En caso de empate gana quien llegó antes. La clasificación se ve en directo en el proyector.", { x: 0.6, y: 6.1, w: 12.1, h: 0.7, fontSize: 17, color: MUTED });
  notes(s, 
`[27:30 – 28:00] Puntos.

No hace falta memorizarlo: está en el juego. Lo importante:
- Cada reto da puntos según su dificultad: 100, 150 o 200. Si pedís pista, 30 menos.
- No hace falta resolver los 12 retos. Elegid bien el camino.
- Hay puntos por pensar (identificar la ruta más corta) aparte de los de atacar. El razonamiento sobre el grafo puntúa tanto como la habilidad con los retos.
- Si empatáis, gana quien llegó antes a esa puntuación: la velocidad cuenta.

La clasificación estará en el proyector todo el rato.`);

  // ---------------- 25. Leyenda ----------------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Antes de jugar" });
  head(s, "6 · Antes de jugar", "Cómo leer el grafo del juego");
  graph(s, {
    a: { x: 1.2, y: 3.3, icon: "user", st: "own", alt: "Nodo controlado" },
    b: { x: 4.6, y: 3.3, icon: "pc", st: "own", alt: "Nodo controlado" },
    c: { x: 8.0, y: 3.3, icon: "user", alt: "Nodo sin controlar" },
    d: { x: 11.4, y: 3.3, icon: "server", alt: "Nodo sin controlar" },
  }, [
    { f: "a", t: "b", w: 2, label: "continua: explotada", lc: INK, ls: 17, lw: 3.0 },
    { f: "b", t: "c", w: 2, dash: "dash", label: "discontinua: atacable", lc: INK, ls: 17, lw: 3.0 },
    { f: "c", t: "d", w: 2, dash: "sysDot", label: "punteada: bloqueada", lc: INK, ls: 17, lw: 3.0 },
  ], { r: 0.36 });
  T(s, "Ya la habéis resuelto.", { x: 1.6, y: 3.85, w: 2.6, h: 0.8, fontSize: 15, color: SOFT, align: "center" });
  T(s, "Sale de un nodo vuestro: haced clic y resolved su reto.", { x: 5.0, y: 3.85, w: 2.6, h: 0.8, fontSize: 15, color: SOFT, align: "center" });
  T(s, "Aún no controláis el nodo del que sale.", { x: 8.4, y: 3.85, w: 2.6, h: 0.8, fontSize: 15, color: SOFT, align: "center" });
  box(s, 0.6, 5.1, 12.1, 1.4);
  s.addShape(pres.shapes.OVAL, { x: 0.95, y: 5.55, w: 0.5, h: 0.5, fill: { color: LIME }, line: { color: LIME, width: 1 }, objectName: "leyenda lima" });
  T(s, [{ text: "Relleno lima: ", options: { color: LIME } }, { text: "nodos que ya controláis.", options: {} }], { x: 1.65, y: 5.45, w: 4.6, h: 0.7, fontSize: 18, valign: "middle" });
  T(s, [{ text: "★ a ★★★: ", options: { color: LIME } }, { text: "dificultad del reto. Ver una flecha no basta: hay que explotarla.", options: {} }], { x: 6.4, y: 5.35, w: 6.1, h: 0.9, fontSize: 18, valign: "middle" });
  notes(s, 
`[28:00 – 28:45] Leyenda del grafo.

Así se ve el grafo en el juego, con un ejemplo que no es el de Cervantes:
- Nodo con relleno lima: lo controláis. Al principio solo Lucía.
- Flecha continua: ya la habéis explotado.
- Flecha discontinua: podéis atacarla ahora, porque sale de un nodo vuestro. Haced clic en ella y se abre su reto.
- Flecha punteada: bloqueada. Para atacarla primero tenéis que controlar el nodo del que sale.
- Las estrellas indican la dificultad de cada reto.

Tres de las flechas son gratis (ya veréis cuáles). Cada reto tiene una pista si os atascáis, a cambio de 30 puntos.`);

  // ---------------- 26. Transición ----------------
  s = pres.addSlide({ masterName: "TRANSICION", sectionTitle: "Antes de jugar" });
  s.addText("Sacad la tarjeta de vuestra pareja", { placeholder: "title" });
  T(s, "Dirección del juego", { x: 0.6, y: 2.95, w: 6, h: 0.3, fontFace: MONO, fontSize: 13, color: MUTED });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 3.35, w: 10.4, h: 1.0, rectRadius: 0.06, fill: { color: BG }, line: { color: LIME, width: 2 }, objectName: "URL del juego (cambiar aquí si hay dominio propio)" });
  T(s, "cervantes-grafos.enriquedelahoz.workers.dev", { x: 0.85, y: 3.35, w: 10.0, h: 1.0, fontFace: MONO, fontSize: 26, color: LIME, valign: "middle", objectName: "URL del juego (texto)" });
  const pasos = ["Abrid la dirección del juego.", "Entrad con el usuario y la contraseña de la tarjeta.", "Elegid el nombre de vuestra pareja. Solo se puede una vez.", "Esperad: la fase 1 empieza cuando os avise."];
  const pw = (12.1 - 3 * 0.25) / 4;
  pasos.forEach((p, i) => {
    const x = 0.6 + i * (pw + 0.25);
    T(s, String(i + 1), { x, y: 4.95, w: 0.5, h: 0.5, fontFace: MONO, fontSize: 24, color: LIME });
    T(s, p, { x: x + 0.5, y: 5.0, w: pw - 0.6, h: 1.2, fontSize: 17, color: SOFT });
  });
  notes(s, 
`[28:45 – 30:00] Al juego.

Repartid (o sacad) las tarjetas. Cada pareja tiene un usuario y una contraseña del tipo roca-5881.

1. Abrid la dirección del juego en el navegador.
2. Entrad con el usuario y la contraseña de la tarjeta.
3. Elegid el nombre de la pareja. Pensadlo bien: solo se puede elegir una vez y saldrá en la clasificación del proyector. Nada ofensivo.
4. Os quedaréis en una sala de espera hasta que yo arranque la fase 1 desde el panel del profesor.

Antes de arrancar: comprueba en /ranking que aparecen todas las parejas conectadas.

URL actual: https://cervantes-grafos.enriquedelahoz.workers.dev
Si cambias a un dominio propio, edita el texto del recuadro lima de esta diapositiva (objeto «URL del juego»).`);

  if (nIdx !== DUR.length) throw new Error(`DUR tiene ${DUR.length} entradas y hay ${nIdx} diapositivas`);
  console.log("Duración total:", mmss(DUR.reduce((a, b) => a + b, 0)));
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("ok", OUT);
}
main().catch((e) => { console.error(e); process.exit(1); });
