// Demo automática de «¿Quién ha sido?» para proyectar: un "analista" juega la actividad entera a ritmo humano.
// No hace trampa: decide cada incidente por las pistas que comparte con casos ya atribuidos (hash, IP, dominio,
// malware propio, CVE). Si no comparte nada, en los casos nuevos dice «No hay pistas suficientes».
//
// Uso (desde cervantes-grafos/):
//   node tools/demo_atribucion.mjs                 # servidor local + ventana normal
//   node tools/demo_atribucion.mjs --full          # pantalla completa (para el proyector)
//   node tools/demo_atribucion.mjs --loop          # al terminar, vuelve a empezar
//   node tools/demo_atribucion.mjs --nivel 3     # empezar en un reto (3 archivo, 4 casos nuevos, 5 contra la máquina)
//   node tools/demo_atribucion.mjs --speed 1.5     # más rápido (0.7 = más lento)
//   node tools/demo_atribucion.mjs --url https://…/atribucion/   # contra la web publicada
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const argv = process.argv.slice(2);
const flag = f => argv.includes(f);
const opt = (f, d) => { const k = argv.indexOf(f); return k >= 0 ? argv[k + 1] : d; };
const SPEED = parseFloat(opt("--speed", "1")) || 1;

// ---------- datos (los mismos que usa la página)
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "atribucion", "datos.js"), "utf8"), ctx);
const D = ctx.window.DATOS;
const GI = Object.fromEntries(D.groups.map(g => [g.id, g]));
const truth = i => Buffer.from(i.k, "base64").toString("latin1").slice(8);
const R = r => D.incidents.filter(i => i.role === r);
const ARCH = R("archivo"), UNK = R("desconocido"), FUT = R("futuro"), DET = R("detective");
const WT = { hash: 5, ip: 4, dom: 3, sw: 2, cve: 1 };
const NAME = { hash: "la misma huella de archivo", ip: "la misma IP", dom: "el mismo dominio", sw: "el mismo malware", cve: "la misma vulnerabilidad" };

function decide(i, pool) {  // → { g, clue } o { g: null }
  const score = {}, best = {};
  for (const c of i.clues) {
    if (!c.id || c.t === "tec" || (c.t === "sw" && c.pub)) continue;
    for (const j of pool) if (j.clues.some(x => x.id === c.id)) {
      const g = truth(j); score[g] = (score[g] || 0) + WT[c.t];
      if (!best[g] || WT[c.t] > WT[best[g].t]) best[g] = c;
    }
  }
  const top = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return top ? { g: top[0], clue: best[top[0]] } : { g: null };
}
function probs(rev) {
  const z = D.model.b.slice();
  for (const f of rev) (D.model.w[f] || []).forEach((x, g) => z[g] += x);
  const m = Math.max(...z), e = z.map(x => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0);
  return e.map(x => x / s);
}

// ---------- servidor estático mínimo
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
async function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => srv.listen(0, "127.0.0.1", r));
  return `http://127.0.0.1:${srv.address().port}/atribucion/`;
}

// ---------- cursor visible y subtítulos
const OVERLAY = () => {
  const css = `#demo-cursor{position:fixed;left:0;top:0;width:22px;height:22px;margin:-3px 0 0 -3px;z-index:2147483647;pointer-events:none;transition:transform .08s}
    #demo-cursor svg{filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
    #demo-cursor.down{transform:scale(.82)}
    .demo-ripple{position:fixed;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;border:3px solid #dafa9c;z-index:2147483646;pointer-events:none;animation:demo-r .55s ease-out forwards}
    @keyframes demo-r{from{transform:scale(.3);opacity:1}to{transform:scale(1.6);opacity:0}}
    #demo-cap{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);max-width:min(1100px,92vw);z-index:2147483645;pointer-events:none;
      background:rgba(12,12,12,.92);color:#f2f2ee;border-left:6px solid #dafa9c;border-radius:10px;padding:14px 22px;
      font:500 24px/1.35 "Host Grotesk",system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);opacity:0;transition:opacity .35s}
    #demo-cap.on{opacity:1}#demo-cap b{color:#dafa9c;font-weight:600}`;
  const add = () => {
    if (document.getElementById("demo-cursor")) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const c = document.createElement("div"); c.id = "demo-cursor";
    c.innerHTML = `<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2 L3 18 L7.5 14 L10.5 20.5 L13.5 19 L10.5 12.8 L16.5 12.8 Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
    document.body.appendChild(c);
    const cap = document.createElement("div"); cap.id = "demo-cap"; document.body.appendChild(cap);
    addEventListener("mousemove", e => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; }, true);
    addEventListener("mousedown", e => {
      c.classList.add("down");
      const r = document.createElement("div"); r.className = "demo-ripple"; r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
      document.body.appendChild(r); setTimeout(() => r.remove(), 600);
    }, true);
    addEventListener("mouseup", () => c.classList.remove("down"), true);
  };
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", add) : add();
};

// ---------- acciones "humanas"
let page, mx = 640, my = 400;
const wait = ms => new Promise(r => setTimeout(r, ms / SPEED));
const jitter = (k = 1) => (Math.random() - .5) * 2 * k;
async function caption(html, ms = 0) {
  await page.evaluate(h => { const c = document.getElementById("demo-cap"); if (!c) return; c.innerHTML = h; c.classList.toggle("on", !!h); }, html);
  if (ms) await wait(ms);
}
async function moveTo(x, y) {
  const d = Math.hypot(x - mx, y - my), steps = Math.max(8, Math.round(d / 18));
  const cx = (mx + x) / 2 + jitter(d * .12), cy = (my + y) / 2 + jitter(d * .12);  // curva suave
  for (let s = 1; s <= steps; s++) {
    const t = s / steps, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const px = (1 - e) ** 2 * mx + 2 * (1 - e) * e * cx + e * e * x, py = (1 - e) ** 2 * my + 2 * (1 - e) * e * cy + e * e * y;
    await page.mouse.move(px, py);
    await new Promise(r => setTimeout(r, 12 / SPEED));
  }
  mx = x; my = y;
}
async function visible(loc) {  // el SVG se redibuja entero: se mide y se reintenta si el nodo se ha recreado
  for (let t = 0; t < 8; t++) {
    try {
      await loc.first().waitFor({ state: "visible", timeout: 4000 });
      const r = await loc.first().evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, ok: r.top >= 70 && r.bottom <= innerHeight - 120 }; }, null, { timeout: 2000 });
      if (r.ok) return r;
      await loc.first().evaluate(el => el.scrollIntoView({ behavior: "smooth", block: "center" }), null, { timeout: 2000 });
      await page.waitForFunction(() => new Promise(ok => { const y = scrollY; setTimeout(() => ok(scrollY === y), 120); }), null, { timeout: 4000 }).catch(() => {});
      const r2 = await loc.first().evaluate(el => el.getBoundingClientRect().toJSON(), null, { timeout: 2000 });
      if (r2 && r2.width) return r2;
    } catch (e) { if (t > 6) throw e; }
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error("No encuentro " + loc);
}
async function hover(sel, ms = 600) {
  const b = await visible(page.locator(sel));
  await moveTo(b.x + b.width / 2 + jitter(Math.min(4, b.width / 5)), b.y + b.height / 2 + jitter(Math.min(3, b.height / 5)));
  await wait(ms);
}
async function click(sel, pause = 700) {
  if (process.env.DEBUG) console.log("click", sel);
  await hover(sel, 250);
  const b = await visible(page.locator(sel));  // por si la página se ha movido mientras llegaba el cursor
  if (mx < b.x || mx > b.x + b.width || my < b.y || my > b.y + b.height) await moveTo(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down(); await new Promise(r => setTimeout(r, 90)); await page.mouse.up();
  await wait(pause);
}
async function scrollBy(dy, ms = 1400) {
  await page.evaluate(y => scrollBy({ top: y, behavior: "smooth" }), dy);
  await wait(ms);
}
async function scrollTop() { await page.evaluate(() => scrollTo({ top: 0, behavior: "smooth" })); await wait(800); }
async function readDown(total, chunk = 320, ms = 2200) {  // baja leyendo
  for (let y = 0; y < total; y += chunk) await scrollBy(chunk, ms);
}
const short = s => s.length > 70 ? s.slice(0, 68) + "…" : s;

// ---------- niveles
async function level1() {
  await caption("Somos el equipo de análisis de un CERT. Primero, los <b>sospechosos</b>.", 3500);
  for (const g of D.groups) await hover(`.suspect:nth-child(${D.groups.indexOf(g) + 1})`, 1100);
  await caption("Seis grupos reales, de Rusia, Corea del Norte, China e Irán.", 2500);
  await click('[data-go="1"]', 1200);
}
async function level2() {
  await caption("Seis tipos de pista: técnicas, malware, dominios, IP, huellas de archivo y vulnerabilidades.", 3000);
  for (let k = 1; k <= 6; k++) await hover(`.clue-types .panel:nth-child(${k})`, 900);
  await caption("Nos piden apostar: ¿qué pista seguirá sirviendo dos años después?", 2500);
  for (const k of ["tec", "ip", "hash"]) await hover(`#pred [data-k="${k}"]`, 500);
  await caption("Apostamos por <b>el malware</b>: los servidores se cambian fácil, las herramientas no tanto.");
  await click('#pred [data-k="sw"]', 2200);
  await click('[data-go="2"]', 1500);
}
async function explainGraph() {
  await caption("Cada cuadrado es un incidente; cada línea, una pista compartida. Los grises están <b>sin atribuir</b>.", 3800);
  await caption("Si encendemos las <b>técnicas</b>, todo se conecta con todo…");
  await click('.tog[data-t="tec"]', 3200);
  await caption("…porque casi todos los grupos hacen lo mismo. Las apagamos.");
  await click('.tog[data-t="tec"]', 2000);
}
async function solveBoard(list, pool, withUnknown) {
  for (const [n, i] of list.entries()) {
    const d = decide(i, pool);
    await caption(`Caso ${n + 1} de ${list.length}: <b>${short(i.title)}</b>`);
    await click(`svg.graph g.inc[data-id="${i.id}"]`, 1500);
    if (d.g) {
      const cs = `svg.graph g.clue[data-id="${CSS(d.clue.id)}"]`;
      if (await page.locator(cs).count()) {
        await caption(`Comparte <b>${NAME[d.clue.t]}</b> (${d.clue.l}) con casos de ${GI[d.g].name}.`);
        await click(cs, 2600);
        await click(cs, 400);  // quitar el resaltado
      } else await caption(`Comparte ${NAME[d.clue.t]} con casos de ${GI[d.g].name}.`, 2200);
      await caption(`Lo atribuimos a <b>${GI[d.g].name}</b>.`);
      await click(`#side [data-a="${d.g}"]`, 1300);
    } else {
      await caption("No comparte hashes, IP, dominios ni malware propio con nada del archivo. Solo técnicas genéricas.", 3200);
      await caption("Mejor no arriesgar: <b>no hay pistas suficientes</b>.");
      await click('#side [data-a="?"]', 1300);
    }
  }
  await caption("Todo asignado. Cerramos el caso.");
  await click("#close", 1800);
}
const CSS = s => s.replace(/["\\]/g, "\\$&");
const toBoard = async () => { await page.evaluate(() => document.querySelector(".board").scrollIntoView({ behavior: "smooth", block: "start" })); await wait(1000); };
async function level3() {
  await wait(1200); await toBoard();
  await explainGraph();
  await solveBoard(UNK, ARCH, false);
  await caption("Veamos qué los delataba.", 1000);
  await visible(page.locator("#after h2"));
  await caption("Casi siempre, un hash, una IP o un dominio idéntico: era <b>la misma campaña</b>.");
  await readDown(900, 300, 2000);
  await click('[data-go="3"]', 1500);
}
async function level4() {
  await caption("Ahora llegan <b>casos nuevos</b>, de 2024 a 2026. Fallar resta 50 puntos.", 3800);
  await toBoard();
  await solveBoard(FUT, ARCH.concat(UNK), true);
  await visible(page.locator("#after h2"));
  await caption("En los casos nuevos ya casi no quedan hashes ni IP en común. Lo que se repite es <b>el malware</b>.");
  await readDown(800, 280, 2300);
  await caption("Y a la máquina le pasa lo mismo: con casos futuros acierta mucho menos.");
  await readDown(900, 300, 2600);
  await click('[data-go="4"]', 1500);
}
async function level5() {
  await caption("Último reto: <b>contra la máquina</b>. Destapamos pistas una a una y vemos qué piensa.", 3800);
  for (const [k, i] of DET.entries()) {
    if (k) await caption(`Caso ${k + 1}: <b>${short(i.title)}</b>`, 1500);
    else await caption(`Caso 1: <b>${short(i.title)}</b>`, 1500);
    const rev = [];
    for (const c of i.det) {
      await click(`#detroot [data-f="${CSS(c.f)}"]`, 1500);
      rev.push(c.f);
      const p = probs(rev), top = p.indexOf(Math.max(...p));
      await caption(`Pista: <b>${c.l}</b>. La máquina se inclina por ${D.groups[top].name} (${Math.round(p[top] * 100)} %).`, 1400);
      if (rev.length >= 3 && p[top] >= 0.7) break;
    }
    const p = probs(rev), g = D.groups[p.indexOf(Math.max(...p))].id;
    await caption(`Con ${rev.length} pistas lo vemos claro: <b>${GI[g].name}</b>.`);
    await click(`#detroot [data-a="${g}"]`, 900);
    await click("#decide", 1500);
    const ok = g === truth(i);
    await caption(ok ? "¡Acertamos!" : `Fallamos: era <b>${GI[truth(i)].name}</b>. La máquina también nos engañó.`, 2000);
    await hover("#detroot .side .panel:last-child p", 400);
    await caption("Leamos por qué.", 4500);
    if (k < DET.length - 1) await click("#nextcase", 1500);
  }
  await click('#detroot [data-go="5"]', 1500);
}
async function level6() {
  await caption("Conclusión: atribuir es <b>estimar una probabilidad</b>.", 3000);
  await readDown(700, 230, 2600);
  await caption("Y las pistas se pueden falsificar: Olympic Destroyer imitaba a Lazarus.");
  await readDown(600, 220, 2800);
  await caption("Todo sale del proyecto <b>APT-GRAN</b> de la Universidad de Alcalá.");
  await readDown(800, 260, 2600);
  await caption("");
}

// ---------- programa
const NIVEL = Math.min(6, Math.max(1, parseInt(opt("--nivel", "1")) || 1));
function startState() {  // estado guardado como si ya se hubieran jugado los niveles anteriores (todo acertado)
  if (NIVEL === 1) return null;
  const a2 = Object.fromEntries(UNK.map(i => [i.id, truth(i)]));
  const a3 = Object.fromEntries(FUT.map(i => { const d = decide(i, ARCH.concat(UNK)); return [i.id, d.g || "?"]; }));
  const s3 = FUT.reduce((a, i) => a + (a3[i.id] === truth(i) ? 100 : a3[i.id] === "?" ? 0 : -50), 0);
  return { step: NIVEL - 1, pred: NIVEL > 2 ? "sw" : null, a2: NIVEL > 3 ? a2 : {}, done2: NIVEL > 3, s2: NIVEL > 3 ? 1000 : 0,
    a3: NIVEL > 4 ? a3 : {}, done3: NIVEL > 4, s3: NIVEL > 4 ? s3 : 0, det: {}, detIdx: 0 };
}
const url = opt("--url", null) || await serve();
const browser = await chromium.launch({
  headless: flag("--headless"),
  args: flag("--full") ? ["--start-fullscreen"] : ["--window-size=1600,1000"],
  ignoreDefaultArgs: ["--enable-automation"],
});
const context = await browser.newContext({ viewport: flag("--headless") ? { width: 1600, height: 900 } : null });
await context.addInitScript(OVERLAY);
page = await context.newPage();
page.on("close", () => process.exit(0));
console.log("Demo en", url, "· cierra la ventana para salir");
do {
  await page.goto(url);
  await page.evaluate(st => { try { localStorage.clear(); if (st) localStorage.setItem("quien-ha-sido-v1", JSON.stringify(st)); } catch (e) { } }, startState());
  await page.reload();
  await page.waitForSelector("#app > *");
  mx = 640; my = 400;
  await wait(1500);
  try { for (const L of [level1, level2, level3, level4, level5, level6].slice(NIVEL - 1)) await L(); }
  catch (e) { if (flag("--headless")) await page.screenshot({ path: opt("--shot", "demo-fin.png") }); throw e; }
  await scrollTop();
  await caption("Fin de la demostración. ¡Ahora os toca a vosotros!", 8000);
} while (flag("--loop"));
await caption("Fin de la demostración. ¡Ahora os toca a vosotros!");
if (flag("--headless")) { await page.screenshot({ path: opt("--shot", "demo-fin.png"), fullPage: false }); await browser.close(); process.exit(0); }
