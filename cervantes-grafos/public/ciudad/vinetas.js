/* =========================================================================
   Viñetas: pequeñas animaciones que explican un paso («así funciona»).
   Expone globalThis.VINETAS = { id: { titulo, html, correr(v) } }.
   Las abre demo.js sobre el mapa con c.vineta(id, pie).

   `correr(v)` recibe:
     v.esperar(ms)               espera de demo (pausa, velocidad; Intro la acelera hasta el final)
     v.clase(sel, clase, on)     pone o quita una clase en los elementos de la viñeta ('' = la raíz)
     v.mover(sel, x, y)          traslada un elemento (con transición CSS)
     v.escribir(sel, texto, ms, mascara)  teclea un texto letra a letra
     v.texto(sel, texto)
     v.el(sel)                   el elemento (para medir posiciones)
   Los iconos son los <symbol> del mapa (#i-camara, #i-router…).
   Direcciones IP del rango de documentación (203.0.113.0/24) y dominios .example.
   ========================================================================= */
(function (root) {
  'use strict';

  const ico = (n, x, y, s) => `<use class="vn-ico" href="#i-${n}" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}"/>`;
  const nodo = (n, x, y, r = 18, cls = '') =>
    `<g class="vn-nodo ${cls}"><circle cx="${x}" cy="${y}" r="${r}"/>${ico(n, x, y, r * 1.15)}</g>`;
  const fisico = (n, x, y, r = 15, cls = '') =>
    `<g class="vn-nodo vn-fis ${cls}"><rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" rx="3"/>${ico(n, x, y, r * 1.2)}</g>`;
  const paquete = (cls, x, y) => `<g class="vn-paquete ${cls}" style="transform:translate(${x}px,${y}px)"><circle r="5"/></g>`;

  // ------------------------------------------------------------------ dos capas
  const A = [[185, 62], [305, 50], [430, 84], [260, 104]];          // capa de red
  const B = A.map(([x, y]) => [x, y + 150]);                        // capa física
  const capas = {
    titulo: 'Dos redes sobre la misma ciudad',
    html: `<svg viewBox="0 0 560 300" class="vn-capas" role="img" aria-label="Dos planos superpuestos: la red de datos arriba y la red física abajo">
      <g class="vn-abajo">
        <polygon class="vn-plano" points="160,180 530,180 430,275 60,275"/>
        <text class="vn-tx" x="66" y="294">Capa física: luz, agua, frío</text>
        <path class="vn-linea-fis" d="M${B[3][0]},${B[3][1]} Q${B[3][0] + 80},${B[3][1] + 25} ${B[2][0]},${B[2][1]}"/>
        <path class="vn-linea-fis" d="M${B[3][0]},${B[3][1]} Q${B[3][0] - 30},${B[3][1] - 45} ${B[1][0]},${B[1][1]}"/>
        <path class="vn-linea-fis" d="M${B[3][0]},${B[3][1]} Q${B[3][0] - 70},${B[3][1] + 10} ${B[0][0]},${B[0][1]}"/>
        <path class="vn-linea-fis" d="M${B[2][0]},${B[2][1]} Q${B[2][0] - 50},${B[2][1] - 40} ${B[1][0]},${B[1][1]}"/>
        ${fisico('copo', ...B[0])}${fisico('cruz', ...B[1])}${fisico('gota', ...B[2])}${fisico('rayo', ...B[3])}
      </g>
      <g class="vn-vert">
        <line x1="${A[2][0]}" y1="${A[2][1] + 18}" x2="${B[2][0]}" y2="${B[2][1] - 15}"/>
        <line x1="${A[3][0]}" y1="${A[3][1] + 18}" x2="${B[3][0]}" y2="${B[3][1] - 15}"/>
        <text class="vn-tx vn-tx-ink" x="${A[2][0] + 10}" y="${A[2][1] + 50}">controla</text>
        <text class="vn-tx vn-tx-ink" x="${A[3][0] + 10}" y="${A[3][1] + 50}">controla</text>
      </g>
      <g class="vn-arriba">
        <polygon class="vn-plano" points="160,30 530,30 430,125 60,125"/>
        <text class="vn-tx" x="160" y="20">Capa de red: datos</text>
        <line class="vn-linea" x1="${A[0][0]}" y1="${A[0][1]}" x2="${A[1][0]}" y2="${A[1][1]}"/>
        <line class="vn-linea" x1="${A[1][0]}" y1="${A[1][1]}" x2="${A[2][0]}" y2="${A[2][1]}"/>
        <line class="vn-linea" x1="${A[1][0]}" y1="${A[1][1]}" x2="${A[3][0]}" y2="${A[3][1]}"/>
        <line class="vn-linea" x1="${A[0][0]}" y1="${A[0][1]}" x2="${A[3][0]}" y2="${A[3][1]}"/>
        ${nodo('camara', ...A[0], 16)}${nodo('router', ...A[1], 16)}${nodo('chip', ...A[2], 16, 'vn-ot')}${nodo('servidor', ...A[3], 16, 'vn-ot')}
      </g>
    </svg>`,
    async correr(v) {
      await v.esperar(1200);
      v.clase('', 'separado');
      await v.esperar(1500);
      v.clase('', 'verticales');
      await v.esperar(2200);
    },
  };

  // ------------------------------------------------------------------ la puerta abierta
  const puerta = {
    titulo: 'Una puerta abierta hacia Internet',
    html: `<svg viewBox="0 0 560 240" class="vn-puerta" role="img" aria-label="Un escáner desde Internet encuentra un puerto abierto en un router y llega a una cámara">
      ${nodo('globo', 70, 125, 26)}
      <text class="vn-tx" x="70" y="172" text-anchor="middle">Internet</text>
      <g class="vn-ondas">
        <path d="M108,100 a34,34 0 0 1 0,50"/><path d="M122,88 a52,52 0 0 1 0,74"/><path d="M136,76 a70,70 0 0 1 0,98"/>
      </g>
      <path class="vn-casa" d="M240,105 L370,40 L500,105"/>
      <path class="vn-casa" d="M255,100 V145 M255,185 V225 H485 V100"/>
      <line class="vn-hoja" x1="255" y1="145" x2="255" y2="185"/>
      <text class="vn-tx vn-etq-puerto" x="245" y="138" text-anchor="end">puerto 23 abierto</text>
      <text class="vn-tx" x="370" y="215" text-anchor="middle">una casa del Barrio Norte</text>
      ${nodo('router', 305, 165, 18)}
      <g class="vn-objetivo">${nodo('camara', 425, 165, 20)}</g>
      ${paquete('vn-sonda', 100, 125)}
    </svg>
    <div class="vn-term"><span class="vn-prompt">escáner &gt;</span> <span class="vn-res"></span><span class="vn-cursor-t"></span></div>`,
    async correr(v) {
      v.clase('.vn-ondas', 'activo');
      await v.esperar(1000);
      v.mover('.vn-sonda', 250, 165);
      await v.esperar(900);
      v.clase('', 'puerto');
      await v.esperar(900);
      v.mover('.vn-sonda', 305, 165);
      await v.esperar(500);
      v.mover('.vn-sonda', 425, 165);
      await v.esperar(800);
      v.clase('.vn-objetivo .vn-nodo', 'encontrado');
      v.clase('.vn-sonda', 'oculto');
      await v.escribir('.vn-res', '203.0.113.24   23/tcp abierto   cámara CamYa CY-200', 32);
      await v.esperar(1800);
    },
  };

  // ------------------------------------------------------------------ el correo
  const correo = {
    titulo: 'Un correo que mete prisa',
    html: `<div class="vn-correo">
      <div class="vn-correo-cab">
        <div><span class="k">De</span> Henaria Energía <span class="vn-dir">&lt;avisos@henaria-energia.example&gt;</span></div>
        <div><span class="k">Asunto</span> Factura pendiente: evite el corte de luz</div>
      </div>
      <p>Su factura de octubre sigue pendiente de pago. Para evitar el corte de suministro, revísela hoy mismo.</p>
      <span class="vn-boton">Ver factura</span>
      <p class="vn-aviso"><span class="vn-abriendo">Abriendo factura.pdf…</span> <b>El atacante ya controla este ordenador.</b></p>
      <p class="vn-nota">Las pistas: la prisa y un remitente que no es el de siempre.</p>
      <svg class="vn-raton" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 2 L4 20 L9 15 L12.5 22 L15.5 20.5 L12 14 L19 14 Z"/></svg>
    </div>`,
    async correr(v) {
      await v.esperar(1600);
      const b = v.el('.vn-boton');
      v.mover('.vn-raton', b.offsetLeft + b.offsetWidth * 0.6, b.offsetTop + b.offsetHeight * 0.45);
      await v.esperar(1100);
      v.clase('.vn-boton', 'pulsado');
      await v.esperar(350);
      v.clase('.vn-boton', 'pulsado', false);
      v.clase('', 'abre');
      await v.esperar(1200);
      v.clase('', 'cae');
      await v.esperar(1400);
      v.clase('', 'pista');
      await v.esperar(1800);
    },
  };

  // ------------------------------------------------------------------ la contraseña de fábrica
  const INTENTOS = [['admin', '1234'], ['root', 'root'], ['admin', 'admin']];
  const login = {
    titulo: 'La contraseña de fábrica',
    html: `<div class="vn-login">
      <div class="vn-disp">
        <div class="vn-disp-cab"><svg class="vn-mini" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-camara" width="24" height="24"/></svg><b>CamYa CY-200</b><span class="vn-estado">en línea</span></div>
        <label>Usuario<span class="vn-campo" data-c="u"></span></label>
        <label>Contraseña<span class="vn-campo" data-c="p"></span></label>
        <span class="vn-boton">Entrar</span>
        <p class="vn-msg"></p>
      </div>
      <div class="vn-lista">
        <div class="k">Lista del gusano</div>
        <ol>${INTENTOS.map(([u, p], i) => `<li data-i="${i}"><span>${u}</span><span>${p}</span></li>`).join('')}<li><span>support</span><span>support</span></li><li><span>…</span><span></span></li></ol>
      </div>
    </div>`,
    async correr(v) {
      await v.esperar(900);
      for (const [i, [u, p]] of INTENTOS.entries()) {
        const ok = i === INTENTOS.length - 1;
        v.clase(`.vn-lista li[data-i="${i}"]`, 'prueba');
        v.texto('.vn-msg', ''); v.clase('.vn-msg', 'mal', false);
        await v.escribir('[data-c="u"]', u, 70);
        await v.escribir('[data-c="p"]', p, 70, '•');
        await v.esperar(300);
        v.clase('.vn-boton', 'pulsado');
        await v.esperar(300);
        v.clase('.vn-boton', 'pulsado', false);
        v.clase(`.vn-lista li[data-i="${i}"]`, 'prueba', false);
        if (!ok) {
          v.texto('.vn-msg', 'Usuario o contraseña incorrectos'); v.clase('.vn-msg', 'mal');
          v.clase(`.vn-lista li[data-i="${i}"]`, 'falla');
          await v.esperar(1000);
          v.texto('[data-c="u"]', ''); v.texto('[data-c="p"]', '');
        } else {
          v.clase(`.vn-lista li[data-i="${i}"]`, 'acierta');
          v.texto('.vn-msg', 'Bienvenido, admin');
          await v.esperar(900);
          v.clase('', 'infectada');
          v.texto('.vn-estado', 'infectada');
          await v.esperar(2000);
        }
      }
    },
  };

  // ------------------------------------------------------------------ el gusano se copia
  const DEST = [
    { y: 55, txt: 'contraseña de fábrica', cae: true },
    { y: 140, txt: 'contraseña de fábrica', cae: true },
    { y: 225, txt: 'contraseña cambiada', cae: false },
  ];
  const copia = {
    titulo: 'El gusano se copia',
    html: `<svg viewBox="0 0 560 280" class="vn-copia" role="img" aria-label="Una cámara infectada intenta entrar en otras tres; caen las que tienen la contraseña de fábrica">
      ${DEST.map(d => `<line class="vn-linea vn-disc" x1="110" y1="140" x2="362" y2="${d.y}"/>`).join('')}
      ${nodo('camara', 90, 140, 22, 'inf')}
      <text class="vn-tx" x="90" y="186" text-anchor="middle">infectada</text>
      ${DEST.map((d, i) => `<g class="vn-dest" data-i="${i}">${nodo('camara', 382, d.y, 20)}<text class="vn-tx" x="412" y="${d.y + 5}">${d.txt}</text>${d.cae ? '' : ico('candado', 382 + 28, d.y - 20, 16).replace('vn-ico', 'vn-ico vn-candado')}</g>`).join('')}
      ${DEST.map((d, i) => paquete('vn-p' + i, 90, 140)).join('')}
    </svg>`,
    async correr(v) {
      await v.esperar(900);
      for (const [i, d] of DEST.entries()) { v.mover('.vn-p' + i, 360, d.y); await v.esperar(220); }
      await v.esperar(900);
      for (const [i, d] of DEST.entries()) {
        if (d.cae) { v.clase(`.vn-dest[data-i="${i}"] .vn-nodo`, 'inf'); v.clase('.vn-p' + i, 'oculto'); }
        else { v.mover('.vn-p' + i, 220, 190); v.clase('.vn-p' + i, 'oculto'); v.clase(`.vn-dest[data-i="${i}"]`, 'protegida'); }
        await v.esperar(450);
      }
      await v.esperar(2200);
    },
  };

  // ------------------------------------------------------------------ la actualización
  const CAMS = [80, 180, 280, 380, 480];
  const INFECTADAS = [1, 3];
  const actualizacion = {
    titulo: 'Una actualización para todas',
    html: `<svg viewBox="0 0 560 290" class="vn-actualiza" role="img" aria-label="La nube del fabricante manda una actualización a todas sus cámaras a la vez">
      ${CAMS.map(x => `<line class="vn-linea vn-disc" x1="280" y1="80" x2="${x}" y2="208"/>`).join('')}
      ${nodo('nube', 280, 52, 26)}
      <text class="vn-tx" x="318" y="48">Nube de CamYa</text>
      <rect class="vn-prog-fondo" x="330" y="60" width="130" height="6" rx="3"/>
      <rect class="vn-prog" x="330" y="60" width="130" height="6" rx="3"/>
      <text class="vn-tx" x="330" y="84">Actualización 2.1</text>
      ${CAMS.map((x, i) => `<g class="vn-cam" data-i="${i}">${nodo('camara', x, 228, 20, INFECTADAS.includes(i) ? 'inf' : '')}</g>`).join('')}
      <text class="vn-tx vn-final" x="280" y="280" text-anchor="middle">Al arrancar: «Elige una contraseña nueva»</text>
      ${CAMS.map((x, i) => paquete('vn-up vn-u' + i, 280, 80)).join('')}
    </svg>`,
    async correr(v) {
      await v.esperar(800);
      v.clase('', 'carga');
      await v.esperar(1600);
      CAMS.forEach((x, i) => v.mover('.vn-u' + i, x, 206));
      await v.esperar(900);
      for (const i of CAMS.keys()) {
        v.clase(`.vn-cam[data-i="${i}"] .vn-nodo`, 'inf', false);
        v.clase(`.vn-cam[data-i="${i}"] .vn-nodo`, 'parch');
        v.clase('.vn-u' + i, 'oculto');
        await v.esperar(180);
      }
      await v.esperar(600);
      v.clase('', 'fin');
      await v.esperar(2200);
    },
  };

  // ================================================================== fase 4
  // Las viñetas de consecuencias reciben `d` (datos de la simulación: horas,
  // personas…) para no escribir cifras a mano. `html` puede ser una función de `d`.
  const raton = cls => `<svg class="vn-raton ${cls}" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 2 L4 20 L9 15 L12.5 22 L15.5 20.5 L12 14 L19 14 Z"/></svg>`;
  const mini = n => `<svg class="vn-mini" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}" width="24" height="24"/></svg>`;
  const num = (x, dec = 0) => x.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  // Lleva un cursor (.vn-raton) hasta el centro de un elemento de la viñeta.
  function apuntar(v, cursor, destino, fx = 0.6, fy = 0.5) {
    const b = v.el(destino);
    v.mover(cursor, b.offsetLeft + b.offsetWidth * fx, b.offsetTop + b.offsetHeight * fy);
  }
  async function pulsar(v, sel) {
    v.clase(sel, 'pulsado'); await v.esperar(260); v.clase(sel, 'pulsado', false);
  }

  // ------------------------------------------------------------------ 4 · la llave del técnico
  const proveedor = {
    titulo: 'La llave del técnico',
    html: `<div class="vn-prov">
      <div class="vn-sobre">${mini('correo')}<span><b>Climatec · Soporte</b><br>Actualice ya su acceso remoto</span></div>
      <div class="vn-ventana">
        <div class="vn-ventana-cab">${mini('pc')}<b>Portátil del técnico · acceso remoto</b><span class="vn-estado">en línea</span></div>
        <ul class="vn-clientes">
          <li data-c="sm"><span>Supermercado de Henaria · pasarela de frío</span><span class="vn-boton vn-con">Conectar</span></li>
          <li data-c="hos"><span>Hospital de Henaria · climatización</span><span class="vn-boton vn-con">Conectar</span></li>
          <li><span>Bodega El Molino · cámara de vinos</span><span class="vn-boton vn-con">Conectar</span></li>
        </ul>
      </div>
      ${raton('vn-atacante')}
    </div>`,
    async correr(v) {
      await v.esperar(900);
      v.clase('', 'llega');
      await v.esperar(1500);
      v.clase('', 'tomado');
      v.texto('.vn-estado', 'controlado por el atacante');
      await v.esperar(1200);
      apuntar(v, '.vn-raton', '[data-c="sm"] .vn-con');
      await v.esperar(1100);
      await pulsar(v, '[data-c="sm"] .vn-con');
      v.texto('[data-c="sm"] .vn-con', 'Conectado');
      v.clase('[data-c="sm"]', 'conectado');
      await v.esperar(1400);
      v.clase('[data-c="hos"]', 'marcado');
      await v.esperar(1800);
    },
  };

  // ------------------------------------------------------------------ 4 · la cámara frigorífica
  const termometro = {
    titulo: 'La pantalla dice 4 °C',
    html: `<svg viewBox="0 0 560 250" class="vn-termo" role="img" aria-label="Termómetro de una cámara frigorífica: la temperatura real sube mientras la pantalla sigue marcando 4 grados">
      <rect class="vn-tubo" x="78" y="20" width="24" height="190" rx="12"/>
      <circle class="vn-bulbo" cx="90" cy="218" r="20"/>
      <rect class="vn-mercurio" x="84" y="30" width="12" height="190" rx="6"/>
      <line class="vn-limite" x1="60" x2="122" y1="125" y2="125"/>
      <text class="vn-tx" x="130" y="129">8 °C</text>
      <text class="vn-tx" x="230" y="40">Lo que dice la pantalla</text>
      <text class="vn-grande" x="230" y="84">4,0 °C</text>
      <text class="vn-tx" x="230" y="134">Lo que hay dentro</text>
      <text class="vn-grande vn-real" x="230" y="178">4,0 °C</text>
      <text class="vn-tx" x="470" y="40" text-anchor="middle">Desde el ataque</text>
      <text class="vn-grande vn-reloj" x="470" y="84" text-anchor="middle">0 h</text>
      <g class="vn-cartel"><rect x="400" y="150" width="140" height="44" rx="4"/><text x="470" y="177" text-anchor="middle">Producto retirado</text></g>
    </svg>`,
    async correr(v, d) {
      const H = d.horas ?? 2, PASOS = 16, T0 = 4, T1 = 12;
      await v.esperar(900);
      for (let i = 1; i <= PASOS; i++) {
        const t = T0 + (T1 - T0) * i / PASOS;
        v.texto('.vn-real', num(t, 1) + ' °C');
        v.texto('.vn-reloj', num(H * i / PASOS, 1).replace(',0', '') + ' h');
        v.el('.vn-mercurio').style.transform = `scaleY(${(t / 16).toFixed(3)})`;
        if (t > 8) v.clase('', 'caliente');
        await v.esperar(190);
      }
      await v.esperar(500);
      v.clase('', 'retirado');
      await v.esperar(2000);
    },
  };

  // ------------------------------------------------------------------ 5 · la pantalla de control
  const hmi = {
    titulo: 'Alguien mueve el ratón',
    html: `<div class="vn-hmi">
      <div class="vn-hmi-cab"><b>ETAP de Henaria · Dosificación</b><span class="vn-remoto">Sesión remota activa</span></div>
      <div class="vn-hmi-fila"><span>Sosa cáustica · consigna</span><span class="vn-campo vn-consigna">100</span><span class="k">ppm</span></div>
      <div class="vn-hmi-fila"><span>pH del agua · sensor independiente</span><span class="vn-valor vn-ph">7,4</span><span class="vn-alarma">Alarma</span></div>
      <p class="vn-msg"></p>
      ${raton('vn-atacante')}${raton('vn-operador')}
    </div>`,
    async correr(v) {
      await v.esperar(900);
      v.clase('', 'remoto');
      apuntar(v, '.vn-atacante', '.vn-consigna');
      await v.esperar(1200);
      await v.escribir('.vn-consigna', '10.000', 90);
      v.clase('.vn-consigna', 'mal');
      await v.esperar(700);
      for (const ph of [7.8, 8.3, 8.9]) { v.texto('.vn-ph', num(ph, 1)); await v.esperar(450); }
      v.clase('', 'alarma');
      v.texto('.vn-msg', 'El sensor de pH da la alarma. El operador lo ve.');
      await v.esperar(1300);
      v.clase('.vn-operador', 'visible');
      apuntar(v, '.vn-operador', '.vn-consigna', 0.3);
      await v.esperar(1100);
      await v.escribir('.vn-consigna', '100', 90);
      v.clase('.vn-consigna', 'mal', false);
      v.clase('', 'remoto', false);
      v.texto('.vn-msg', 'Consigna restablecida: el agua no llega a salir de la planta.');
      for (const ph of [8.1, 7.4]) { v.texto('.vn-ph', num(ph, 1)); await v.esperar(400); }
      v.clase('', 'alarma', false);
      await v.esperar(1800);
    },
  };

  // ------------------------------------------------------------------ 5 · sin sensores
  const grifo = {
    titulo: 'Aviso: no beba agua del grifo',
    html: `<div class="vn-grifo">
      <svg viewBox="0 0 200 220" class="vn-grifo-svg" role="img" aria-label="Un grifo">
        <path class="vn-tuberia" d="M10,40 H120 a30,30 0 0 1 30,30 V96"/>
        <rect class="vn-tuberia-c" x="132" y="96" width="36" height="14" rx="3"/>
        <rect class="vn-llave" x="60" y="22" width="36" height="10" rx="3"/>
        <g class="vn-gotas"><circle cx="150" cy="122" r="5"/><circle cx="150" cy="142" r="5"/><circle cx="150" cy="162" r="5"/></g>
      </svg>
      <div class="vn-movil">
        <div class="vn-noti">
          <div class="k">Ayuntamiento de Henaria · ahora</div>
          <b>Aviso sanitario</b>
          <p>No beba agua del grifo ni la use para cocinar hasta nuevo aviso.</p>
        </div>
      </div>
    </div>`,
    async correr(v) {
      await v.esperar(600);
      v.clase('', 'corre');
      await v.esperar(1500);
      v.clase('', 'mala');
      await v.esperar(900);
      v.clase('', 'aviso');
      await v.esperar(2600);
    },
  };

  // ------------------------------------------------------------------ 6 · la contraseña guardada
  const vpn = {
    titulo: 'Una llave guardada en un fichero',
    html: `<div class="vn-vpn">
      <div class="vn-doc"><div class="k">PC de oficina · Escritorio</div><b>accesos.txt</b>
        <pre>VPN del centro de control
usuario:    operador3
contraseña: Henaria2026</pre></div>
      <div class="vn-disp"><div class="vn-disp-cab">${mini('escudo')}<b>VPN · centro de control</b></div>
        <label>Usuario<span class="vn-campo" data-c="u"></span></label>
        <label>Contraseña<span class="vn-campo" data-c="p"></span></label>
        <span class="vn-boton">Conectar</span>
      </div>
      <div class="vn-log">
        <div class="k">Registro de la VPN</div>
        <div>07:58 · operador1 · acceso correcto</div>
        <div>08:05 · operador2 · acceso correcto</div>
        <div class="vn-nuevo">08:14 · operador3 · acceso correcto <span class="vn-etq">normal</span></div>
      </div>
    </div>`,
    async correr(v) {
      await v.esperar(1000);
      v.clase('', 'copia');
      await v.esperar(1200);
      await v.escribir('[data-c="u"]', 'operador3', 60);
      await v.escribir('[data-c="p"]', 'Henaria2026', 60, '•');
      await v.esperar(300);
      await pulsar(v, '.vn-vpn .vn-boton');
      v.clase('', 'dentro');
      await v.esperar(2600);
    },
  };

  // ------------------------------------------------------------------ 7 · el ratón se mueve solo
  const LINEAS = ['Norte', 'Sur', 'Centro', 'Servicios'];
  const scada = {
    titulo: 'El ratón se mueve solo',
    html: `<div class="vn-scada">
      <div class="vn-hmi-cab"><b>SCADA · Subestación Este</b><span class="vn-remoto">El ratón se mueve solo</span></div>
      ${LINEAS.map((l, i) => `<div class="vn-lin" data-i="${i}">
        <svg viewBox="0 0 80 24" class="vn-interr" aria-hidden="true"><line x1="2" y1="12" x2="26" y2="12"/><line class="vn-palanca" x1="26" y1="12" x2="54" y2="12"/><line x1="54" y1="12" x2="78" y2="12"/><circle cx="26" cy="12" r="3"/><circle cx="54" cy="12" r="3"/></svg>
        <span>Línea ${l}</span><span class="vn-est">Cerrado</span><span class="vn-boton">Abrir</span></div>`).join('')}
      ${raton('vn-atacante')}
    </div>`,
    async correr(v) {
      await v.esperar(800);
      v.clase('', 'remoto');
      for (const i of LINEAS.keys()) {
        apuntar(v, '.vn-raton', `.vn-lin[data-i="${i}"] .vn-boton`);
        await v.esperar(750);
        await pulsar(v, `.vn-lin[data-i="${i}"] .vn-boton`);
        v.clase(`.vn-lin[data-i="${i}"]`, 'abierto');
        v.texto(`.vn-lin[data-i="${i}"] .vn-est`, 'Abierto');
        await v.esperar(350);
      }
      await v.esperar(2000);
    },
  };

  // ------------------------------------------------------------------ 7 · en la calle
  const VENT = (x0, y0, cols, filas) => Array.from({ length: cols * filas }, (_, k) =>
    `<rect class="vn-vent" x="${x0 + (k % cols) * 16}" y="${y0 + Math.floor(k / cols) * 20}" width="9" height="11" rx="1"/>`).join('');
  const calle = {
    titulo: 'Así se nota en la calle',
    html: `<svg viewBox="0 0 560 250" class="vn-calle" role="img" aria-label="Una calle durante el apagón: casas a oscuras, semáforo apagado, supermercado, depósito de agua y hospital con generador">
      <text class="vn-grande vn-reloj" x="14" y="34">0 h</text>
      <line class="vn-suelo" x1="0" x2="560" y1="216" y2="216"/>
      <rect class="vn-edif" x="20" y="92" width="74" height="124" rx="2"/>${VENT(30, 102, 4, 5)}
      <rect class="vn-edif" x="102" y="122" width="58" height="94" rx="2"/>${VENT(110, 132, 3, 4)}
      <g class="vn-semaforo"><line x1="182" y1="216" x2="182" y2="150"/><rect x="172" y="112" width="20" height="44" rx="4"/><circle cx="182" cy="124" r="4"/><circle class="vn-verde" cx="182" cy="143" r="4"/></g>
      <rect class="vn-edif" x="214" y="150" width="92" height="66" rx="2"/>
      <use class="vn-ico vn-copo" href="#i-copo" x="248" y="164" width="24" height="24"/>
      <text class="vn-tx vn-c" x="260" y="206" text-anchor="middle">Frío</text>
      <rect class="vn-deposito" x="330" y="96" width="70" height="90" rx="4"/>
      <rect class="vn-nivel" x="334" y="100" width="62" height="82" rx="2"/>
      <line class="vn-pata" x1="345" y1="186" x2="345" y2="216"/><line class="vn-pata" x1="385" y1="186" x2="385" y2="216"/>
      <text class="vn-tx vn-a" x="365" y="86" text-anchor="middle">Agua</text>
      <rect class="vn-edif vn-hosp" x="424" y="84" width="118" height="132" rx="2"/>${VENT(436, 124, 6, 4).replaceAll('vn-vent', 'vn-vent vn-vent-h')}
      <use class="vn-ico" href="#i-cruz" x="471" y="92" width="24" height="24"/>
      <text class="vn-tx vn-gen" x="483" y="236" text-anchor="middle">Generador en marcha</text>
    </svg>`,
    async correr(v, d) {
      const frio = d.frio ?? 4, agua = d.agua ?? 6, fin = Math.max(frio, agua);
      await v.esperar(900);
      v.clase('', 'apagon');
      await v.esperar(500);
      v.clase('', 'generador');
      await v.esperar(900);
      for (let h = 1; h <= fin; h++) {
        v.texto('.vn-reloj', h + ' h');
        v.el('.vn-nivel').style.transform = `scaleY(${Math.max(0, 1 - h / agua).toFixed(3)})`;
        if (h >= frio) { v.clase('', 'sinfrio'); v.texto('.vn-c', 'Sin frío'); }
        if (h >= agua) { v.clase('', 'sinagua'); v.texto('.vn-a', 'Sin agua'); }
        await v.esperar(650);
      }
      await v.esperar(2000);
    },
  };

  // ------------------------------------------------------------------ 8 · todos en verde
  const verde = {
    titulo: 'Todos en verde… no',
    html: `<div class="vn-verde-v">
      <svg viewBox="0 0 560 230" class="vn-cruce" role="img" aria-label="Un cruce visto desde arriba con dos semáforos y un monitor de conflictos">
        <rect class="vn-via" x="0" y="96" width="400" height="44"/>
        <rect class="vn-via" x="178" y="0" width="44" height="230"/>
        <g class="vn-sem vn-sem-ns" data-s="ns"><rect x="230" y="52" width="16" height="34" rx="4"/><circle class="vn-l-r" cx="238" cy="62" r="4"/><circle class="vn-l-v" cx="238" cy="76" r="4"/></g>
        <g class="vn-sem vn-sem-eo" data-s="eo"><rect x="140" y="150" width="16" height="34" rx="4"/><circle class="vn-l-r" cx="148" cy="160" r="4"/><circle class="vn-l-v" cx="148" cy="174" r="4"/></g>
        <rect class="vn-coche vn-coche-ns" x="190" y="6" width="20" height="30" rx="4"/>
        <rect class="vn-coche vn-coche-eo" x="8" y="108" width="30" height="20" rx="4"/>
        <g class="vn-monitor"><rect x="420" y="70" width="128" height="86" rx="6"/>
          <text class="vn-tx" x="484" y="96" text-anchor="middle">Monitor de</text><text class="vn-tx" x="484" y="114" text-anchor="middle">conflictos</text>
          <text class="vn-mon-est" x="484" y="140" text-anchor="middle">vigilando</text></g>
      </svg>
      <div class="vn-term"><span class="vn-prompt">atacante &gt;</span> <span class="vn-res"></span><span class="vn-cursor-t"></span></div>
    </div>`,
    async correr(v) {
      v.clase('[data-s="eo"]', 'v'); v.clase('[data-s="ns"]', 'r');
      v.mover('.vn-coche-eo', 90, 0);
      await v.esperar(900);
      await v.escribir('.vn-res', 'cruce 3: todas las fases en verde', 34);
      await v.esperar(500);
      v.clase('[data-s="ns"]', 'r', false); v.clase('[data-s="ns"]', 'v');
      v.mover('.vn-coche-ns', 0, 22);
      await v.esperar(350);
      v.clase('', 'conflicto');
      v.texto('.vn-mon-est', '¡conflicto!');
      await v.esperar(900);
      v.clase('[data-s]', 'v', false);
      v.clase('', 'ambar');
      v.texto('.vn-mon-est', 'ámbar intermitente');
      await v.esperar(2600);
    },
  };

  // ------------------------------------------------------------------ 9 · todos a la vez
  const pico = {
    titulo: 'Todos a la vez',
    html: `<svg viewBox="0 0 560 250" class="vn-pico" role="img" aria-label="Consumo eléctrico de un barrio: a las 19:00 se dispara por encima del límite de la línea y la línea se corta">
      <line class="vn-eje" x1="50" y1="200" x2="530" y2="200"/>
      ${['17:00', '18:00', '19:00', '20:00'].map((h, i) => `<text class="vn-tx" x="${60 + i * 140}" y="222" text-anchor="middle">${h}</text>`).join('')}
      <line class="vn-limite" x1="50" x2="530" y1="80" y2="80"/>
      <text class="vn-tx" x="530" y="72" text-anchor="end">Lo que aguanta la línea</text>
      <text class="vn-tx" x="50" y="30">Consumo del barrio</text>
      <path class="vn-curva vn-c1" pathLength="1" d="M60,150 C100,145 130,152 170,140 S250,132 280,138 S320,130 340,134"/>
      <path class="vn-curva vn-c2" pathLength="1" d="M340,134 L352,48 L370,46"/>
      <path class="vn-curva vn-c3" pathLength="1" d="M370,46 L372,200 L520,200"/>
      <line class="vn-marca" x1="340" x2="340" y1="40" y2="200"/>
      <text class="vn-tx vn-orden" x="332" y="52" text-anchor="end">La nube: «encender todo»</text>
      <g class="vn-aparatos">${Array.from({ length: 8 }, (_, i) => `<use class="vn-ico vn-ap" href="#i-${i % 2 ? 'enchufe' : 'termometro'}" x="${392 + (i % 4) * 30}" y="${96 + Math.floor(i / 4) * 30}" width="20" height="20"/>`).join('')}</g>
      <text class="vn-tx vn-salta" x="452" y="178" text-anchor="middle">La protección salta</text>
    </svg>`,
    async correr(v) {
      await v.esperar(500);
      v.clase('', 'p1');
      await v.esperar(1500);
      v.clase('', 'orden');
      await v.esperar(700);
      v.clase('', 'p2');
      await v.esperar(900);
      v.clase('', 'p3');
      await v.esperar(2400);
    },
  };

  // ------------------------------------------------------------------ 10 · el quirófano
  const quirofano = {
    titulo: 'Hay luz, pero no se puede operar',
    html: `<div class="vn-bms">
      <div class="vn-hmi-cab"><b>Hospital de Henaria · Climatización · Quirófano 2</b><span class="vn-reloj mono">0 h</span></div>
      <div class="vn-hmi-fila"><span>Temperatura <span class="k">(20-24 °C)</span></span><span class="vn-valor vn-temp">21 °C</span></div>
      <div class="vn-hmi-fila"><span>Humedad <span class="k">(30-60 %)</span></span><span class="vn-valor vn-hum">50 %</span></div>
      <div class="vn-pildora">En condiciones</div>
      <p class="vn-msg k">Luz: normal · Generador: en reposo</p>
    </div>`,
    async correr(v, d) {
      const H = d.horas ?? 2, P = 12;
      await v.esperar(900);
      v.clase('', 'ataque');
      for (let i = 1; i <= P; i++) {
        const t = 21 + 8 * i / P, h = 50 + 22 * i / P;
        v.texto('.vn-temp', num(t) + ' °C'); v.texto('.vn-hum', num(h) + ' %');
        v.texto('.vn-reloj', num(H * i / P, 1).replace(',0', '') + ' h');
        if (t > 24) v.clase('.vn-temp', 'mal');
        if (h > 60) v.clase('.vn-hum', 'mal');
        await v.esperar(230);
      }
      v.clase('', 'fuera');
      v.texto('.vn-pildora', 'Fuera de rango: aplazar las operaciones que puedan esperar');
      await v.esperar(2600);
    },
  };

  // ------------------------------------------------------------------ 11 · en directo
  const SALAS = [
    { n: 'n02', d: '<rect x="14" y="44" width="52" height="18" rx="4"/><rect x="14" y="34" width="12" height="28" rx="3"/><rect x="54" y="34" width="12" height="28" rx="3"/>' },
    { n: 'n07', d: '<rect x="20" y="30" width="40" height="32" rx="3"/><path d="M28 30v32M36 30v32M44 30v32M52 30v32"/>' },
    { n: 's03', d: '<rect x="30" y="16" width="22" height="46" rx="2"/><circle cx="47" cy="40" r="2"/>' },
    { n: 's11', d: '<rect x="10" y="40" width="60" height="6" rx="2"/><path d="M16 46v16M64 46v16"/><rect x="26" y="26" width="24" height="14" rx="2"/>' },
  ];
  const directo = {
    titulo: 'En directo, para cualquiera',
    html: d => `<div class="vn-directo">
      <div class="vn-web"><div class="k">web-de-camaras.example · en directo</div>
        <div class="vn-rejilla">${SALAS.map((s, i) => `<div class="vn-tele" data-i="${i}"><svg viewBox="0 0 80 70" aria-hidden="true">${s.d}</svg><span class="vn-vivo">En directo</span><span class="vn-dir mono">Henaria · ${s.n.toUpperCase()}</span></div>`).join('')}</div></div>
      <div class="vn-caja"><div class="k">Caja del supermercado → fichero del atacante</div>
        <ol class="vn-tarjetas">${['4821', '0937', '5512', '7740'].map(x => `<li class="mono">•••• •••• •••• ${x}</li>`).join('')}</ol>
        <div><span class="vn-grande-h mono vn-cuenta">0</span> <span class="k">tarjetas</span></div></div>
    </div>`,
    async correr(v, d) {
      const total = d.tarjetas ?? 1500;
      await v.esperar(700);
      for (const i of SALAS.keys()) { v.clase(`.vn-tele[data-i="${i}"]`, 'on'); await v.esperar(450); }
      await v.esperar(700);
      const lis = [...v.el('.vn-tarjetas').children];
      for (const [k, li] of lis.entries()) {
        li.classList.add('on');
        v.texto('.vn-cuenta', num(Math.round(total * (k + 1) / lis.length)));
        await v.esperar(450);
      }
      await v.esperar(2200);
    },
  };

  root.VINETAS = {
    capas, puerta, correo, login, copia, actualizacion,
    proveedor, termometro, hmi, grifo, vpn, scada, calle, verde, pico, quirofano, directo,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
