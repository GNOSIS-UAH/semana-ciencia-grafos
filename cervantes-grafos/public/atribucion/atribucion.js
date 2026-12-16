/* ¿Quién ha sido? Actividad de atribución (Semana de la Ciencia, UAH). Sin servidor: datos en datos.js. */
(() => {
  "use strict";
  const D = window.DATOS;
  const G = D.groups, GI = Object.fromEntries(G.map(g => [g.id, g]));
  const N = D.numbers;
  const INC = D.incidents, BY = Object.fromEntries(INC.map(i => [i.id, i]));
  const ARCH = INC.filter(i => i.role === "archivo");
  const UNK = INC.filter(i => i.role === "desconocido");
  const FUT = INC.filter(i => i.role === "futuro");
  const DET = INC.filter(i => i.role === "detective");
  const truth = i => atob(i.k).slice(8);
  const col = id => `var(--g-${id})`;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pct = x => Math.round(x * 100) + " %";

  const TYPES = {
    sw: { n: "Malware y herramientas", s: "Malware" },
    dom: { n: "Dominios", s: "Dominios" },
    ip: { n: "Direcciones IP", s: "IP" },
    hash: { n: "Huellas de archivo", s: "Huellas" },
    cve: { n: "Vulnerabilidades", s: "Vulnerab." },
    tec: { n: "Técnicas", s: "Técnicas" },
  };
  function glyph(t, sz = 14, cls = "") {
    const h = sz / 2, r = sz / 2 - 1.5;
    const st = `fill="${t === "sw" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.5"`;
    const shape = {
      sw: `<circle cx="${h}" cy="${h}" r="${r}" ${st}/>`,
      dom: `<circle cx="${h}" cy="${h}" r="${r}" ${st}/>`,
      ip: `<rect x="1.5" y="1.5" width="${sz - 3}" height="${sz - 3}" ${st}/>`,
      hash: `<path d="M${h} 1.5 L${sz - 1.5} ${sz - 1.5} L1.5 ${sz - 1.5}Z" ${st}/>`,
      cve: `<path d="M${h} 1 L${sz - 1} ${h} L${h} ${sz - 1} L1 ${h}Z" ${st}/>`,
      tec: `<path d="M${h} 2 V${sz - 2} M2 ${h} H${sz - 2}" ${st}/>`,
    }[t];
    return `<svg class="${cls}" width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-hidden="true">${shape}</svg>`;
  }

  // ---------- estado (por navegador; si no hay almacenamiento, se juega igual)
  const KEY = "quien-ha-sido-v1";
  const fresh = () => ({ step: 0, pred: null, a2: {}, done2: false, s2: 0, a3: {}, done3: false, s3: 0, det: {}, detIdx: 0 });
  let S = fresh();
  try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* sin almacenamiento */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* nada */ } renderScore(); };
  const total = () => S.s2 + S.s3 + Object.values(S.det).reduce((a, d) => a + (d.pts || 0), 0);
  function renderScore() { $("#score").textContent = total(); }

  const STEPS = ["Sospechosos", "Pistas", "El archivo", "Casos nuevos", "Contra la máquina", "Conclusión"];
  const stepDone = k => [true, !!S.pred, S.done2, S.done3, DET.every(i => S.det[i.id] && S.det[i.id].done), false][k] && k < S.step + 1;
  function renderSteps() {
    $("#steps").innerHTML = STEPS.map((s, k) =>
      `<button data-k="${k}" class="${stepDone(k) ? "done" : ""}" ${k === S.step ? 'aria-current="step"' : ""}><span class="n">${k + 1}</span>${s}</button>`).join("");
    $("#steps").onclick = e => { const b = e.target.closest("button"); if (b) go(+b.dataset.k); };
  }
  function go(k) { S.step = k; save(); render(); window.scrollTo({ top: 0 }); }
  const nextBtn = (label, k, dis = false) => `<div class="next"><button class="btn primary" data-go="${k}" ${dis ? "disabled" : ""}>${label}</button></div>`;
  document.addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b && !b.disabled) go(+b.dataset.go); });

  // ---------- tooltip
  const tip = $("#tip");
  function showTip(html, ev) { tip.innerHTML = html; tip.classList.add("on"); moveTip(ev); }
  function moveTip(ev) { const x = Math.min(ev.clientX + 14, innerWidth - 340); tip.style.left = x + "px"; tip.style.top = (ev.clientY + 14) + "px"; }
  function hideTip() { tip.classList.remove("on"); }

  // ---------- 1. sospechosos
  const FLAG = { "Rusia": "ru", "Corea del Norte": "kp", "China": "cn", "Irán": "ir" };  // SVG de flagcdn.com, servidos en local
  function vSuspects() {
    return `<div class="eyebrow">Nivel 1 · Sospechosos</div>
    <h1>Os llega un ciberataque. ¿Quién ha sido?</h1>
    <p class="lead">Sois el equipo de análisis de un CERT, el servicio que responde a los ciberataques de un país. Cada incidente deja pistas, y con ellas tenéis que atribuirlo, es decir, decidir qué grupo está detrás.</p>
    <p class="lead">De la atribución depende cómo se defiende una empresa, a quién avisa el CERT y, a veces, si un gobierno acusa en público a otro país. Vais a investigar a estos seis grupos. Son reales, y el país que aparece es el que señalan los informes públicos y los gobiernos.</p>
    <div class="grid g3" style="margin-top:var(--s-5)">${G.map(g => `
      <div class="panel suspect" style="--c:${col(g.id)}">
        <div class="head"><h3>${esc(g.name)}</h3><span class="chip">${g.code}</span></div>
        <div class="country">${FLAG[g.country] ? `<img class="flag" src="banderas/${FLAG[g.country]}.svg" alt="" width="24" height="16">` : ""}${esc(g.country)}</div>
        <div class="aka">${esc(g.aka)}</div>
        <p style="font-size:var(--t-small);margin:0">${esc(g.goal)}</p>
      </div>`).join("")}</div>
    <p class="muted" style="margin-top:var(--s-4);font-size:var(--t-small)">Cada empresa de seguridad bautiza a los grupos a su manera; por eso tienen varios nombres. Los «Bear» son rusos, los «Chollima» norcoreanos, los «Panda» chinos y los «Kitten» iraníes.</p>
    ${nextBtn("Ver las pistas", 1)}`;
  }

  // ---------- 2. pistas
  const CLUE_INFO = [
    ["tec", "Técnicas", "El modus operandi: cómo entran en la red y cómo se llevan los datos.", "Correo trampa (phishing) · Robar contraseñas guardadas"],
    ["sw", "Malware y herramientas", "El arma: los programas que usan. Algunos son exclusivos del grupo; otros (con borde discontinuo) son herramientas públicas que usa cualquiera.", "Zebrocy · Industroyer2 · Mimikatz (pública)"],
    ["dom", "Dominios", "Las direcciones web que usan para controlar el malware o engañar a la víctima, como un coche de huida que se cambia en cada golpe.", "updaterweb[.]com · mockbin[.]org"],
    ["ip", "Direcciones IP", "Los servidores desde los que atacan.", "185[.]25[.]50[.]93"],
    ["hash", "Huellas de archivo", "Un hash es la huella dactilar de un archivo: si dos informes tienen el mismo hash, hablan del mismo archivo.", "48ded52752…"],
    ["cve", "Vulnerabilidades", "La puerta que fuerzan: fallos de software con número oficial (CVE).", "CVE-2023-23397 (Outlook)"],
  ];
  function vClues() {
    const opts = [["tec", "Las técnicas"], ["sw", "El malware"], ["dom", "Los dominios"], ["ip", "Las IP"], ["hash", "Las huellas de archivo"]];
    return `<div class="eyebrow">Nivel 2 · Las pistas</div>
    <h1>Qué deja un atacante</h1>
    <p class="lead">Los analistas publican informes sobre cada ataque. De esos informes hemos sacado con inteligencia artificial los seis tipos de pista que veréis en cada ficha.</p>
    <div class="grid g3 clue-types" style="margin-top:var(--s-5)">${CLUE_INFO.map(([t, n, d, ex]) => `
      <div class="panel"><div class="glyph">${glyph(t, 18)}</div><div><h3>${n}</h3><p style="font-size:var(--t-small);margin:0">${d}</p><div class="ex">${esc(ex)}</div></div></div>`).join("")}</div>
    <div class="panel quiz">
      <h2>Antes de jugar, apostad</h2>
      <p>Un grupo vuelve a atacar dos años después, con una campaña nueva. ¿Qué pista creéis que seguirá sirviendo para reconocerlo?</p>
      <div class="opts" id="pred">${opts.map(([k, l]) => `<button class="opt" data-k="${k}" aria-pressed="${S.pred === k}">${l}</button>`).join("")}</div>
      <p class="muted" style="font-size:var(--t-small);margin-top:var(--s-3)">No da puntos. Al final veremos si acertasteis.</p>
    </div>
    ${nextBtn("Abrir el archivo", 2, !S.pred)}`;
  }
  function bindClues() {
    $("#pred").onclick = e => { const b = e.target.closest(".opt"); if (!b) return; S.pred = b.dataset.k; save(); render(); };
  }

  // ---------- grafo (tablero)
  const POS = new Map();  // posiciones persistentes por nodo
  function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  const W = 1000, H = 700;
  // El área crece con el número de nodos para que al activar las técnicas no se amontone todo.
  function layout(nodes, edges, iters, seed = 42) {
    const r = rnd(seed);
    const sc = Math.max(1, Math.sqrt(nodes.length / 110));
    const BW = W * sc, BH = H * sc, cx = W / 2, cy = H / 2;
    const ix = new Map(nodes.map((n, k) => [n.id, k]));
    for (const n of nodes) {
      const p = POS.get(n.id);
      if (p) { n.x = p.x; n.y = p.y; continue; }
      if (n.kind === "clue") {
        const nb = edges.filter(e => e.c === n.id).map(e => POS.get(e.i)).filter(Boolean);
        if (nb.length) { n.x = nb.reduce((a, p) => a + p.x, 0) / nb.length + (r() - .5) * 30; n.y = nb.reduce((a, p) => a + p.y, 0) / nb.length + (r() - .5) * 30; continue; }
      }
      const a = r() * Math.PI * 2, d = (120 + r() * 220) * sc;
      n.x = cx + Math.cos(a) * d * 1.3; n.y = cy + Math.sin(a) * d;
    }
    const deg = new Map(); edges.forEach(e => deg.set(e.c, (deg.get(e.c) || 0) + 1));
    const E = edges.map(e => [ix.get(e.i), ix.get(e.c), 1 / Math.max(1, deg.get(e.c) - 1)]);
    const n = nodes.length;
    const x0 = cx - BW / 2 + 26, x1 = cx + BW / 2 - 26, y0 = cy - BH / 2 + 26, y1 = cy + BH / 2 - 30;
    for (let it = 0; it < iters; it++) {
      const alpha = 1 - it / iters;
      const fx = new Float64Array(n), fy = new Float64Array(n);
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        const dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y;
        const d2 = dx * dx + dy * dy + 1, d = Math.sqrt(d2);
        const rep = (nodes[a].kind === "inc" && nodes[b].kind === "inc" ? 14000 : 2500) / (d2 * d);
        fx[a] += dx * rep; fy[a] += dy * rep; fx[b] -= dx * rep; fy[b] -= dy * rep;
      }
      for (const [a, b, wk] of E) {
        const dx = nodes[b].x - nodes[a].x, dy = nodes[b].y - nodes[a].y, d = Math.sqrt(dx * dx + dy * dy) + 0.01;
        const k = (d - 34) * 0.07 * wk;
        fx[a] += dx / d * k; fy[a] += dy / d * k; fx[b] -= dx / d * k; fy[b] -= dy / d * k;
      }
      for (let a = 0; a < n; a++) {
        if (nodes[a].fixed) continue;
        fx[a] += (cx - nodes[a].x) * 0.004 / sc; fy[a] += (cy - nodes[a].y) * 0.007 / sc;
        const m = Math.min(1, 8 / (Math.hypot(fx[a], fy[a]) + 1e-6));
        nodes[a].x = Math.max(x0, Math.min(x1, nodes[a].x + fx[a] * m * (0.3 + alpha)));
        nodes[a].y = Math.max(y0, Math.min(y1, nodes[a].y + fy[a] * m * (0.3 + alpha)));
      }
    }
  }

  function clueIds(i, types) {  // pistas de un incidente de los tipos activos
    const out = [];
    for (const c of i.clues) if (c.id && types.has(c.t) && c.t !== "tec") out.push(c.id);
    if (types.has("tec")) for (const t of i.allT) out.push("tec:" + t);
    return out;
  }
  function clueMeta(id) {
    if (id.startsWith("tec:")) return { t: "tec", l: D.tech[id.slice(4)] || id.slice(4) };
    return D.nodes[id];
  }

  // board(cfg): cfg.incs, cfg.isUnknown(i), cfg.answer(i) -> gid|null, cfg.revealed, cfg.onSelect
  function Board(root, cfg) {
    const types = new Set(cfg.types || ["sw", "dom", "ip", "hash", "cve"]);
    let sel = cfg.sel || null, pinned = null, anim = null, seed = 42;
    let view = { x: 0, y: 0, w: W, h: H };
    root.innerHTML = `<div class="graphwrap">
      <div class="toolbar">${Object.entries(TYPES).map(([t, o]) =>
        `<button class="tog" data-t="${t}" aria-pressed="${types.has(t)}">${glyph(t, 12)}${o.s}</button>`).join("")}
        <div class="viewbtns">
          <button class="tog" data-v="out" title="Alejar" aria-label="Alejar">−</button>
          <button class="tog" data-v="in" title="Acercar" aria-label="Acercar">+</button>
          <button class="tog" data-v="fit" title="Ver todo el grafo">Encajar</button>
          <button class="tog" data-v="relayout" title="Volver a colocar los nodos">Redistribuir</button>
          <button class="tog" data-v="full" title="Pantalla completa">Pantalla completa</button>
        </div>
      </div>
      <div class="legend">${G.map(g => `<span style="--c:${col(g.id)}"><i></i>${g.code} ${esc(g.name)}</span>`).join("")}<span><i style="background:var(--raised);border:1px solid var(--line-strong)"></i>sin atribuir</span></div>
      <svg class="graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafo de incidentes y pistas compartidas"></svg>
      <div class="graphnote" id="gnote">${cfg.note || ""}</div></div>`;
    const wrap = $(".graphwrap", root), svg = $("svg.graph", root), note = $("#gnote", root);
    let nodes = [], edges = [];
    const setView = () => svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
    function fit() {
      if (!nodes.length) return;
      const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y);
      let x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + 90, y0 = Math.min(...ys) - 30, y1 = Math.max(...ys) + 40;
      const r = svg.clientWidth && svg.clientHeight ? svg.clientWidth / svg.clientHeight : W / H;
      let w = Math.max(x1 - x0, 300), h = Math.max(y1 - y0, 200);
      if (w / h > r) { const nh = w / r; y0 -= (nh - h) / 2; h = nh; } else { const nw = h * r; x0 -= (nw - w) / 2; w = nw; }
      view = { x: x0, y: y0, w, h }; setView();
    }
    function zoom(f, px, py) {  // f < 1 acerca; (px, py) en coordenadas del grafo
      if (px == null) { px = view.x + view.w / 2; py = view.y + view.h / 2; }
      const w = Math.min(Math.max(view.w * f, 150), 6000), k = w / view.w;
      view = { x: px - (px - view.x) * k, y: py - (py - view.y) * k, w, h: view.h * k }; setView();
    }
    function build(opts = {}) {
      const incs = cfg.incs;
      const occ = new Map();
      for (const i of incs) for (const c of clueIds(i, types)) { if (!occ.has(c)) occ.set(c, []); occ.get(c).push(i.id); }
      const clues = [...occ].filter(([, v]) => v.length >= 2);
      nodes = incs.map(i => ({ id: i.id, kind: "inc", inc: i }))
        .concat(clues.map(([c, v]) => ({ id: c, kind: "clue", meta: clueMeta(c), deg: v.length })));
      edges = clues.flatMap(([c, v]) => v.map(i => ({ i, c })));
      if (opts.reset) nodes.forEach(n => POS.delete(n.id));
      const before = nodes.map(n => POS.get(n.id) && { ...POS.get(n.id) });
      const fresh = nodes.every(n => !POS.has(n.id));
      layout(nodes, edges, fresh ? 600 : 260, seed);
      const after = nodes.map(n => ({ x: n.x, y: n.y }));
      nodes.forEach(n => POS.set(n.id, { x: n.x, y: n.y }));
      if (anim) cancelAnimationFrame(anim);
      const t0 = performance.now(), dur = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500;
      const v0 = { ...view };
      nodes.forEach((n, j) => { n.x = after[j].x; n.y = after[j].y; });
      fit(); const v1 = { ...view };
      const step = now => {
        const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
        nodes.forEach((n, j) => { const b = before[j] || after[j]; n.x = b.x + (after[j].x - b.x) * e; n.y = b.y + (after[j].y - b.y) * e; });
        view = { x: v0.x + (v1.x - v0.x) * e, y: v0.y + (v1.y - v0.y) * e, w: v0.w + (v1.w - v0.w) * e, h: v0.h + (v1.h - v0.h) * e }; setView();
        draw();
        anim = k < 1 ? requestAnimationFrame(step) : null;
      };
      anim = requestAnimationFrame(step);
    }
    const byNode = () => new Map(nodes.map(n => [n.id, n]));
    function incStyle(i) {
      const unk = cfg.isUnknown(i);
      if (!unk || cfg.revealed) { const g = truth(i); return { fill: col(g), stroke: unk ? "var(--ink)" : col(g), txt: GI[g].code, tc: "#0f0f0f", dash: "" }; }
      const a = cfg.answer(i);
      if (a && a !== "?") return { fill: "var(--bg)", stroke: col(a), txt: GI[a].code, tc: col(a), dash: "4 3" };
      if (a === "?") return { fill: "var(--bg)", stroke: "var(--ink)", txt: "¿?", tc: "var(--ink)", dash: "4 3" };
      return { fill: "var(--raised)", stroke: "var(--line-strong)", txt: "?", tc: "var(--ink)", dash: "" };
    }
    function draw() {
      const P = byNode();
      const focus = pinned || null;
      const hotInc = focus ? new Set(edges.filter(e => e.c === focus).map(e => e.i)) : null;
      const selClues = sel ? new Set(edges.filter(e => e.i === sel).map(e => e.c)) : null;
      let s = "";
      for (const e of edges) {
        const a = P.get(e.i), b = P.get(e.c);
        const hot = (focus && e.c === focus) || (!focus && sel && e.i === sel);
        const dim = (focus && e.c !== focus) || (!focus && sel && !selClues.has(e.c));
        s += `<line class="edge ${hot ? "hot" : ""} ${dim ? "dim" : ""}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
      }
      for (const n of nodes) {
        if (n.kind !== "clue") continue;
        const t = n.meta.t, dim = (focus && n.id !== focus) || (!focus && sel && !selClues.has(n.id));
        const r = 4 + Math.min(4, n.deg);
        const sh = {
          sw: `<circle class="shape" r="${r}"/>`, dom: `<circle class="shape" r="${r}"/>`,
          ip: `<rect class="shape" x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}"/>`,
          hash: `<path class="shape" d="M0 ${-r - 1} L${r + 1} ${r} L${-r - 1} ${r}Z"/>`,
          cve: `<path class="shape" d="M0 ${-r - 1} L${r + 1} 0 L0 ${r + 1} L${-r - 1} 0Z"/>`,
          tec: `<path class="shape" d="M0 ${-r} V${r} M${-r} 0 H${r}"/>`,
        }[t];
        const lab = (t === "sw" && n.deg >= 2) || focus === n.id ? `<text x="${r + 4}" y="3">${esc(n.meta.l)}</text>` : "";
        s += `<g class="clue ${t} ${n.meta.pub ? "pub" : ""} ${dim ? "dim" : ""} ${focus === n.id ? "hot" : ""}" data-id="${esc(n.id)}" transform="translate(${n.x},${n.y})"><circle r="${r + 6}" fill="transparent"/>${sh}${lab}</g>`;
      }
      for (const n of nodes) {
        if (n.kind !== "inc") continue;
        const st = incStyle(n.inc), dim = focus && !hotInc.has(n.id);
        s += `<g class="inc ${sel === n.id ? "sel" : ""} ${dim ? "dim" : ""}" data-id="${n.id}" transform="translate(${n.x},${n.y})">
          <rect x="-15" y="-15" width="30" height="30" rx="4" fill="${st.fill}" stroke="${st.stroke}" ${st.dash ? `stroke-dasharray="${st.dash}"` : ""}/>
          <text fill="${st.tc}">${st.txt}</text><text y="25" fill="var(--muted)" style="font-size:9.5px;font-weight:400">${n.inc.year}</text></g>`;
      }
      svg.innerHTML = s;
      svg.classList.toggle("soft", !focus);
    }
    // ---- interacción: arrastrar nodos, desplazar el fondo, rueda para el zoom
    const toGraph = ev => { const m = svg.getScreenCTM().inverse(); return { x: (ev.clientX * m.a + ev.clientY * m.c + m.e), y: (ev.clientX * m.b + ev.clientY * m.d + m.f) }; };
    let drag = null;
    svg.addEventListener("pointerdown", e => {
      if (e.button !== 0) return;
      if (anim) { cancelAnimationFrame(anim); anim = null; nodes.forEach(n => POS.set(n.id, { x: n.x, y: n.y })); }
      const g = e.target.closest("g"), p = toGraph(e);
      drag = { g: g && { id: g.dataset.id, inc: g.classList.contains("inc") }, sx: e.clientX, sy: e.clientY, p, moved: false, v: { ...view } };
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", e => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
      drag.moved = true; hideTip(); svg.classList.add("grabbing");
      if (drag.g) {
        const n = nodes.find(x => x.id === drag.g.id), p = toGraph(e);
        n.x = p.x; n.y = p.y; POS.set(n.id, { x: n.x, y: n.y }); draw();
      } else {
        const k = drag.v.w / svg.clientWidth;
        view = { ...drag.v, x: drag.v.x - (e.clientX - drag.sx) * k, y: drag.v.y - (e.clientY - drag.sy) * k }; setView();
      }
    });
    svg.addEventListener("pointerup", () => {
      const d = drag; drag = null; svg.classList.remove("grabbing");
      if (!d || d.moved) return;
      if (!d.g) { pinned = null; draw(); describe(null); return; }
      if (d.g.inc) { sel = d.g.id; pinned = null; draw(); cfg.onSelect && cfg.onSelect(sel); }
      else { pinned = pinned === d.g.id ? null : d.g.id; draw(); describe(pinned); }
    });
    svg.addEventListener("pointercancel", () => { drag = null; svg.classList.remove("grabbing"); });
    svg.addEventListener("wheel", e => { e.preventDefault(); const p = toGraph(e); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, p.x, p.y); }, { passive: false });
    svg.addEventListener("mousemove", e => {
      if (drag && drag.moved) return;
      const g = e.target.closest("g");
      if (!g) return hideTip();
      if (g.classList.contains("clue")) {
        const m = clueMeta(g.dataset.id), n = edges.filter(x => x.c === g.dataset.id).length;
        showTip(`<b>${esc(m.l)}</b><br><span class="muted">${TYPES[m.t].n}${m.pub ? " · herramienta pública" : ""} · en ${n} incidentes</span>`, e);
      } else {
        const i = BY[g.dataset.id];
        showTip(`<b>${esc(i.title)}</b><br><span class="muted">${i.year}</span>`, e);
      }
    });
    svg.addEventListener("mouseleave", hideTip);
    function describe(id) {
      if (!id) { note.innerHTML = cfg.note || ""; return; }
      const m = clueMeta(id), ins = edges.filter(x => x.c === id).map(x => BY[x.i]);
      const known = ins.filter(i => !cfg.isUnknown(i) || cfg.revealed).map(i => truth(i));
      const gs = [...new Set(known)];
      note.innerHTML = `<b>${esc(m.l)}</b> (${TYPES[m.t].n.toLowerCase()}) aparece en ${ins.length} incidentes` +
        (gs.length ? `; entre los ya atribuidos, de ${gs.map(g => `<span style="color:${col(g)}">${GI[g].name}</span>`).join(", ")}.` : ".") +
        (m.pub ? " Es una herramienta pública: la puede usar cualquiera." : "") +
        (m.t === "tec" ? " Las técnicas se repiten entre grupos: casi todos hacen phishing o roban contraseñas." : "");
    }
    function setFull(on) {
      wrap.classList.toggle("full", on);
      document.body.classList.toggle("noscroll", on);
      const b = root.querySelector('[data-v="full"]'); b.textContent = on ? "Salir" : "Pantalla completa"; b.setAttribute("aria-pressed", on);
      requestAnimationFrame(fit);
    }
    document.addEventListener("keydown", e => { if (e.key === "Escape" && wrap.classList.contains("full")) setFull(false); });
    root.querySelector(".toolbar").addEventListener("click", e => {
      const v = e.target.closest("[data-v]");
      if (v) {
        const a = v.dataset.v;
        if (a === "in") zoom(1 / 1.3); else if (a === "out") zoom(1.3); else if (a === "fit") fit();
        else if (a === "relayout") { seed = (seed * 7 + 13) % 997 + 1; pinned = null; build({ reset: true }); }
        else if (a === "full") setFull(!wrap.classList.contains("full"));
        return;
      }
      const b = e.target.closest(".tog"); if (!b) return;
      const t = b.dataset.t; types.has(t) ? types.delete(t) : types.add(t);
      b.setAttribute("aria-pressed", types.has(t)); pinned = null;
      if (t === "tec" && types.has(t)) note.innerHTML = "Con las técnicas activadas casi todo se conecta con todo, porque grupos distintos usan las mismas y solas distinguen poco. Usad la rueda o los botones para acercaros, y «Redistribuir» para recolocar los nodos.";
      else note.innerHTML = cfg.note || "";
      build();
    });
    build();
    return { redraw: draw, select: id => { sel = id; draw(); }, sharedIds: () => new Set(nodes.filter(n => n.kind === "clue").map(n => n.id)), types };
  }

  // ficha de incidente
  function cardHTML(i, shared, opts = {}) {
    const unk = opts.unknown;
    const groups = {};
    for (const c of i.clues) (groups[c.t] = groups[c.t] || []).push(c);
    const roleTxt = unk ? (opts.revealed ? `Era <b style="color:${col(truth(i))}">${GI[truth(i)].name}</b>` : "Sin atribuir")
      : `Atribuido a <b style="color:${col(truth(i))}">${GI[truth(i)].name}</b>`;
    return `<div class="panel card">
      <div class="meta">${i.year} · ${roleTxt}</div>
      <h3>${esc(i.title)}</h3>
      <div class="cl">${Object.keys(TYPES).filter(t => groups[t]).map(t => `
        <div class="clgroup"><div class="k">${TYPES[t].n}</div><div>${groups[t].map(c => c.more
          ? `<span class="tag more">y ${c.more} más</span>` : `<span class="tag ${shared.has(c.id) ? "shared" : ""} ${c.pub ? "pub" : ""} ${c.t === "tec" ? "txt" : ""}" title="${shared.has(c.id) ? "Aparece en otros incidentes del tablero" : ""}">${esc(c.l)}</span>`).join("")}
          </div></div>`).join("")}</div>
      ${opts.extra || ""}</div>`;
  }
  function assignHTML(i, cur, withUnknown) {
    return `<div class="assign">${G.map(g => `<button style="--c:${col(g.id)}" data-a="${g.id}" aria-pressed="${cur === g.id}"><span class="chip" style="--c:${col(g.id)};height:20px;min-width:26px">${g.code}</span>${esc(g.name.replace(" Group", "").replace(" Team", ""))}</button>`).join("")}
      ${withUnknown ? `<button class="wide unk" data-a="?" aria-pressed="${cur === "?"}">No hay pistas suficientes</button>` : ""}</div>`;
  }

  // enlaces que delatan: tipos de pista que un incidente comparte con incidentes del grupo verdadero
  function giveaways(i, pool) {
    const g = truth(i), mine = new Set(i.clues.filter(c => c.id).map(c => c.id));
    const cnt = {};
    for (const j of pool) {
      if (j.id === i.id || truth(j) !== g) continue;
      for (const c of j.clues) if (c.id && mine.has(c.id) && c.t !== "tec" && !(c.t === "sw" && c.pub)) cnt[c.t] = (cnt[c.t] || new Set()).add(c.id);
    }
    const PL = { sw: ["un malware", "malware"], dom: ["un dominio", "dominios"], ip: ["una IP", "IP"], hash: ["una huella de archivo", "huellas de archivo"], cve: ["una vulnerabilidad", "vulnerabilidades"] };
    return ["hash", "ip", "dom", "cve", "sw"].filter(t => cnt[t]).map(t => cnt[t].size === 1 ? PL[t][0] : `${cnt[t].size} ${PL[t][1]}`);
  }

  // ---------- 3 y 4. tableros
  function vBoard(level) {
    const L2 = level === 2;
    const incs = L2 ? ARCH.concat(UNK) : ARCH.concat(UNK, FUT);
    const unknowns = L2 ? UNK : FUT;
    const A = L2 ? S.a2 : S.a3, done = L2 ? S.done2 : S.done3;
    const head = L2
      ? `<div class="eyebrow">Nivel 3 · El archivo (2018-2023)</div><h1>Unid los incidentes por sus pistas</h1>
         <p class="lead">Cada cuadrado es un incidente real. Los de color ya están atribuidos; los grises (<b>?</b>), no. Cada pista que comparten dos incidentes es una línea entre ellos. Atribuid los ${unknowns.length} incidentes grises.</p>`
      : `<div class="eyebrow">Nivel 4 · Casos nuevos (2024-2026)</div><h1>Los grupos vuelven con campañas nuevas</h1>
         <p class="lead">Llegan ${unknowns.length} incidentes nuevos, de 2024 a 2026. El archivo ya incluye todo lo anterior y el trabajo es el mismo. Acertar suma 100 y fallar resta 50; si creéis que no hay pistas suficientes, decidlo, y no suma ni resta.</p>`;
    return `${head}
      <div class="board"><div id="boardroot"></div><div class="side" id="side"></div></div>
      <div id="after"></div>`;
  }
  function bindBoard(level) {
    const L2 = level === 2;
    const incs = L2 ? ARCH.concat(UNK) : ARCH.concat(UNK, FUT);
    const unknowns = L2 ? UNK : FUT;
    const A = L2 ? S.a2 : S.a3;
    const isDone = () => L2 ? S.done2 : S.done3;
    let sel = unknowns.find(i => !A[i.id])?.id || unknowns[0].id;
    const B = Board($("#boardroot"), {
      incs, sel,
      isUnknown: i => unknowns.includes(i), answer: i => A[i.id] || null, revealed: isDone(),
      onSelect: id => { sel = id; side(); },
      note: "Pulsad una pista (círculo, cuadradito, triángulo…) para ver qué incidentes la comparten y un incidente para ver su ficha. Podéis arrastrar los nodos, mover el fondo y acercaros con la rueda del ratón.",
    });
    function side() {
      const i = BY[sel], unk = unknowns.includes(i);
      const shared = B.sharedIds();
      let extra = "";
      if (unk && !isDone()) extra = assignHTML(i, A[i.id], !L2);
      if (unk && isDone()) {
        const a = A[i.id], ok = a === truth(i);
        extra = `<div class="toast" style="color:${a === "?" ? "var(--muted)" : ok ? "var(--accent)" : "var(--bad)"}">${a === "?" ? "Dijisteis que no había pistas suficientes." : ok ? "Acertasteis." : `Dijisteis ${GI[a].name}.`}</div>` +
          (i.ml ? `<div class="muted" style="font-size:var(--t-small)">La máquina dijo ${GI[i.ml].name} (${pct(i.mlP)} de confianza).</div>` : "");
      }
      const left = unknowns.filter(u => !A[u.id]).length;
      $("#side").innerHTML = cardHTML(i, shared, { unknown: unk, revealed: isDone(), extra }) +
        `<div class="panel"><h3>Incidentes por atribuir</h3><ol class="todo">${unknowns.map(u => `<li><a href="#" data-sel="${u.id}" class="${A[u.id] ? "ok" : ""}" style="color:inherit">${esc(u.title)}</a> ${A[u.id] ? `<span class="chip" style="--c:${A[u.id] === "?" ? "var(--ink)" : col(A[u.id])};height:18px;min-width:24px">${A[u.id] === "?" ? "¿?" : GI[A[u.id]].code}</span>` : ""}</li>`).join("")}</ol>
        ${isDone() ? "" : `<button class="btn primary" id="close" ${left ? "disabled" : ""}>${left ? `Faltan ${left}` : "Cerrar el caso"}</button>`}</div>`;
      $("#side").onclick = e => {
        const a = e.target.closest("[data-a]"), s = e.target.closest("[data-sel]");
        if (s) { e.preventDefault(); sel = s.dataset.sel; B.select(sel); side(); return; }
        if (a && !isDone()) {
          A[sel] = a.dataset.a; save(); B.redraw();
          const nx = unknowns.find(u => !A[u.id]); if (nx) { sel = nx.id; B.select(sel); }
          side();
        }
        if (e.target.id === "close") finish();
      };
    }
    function finish() {
      let pts = 0;
      for (const u of unknowns) { const a = A[u.id]; pts += a === truth(u) ? 100 : (a === "?" || L2 ? 0 : -50); }
      if (L2) { S.done2 = true; S.s2 = pts; } else { S.done3 = true; S.s3 = pts; }
      save(); render();
    }
    side();
    if (isDone()) $("#after").innerHTML = L2 ? after2() : after3();
  }
  function after2() {
    const ok = UNK.filter(u => S.a2[u.id] === truth(u)).length;
    return `<div class="panel" style="margin-top:var(--s-5)">
      <h2>${ok} de ${UNK.length} acertados · ${S.s2} puntos</h2>
      ${UNK.map(u => { const gw = giveaways(u, ARCH); const g = truth(u); const a = S.a2[u.id];
        return `<div class="result" style="--c:${col(g)}"><b>${esc(u.title)}</b> · era ${GI[g].name} <span class="${a === g ? "good" : "badc"}">${a === g ? "· acertado" : `· dijisteis ${GI[a].name}`}</span><br><span class="muted">Lo delataba: compartía ${gw.length ? gw.join(", ") : "poco"} con incidentes de ${GI[g].name}.</span></div>`; }).join("")}
      <p class="lead" style="margin-top:var(--s-4)">Muchas veces los delataba un hash, una IP o un dominio idéntico. Dos informes que comparten el mismo archivo o el mismo servidor casi siempre hablan de la misma campaña, contada por dos empresas distintas, así que lo que habéis reconocido son operaciones concretas. ¿Qué pasará cuando el grupo vuelva con una campaña nueva?</p>
    </div>${nextBtn("Ver los casos nuevos", 3)}`;
  }
  function bars(rows, max = 1) {
    return `<div class="bars">${rows.map(r => `<div class="barrow ${r.base ? "base" : ""}" style="--c:${r.c || "var(--ink)"}"><div>${r.l}</div><div class="track"><div class="fill" style="width:${(r.v / max) * 100}%"></div></div><div class="val">${pct(r.v)}</div></div>`).join("")}</div>`;
  }
  function after3() {
    const ok2 = UNK.filter(u => S.a2[u.id] === truth(u)).length / UNK.length;
    const ok3 = FUT.filter(u => S.a3[u.id] === truth(u)).length / FUT.length;
    const ml = FUT.filter(u => u.ml === truth(u)).length;
    const R = N.rolling;
    const predName = { tec: "las técnicas", sw: "el malware", dom: "los dominios", ip: "las IP", hash: "las huellas de archivo" }[S.pred] || "—";
    return `<div class="panel" style="margin-top:var(--s-5)">
      <h2>${FUT.filter(u => S.a3[u.id] === truth(u)).length} de ${FUT.length} acertados · ${S.s3} puntos</h2>
      ${FUT.map(u => { const gw = giveaways(u, ARCH.concat(UNK)); const g = truth(u); const a = S.a3[u.id];
        return `<div class="result" style="--c:${col(g)}"><b>${esc(u.title)}</b> (${u.year}) · era ${GI[g].name}
          <span class="${a === g ? "good" : a === "?" ? "" : "badc"}">· ${a === g ? "acertado" : a === "?" ? "sin pistas suficientes" : `dijisteis ${GI[a].name}`}</span>
          · <span class="muted">máquina: ${GI[u.ml].name}${u.ml === g ? " ✓" : " ✗"}</span><br>
          <span class="muted">${gw.length ? `Compartía ${gw.join(", ")} con casos antiguos de ${GI[g].name}.` : `No compartía casi nada con los casos antiguos de ${GI[g].name}.`}</span></div>`; }).join("")}
      <p class="lead" style="margin-top:var(--s-4)">Casi no quedan hashes ni IP en común: el grupo cambia de servidores y recompila sus archivos en cada campaña. Lo que suele repetirse es su malware. La máquina acertó ${ml} de ${FUT.length}, casi siempre en los casos con malware conocido. En el estudio completo, con 50 casos nuevos, acierta la mitad.</p>
    </div>
    <div class="compare" style="margin-top:var(--s-4)">
      <div class="panel"><h3>Vosotros</h3>
        ${bars([{ l: "El archivo", v: ok2, c: "var(--accent)" }, { l: "Casos nuevos", v: ok3, c: "var(--accent)" }])}
      </div>
      <div class="panel"><h3>A la máquina le pasa lo mismo</h3>
        <p class="muted" style="font-size:var(--t-small)">Estudio de la UAH con ${N.n_reports} informes reales de ${N.n_actors} grupos. Mismo modelo, dos formas de examinarlo:</p>
        ${bars([{ l: "Examen mezclado", v: N.random_full }, { l: "Examen con el futuro", v: N.temporal_full }, { l: "Apostar al más frecuente", v: N.majority_temporal, base: true }])}
        <p class="muted" style="font-size:var(--t-small);margin-top:var(--s-3)">«Examen mezclado»: el modelo estudia con informes al azar y se examina con otros del mismo montón. Como en el archivo, ha visto la misma campaña en el estudio y en el examen.</p>
      </div>
    </div>
    <div class="panel" style="margin-top:var(--s-4)"><h3>¿Qué pista sigue sirviendo al año siguiente?</h3>
      <p class="muted" style="font-size:var(--t-small)">El modelo estudia los informes hasta un año y se examina con los del siguiente. Se repite cuatro veces, con 154 informes. Vosotros apostasteis por <b style="color:var(--accent)">${predName}</b>.</p>
      ${bars([{ l: "Solo técnicas", v: R.tecnicas }, { l: "+ vulnerab. y dominios", v: R.tecnicas_cve_dominios }, { l: "Solo malware", v: R.software, c: "var(--accent)" }, { l: "Todo junto", v: R.todo }, { l: "Apostar al más frecuente", v: R.mayoritaria, base: true }])}
      <p class="muted" style="font-size:var(--t-small);margin-top:var(--s-3)">Las IP y las huellas de archivo no mejoran nada: cambian en cada campaña. Las técnicas solas apenas superan a apostar siempre por el grupo más frecuente.</p>
    </div>${nextBtn("Competir contra la máquina", 4)}`;
  }

  // ---------- 5. contra la máquina
  function softmax(z) { const m = Math.max(...z), e = z.map(x => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map(x => x / s); }
  function probs(revealed) {
    const z = D.model.b.slice();
    for (const f of revealed) { const w = D.model.w[f]; if (w) w.forEach((x, g) => z[g] += x); }
    return softmax(z);
  }
  function vDet() {
    return `<div class="eyebrow">Nivel 5 · Contra la máquina</div>
    <h1>Vosotros contra el modelo</h1>
    <p class="lead">Una máquina que ha estudiado los informes hasta 2023 da puntos a cada grupo por cada pista. Destapad pistas, mirad cómo cambia de opinión y decidid cuando lo tengáis claro. Si acertáis, ganáis 150 puntos menos 15 por cada pista destapada, con un mínimo de 30.</p>
    <div class="casebar" id="cases">${DET.map((i, k) => `<button data-k="${k}" ${k === S.detIdx ? 'aria-current="true"' : ""} class="${S.det[i.id]?.done ? "done" : ""}">Caso ${k + 1}</button>`).join("")}</div>
    <div id="detroot"></div>`;
  }
  function bindDet() {
    $("#cases").onclick = e => { const b = e.target.closest("button"); if (b) { S.detIdx = +b.dataset.k; save(); render(); } };
    const i = DET[S.detIdx];
    const st = S.det[i.id] = S.det[i.id] || { rev: [], guess: null, done: false, pts: 0 };
    const ids = G.map(g => g.id);
    function draw() {
      const p = st.done ? i.pAll : probs(st.rev);
      const last = st.rev[st.rev.length - 1];
      const lc = last && i.det.find(c => c.f === last);
      let contrib = "";
      if (lc && !st.done) {
        const w = D.model.w[last];
        const top = w.map((x, g) => [x, g]).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).slice(0, 3);
        contrib = `<div class="contrib">Última pista, <b style="color:var(--ink)">${esc(lc.l)}</b>: ${top.filter(([x]) => Math.round(x * 10)).map(([x, g]) => `<span style="color:${col(ids[g])}">${x > 0 ? "+" : "−"}${Math.abs(Math.round(x * 10))} a ${G[g].code}</span>`).join(" · ") || "casi no cambia nada"}</div>`;
      }
      const order = ids.map((g, k) => [g, p[k]]).sort((a, b) => b[1] - a[1]);
      const tg = truth(i);
      const groups = {};
      for (const c of i.det) (groups[c.t] = groups[c.t] || []).push(c);
      $("#detroot").innerHTML = `<div class="det">
        <div class="panel card"><div class="meta">${i.year} · Caso ${S.detIdx + 1} de ${DET.length}</div><h3>${esc(i.title)}</h3>
          ${Object.keys(TYPES).filter(t => groups[t]).map(t => `<div style="margin-top:var(--s-3)"><div class="muted" style="font-size:var(--t-small);margin-bottom:6px">${TYPES[t].n}</div><div class="hidden-clues">${groups[t].map(c => {
            const open = st.done || st.rev.includes(c.f);
            return open ? `<span class="hc open ${c.pub ? "pub" : ""}">${esc(c.l)}</span>` : `<button class="hc" data-f="${esc(c.f)}">${glyph(t, 11)} destapar</button>`;
          }).join("")}</div></div>`).join("")}
          <p class="muted" style="font-size:var(--t-small);margin-top:var(--s-4)">Pistas destapadas: ${st.rev.length}${st.done ? "" : ` · si acertáis ahora: ${Math.max(30, 150 - 15 * st.rev.length)} puntos`}</p>
        </div>
        <div class="side">
          <div class="panel"><h3>${st.done ? "La máquina, con todas las pistas" : st.rev.length ? "Lo que piensa la máquina" : "Sin pistas, la máquina apuesta por el grupo con más informes"}</h3>
            ${bars(order.map(([g, v]) => ({ l: GI[g].name, v, c: col(g) })))}${contrib}</div>
          <div class="panel">${st.done ? `
            <h3 style="color:${st.guess === tg ? "var(--accent)" : "var(--bad)"}">${st.guess === tg ? `Acertasteis: +${st.pts}` : `Era ${GI[tg].name}. Dijisteis ${GI[st.guess].name}.`}</h3>
            <p>${esc(i.txt)}</p>
            <p class="muted" style="font-size:var(--t-small)">La máquina, con todas las pistas, decía ${GI[ids[i.pAll.indexOf(Math.max(...i.pAll))]].name}: ${ids[i.pAll.indexOf(Math.max(...i.pAll))] === tg ? "acertó" : "se equivocó"}.</p>
            ${S.detIdx < DET.length - 1 ? `<button class="btn primary" id="nextcase">Siguiente caso</button>` : `<button class="btn primary" data-go="5">Conclusión</button>`}`
            : `<h3>Vuestra respuesta</h3>${assignHTML(i, st.guess, false)}<div style="margin-top:var(--s-3)"><button class="btn primary" id="decide" ${st.guess ? "" : "disabled"}>Decidir</button></div>`}
          </div></div></div>`;
    }
    $("#detroot").onclick = e => {
      const h = e.target.closest("[data-f]"), a = e.target.closest("[data-a]");
      if (h && !st.done) { st.rev.push(h.dataset.f); save(); draw(); }
      if (a && !st.done) { st.guess = a.dataset.a; save(); draw(); }
      if (e.target.id === "decide" && st.guess) {
        st.done = true; st.pts = st.guess === truth(i) ? Math.max(30, 150 - 15 * st.rev.length) : 0; save(); renderSteps(); draw();
        $("#cases").innerHTML = DET.map((x, k) => `<button data-k="${k}" ${k === S.detIdx ? 'aria-current="true"' : ""} class="${S.det[x.id]?.done ? "done" : ""}">Caso ${k + 1}</button>`).join("");
      }
      if (e.target.id === "nextcase") { S.detIdx++; save(); render(); }
    };
    draw();
  }

  // ---------- 6. conclusión
  function vEnd() {
    const R = N.rolling;
    const predOk = S.pred === "sw";
    return `<div class="eyebrow">Nivel 6 · Conclusión</div>
    <h1>Atribuir es estimar una probabilidad</h1>
    <p class="lead">Habéis hecho ${total()} puntos. El estudio de la UAH llega a lo mismo que habéis visto jugando:</p>
    <div class="lesson"><div class="num">1</div><div><h3>Hashes, IP y dominios caducan</h3><p>Unen informes de la misma campaña, pero al año siguiente el grupo usa servidores y archivos nuevos y esas pistas dejan de servir. Un modelo que parece acertar el ${pct(N.random_full)} con un examen mezclado baja al ${pct(N.temporal_full)} con incidentes futuros.</p></div></div>
    <div class="lesson"><div class="num">2</div><div><h3>El malware dura más</h3><p>Es la pista que mejor se conserva: solo con él se acierta el ${pct(R.software)} de los casos del año siguiente, frente al ${pct(R.tecnicas)} de las técnicas. ${S.pred ? (predOk ? "Vuestra apuesta era la buena." : "Vuestra apuesta no era la mejor.") : ""} Cuando el grupo estrena herramienta, como Sandworm con Kapeka, la máquina falla.</p></div></div>
    <div class="lesson"><div class="num">3</div><div><h3>Cómo se examina un modelo cambia el resultado</h3><p>Los mejores modelos publicados, con aciertos de más del 80 %, se evaluaron con el examen mezclado. Para saber si un modelo sirve hay que examinarlo con casos posteriores a los que usó para aprender.</p></div></div>
    <div class="lesson"><div class="num">4</div><div><h3>Los informes ya dicen quién fue</h3><p>Buscar el nombre del grupo en el texto acierta el ${pct(N.name_rule)}. Una IA como las que usáis acierta el ${pct(N.llm_masked)} aunque le tapemos los nombres, porque ya conoce esas campañas. En los dos casos la máquina copia la atribución que ya hizo el analista, sin mirar las pistas.</p></div></div>
    <div class="panel" style="margin-top:var(--s-5)"><h3>Las pistas también se pueden falsificar</h3>
      <p style="margin:0">En los Juegos Olímpicos de invierno de 2018 (Corea del Sur), el malware Olympic Destroyer dejó la ceremonia de inauguración sin wifi ni web. Su código imitaba a propósito el de Lazarus (Corea del Norte) para despistar. Tras meses de análisis, los investigadores y varios gobiernos lo atribuyeron a Sandworm (Rusia). Estaba en vuestro archivo: un cuadrado rosa de 2018.</p></div>
    <p class="quote">Cuando un gobierno acusa a otro país de un ciberataque, puede haber sanciones: en 2020 la Unión Europea sancionó a las unidades del GRU que hay detrás de Sandworm (por NotPetya) y de APT28 (por el ataque al Parlamento alemán). Por eso la atribución combina pistas técnicas, contexto, víctimas e inteligencia, y siempre se da con un grado de confianza.</p>
    <div class="panel project" style="margin-top:var(--s-5)">
      <div class="eyebrow">De dónde salen los datos</div>
      <h2>El proyecto APT-GRAN</h2>
      <p>APT-GRAN (Atribución Inteligente de Amenazas Persistentes Avanzadas mediante Redes Neuronales y Modelado en Grafos) es un proyecto de investigación de la Universidad de Alcalá que estudia cómo averiguar qué grupo está detrás de una intrusión. Como en esta actividad, representa cada ataque como un grafo de herramientas, servidores, técnicas e indicadores, y entrena redes neuronales de grafos para que aprendan qué relaciones entre ataques importan.</p>
      <p>Todo lo que habéis jugado sale de su trabajo. Por un lado, una colección de 1.394 informes públicos de ciberataques de 2018 a 2024, más 148 de 2025 y 2026; una inteligencia artificial extrajo las técnicas de cada informe y las comprobó contra el texto. Por otro, un estudio con ${N.n_reports} de esos informes de ${N.n_actors} grupos que compara cómo aciertan los modelos con el examen mezclado y con casos futuros. El modelo de esta actividad es una versión reducida (6 grupos, ${N.mini.n_train} informes hasta 2023) que acierta el ${pct(N.mini.acc_future)} de los ${N.mini.n_test} informes de 2024-2026.</p>
      <p class="muted" style="font-size:var(--t-small);margin:0">Investigadores principales: Enrique de la Hoz de la Hoz y Laura María Cornejo Bueno, de los grupos NetIS (GNOSIS) y GHEODE de la UAH, con el apoyo de la Cátedra Isdefe-UAH. Más información en <a href="https://gnosis-uah.github.io/apt-gran/" target="_blank" rel="noopener">gnosis-uah.github.io/apt-gran</a>.</p>
    </div>
    <div class="next"><button class="btn" id="reset">Empezar de nuevo</button></div>`;
  }
  function bindEnd() {
    const b = $("#reset");
    b.onclick = () => {
      if (b.dataset.sure) { S = fresh(); POS.clear(); save(); render(); return; }
      b.dataset.sure = 1; b.textContent = "Pulsad otra vez para borrar el progreso";
    };
  }

  // ---------- render
  function render() {
    renderSteps(); renderScore(); hideTip();
    const app = $("#app");
    const v = [vSuspects, vClues, () => vBoard(2), () => vBoard(3), vDet, vEnd][S.step];
    if (S.step === 3 && !S.done2) {
      app.innerHTML = `<div class="panel"><h2>Primero, el archivo</h2><p>Cerrad el nivel 3 antes de ver los casos nuevos: el archivo de este nivel incluye sus respuestas.</p><button class="btn primary" data-go="2">Ir al archivo</button></div>`; return;
    }
    app.innerHTML = v();
    if (S.step === 1) bindClues();
    if (S.step === 2) bindBoard(2);
    if (S.step === 3) bindBoard(3);
    if (S.step === 4) bindDet();
    if (S.step === 5) bindEnd();
  }
  render();
})();
