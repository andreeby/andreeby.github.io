import * as THREE from 'three';

// =====================================================================
//  AJUSTES RAPIDOS
// =====================================================================
const CARDUMENES = 7;                 // grupos de peces nadando
const PECES_POR_CARDUMEN = [3, 5];    // min, max
const SALTADORES = 6;                 // peces que saltan
const RADIO_MAX = 30;                 // hasta donde llegan (la ciudad empieza en 38)
const MARGEN_HABITACION = 1.8;        // distancia minima a la habitacion (metros)

const TAMANO_NADADORES = [0.38, 0.6]; // largo del pez en metros
const TAMANO_SALTADORES = [0.55, 0.85];
const VELOCIDAD = [0.55, 1.1];        // m/s de los lideres de cardumen

const SALTO_ALTURA = [0.7, 1.6];      // metros
const SALTO_DISTANCIA = [1.6, 3.4];   // metros recorridos en el aire
const SALTO_DURACION = [0.85, 1.35];  // segundos
const SALTO_ESPERA = [2.0, 7.0];      // segundos entre saltos

const BRILLO_AGUA = 1.0;              // intensidad del destello que dejan sobre el agua (0 = ninguno)
const ONDAS = 60;                     // anillos de agua simultaneos (pool)
const GOTAS = 160;                    // gotas simultaneas (pool)

// Paleta de la marca (morado / turquesa neon)
const PALETA_MORADO = [0xa855f7, 0x9b5cff, 0xc084fc].map((c) => new THREE.Color(c));
const PALETA_TURQUESA = [0x22d3a7, 0x35c7f4, 0x68e5ff, 0x19d3c5].map((c) => new THREE.Color(c));

// Mismo color de bruma que el cielo/agua de environment.js
const COLOR_BRUMA = new THREE.Color(0x0a2a48).add(new THREE.Color(0.03, 0.0, 0.054));
const DENSIDAD_BRUMA = 0.014;

// =====================================================================
//  UTILIDADES
// =====================================================================
const rand = (a, b) => a + Math.random() * (b - a);
const randR = ([a, b]) => rand(a, b);
const randInt = ([a, b]) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const angCorto = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = THREE.MathUtils.clamp;
const suave = THREE.MathUtils.smoothstep;

// =====================================================================
//  GEOMETRIA DEL PEZ (largo 1, nariz en +Z, cola en -Z)
// =====================================================================
function crearGeometriaPez() {
  const pos = [];
  const parte = [];   // 0 = cuerpo, 1 = aleta
  const idx = [];

  const N = 28;       // segmentos a lo largo
  const M = 14;       // vertices por anillo

  const f = (s) => Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.7);
  const alto = (s) => Math.max(0.17 * f(s), 0.022);
  const ancho = (s) => Math.max(0.085 * f(s), 0.012);
  const zS = (s) => 0.5 - s;

  // cuerpo
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      pos.push(ca * ancho(s), sa * alto(s) * (sa < 0 ? 0.8 : 1.0), zS(s));
      parte.push(0);
    }
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * M + j;
      const b = i * M + ((j + 1) % M);
      const c = (i + 1) * M + j;
      const d = (i + 1) * M + ((j + 1) % M);
      idx.push(a, c, b, b, c, d);
    }
  }

  // aletas (triangulos sueltos)
  const tri = (a, b, c) => {
    const base = pos.length / 3;
    [a, b, c].forEach((p) => { pos.push(...p); parte.push(1); });
    idx.push(base, base + 1, base + 2);
  };

  // cola bifurcada
  tri([0, 0.022, zS(1)], [0, 0.22, zS(1) - 0.24], [0, 0, zS(1) - 0.13]);
  tri([0, -0.022, zS(1)], [0, 0, zS(1) - 0.13], [0, -0.2, zS(1) - 0.24]);
  tri([0, 0.022, zS(1)], [0, 0, zS(1) - 0.13], [0, -0.022, zS(1)]);
  // dorsal
  tri([0, alto(0.36), zS(0.36)], [0, alto(0.46) + 0.17, zS(0.47)], [0, alto(0.62), zS(0.62)]);
  // anal
  tri([0, -alto(0.55) * 0.8, zS(0.55)], [0, -alto(0.6) * 0.8 - 0.09, zS(0.62)], [0, -alto(0.68) * 0.8, zS(0.68)]);
  // pectorales
  [-1, 1].forEach((k) => {
    tri(
      [k * ancho(0.28), -0.05, zS(0.28)],
      [k * (ancho(0.28) + 0.12), -0.11, zS(0.36)],
      [k * ancho(0.28), -0.09, zS(0.36)]
    );
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aParte', new THREE.Float32BufferAttribute(parte, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// =====================================================================
//  SHADERS
// =====================================================================
function crearMaterialPez() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uBruma: { value: COLOR_BRUMA.clone() },
      uNiebla: { value: DENSIDAD_BRUMA },
    },
    vertexShader: `
      attribute float aParte;
      attribute vec4 aDatos;     // x: fase, y: energia (0..1), z: intensidad (0..1)
      attribute vec3 aColor;
      uniform float uTime;
      varying vec3 vLocal;
      varying vec3 vN;
      varying vec3 vW;
      varying vec3 vColor;
      varying float vParte;
      varying float vInt;
      varying float vFase;
      void main() {
        vec3 p = position;
        // onda que viaja de la nariz a la cola: la cola se mueve mas que la cabeza
        float s = clamp(0.5 - p.z, 0.0, 1.4);
        float env = 0.12 + pow(s, 1.8) * 1.15;
        float amp = mix(0.04, 0.10, aDatos.y);
        float vel = mix(7.0, 15.0, aDatos.y);
        p.x += amp * env * sin(s * 5.2 - uTime * vel + aDatos.x);

        mat4 M = modelMatrix * instanceMatrix;
        vec4 w = M * vec4(p, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(M) * normal);
        vLocal = position;
        vColor = aColor;
        vParte = aParte;
        vInt = aDatos.z;
        vFase = aDatos.x;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBruma;
      uniform float uNiebla;
      varying vec3 vLocal;
      varying vec3 vN;
      varying vec3 vW;
      varying vec3 vColor;
      varying float vParte;
      varying float vInt;
      varying float vFase;
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(1.0 - abs(dot(N, V)), 2.0);
        float pulso = 0.8 + 0.2 * sin(uTime * 1.8 + vFase);
        vec3 neon = vColor;
        vec3 col;

        if (vParte < 0.5) {
          // lomo mas luminoso, vientre oscuro
          float dorso = smoothstep(-0.06, 0.10, vLocal.y);
          vec3 oscuro = neon * 0.10 + vec3(0.004, 0.012, 0.03);
          col = mix(oscuro, neon * 0.65, dorso);

          // linea lateral luminosa
          float linea = exp(-pow((vLocal.y - 0.012) / 0.02, 2.0));
          linea *= (1.0 - smoothstep(0.22, 0.32, vLocal.z)) * smoothstep(-0.48, -0.36, vLocal.z);
          col += (neon * 1.5 + vec3(0.15)) * linea * pulso;

          // ojos
          float ojo = 1.0 - smoothstep(0.012, 0.02, length(vec2(abs(vLocal.x) - 0.05, vLocal.y - 0.03)));
          ojo *= 1.0 - smoothstep(0.03, 0.05, abs(vLocal.z - 0.40));
          col = mix(col, vec3(1.0), ojo);
        } else {
          // aletas: translucidas y brillantes
          col = neon * (0.55 + 0.45 * fres) * 1.3 * pulso;
        }

        col += neon * fres * 0.7 * vInt;      // borde luminoso
        col *= 0.75 + 0.5 * vInt;

        // bruma atmosferica (igual que el resto del entorno)
        float d = length(cameraPosition - vW);
        float fog = 1.0 - exp(-pow(d * uNiebla, 2.0));
        col = mix(col, uBruma, fog);

        gl_FragColor = vec4(pow(col, vec3(0.4545)), 1.0);
      }
    `,
  });
}

// Destellos planos sobre el agua (uno por pez): iluminan el lago
function crearMaterialHalo() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: `
      attribute vec3 aPos;
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aInt;
      varying vec2 vP;
      varying vec3 vColor;
      varying float vInt;
      void main() {
        vP = position.xz;
        vColor = aColor;
        vInt = aInt;
        vec3 w = vec3(aPos.x + position.x * aSize, aPos.y, aPos.z + position.z * aSize);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vP;
      varying vec3 vColor;
      varying float vInt;
      void main() {
        float d = length(vP);
        float a = pow(max(1.0 - d, 0.0), 2.4) * vInt;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vColor, a);
      }
    `,
  });
}

// Anillos que se expanden sobre el agua
function crearMaterialOnda() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute vec3 aPos;
      attribute vec3 aInfo;    // x: nacimiento, y: duracion, z: radio maximo
      attribute vec3 aColor;
      uniform float uTime;
      varying vec2 vP;
      varying float vA;
      varying vec3 vColor;
      void main() {
        float prog = (uTime - aInfo.x) / aInfo.y;
        float vivo = step(0.0, prog) * step(prog, 1.0);
        float pc = clamp(prog, 0.0, 1.0);
        float r = aInfo.z * (0.12 + 0.88 * (1.0 - pow(1.0 - pc, 2.0)));
        vP = position.xz;
        vA = vivo * pow(1.0 - pc, 1.6);
        vColor = aColor;
        vec3 w = vec3(aPos.x + position.x * r, aPos.y, aPos.z + position.z * r);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vP;
      varying float vA;
      varying vec3 vColor;
      void main() {
        float d = length(vP);
        float anillo = smoothstep(0.62, 0.9, d) * (1.0 - smoothstep(0.9, 1.0, d));
        float a = anillo * vA;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vColor, a * 0.9);
      }
    `,
  });
}

function crearMaterialGotas() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
    vertexShader: `
      attribute float aVida;
      attribute vec3 aColor;
      uniform float uPixelRatio;
      varying float vA;
      varying vec3 vColor;
      void main() {
        vA = aVida;
        vColor = aColor;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(55.0 * uPixelRatio / -mv.z, 1.5, 10.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vA;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(max(1.0 - d, 0.0), 2.0) * vA;
        gl_FragColor = vec4(vColor + vec3(0.25) * a, a);
      }
    `,
  });
}

// Geometria instanciada a partir de un plano horizontal de 2x2 (x, z en -1..1)
function crearGeometriaInstanciada(n) {
  const plano = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = plano.index;
  geo.setAttribute('position', plano.attributes.position);
  geo.instanceCount = n;
  return geo;
}

const instanciado = (arr, n, dinamico = true) => {
  const a = new THREE.InstancedBufferAttribute(arr, n);
  if (dinamico) a.setUsage(THREE.DynamicDrawUsage);
  return a;
};

// =====================================================================
//  PECES
// =====================================================================
/**
 * Cardumenes que nadan junto a la superficie + peces que saltan.
 * Todo es decorativo (sin interaccion). Se refleja en el lago porque forma
 * parte de la escena.
 */
export function crearPeces({ scene, caja, nivelAgua }) {
  const centro = caja.getCenter(new THREE.Vector3());
  const cx = centro.x;
  const cz = centro.z;
  const yOnda = nivelAgua + 0.03;
  const yHalo = nivelAgua + 0.025;

  // distancia desde un punto al rectangulo de la habitacion (0 si esta dentro)
  const distHab = (x, z) =>
    Math.hypot(Math.max(caja.min.x - x, 0, x - caja.max.x), Math.max(caja.min.z - z, 0, z - caja.max.z));

  // ----- armar cardumenes y saltadores -----
  let cursor = 0;
  const cardumenes = [];

  const nuevoLider = () => {
    let x, z;
    let intentos = 0;
    do {
      const r = rand(6, RADIO_MAX - 5);
      const a = rand(0, Math.PI * 2);
      x = cx + Math.cos(a) * r;
      z = cz + Math.sin(a) * r;
    } while (distHab(x, z) < MARGEN_HABITACION + 3 && ++intentos < 60);
    return {
      x, z,
      theta: rand(0, Math.PI * 2),
      vBase: randR(VELOCIDAD),
      v: 0.8,
      f1: rand(0.2, 0.5), f2: rand(0.6, 1.1),
      p1: rand(0, 6.28), p2: rand(0, 6.28),
    };
  };

  for (let g = 0; g < CARDUMENES; g++) {
    const paleta = Math.random() < 0.5 ? PALETA_MORADO : PALETA_TURQUESA;
    const n = randInt(PECES_POR_CARDUMEN);
    const miembros = [];
    for (let k = 0; k < n; k++) {
      miembros.push({
        idx: cursor++,
        ox: k === 0 ? 0 : rand(-0.9, 0.9),
        oz: k === 0 ? 0 : -rand(0.3, 1.9),
        fase: rand(0, 6.28),
        tam: randR(TAMANO_NADADORES),
        prof: rand(-0.07, 0.0),            // que tan hundido va (0 = lomo fuera, -0.07 = solo la dorsal)
        color: pick(paleta),
      });
    }
    cardumenes.push({ lider: nuevoLider(), miembros, color: pick(paleta), proxOnda: rand(0, 1.5) });
  }

  const nNad = cursor;
  const total = nNad + SALTADORES;

  const saltadores = [];
  for (let i = 0; i < SALTADORES; i++) {
    saltadores.push({
      idx: nNad + i,
      tam: randR(TAMANO_SALTADORES),
      color: pick(i % 2 === 0 ? PALETA_MORADO : PALETA_TURQUESA),
      estado: 'espera',
      tSalto: 0, t0: 0, dur: 1,
      x0: 0, z0: 0, x1: 0, z1: 0, dirx: 0, dirz: 1, dist: 2, alto: 1,
      ang: 0, roll: 0, encadenar: false, fin: null,
      salioYa: false, entroYa: false,
    });
  }

  // ----- pez instanciado -----
  const geoPez = crearGeometriaPez();
  const datos = new Float32Array(total * 4);
  const colores = new Float32Array(total * 3);
  const colorDe = new Array(total);

  cardumenes.forEach((c) => c.miembros.forEach((m) => { colorDe[m.idx] = m.color; }));
  saltadores.forEach((s) => { colorDe[s.idx] = s.color; });

  for (let i = 0; i < total; i++) {
    datos[i * 4] = rand(0, Math.PI * 2);
    datos[i * 4 + 1] = 0.5;
    datos[i * 4 + 2] = 0.8;
    colores[i * 3] = colorDe[i].r;
    colores[i * 3 + 1] = colorDe[i].g;
    colores[i * 3 + 2] = colorDe[i].b;
  }
  geoPez.setAttribute('aDatos', instanciado(datos, 4));
  geoPez.setAttribute('aColor', instanciado(colores, 3, false));

  const matPez = crearMaterialPez();
  const pez = new THREE.InstancedMesh(geoPez, matPez, total);
  pez.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pez.frustumCulled = false;
  scene.add(pez);

  const dummy = new THREE.Object3D();

  function colocar(i, x, y, z, mx, my, mz, tam, roll = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(tam);
    dummy.quaternion.identity();
    dummy.lookAt(mx, my, mz);       // el +Z del pez (nariz) apunta hacia el destino
    if (roll) dummy.rotateZ(roll);
    dummy.updateMatrix();
    pez.setMatrixAt(i, dummy.matrix);
  }
  function ocultar(i) {
    dummy.position.set(0, -50, 0);
    dummy.scale.setScalar(0.0001);
    dummy.quaternion.identity();
    dummy.updateMatrix();
    pez.setMatrixAt(i, dummy.matrix);
  }

  // ----- destellos sobre el agua (uno por pez) -----
  const haloPos = new Float32Array(total * 3);
  const haloSize = new Float32Array(total);
  const haloInt = new Float32Array(total);
  const geoHalo = crearGeometriaInstanciada(total);
  geoHalo.setAttribute('aPos', instanciado(haloPos, 3));
  geoHalo.setAttribute('aSize', instanciado(haloSize, 1));
  geoHalo.setAttribute('aInt', instanciado(haloInt, 1));
  geoHalo.setAttribute('aColor', instanciado(colores, 3, false));
  const halos = new THREE.Mesh(geoHalo, crearMaterialHalo());
  halos.frustumCulled = false;
  scene.add(halos);

  function ponerHalo(i, x, z, tam, intensidad) {
    haloPos[i * 3] = x;
    haloPos[i * 3 + 1] = yHalo;
    haloPos[i * 3 + 2] = z;
    haloSize[i] = tam;
    haloInt[i] = intensidad;
  }

  // ----- ondas en el agua (pool) -----
  const ondaPos = new Float32Array(ONDAS * 3);
  const ondaInfo = new Float32Array(ONDAS * 3);
  const ondaCol = new Float32Array(ONDAS * 3);
  for (let i = 0; i < ONDAS; i++) ondaInfo[i * 3] = -1000;   // muertas
  const geoOnda = crearGeometriaInstanciada(ONDAS);
  geoOnda.setAttribute('aPos', instanciado(ondaPos, 3));
  geoOnda.setAttribute('aInfo', instanciado(ondaInfo, 3));
  geoOnda.setAttribute('aColor', instanciado(ondaCol, 3));
  const matOnda = crearMaterialOnda();
  const ondas = new THREE.Mesh(geoOnda, matOnda);
  ondas.frustumCulled = false;
  scene.add(ondas);

  let tAhora = 0;
  let ondaCursor = 0;

  function emitirOnda(x, z, color, radioMax, dur, retraso = 0) {
    const i = ondaCursor;
    ondaCursor = (ondaCursor + 1) % ONDAS;
    ondaPos[i * 3] = x;
    ondaPos[i * 3 + 1] = yOnda;
    ondaPos[i * 3 + 2] = z;
    ondaInfo[i * 3] = tAhora + retraso;
    ondaInfo[i * 3 + 1] = dur;
    ondaInfo[i * 3 + 2] = radioMax;
    ondaCol[i * 3] = color.r;
    ondaCol[i * 3 + 1] = color.g;
    ondaCol[i * 3 + 2] = color.b;
  }

  // ----- gotas (pool) -----
  const gPos = new Float32Array(GOTAS * 3);
  const gVel = new Float32Array(GOTAS * 3);
  const gVida = new Float32Array(GOTAS);
  const gMax = new Float32Array(GOTAS).fill(1);
  const gAlfa = new Float32Array(GOTAS);
  const gCol = new Float32Array(GOTAS * 3);
  for (let i = 0; i < GOTAS; i++) gPos[i * 3 + 1] = -50;
  const geoGotas = new THREE.BufferGeometry();
  const attrPos = new THREE.BufferAttribute(gPos, 3).setUsage(THREE.DynamicDrawUsage);
  const attrAlfa = new THREE.BufferAttribute(gAlfa, 1).setUsage(THREE.DynamicDrawUsage);
  geoGotas.setAttribute('position', attrPos);
  geoGotas.setAttribute('aVida', attrAlfa);
  geoGotas.setAttribute('aColor', new THREE.BufferAttribute(gCol, 3).setUsage(THREE.DynamicDrawUsage));
  const gotas = new THREE.Points(geoGotas, crearMaterialGotas());
  gotas.frustumCulled = false;
  scene.add(gotas);
  let gCursor = 0;

  function lanzarGotas(x, z, color, cantidad, fuerza) {
    for (let k = 0; k < cantidad; k++) {
      const i = gCursor;
      gCursor = (gCursor + 1) % GOTAS;
      const a = rand(0, Math.PI * 2);
      const h = rand(0.25, 1.1) * fuerza;
      gPos[i * 3] = x + Math.cos(a) * 0.08;
      gPos[i * 3 + 1] = nivelAgua + 0.03;
      gPos[i * 3 + 2] = z + Math.sin(a) * 0.08;
      gVel[i * 3] = Math.cos(a) * h;
      gVel[i * 3 + 1] = rand(1.4, 3.0) * Math.sqrt(fuerza);
      gVel[i * 3 + 2] = Math.sin(a) * h;
      gVida[i] = gMax[i] = rand(0.6, 1.1);
      gCol[i * 3] = color.r;
      gCol[i * 3 + 1] = color.g;
      gCol[i * 3 + 2] = color.b;
    }
    geoGotas.attributes.aColor.needsUpdate = true;
  }

  function salpicar(x, z, color, fuerza) {
    emitirOnda(x, z, color, 1.1 * fuerza, 1.6, 0);
    emitirOnda(x, z, color, 1.9 * fuerza, 2.2, 0.12);
    lanzarGotas(x, z, color, Math.round(14 * fuerza), fuerza);
  }

  // ----- lideres de cardumen -----
  function actualizarLider(L, dt, t) {
    // vagar suavemente
    L.theta += (Math.sin(t * L.f1 + L.p1) * 0.55 + Math.sin(t * L.f2 + L.p2) * 0.35) * dt;
    L.v = L.vBase * (0.85 + 0.15 * Math.sin(t * 0.5 + L.p1));

    const dx = L.x - cx;
    const dz = L.z - cz;
    const r = Math.hypot(dx, dz);
    let w = 0;
    let objetivo = L.theta;

    // no alejarse demasiado
    if (r > RADIO_MAX - 4) {
      objetivo = Math.atan2(-dx, -dz);
      w = suave(r, RADIO_MAX - 4, RADIO_MAX);
    }
    // no acercarse a la habitacion
    const dc = distHab(L.x, L.z);
    const zona = MARGEN_HABITACION + 3;
    if (dc < zona) {
      objetivo = Math.atan2(dx, dz);
      w = Math.max(w, 1 - dc / zona);
    }
    if (w > 0) L.theta += angCorto(objetivo - L.theta) * Math.min(w * 2.5 * dt * 3, 1);

    L.x += Math.sin(L.theta) * L.v * dt;
    L.z += Math.cos(L.theta) * L.v * dt;

    // ultimo recurso: sacarlo si quedo demasiado cerca
    const dc2 = distHab(L.x, L.z);
    if (dc2 < MARGEN_HABITACION && r > 0.01) {
      const empuje = MARGEN_HABITACION - dc2;
      L.x += (dx / r) * empuje;
      L.z += (dz / r) * empuje;
    }
  }

  // ----- saltos -----
  function planificarSalto(S, t, espera) {
    const dist = randR(SALTO_DISTANCIA);
    let x = 0, z = 0, ang = 0, ok = false;
    for (let k = 0; k < 40 && !ok; k++) {
      if (S.encadenar && S.fin && k < 10) {
        ang = S.ang + rand(-0.7, 0.7);
        x = S.fin.x + Math.sin(ang) * 0.6;
        z = S.fin.z + Math.cos(ang) * 0.6;
      } else {
        const r = 6 + Math.pow(Math.random(), 1.3) * (RADIO_MAX - 8);
        const a = rand(0, Math.PI * 2);
        x = cx + Math.cos(a) * r;
        z = cz + Math.sin(a) * r;
        ang = rand(0, Math.PI * 2);
      }
      const x1 = x + Math.sin(ang) * dist;
      const z1 = z + Math.cos(ang) * dist;
      ok = distHab(x, z) > MARGEN_HABITACION + 1 &&
           distHab(x1, z1) > MARGEN_HABITACION + 1 &&
           Math.hypot(x1 - cx, z1 - cz) < RADIO_MAX + 2;
    }
    S.ang = ang;
    S.dirx = Math.sin(ang);
    S.dirz = Math.cos(ang);
    S.dist = dist;
    S.x0 = x;
    S.z0 = z;
    S.x1 = x + S.dirx * dist;
    S.z1 = z + S.dirz * dist;
    S.alto = randR(SALTO_ALTURA);
    S.dur = randR(SALTO_DURACION);
    S.roll = rand(-0.6, 0.6);
    S.tSalto = t + espera;
    S.estado = 'espera';
  }
  saltadores.forEach((S) => planificarSalto(S, 0, rand(1, 6)));

  function actualizarSaltador(S, t) {
    const i = S.idx;

    if (S.estado === 'espera') {
      const falta = S.tSalto - t;
      ocultar(i);
      // un destello sube desde el fondo justo antes de saltar
      const rampa = 1 - clamp(falta / 1.1, 0, 1);
      ponerHalo(i, S.x0, S.z0, S.tam * 2.6, 0.7 * rampa * rampa * BRILLO_AGUA);
      if (falta <= 0) {
        S.estado = 'salto';
        S.t0 = t;
        S.salioYa = false;
        S.entroYa = false;
      }
      return;
    }

    // el arco se extiende un poco bajo el agua en ambos extremos, asi el pez
    // entra y sale del agua sin "aparecer" ni "desaparecer"
    const uu = (t - S.t0) / S.dur;
    if (uu >= 1) {
      S.encadenar = Math.random() < 0.28;
      S.fin = { x: S.x1, z: S.z1 };
      planificarSalto(S, t, S.encadenar ? rand(0.35, 0.7) : randR(SALTO_ESPERA));
      ocultar(i);
      ponerHalo(i, S.x1, S.z1, 1, 0);
      return;
    }
    const u = -0.08 + uu * 1.16;
    if (!S.salioYa && u >= 0) { S.salioYa = true; salpicar(S.x0, S.z0, S.color, 0.9); }
    if (!S.entroYa && u >= 1) { S.entroYa = true; salpicar(S.x1, S.z1, S.color, 1.0); }

    const x = S.x0 + S.dirx * S.dist * u;
    const z = S.z0 + S.dirz * S.dist * u;
    const alt = S.alto * 4 * u * (1 - u);
    const y = nivelAgua + alt - 0.04;

    // velocidad para orientar el pez: sube de nariz y cae de nariz
    const dudt = 1.16 / S.dur;
    const vh = (S.dist / 1) * dudt;
    const vy = S.alto * 4 * (1 - 2 * u) * dudt;
    colocar(i, x, y, z,
      x + S.dirx * vh, y + vy, z + S.dirz * vh,
      S.tam, Math.sin(u * Math.PI * 2) * S.roll);

    datos[i * 4 + 1] = 1.0;
    datos[i * 4 + 2] = 1.0;
    ponerHalo(i, x, z, S.tam * 2.6, 0.9 * Math.exp(-Math.max(alt, 0) * 1.3) * BRILLO_AGUA);
  }

  // ----- bucle -----
  return {
    actualizar(t, delta) {
      const dt = Math.min(delta, 0.1);
      tAhora = t;
      matPez.uniforms.uTime.value = t;
      matOnda.uniforms.uTime.value = t;

      // cardumenes
      cardumenes.forEach((c) => {
        const L = c.lider;
        actualizarLider(L, dt, t);
        const fx = Math.sin(L.theta);
        const fz = Math.cos(L.theta);
        const rx = Math.cos(L.theta);
        const rz = -Math.sin(L.theta);

        c.miembros.forEach((m) => {
          const lat = m.ox + Math.sin(t * 0.7 + m.fase) * 0.18;
          const lon = m.oz + Math.sin(t * 0.5 + m.fase * 1.7) * 0.15;
          const x = L.x + fx * lon + rx * lat;
          const z = L.z + fz * lon + rz * lat;
          const th = L.theta + Math.sin(t * 1.1 + m.fase) * 0.12;
          const y = nivelAgua + m.prof + Math.sin(t * 1.3 + m.fase) * 0.012;

          colocar(m.idx, x, y, z, x + Math.sin(th), y, z + Math.cos(th), m.tam);
          datos[m.idx * 4 + 1] = clamp(L.v / 1.1, 0.25, 0.85);
          datos[m.idx * 4 + 2] = 0.8;
          ponerHalo(m.idx, x, z, m.tam * 2.3, 0.55 * BRILLO_AGUA);
        });

        // estela del lider
        c.proxOnda -= dt;
        if (c.proxOnda <= 0) {
          c.proxOnda = rand(0.9, 1.6);
          emitirOnda(L.x + fx * 0.2, L.z + fz * 0.2, c.color, 0.55, 1.5, 0);
        }
      });

      // saltadores
      saltadores.forEach((S) => actualizarSaltador(S, t));

      // gotas
      for (let i = 0; i < GOTAS; i++) {
        if (gVida[i] > 0) {
          gVida[i] -= dt;
          gVel[i * 3 + 1] -= 9.8 * dt;
          gPos[i * 3] += gVel[i * 3] * dt;
          gPos[i * 3 + 1] += gVel[i * 3 + 1] * dt;
          gPos[i * 3 + 2] += gVel[i * 3 + 2] * dt;
          if (gPos[i * 3 + 1] < nivelAgua) gVida[i] = 0;
        }
        gAlfa[i] = gVida[i] > 0 ? gVida[i] / gMax[i] : 0;
      }

      // subir los cambios a la GPU
      pez.instanceMatrix.needsUpdate = true;
      geoPez.attributes.aDatos.needsUpdate = true;
      geoHalo.attributes.aPos.needsUpdate = true;
      geoHalo.attributes.aSize.needsUpdate = true;
      geoHalo.attributes.aInt.needsUpdate = true;
      geoOnda.attributes.aPos.needsUpdate = true;
      geoOnda.attributes.aInfo.needsUpdate = true;
      geoOnda.attributes.aColor.needsUpdate = true;
      attrPos.needsUpdate = true;
      attrAlfa.needsUpdate = true;
    },
  };
}