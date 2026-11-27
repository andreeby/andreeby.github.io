import * as THREE from 'three';

// =====================================================================
//  AJUSTES RAPIDOS
// =====================================================================
// Un holograma por cada interactivo / subible (se enlaza por su `id` en personaje.js).
//   modo:     'siempre' = siempre visible | 'hover' = solo al pasar el mouse (o tocar en movil)
//   icono:    'laptop' | 'cama' | 'silla'
//   etiqueta: texto bajo el icono
//   tam:      tamano del panel en metros (a distancia normal)
//   altura:   metros que flota el centro del panel sobre la parte alta del objeto
const DEFINICIONES = {
  laptop: { modo: 'siempre', icono: 'laptop', etiqueta: 'PORTAFOLIO', color: '#3df0ff', tam: 0.34, altura: 0.3 },
  cama: { modo: 'hover', icono: 'cama', etiqueta: 'SUBIR', color: '#a855f7', tam: 0.46, altura: 0.42 },
  silla: { modo: 'hover', icono: 'silla', etiqueta: 'SENTARSE', color: '#22d3a7', tam: 0.38, altura: 0.36 },
};

// El panel crece con la distancia para seguir viendose desde lejos
const ESCALA_BASE = 0.5;
const ESCALA_POR_METRO = 0.1;
const ESCALA_MIN = 0.8;
const ESCALA_MAX = 1.7;

// Si la camara se acerca demasiado, el holograma se desvanece para no tapar
const DISTANCIA_OCULTAR = 0.7;
const DISTANCIA_PLENA = 1.5;

const DURACION_TOQUE = 2.5;   // segundos que se muestra tras tocar en pantallas tactiles

// =====================================================================

const clamp = THREE.MathUtils.clamp;
const suave = THREE.MathUtils.smoothstep;
const noRaycast = () => {};

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const hexVec3 = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

function rectRedondo(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------------------------------------------------------------
//  ICONOS (dibujados alrededor del origen; el trazo y el color ya estan puestos)
// ---------------------------------------------------------------------
const linea = (ctx, x1, y1, x2, y2) => {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
};

const ICONOS = {
  // laptop con cursor: "haz clic aqui"
  laptop(ctx) {
    // pantalla
    rectRedondo(ctx, -95, -82, 190, 112, 14);
    ctx.stroke();
    // base
    ctx.beginPath();
    ctx.moveTo(-100, 30);
    ctx.lineTo(-124, 64);
    ctx.lineTo(124, 64);
    ctx.lineTo(100, 30);
    ctx.stroke();
    // lineas de "texto" en la pantalla
    ctx.save();
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.55;
    linea(ctx, -66, -52, -8, -52);
    linea(ctx, -66, -28, -34, -28);
    linea(ctx, -66, -4, -16, -4);
    ctx.restore();
    // cursor
    ctx.save();
    ctx.translate(34, -28);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 70);
    ctx.lineTo(19, 53);
    ctx.lineTo(32, 84);
    ctx.lineTo(48, 77);
    ctx.lineTo(35, 47);
    ctx.lineTo(60, 45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // ondas del clic
    ctx.save();
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(34, -28, 24, Math.PI * 1.05, Math.PI * 1.55);
    ctx.stroke();
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(34, -28, 40, Math.PI * 1.05, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  },

  cama(ctx) {
    linea(ctx, -112, -72, -112, 62);                 // cabecera
    rectRedondo(ctx, -112, 8, 224, 38, 10);          // colchon
    ctx.stroke();
    linea(ctx, -100, 46, -100, 72);                  // patas
    linea(ctx, 100, 46, 100, 72);
    rectRedondo(ctx, -94, -24, 62, 30, 12);          // almohada
    ctx.stroke();
    rectRedondo(ctx, -20, -16, 132, 24, 8);          // cobija
    ctx.stroke();
  },

  silla(ctx) {
    rectRedondo(ctx, -42, -96, 84, 96, 22);          // respaldo
    ctx.stroke();
    rectRedondo(ctx, -64, 14, 128, 28, 12);          // asiento
    ctx.stroke();
    linea(ctx, 0, 42, 0, 80);                        // piston
    linea(ctx, -62, 84, 62, 84);                     // base
    [-62, 0, 62].forEach((x) => {                    // ruedas
      ctx.beginPath();
      ctx.arc(x, 98, 8, 0, Math.PI * 2);
      ctx.stroke();
    });
  },
};

function crearTextura({ icono, etiqueta, color }) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');

  // cristal
  const fondo = ctx.createLinearGradient(0, 28, 0, 440);
  fondo.addColorStop(0, rgba(color, 0.22));
  fondo.addColorStop(1, rgba(color, 0.05));
  ctx.fillStyle = fondo;
  rectRedondo(ctx, 28, 28, 456, 412, 18);
  ctx.fill();

  // marco fino con brillo
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  ctx.strokeStyle = rgba(color, 0.4);
  ctx.lineWidth = 4;
  rectRedondo(ctx, 28, 28, 456, 412, 18);
  ctx.stroke();

  // esquinas marcadas
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const L = 54;
  [[28, 28, 1, 1], [484, 28, -1, 1], [28, 440, 1, -1], [484, 440, -1, -1]].forEach(([x, y, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * L);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * L, y);
    ctx.stroke();
  });

  // icono
  ctx.save();
  ctx.translate(256, 200);
  ctx.strokeStyle = color;
  ctx.fillStyle = rgba(color, 0.85);
  ctx.lineWidth = 12;
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;
  ICONOS[icono](ctx);
  ctx.restore();

  // separador + etiqueta
  ctx.shadowBlur = 0;
  ctx.strokeStyle = rgba(color, 0.45);
  ctx.lineWidth = 3;
  linea(ctx, 90, 350, 422, 350);

  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '600 40px ui-monospace, "Cascadia Code", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
  ctx.fillText(etiqueta, 256, 394);

  // flecha hacia el objeto
  ctx.shadowBlur = 16;
  ctx.fillStyle = rgba(color, 0.9);
  ctx.beginPath();
  ctx.moveTo(230, 456);
  ctx.lineTo(282, 456);
  ctx.lineTo(256, 488);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------------
//  MATERIALES
// ---------------------------------------------------------------------
function materialPanel(textura, fase) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: textura },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uFase: { value: fase },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uFase;
      varying vec2 vUv;
      void main() {
        // fallo ocasional: la imagen se desplaza un instante
        float fallo = step(0.985, sin(uTime * 1.7 + uFase * 9.0));
        vec2 uv = vUv;
        uv.x += fallo * 0.015 * sin(vUv.y * 40.0 + uTime * 30.0);

        vec4 t = texture2D(uMap, uv);

        // lineas de escaneo que suben + barrido de luz
        float scan = 0.82 + 0.18 * sin(vUv.y * 150.0 - uTime * 2.5 + uFase);
        float barra = exp(-pow((vUv.y - fract(uTime * 0.22 + uFase)) / 0.05, 2.0));
        float parpadeo = 0.94 + 0.06 * sin(uTime * 23.0 + uFase * 5.0) * sin(uTime * 7.0);

        vec3 col = t.rgb * (scan + barra * 1.1) * parpadeo;
        gl_FragColor = vec4(col, t.a * uOpacity);
      }
    `,
  });
}

function materialHaz(color) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: hexVec3(color) },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float a = pow(1.0 - vUv.y, 1.6) * 0.22 * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
}

// =====================================================================
//  API
// =====================================================================
/**
 * Hologramas neon sobre los objetos interactivos.
 *
 * objetos: personaje.interactivos + personaje.subibles (cada uno con `id` y `mallas`).
 *          El panel se anade a `mallas`, asi un clic sobre el holograma cuenta como
 *          un clic sobre el objeto (y el cursor cambia a "pointer").
 * ignorar: raices que no cuentan al detectar el hover (por ejemplo la nutria).
 * activar(): los muestra (con un desvanecimiento suave).
 */
export function crearHologramas({ modelo, camera, domElement, objetos, ignorar = [] }) {
  modelo.updateWorldMatrix(true, true);

  const items = [];
  let activo = false;
  let hover = null;

  objetos.forEach((obj) => {
    const def = DEFINICIONES[obj.id];
    if (!def) return;

    // parte alta del objeto, en coordenadas locales de la habitacion
    const caja = new THREE.Box3();
    obj.mallas.forEach((m) => caja.expandByObject(m));
    const arriba = caja.getCenter(new THREE.Vector3());
    arriba.y = caja.max.y;
    const ancla = modelo.worldToLocal(arriba);

    const fase = Math.random() * Math.PI * 2;
    const grupo = new THREE.Group();
    grupo.position.copy(ancla);
    grupo.visible = false;
    modelo.add(grupo);

    // panel
    const matPanel = materialPanel(crearTextura(def), fase);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matPanel);
    panel.position.y = def.altura;
    panel.renderOrder = 10;
    grupo.add(panel);

    // anillo "proyector" sobre el objeto
    const radio = Math.max(0.14, def.tam * 0.35);
    const anillo = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1, 64),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(def.color),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    anillo.rotation.x = -Math.PI / 2;
    anillo.position.y = 0.012;
    anillo.renderOrder = 9;
    grupo.add(anillo);

    // haz de luz entre el anillo y el panel
    const altoHaz = Math.max(0.08, def.altura - def.tam * 0.5);
    const matHaz = materialHaz(def.color);
    const haz = new THREE.Mesh(
      new THREE.CylinderGeometry(def.tam * 0.38, 0.05, altoHaz, 28, 1, true),
      matHaz
    );
    haz.position.y = altoHaz / 2;
    haz.renderOrder = 8;
    grupo.add(haz);

    // el anillo y el haz nunca bloquean los clics; el panel si cuenta como el objeto
    anillo.raycast = noRaycast;
    haz.raycast = noRaycast;
    obj.mallas.add(panel);

    items.push({ obj, def, grupo, panel, matPanel, matHaz, anillo, radio, fase, op: 0 });
    console.log(`[hologramas] "${obj.id}" (${def.modo}) a ${(caja.max.y - caja.min.y).toFixed(2)} m de alto`);
  });

  // ---------- deteccion del mouse ----------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const dentroDe = (o, raiz) => {
    for (let n = o; n; n = n.parent) if (n === raiz) return true;
    return false;
  };
  const esVisible = (o) => {
    for (let n = o; n; n = n.parent) if (!n.visible) return false;
    return true;
  };

  function detectar(e) {
    const r = domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(modelo, true);
    for (const h of hits) {
      const o = h.object;
      if (!o.isMesh || !esVisible(o) || ignorar.some((raiz) => dentroDe(o, raiz))) continue;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (mat && mat.transparent && mat.opacity < 0.5) continue;      // paredes casi invisibles
      return items.find((it) => it.obj.mallas.has(o)) || null;
    }
    return null;
  }

  let ultimaHover = 0;
  domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (e.buttons) { hover = null; return; }          // arrastrando (orbitar): sin hover
    const ahora = performance.now();
    if (ahora - ultimaHover < 80) return;
    ultimaHover = ahora;
    hover = detectar(e);
  });
  domElement.addEventListener('pointerleave', () => { hover = null; });

  // pantallas tactiles: no hay hover, asi que tocar el objeto muestra su holograma unos segundos
  let temporizadorToque = null;
  domElement.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    hover = detectar(e);
    clearTimeout(temporizadorToque);
    temporizadorToque = setTimeout(() => { hover = null; }, DURACION_TOQUE * 1000);
  });

  // ---------- bucle ----------
  const camLocal = new THREE.Vector3();
  const pMundo = new THREE.Vector3();

  return {
    activar() { activo = true; },
    desactivar() { activo = false; },

    actualizar(delta, t) {
      if (!items.length) return;
      camLocal.copy(camera.position);
      modelo.worldToLocal(camLocal);

      items.forEach((it) => {
        const objetivo = !activo ? 0 : it.def.modo === 'siempre' ? 1 : hover === it ? 1 : 0;
        it.op += (objetivo - it.op) * Math.min(delta * (objetivo > it.op ? 6 : 4), 1);

        it.grupo.getWorldPosition(pMundo);
        const dist = camera.position.distanceTo(pMundo);
        const o = it.op * suave(dist, DISTANCIA_OCULTAR, DISTANCIA_PLENA);

        it.grupo.visible = o > 0.01;
        if (!it.grupo.visible) return;

        // tamano segun distancia, flotando y mirando siempre a la camara (solo giro vertical)
        const f = clamp(ESCALA_BASE + dist * ESCALA_POR_METRO, ESCALA_MIN, ESCALA_MAX);
        const s = it.def.tam * f;
        it.panel.scale.set(s, s, 1);
        it.panel.position.y = it.def.altura + Math.sin(t * 1.3 + it.fase) * 0.02 * f;
        it.panel.rotation.y = Math.atan2(camLocal.x - it.grupo.position.x, camLocal.z - it.grupo.position.z);

        it.matPanel.uniforms.uTime.value = t;
        it.matPanel.uniforms.uOpacity.value = o;
        it.matHaz.uniforms.uOpacity.value = o;

        // onda que se expande desde el anillo
        const p = (t * 0.5 + it.fase / (Math.PI * 2)) % 1;
        const r = it.radio * (0.7 + p * 0.9);
        it.anillo.scale.set(r, r, 1);
        it.anillo.material.opacity = (1 - p) * (1 - p) * 0.55 * o;
      });
    },
  };
}