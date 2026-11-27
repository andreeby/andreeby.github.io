import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

const CONFIG = {
  alturaLago: -2.5,        // Y del agua. Ajustalo segun donde quede el piso de tu habitacion
  radioCielo: 90,          // debe ser menor que camera.far (100)
  radioLago: 88,
  cantidadEstrellas: 1800,
  cantidadTorres: 85,
  radioCiudadMin: 38,
  radioCiudadMax: 70,
  cantidadVehiculos: 60,
  cantidadHologramas: 5,
  usarReflejo: true,       // false = agua oscura sin reflejo real (mas liviano para moviles)
  fuerzaReflejo: 0.55,     // 0 = sin reflejo, 1 = reflejo fuerte
  amplitudOndas: 1.0,      // 0 = agua quieta, 2 = ondas mas marcadas
  colorHorizonte: 0x0a2a48, // azul petroleo
  colorZenit: 0x01020a,
  colorNiebla: 0x07182e,
  colorAgua: 0x030d1c,
  densidadBruma: 0.014,
};

const POS_LUNA = new THREE.Vector3(-25, 30, -65);

// Color del cielo justo en el horizonte (horizonte + brillo morado sutil).
// El agua y la ciudad se desvanecen hacia este color para fundirse con el cielo.
const COLOR_BRUMA = new THREE.Color(CONFIG.colorHorizonte).add(new THREE.Color(0.03, 0.0, 0.054));

// ---------- CIELO (degradado) ----------
function crearCielo() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uHorizonte: { value: new THREE.Color(CONFIG.colorHorizonte) },
      uZenit: { value: new THREE.Color(CONFIG.colorZenit) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uHorizonte;
      uniform vec3 uZenit;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonte, uZenit, pow(h, 0.45));
        // brillo morado muy sutil cerca del horizonte
        col += vec3(0.05, 0.0, 0.09) * smoothstep(0.35, 0.0, h) * 0.6;
        // (por debajo del horizonte se mantiene el color del horizonte: sin corte duro)
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(CONFIG.radioCielo, 32, 16), material);
  cielo.renderOrder = -2;
  return cielo;
}

// ---------- ESTRELLAS (con parpadeo) ----------
function crearEstrellas() {
  const n = CONFIG.cantidadEstrellas;
  const posiciones = new Float32Array(n * 3);
  const tamanos = new Float32Array(n);
  const fases = new Float32Array(n);
  const colores = new Float32Array(n * 3);
  const paleta = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xbfe9ff), // cian palido
    new THREE.Color(0xd9c8ff), // morado palido
  ];

  for (let i = 0; i < n; i++) {
    const y = 0.03 + Math.random() * 0.97;        // solo hemisferio superior
    const theta = Math.random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    const R = CONFIG.radioCielo * 0.95;
    posiciones[i * 3] = r * Math.cos(theta) * R;
    posiciones[i * 3 + 1] = y * R;
    posiciones[i * 3 + 2] = r * Math.sin(theta) * R;

    tamanos[i] = 1.2 + Math.pow(Math.random(), 4) * 4.5; // pocas estrellas grandes
    fases[i] = Math.random() * Math.PI * 2;

    const c = paleta[Math.floor(Math.random() * paleta.length)];
    colores[i * 3] = c.r;
    colores[i * 3 + 1] = c.g;
    colores[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(tamanos, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(fases, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colores, 3));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTw;
      void main() {
        vColor = aColor;
        vTw = 0.55 + 0.45 * sin(uTime * 1.4 + aPhase);
        gl_PointSize = aSize * uPixelRatio * (0.75 + 0.25 * vTw);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor, a * vTw);
      }
    `,
  });

  const puntos = new THREE.Points(geo, material);
  puntos.renderOrder = -1;
  puntos.frustumCulled = false;
  return puntos;
}

// ---------- LUNA con halo ----------
function crearLuna() {
  const grupo = new THREE.Group();
  grupo.position.copy(POS_LUNA);

  const luna = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xdfefff, fog: false })
  );
  grupo.add(luna);

  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(180,220,255,0.55)');
  g.addColorStop(0.35, 'rgba(120,180,255,0.18)');
  g.addColorStop(1, 'rgba(120,180,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  halo.scale.set(45, 45, 1);
  grupo.add(halo);

  return grupo;
}

// ---------- PUNTOS DE LUZ (balizas y vehiculos) ----------
function crearMaterialPuntos(parpadeo) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uParpadeo: { value: parpadeo ? 1 : 0 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uParpadeo;
      varying vec3 vColor;
      varying float vA;
      void main() {
        vColor = aColor;
        float pulso = step(0.0, sin(uTime * 2.2 + aPhase));
        vA = mix(1.0, 0.12 + 0.88 * pulso, uParpadeo);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * 60.0 / -mv.z, 1.5, 24.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a = a * a;
        gl_FragColor = vec4(vColor, a * vA);
      }
    `,
  });
}

function crearPuntosLuz(datos, parpadeo) {
  const n = datos.pos.length / 3;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(datos.pos), 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(datos.col), 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(datos.tam), 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(datos.fase), 1));
  const puntos = new THREE.Points(geo, crearMaterialPuntos(parpadeo));
  puntos.frustumCulled = false;
  puntos.userData.cantidad = n;
  return puntos;
}

// ---------- CIUDAD FUTURISTA ----------
function crearMaterialEdificio() {
  return new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uBruma: { value: COLOR_BRUMA.clone() },
      uNiebla: { value: CONFIG.densidadBruma },
      uBase: { value: CONFIG.alturaLago },
    },
    vertexShader: `
      attribute float aU;
      attribute float aSeed;
      varying vec3 vWorld;
      varying vec3 vN;
      varying float vU;
      varying float vSeed;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vU = aU;
        vSeed = aSeed;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBruma;
      uniform float uNiebla;
      uniform float uBase;
      varying vec3 vWorld;
      varying vec3 vN;
      varying float vU;
      varying float vSeed;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec3 n = normalize(vN);
        vec3 V = normalize(cameraPosition - vWorld);

        // cristal oscuro con degradado vertical
        float alt = clamp((vWorld.y - uBase) / 45.0, 0.0, 1.0);
        vec3 col = mix(vec3(0.010, 0.028, 0.055), vec3(0.030, 0.075, 0.130), alt);

        // luz de borde (rim) cian en las siluetas
        float rim = pow(1.0 - max(dot(n, V), 0.0), 2.0);
        col += vec3(0.04, 0.16, 0.26) * rim * 0.7;

        if (abs(n.y) < 0.5) {
          // ----- fachada: ventanas -----
          vec2 celda = vec2(0.85, 1.15);
          vec2 p = vec2(vU, vWorld.y) / celda;
          vec2 id = floor(p);
          vec2 f = fract(p);
          float h = hash(id + vSeed * 31.0);
          float h2 = hash(id.yx + vSeed * 7.0);

          float ventana = step(0.15, f.x) * step(f.x, 0.85) * step(0.18, f.y) * step(f.y, 0.82);
          float encendida = step(0.58, h);
          float parpadeo = 0.8 + 0.2 * sin(uTime * (0.4 + h2 * 1.6) + h * 50.0);

          vec3 cv = vec3(0.45, 0.85, 1.0);
          if (h2 > 0.55) cv = vec3(0.25, 1.0, 0.85);
          if (h2 > 0.80) cv = vec3(0.65, 0.45, 1.0);
          if (h2 > 0.93) cv = vec3(1.0, 0.80, 0.50);
          col += cv * ventana * encendida * parpadeo * 0.9;

          // ----- franjas de neon horizontales y aletas verticales -----
          float tieneNeon = step(0.55, fract(vSeed * 7.31));
          float tieneAleta = step(0.65, fract(vSeed * 13.7));
          vec3 neon = mix(vec3(0.10, 0.90, 1.0), vec3(0.60, 0.30, 1.0), step(0.5, fract(vSeed * 3.7)));
          float fy = fract((vWorld.y + vSeed * 11.0) / 11.0);
          float franja = step(fy, 0.025);
          float fu = fract((vU + vSeed * 5.0) / 4.0);
          float aleta = step(fu, 0.012);
          col += neon * franja * tieneNeon * 1.1;
          col += neon * aleta * tieneAleta * 0.6;
        } else {
          // ----- azotea / base -----
          col = vec3(0.020, 0.050, 0.090) + vec3(0.03, 0.10, 0.16) * rim;
        }

        // bruma atmosferica hacia el color del horizonte
        float d = length(cameraPosition - vWorld);
        float fog = 1.0 - exp(-pow(d * uNiebla, 2.0));
        col = mix(col, uBruma, fog);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// Anade los atributos que usa el shader de edificios:
//   aU    = coordenada horizontal en unidades de mundo (para ventanas de tamano constante)
//   aSeed = semilla unica por edificio
// tipo 'caja': medida1 = ancho (X), medida2 = profundidad (Z)
// tipo 'cil' : medida1 = circunferencia
function marcarGeometria(geo, tipo, medida1, medida2, semilla) {
  const uv = geo.attributes.uv;
  const n = uv.count;
  const aU = new Float32Array(n);
  const aSeed = new Float32Array(n).fill(semilla);

  if (tipo === 'caja') {
    // orden de caras en BoxGeometry: +x, -x, +y, -y, +z, -z (4 vertices cada una)
    const anchos = [medida2, medida2, medida1, medida1, medida1, medida1];
    for (let k = 0; k < n; k++) {
      aU[k] = uv.getX(k) * anchos[Math.floor(k / 4)] + semilla * 20;
    }
  } else {
    for (let k = 0; k < n; k++) {
      aU[k] = uv.getX(k) * medida1 + semilla * 20;
    }
  }

  geo.setAttribute('aU', new THREE.BufferAttribute(aU, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
}

function crearCiudad() {
  const grupo = new THREE.Group();
  const matEdif = crearMaterialEdificio();
  const matNeon = [
    new THREE.MeshBasicMaterial({ color: 0x38e8ff }),
    new THREE.MeshBasicMaterial({ color: 0xa070ff }),
    new THREE.MeshBasicMaterial({ color: 0x2be4d0 }),
  ];
  const matAntena = new THREE.MeshBasicMaterial({ color: 0x14283f });

  const base = CONFIG.alturaLago - 0.5;
  const angLuna = Math.atan2(POS_LUNA.z, POS_LUNA.x);
  const N = CONFIG.cantidadTorres;

  const balizas = { pos: [], col: [], tam: [], fase: [] };
  const rojo = new THREE.Color(0xff3355);
  const cian = new THREE.Color(0x66e8ff);
  const baliza = (x, y, z) => {
    balizas.pos.push(x, y, z);
    const c = Math.random() < 0.6 ? rojo : cian;
    balizas.col.push(c.r, c.g, c.b);
    balizas.tam.push(5);
    balizas.fase.push(Math.random() * Math.PI * 2);
  };

  for (let i = 0; i < N; i++) {
    const semilla = Math.random();
    const dist = CONFIG.radioCiudadMin + Math.random() * (CONFIG.radioCiudadMax - CONFIG.radioCiudadMin);
    const ang = (i / N) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;

    let alto = 14 + Math.pow(Math.random(), 1.6) * 50 + (dist - CONFIG.radioCiudadMin) * 0.3;

    // no tapar la luna: limitar la altura cerca de su direccion
    const dAng = Math.abs(Math.atan2(Math.sin(ang - angLuna), Math.cos(ang - angLuna)));
    if (dAng < 0.32) {
      const tope = dist * 0.40 - 4 - CONFIG.alturaLago;
      alto = Math.min(alto, Math.max(tope, 8));
    }
    // no salirse del cielo / del plano lejano de la camara
    alto = Math.min(alto, Math.sqrt(88 * 88 - dist * dist) - CONFIG.alturaLago - 2);

    const ancho = 3 + Math.random() * 3.5;
    const prof = 3 + Math.random() * 3.5;

    const torre = new THREE.Group();
    torre.position.set(x, 0, z);
    torre.rotation.y = Math.random() * Math.PI;

    const tipoR = Math.random();

    if (tipoR < 0.42) {
      // ----- TORRE ESCALONADA (setbacks) -----
      const partes = 1 + Math.floor(Math.random() * 3);
      const fracs = [[1], [0.68, 0.32], [0.55, 0.28, 0.17]][partes - 1];
      const escalas = [1, 0.72, 0.5];
      let yBase = base;

      fracs.forEach((f, k) => {
        const h = alto * f;
        const w = ancho * escalas[k];
        const p = prof * escalas[k];
        const geo = new THREE.BoxGeometry(w, h, p);
        marcarGeometria(geo, 'caja', w, p, semilla);
        const m = new THREE.Mesh(geo, matEdif);
        m.position.y = yBase + h / 2;
        torre.add(m);
        yBase += h;

        if (k === fracs.length - 1 && Math.random() < 0.5) {
          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(w * 1.04, 0.22, p * 1.04),
            matNeon[Math.floor(Math.random() * matNeon.length)]
          );
          cap.position.y = yBase + 0.11;
          torre.add(cap);
        }
      });
      if (alto > 32) baliza(x, yBase + 0.4, z);

    } else if (tipoR < 0.72) {
      // ----- TORRE HEXAGONAL / OCTOGONAL con anillo de luz -----
      const radio = ancho * 0.55;
      const seg = Math.random() < 0.5 ? 6 : 8;

      const geo1 = new THREE.CylinderGeometry(radio * 0.82, radio, alto * 0.8, seg);
      marcarGeometria(geo1, 'cil', Math.PI * 2 * radio * 0.9, 0, semilla);
      const m1 = new THREE.Mesh(geo1, matEdif);
      m1.position.y = base + alto * 0.4;
      torre.add(m1);

      const geo2 = new THREE.CylinderGeometry(radio * 0.3, radio * 0.6, alto * 0.3, seg);
      marcarGeometria(geo2, 'cil', Math.PI * 2 * radio * 0.45, 0, semilla);
      const m2 = new THREE.Mesh(geo2, matEdif);
      m2.position.y = base + alto * 0.85;
      torre.add(m2);

      if (semilla > 0.5) {
        const anillo = new THREE.Mesh(
          new THREE.TorusGeometry(radio * 0.92, 0.1, 6, seg * 4),
          matNeon[Math.floor(Math.random() * matNeon.length)]
        );
        anillo.rotation.x = Math.PI / 2;
        anillo.position.y = base + alto * 0.55;
        torre.add(anillo);
      }
      if (alto > 30) baliza(x, base + alto + 0.4, z);

    } else {
      // ----- AGUJA con antena -----
      const radio = ancho * 0.6;
      const geo = new THREE.CylinderGeometry(radio * 0.25, radio, alto, 8);
      marcarGeometria(geo, 'cil', Math.PI * 2 * radio * 0.65, 0, semilla);
      const m = new THREE.Mesh(geo, matEdif);
      m.position.y = base + alto / 2;
      torre.add(m);

      const antH = 5 + Math.random() * 5;
      const antena = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, antH, 6), matAntena);
      antena.position.y = base + alto + antH / 2 - 0.1;
      torre.add(antena);

      if (semilla > 0.5) {
        const anillo = new THREE.Mesh(
          new THREE.TorusGeometry(radio * 0.55, 0.09, 6, 28),
          matNeon[Math.floor(Math.random() * matNeon.length)]
        );
        anillo.rotation.x = Math.PI / 2;
        anillo.position.y = base + alto * 0.62;
        torre.add(anillo);
      }
      baliza(x, base + alto + antH, z);
    }

    grupo.add(torre);
  }

  const luces = crearPuntosLuz(balizas, true);
  grupo.add(luces);

  return { grupo, matEdificio: matEdif, balizas: luces };
}

// ---------- BRUMA LUMINOSA ENTRE LOS EDIFICIOS ----------
function crearBrumaCiudad() {
  const alto = 24;
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uAlto: { value: alto } },
    vertexShader: `
      uniform float uAlto;
      varying vec3 vPos;
      varying float vY;
      void main() {
        vPos = position;
        vY = (position.y + uAlto * 0.5) / uAlto;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vPos;
      varying float vY;
      void main() {
        float a = pow(1.0 - vY, 2.4) * 0.30;
        a *= 0.65 + 0.35 * sin(vPos.x * 0.19 + 1.0) * sin(vPos.z * 0.23);
        vec3 c = mix(vec3(0.10, 0.55, 0.85), vec3(0.45, 0.25, 0.90), 0.5 + 0.5 * sin(vPos.x * 0.07));
        gl_FragColor = vec4(c, max(a, 0.0));
      }
    `,
  });
  const bruma = new THREE.Mesh(new THREE.CylinderGeometry(52, 52, alto, 64, 1, true), material);
  bruma.position.y = CONFIG.alturaLago + alto / 2;
  return bruma;
}

// ---------- VEHICULOS VOLADORES ----------
function crearVehiculos() {
  const n = CONFIG.cantidadVehiculos;
  const paleta = [new THREE.Color(0xbfe9ff), new THREE.Color(0x4fd8ff), new THREE.Color(0xffd9a0), new THREE.Color(0xa070ff)];
  const datos = { pos: [], col: [], tam: [], fase: [] };
  const carriles = [];

  for (let i = 0; i < n; i++) {
    carriles.push({
      r: 22 + Math.random() * 40,
      ang: Math.random() * Math.PI * 2,
      vel: (0.02 + Math.random() * 0.05) * (Math.random() < 0.5 ? 1 : -1),
      alt: CONFIG.alturaLago + 5 + Math.random() * 22,
      fase: Math.random() * Math.PI * 2,
    });
    datos.pos.push(0, 0, 0);
    const c = paleta[Math.floor(Math.random() * paleta.length)];
    datos.col.push(c.r, c.g, c.b);
    datos.tam.push(2 + Math.random() * 2.5);
    datos.fase.push(0);
  }

  const puntos = crearPuntosLuz(datos, false);
  const posAttr = puntos.geometry.attributes.position;

  function actualizar(delta, t) {
    for (let i = 0; i < n; i++) {
      const v = carriles[i];
      v.ang += v.vel * delta;
      posAttr.setXYZ(
        i,
        Math.cos(v.ang) * v.r,
        v.alt + Math.sin(t * 0.6 + v.fase) * 0.4,
        Math.sin(v.ang) * v.r
      );
    }
    posAttr.needsUpdate = true;
  }
  actualizar(0, 0);

  return { objeto: puntos, actualizar };
}

// ---------- HOLOGRAMAS FLOTANTES ----------
function crearTexturaHolograma(tono) {
  const W = 256, H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const col = ['79,216,255', '155,107,255', '43,228,208'][tono % 3];

  ctx.strokeStyle = `rgba(${col},0.9)`;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.fillStyle = `rgba(${col},0.55)`;
  ctx.fillRect(24, 24, 120, 14);
  ctx.fillRect(24, 46, 70, 8);

  ctx.lineWidth = 3;
  [70, 48, 26].forEach((r, k) => {
    ctx.strokeStyle = `rgba(${col},${0.85 - k * 0.2})`;
    ctx.beginPath();
    ctx.arc(W / 2, 190, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.fillStyle = `rgba(${col},0.8)`;
  ctx.beginPath();
  ctx.arc(W / 2, 190, 8, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = `rgba(${col},${0.25 + Math.random() * 0.4})`;
    ctx.fillRect(24, 300 + i * 22, 50 + Math.random() * 170, 7);
  }

  for (let y = 0; y < H; y += 4) {
    ctx.fillStyle = `rgba(${col},0.07)`;
    ctx.fillRect(0, y, W, 1);
  }

  // desvanecer los bordes
  ctx.globalCompositeOperation = 'destination-in';
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0.2)');
  g.addColorStop(0.15, 'rgba(0,0,0,1)');
  g.addColorStop(0.85, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function crearHologramas() {
  const grupo = new THREE.Group();
  const paneles = [];
  const n = CONFIG.cantidadHologramas;
  const angLuna = Math.atan2(POS_LUNA.z, POS_LUNA.x);

  for (let i = 0; i < n; i++) {
    let ang = (i / n) * Math.PI * 2 + 0.5 + Math.random() * 0.3;
    const dAng = Math.abs(Math.atan2(Math.sin(ang - angLuna), Math.cos(ang - angLuna)));
    if (dAng < 0.45) ang += 0.9;

    const r = 30 + Math.random() * 12;
    const yBase = CONFIG.alturaLago + 7 + Math.random() * 9;

    const mat = new THREE.MeshBasicMaterial({
      map: crearTexturaHolograma(i),
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(5, 10), mat);
    panel.position.set(Math.cos(ang) * r, yBase, Math.sin(ang) * r);
    panel.lookAt(0, yBase, 0);
    grupo.add(panel);
    paneles.push({ panel, yBase, fase: Math.random() * Math.PI * 2 });
  }

  function actualizar(t) {
    paneles.forEach((p) => {
      p.panel.position.y = p.yBase + Math.sin(t * 0.7 + p.fase) * 0.35;
      p.panel.material.opacity = 0.5 + 0.08 * Math.sin(t * 3.0 + p.fase);
    });
  }

  return { grupo, actualizar };
}

// ---------- LAGO ----------
// Shader del agua para el Reflector: ondas suaves + reflejo tenue segun Fresnel
const ShaderAgua = {
  name: 'ShaderAgua',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uAgua: { value: new THREE.Color(CONFIG.colorAgua) },
    uBruma: { value: COLOR_BRUMA.clone() },
    uLunaDir: { value: POS_LUNA.clone().normalize() },
    uReflejo: { value: CONFIG.fuerzaReflejo },
    uAmplitud: { value: CONFIG.amplitudOndas },
    uNiebla: { value: CONFIG.densidadBruma },
    uRadio: { value: CONFIG.radioLago },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }
  `,
  fragmentShader: `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec3 uAgua;
    uniform vec3 uBruma;
    uniform vec3 uLunaDir;
    uniform float uReflejo;
    uniform float uAmplitud;
    uniform float uNiebla;
    uniform float uRadio;
    varying vec4 vUv;
    varying vec3 vWorld;

    // gradiente (pendiente) de una onda senoidal direccional
    vec2 onda(vec2 p, vec2 dir, float frec, float vel, float amp, float t) {
      vec2 d = normalize(dir);
      return d * frec * amp * cos(dot(p, d) * frec + t * vel);
    }

    vec2 gradiente(vec2 p, float t, float detalle) {
      vec2 g = vec2(0.0);
      g += onda(p, vec2( 1.0,  0.3), 0.55, 0.50, 0.060, t);
      g += onda(p, vec2(-0.6,  1.0), 0.90, 0.70, 0.045, t);
      g += onda(p, vec2( 0.4, -1.0), 1.70, 1.00, 0.030, t) * detalle;
      g += onda(p, vec2(-1.0, -0.5), 3.10, 1.30, 0.016, t) * detalle;
      g += onda(p, vec2( 0.8,  0.9), 5.30, 1.70, 0.009, t) * detalle;
      return g * uAmplitud;
    }

    void main() {
      float dist = length(cameraPosition - vWorld);
      // el detalle fino se desvanece con la distancia (evita parpadeo/moire)
      float detalle = 1.0 - smoothstep(18.0, 55.0, dist);

      vec2 g = gradiente(vWorld.xz, uTime, detalle);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
      vec3 V = normalize(cameraPosition - vWorld);

      // reflejo distorsionado por las ondas
      vec2 uv = vUv.xy / vUv.w + g * 0.25;
      uv = clamp(uv, vec2(0.001), vec2(0.999));
      vec3 refl = texture2D(tDiffuse, uv).rgb * color;

      // Fresnel: poco reflejo mirando hacia abajo, mas hacia el horizonte
      float ndv = max(dot(n, V), 0.0);
      float fres = pow(1.0 - ndv, 3.0);
      float k = mix(0.06, 0.75, fres) * uReflejo;
      vec3 col = mix(uAgua, refl, k);

      // destellos de la luna rotos por las ondas
      vec3 R = reflect(-V, n);
      float cosL = max(dot(R, uLunaDir), 0.0);
      col += vec3(0.65, 0.82, 1.0) * (pow(cosL, 350.0) * 1.6 + pow(cosL, 30.0) * 0.05);

      // bruma con la distancia y desvanecimiento en el borde del lago
      float fog = 1.0 - exp(-pow(dist * uNiebla, 2.0));
      float borde = smoothstep(uRadio * 0.6, uRadio, length(vWorld.xz));
      col = mix(col, uBruma, max(fog, borde));

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

// Disco del lago. Si se pasa `hueco` ({minX,maxX,minZ,maxZ}) se le recorta ese
// rectangulo, para que el agua no aparezca dentro de la habitacion.
// OJO: el lago se rota -90 grados en X, por eso el eje Y de la forma es -Z del mundo.
function crearGeometriaLago(hueco) {
  const forma = new THREE.Shape();
  forma.absarc(0, 0, CONFIG.radioLago, 0, Math.PI * 2, false);
  if (hueco) {
    const h = new THREE.Path();
    h.moveTo(hueco.minX, -hueco.minZ);
    h.lineTo(hueco.maxX, -hueco.minZ);
    h.lineTo(hueco.maxX, -hueco.maxZ);
    h.lineTo(hueco.minX, -hueco.maxZ);
    h.closePath();
    forma.holes.push(h);
  }
  return new THREE.ShapeGeometry(forma, 96);
}

function crearLago() {
  const geo = crearGeometriaLago(null);

  if (CONFIG.usarReflejo) {
    const ratio = Math.min(window.devicePixelRatio, 2);
    const espejo = new Reflector(geo, {
      textureWidth: Math.floor(window.innerWidth * ratio * 0.6),
      textureHeight: Math.floor(window.innerHeight * ratio * 0.6),
      color: 0xa8c8e8,
      clipBias: 0.003,
      shader: ShaderAgua,
    });
    // IMPORTANTE: se rota el OBJETO (no la geometria), el Reflector usa esa
    // rotacion para calcular el plano del espejo.
    espejo.rotation.x = -Math.PI / 2;
    espejo.position.y = CONFIG.alturaLago;
    return espejo;
  }

  const agua = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color: 0x06182e, roughness: 0.15, metalness: 0.8 })
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.y = CONFIG.alturaLago;
  return agua;
}

// ---------- API PUBLICA ----------
export function crearEntorno(scene) {
  scene.fog = new THREE.FogExp2(CONFIG.colorNiebla, 0.014);

  const cielo = crearCielo();
  const estrellas = crearEstrellas();
  const luna = crearLuna();
  const ciudad = crearCiudad();
  const bruma = crearBrumaCiudad();
  const vehiculos = crearVehiculos();
  const hologramas = crearHologramas();
  const lago = crearLago();

  scene.add(
    cielo, estrellas, luna,
    ciudad.grupo, bruma, vehiculos.objeto, hologramas.grupo,
    lago
  );

  let tiempo = 0;
  return {
    // Sube/baja el nivel del agua en tiempo real (lo usa main.js para que la
    // habitacion quede apoyada en el agua en vez de flotar encima).
    ajustarAlturaLago(y) {
      lago.position.y = y;
    },
    // Recorta el agua dentro de la huella de la habitacion (Box3). Solo se ve agua por fuera.
    abrirHueco(caja, margen = 0.02) {
      lago.geometry.dispose();
      lago.geometry = crearGeometriaLago({
        minX: caja.min.x + margen, maxX: caja.max.x - margen,
        minZ: caja.min.z + margen, maxZ: caja.max.z - margen,
      });
    },
    actualizar(delta) {
      tiempo += delta;
      estrellas.material.uniforms.uTime.value = tiempo;
      ciudad.matEdificio.uniforms.uTime.value = tiempo;
      ciudad.balizas.material.uniforms.uTime.value = tiempo;
      vehiculos.objeto.material.uniforms.uTime.value = tiempo;
      vehiculos.actualizar(delta, tiempo);
      hologramas.actualizar(tiempo);
      if (lago.material.uniforms && lago.material.uniforms.uTime) {
        lago.material.uniforms.uTime.value = tiempo;
      }
    },
  };
}