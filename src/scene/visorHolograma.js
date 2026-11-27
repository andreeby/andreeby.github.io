import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// =====================================================================
//  AJUSTES RAPIDOS
// =====================================================================
const COLOR_A = 0x35c7f4;            // cian de la marca (parte baja del holograma)
const COLOR_B = 0xa855f7;            // morado de la marca (parte alta)
const COLOR_FONDO = 0x030a16;
const ALTURA_MODELO = 2.0;           // el modelo se escala para caber en este tamano
const PARTICULAS = 70;               // particulas que suben alrededor del holograma
const REINICIO_AUTOGIRO_MS = 3500;   // tras soltarlo, vuelve a girar solo despues de este tiempo

// Formas de ejemplo (para la propiedad `demo` de portafolio.js)
const DEMOS = {
  nudo: () => new THREE.TorusKnotGeometry(0.55, 0.18, 220, 28),
  cristal: () => new THREE.IcosahedronGeometry(0.8, 1),
  anillo: () => new THREE.TorusGeometry(0.7, 0.22, 24, 72),
};

// Mismo color de bruma que el resto de la escena
const NEBLINA = 0.0;

// =====================================================================

let gltfLoader = null;
function cargador() {
  if (!gltfLoader) {
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
    gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(draco);
  }
  return gltfLoader;
}

// Libera la memoria de GPU de un modelo (geometrias, materiales y texturas)
function liberarMateriales(m) {
  Object.values(m).forEach((v) => { if (v && v.isTexture) v.dispose(); });
  m.dispose();
}
function liberar(raiz) {
  raiz.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const actuales = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    const originales = o.userData._orig ? (Array.isArray(o.userData._orig) ? o.userData._orig : [o.userData._orig]) : [];
    [...actuales, ...originales].forEach((m) => { if (m && m.dispose) liberarMateriales(m); });
  });
}

// Cuenta triangulos, vertices y mallas de un modelo ya cargado
function estadisticas(objeto, animaciones = []) {
  let triangulos = 0, vertices = 0, mallas = 0;
  objeto.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const g = o.geometry;
    const veces = o.isInstancedMesh ? o.count : 1;
    const indices = g.index ? g.index.count : g.attributes.position.count;
    triangulos += Math.floor(indices / 3) * veces;
    vertices += g.attributes.position.count * veces;
    mallas++;
  });
  return {
    triangulos,
    vertices,
    mallas,
    animaciones: animaciones.map((a) => ({ nombre: a.name, duracion: a.duration })),
  };
}

// ---------- materiales ----------
function crearMaterialHolograma() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uA: { value: new THREE.Color(COLOR_A) },
      uB: { value: new THREE.Color(COLOR_B) },
      uYMin: { value: 0 },
      uYMax: { value: 1 },
    },
    vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      #include <skinning_pars_vertex>
      varying vec3 vW;
      varying vec3 vN;
      void main() {
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        vec4 w = modelMatrix * vec4(transformed, 1.0);
        vW = w.xyz;
        vN = mat3(modelMatrix) * objectNormal;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uA;
      uniform vec3 uB;
      uniform float uYMin;
      uniform float uYMax;
      varying vec3 vW;
      varying vec3 vN;
      void main() {
        float lN = length(vN);
        vec3 N = lN > 0.0001 ? vN / lN : vec3(0.0, 1.0, 0.0);
        vec3 V = normalize(cameraPosition - vW);
        float h = clamp((vW.y - uYMin) / max(uYMax - uYMin, 0.001), 0.0, 1.0);

        float fres = pow(1.0 - abs(dot(N, V)), 2.2);                         // borde luminoso
        float scan = smoothstep(0.55, 1.0, 0.5 + 0.5 * sin(vW.y * 70.0 - uTime * 3.0));   // lineas de escaneo
        float banda = exp(-pow((h - fract(uTime * 0.16)) * 9.0, 2.0));       // banda de luz que sube
        float glitch = step(0.985, fract(sin(floor(uTime * 8.0) * 91.7) * 43758.5));       // parpadeo raro

        vec3 base = mix(uA, uB, h);
        float a = clamp(0.10 + fres * 0.75 + scan * 0.16 + banda * 0.5, 0.0, 1.0) * (1.0 - 0.5 * glitch);
        vec3 col = base * (0.55 + fres * 1.3 + banda * 1.6 + scan * 0.3);
        gl_FragColor = vec4(pow(col, vec3(0.4545)), a);
      }
    `,
  });
}

function crearBase(altura) {
  const grupo = new THREE.Group();

  // disco proyector con anillos
  const mDisco = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uA: { value: new THREE.Color(COLOR_A) },
      uB: { value: new THREE.Color(COLOR_B) },
    },
    vertexShader: `
      varying vec2 vP;
      void main() {
        vP = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uA;
      uniform vec3 uB;
      varying vec2 vP;
      void main() {
        float r = length(vP);
        float borde = 1.0 - smoothstep(1.55, 1.7, r);
        float anillos = pow(0.5 + 0.5 * sin(r * 42.0 - uTime * 1.5), 6.0);
        float aro = exp(-pow((r - 1.45) * 38.0, 2.0));
        float aro2 = exp(-pow((r - 0.95) * 55.0, 2.0)) * 0.6;
        float centro = exp(-r * r * 1.6) * 0.35;
        float a = clamp((anillos * 0.18 + aro + aro2 + centro) * borde, 0.0, 1.0);
        vec3 c = mix(uA, uB, clamp(r / 1.7, 0.0, 1.0));
        gl_FragColor = vec4(pow(c, vec3(0.4545)), a);
      }
    `,
  });
  const disco = new THREE.Mesh(new THREE.CircleGeometry(1.7, 96).rotateX(-Math.PI / 2), mDisco);
  grupo.add(disco);

  // haz de luz tenue
  const mHaz = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uH: { value: altura },
      uA: { value: new THREE.Color(COLOR_A) },
      uB: { value: new THREE.Color(COLOR_B) },
    },
    vertexShader: `
      uniform float uH;
      varying float vT;
      void main() {
        vT = position.y / uH;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uA;
      uniform vec3 uB;
      varying float vT;
      void main() {
        float t = clamp(vT, 0.0, 1.0);
        float a = pow(1.0 - t, 1.8) * 0.085;
        gl_FragColor = vec4(pow(mix(uA, uB, t), vec3(0.4545)), a);
      }
    `,
  });
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.55, altura, 48, 1, true).translate(0, altura / 2, 0), mHaz);
  grupo.add(haz);

  return { grupo, mDisco, haz };
}

function crearParticulas(altura) {
  const n = PARTICULAS;
  const pos = new Float32Array(n * 3);
  const sem = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(Math.random()) * 1.35;
    const a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 2] = Math.sin(a) * r;
    sem[i * 2] = Math.random();
    sem[i * 2 + 1] = 0.08 + Math.random() * 0.16;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSem', new THREE.BufferAttribute(sem, 2));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uH: { value: altura },
      uPR: { value: Math.min(window.devicePixelRatio, 2) },
      uC: { value: new THREE.Color(COLOR_A) },
    },
    vertexShader: `
      attribute vec2 aSem;
      uniform float uTime;
      uniform float uH;
      uniform float uPR;
      varying float vA;
      void main() {
        float f = fract(aSem.x + uTime * aSem.y);
        vec3 p = position;
        p.y = f * uH;
        vA = sin(f * 3.1416);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(uPR * 70.0 / -mv.z, 1.5, 7.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uC;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(max(1.0 - d, 0.0), 2.0) * vA;
        gl_FragColor = vec4(uC, a);
      }
    `,
  });
  const puntos = new THREE.Points(geo, mat);
  puntos.frustumCulled = false;
  return puntos;
}

// =====================================================================
//  VISOR
// =====================================================================
/**
 * Visor 3D con aspecto de holograma. Se puede girar 360 grados.
 *
 *  contenedor: elemento HTML donde se dibuja (debe tener tamano)
 *  archivo:    ruta de un .glb (o null)
 *  demo:       nombre de una forma de ejemplo ('nudo' | 'cristal' | 'anillo')
 *  onProgreso(porcentaje | null), onListo(info), onError(error)
 *  info = { triangulos, vertices, mallas, animaciones: [{ nombre, duracion }] }
 *
 * Devuelve { setModo('holo' | 'real' | 'malla'), reiniciarCamara(), destruir() }.
 * IMPORTANTE: llamar a destruir() al cerrar el visor para liberar la GPU.
 */
export function crearVisorHolograma({ contenedor, archivo = null, demo = null, onProgreso, onListo, onError }) {
  let destruido = false;
  let modo = 'holo';
  let idFrame = 0;
  let temporizadorGiro = null;
  let render;

  try {
    render = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) {
    if (onError) onError(e);
    return { setModo() {}, reiniciarCamara() {}, destruir() {} };
  }
  render.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  render.setClearColor(COLOR_FONDO, 1);
  render.outputColorSpace = THREE.SRGBColorSpace;
  render.toneMapping = THREE.ACESFilmicToneMapping;
  contenedor.appendChild(render.domElement);

  const scene = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(40, 1, 0.1, 100);

  const POS_CAMARA = new THREE.Vector3(0, 1.7, 4.9);
  const MIRA = new THREE.Vector3(0, ALTURA_MODELO * 0.5 + 0.05, 0);
  camara.position.copy(POS_CAMARA);

  const controles = new OrbitControls(camara, render.domElement);
  controles.enableDamping = true;
  controles.dampingFactor = 0.08;
  controles.enablePan = false;
  controles.minDistance = 2.4;
  controles.maxDistance = 9;
  controles.minPolarAngle = 0.2;
  controles.maxPolarAngle = Math.PI * 0.53;
  controles.autoRotate = true;
  controles.autoRotateSpeed = 1.4;
  controles.target.copy(MIRA);

  // el giro automatico se detiene al tocarlo y vuelve cuando lo sueltas
  controles.addEventListener('start', () => {
    controles.autoRotate = false;
    clearTimeout(temporizadorGiro);
  });
  controles.addEventListener('end', () => {
    clearTimeout(temporizadorGiro);
    temporizadorGiro = setTimeout(() => { controles.autoRotate = true; }, REINICIO_AUTOGIRO_MS);
  });

  // ----- decoracion holografica -----
  const alturaHaz = ALTURA_MODELO + 0.9;
  const base = crearBase(alturaHaz);
  scene.add(base.grupo);
  const particulas = crearParticulas(alturaHaz);
  scene.add(particulas);

  // luces solo para el modo "real"
  const luces = new THREE.Group();
  luces.add(new THREE.HemisphereLight(0x9fc6ff, 0x1a1030, 1.1));
  const sol = new THREE.DirectionalLight(0xffffff, 1.6);
  sol.position.set(3, 5, 4);
  luces.add(sol);
  const contra = new THREE.DirectionalLight(0xa855f7, 1.0);
  contra.position.set(-4, 2, -3);
  luces.add(contra);
  luces.visible = false;
  scene.add(luces);

  // ----- materiales -----
  const matHolo = crearMaterialHolograma();
  const matMalla = new THREE.MeshBasicMaterial({
    color: COLOR_A,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // ----- modelo -----
  const modeloGrupo = new THREE.Group();
  scene.add(modeloGrupo);

  function setModo(m) {
    modo = m;
    modeloGrupo.traverse((o) => {
      if (!o.isMesh) return;
      o.material = m === 'holo' ? matHolo : m === 'malla' ? matMalla : o.userData._orig;
    });
    const real = m === 'real';
    luces.visible = real;
    base.haz.visible = !real;
    particulas.visible = !real;
  }

  // escala el modelo, lo centra y lo apoya sobre la base
  function colocar(objeto) {
    // huesos al dia y normales garantizadas (sin normales el holograma sale invisible)
    objeto.updateMatrixWorld(true);
    objeto.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.update();
      if (o.isMesh && o.geometry && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    });

    const envoltorio = new THREE.Group();
    envoltorio.add(objeto);

    const caja = new THREE.Box3().setFromObject(objeto);
    const tam = caja.getSize(new THREE.Vector3());
    const mayor = Math.max(tam.x, tam.y, tam.z, 0.0001);
    envoltorio.scale.setScalar(ALTURA_MODELO / mayor);
    envoltorio.updateWorldMatrix(true, true);

    const c = new THREE.Box3().setFromObject(envoltorio);
    const centro = c.getCenter(new THREE.Vector3());
    envoltorio.position.set(-centro.x, -c.min.y + 0.06, -centro.z);
    envoltorio.updateWorldMatrix(true, true);

    objeto.traverse((o) => { if (o.isMesh) o.userData._orig = o.material; });
    modeloGrupo.add(envoltorio);

    const fin = new THREE.Box3().setFromObject(envoltorio);
    matHolo.uniforms.uYMin.value = fin.min.y;
    matHolo.uniforms.uYMax.value = fin.max.y;
    MIRA.set(0, (fin.min.y + fin.max.y) * 0.5, 0);
    controles.target.copy(MIRA);
  }

  function listo(info) {
    if (destruido) return;
    setModo(modo);
    if (onListo) onListo(info);
  }

  if (demo && DEMOS[demo]) {
    const malla = new THREE.Mesh(
      DEMOS[demo](),
      new THREE.MeshStandardMaterial({ color: 0x7fc8ff, metalness: 0.45, roughness: 0.3 })
    );
    colocar(malla);
    listo(estadisticas(malla));
  } else if (archivo) {
    cargador().load(
      archivo,
      (gltf) => {
        if (destruido) { liberar(gltf.scene); return; }
        colocar(gltf.scene);
        listo(estadisticas(gltf.scene, gltf.animations));
      },
      (e) => { if (onProgreso) onProgreso(e.total ? (e.loaded / e.total) * 100 : null); },
      (err) => { if (!destruido && onError) onError(err); }
    );
  } else {
    queueMicrotask(() => { if (!destruido && onError) onError(new Error('El modelo no tiene archivo')); });
  }

  // ----- tamano -----
  function ajustar() {
    const w = Math.max(contenedor.clientWidth, 10);
    const h = Math.max(contenedor.clientHeight, 10);
    render.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(ajustar);
  observador.observe(contenedor);
  ajustar();

  // ----- bucle -----
  const reloj = new THREE.Clock();
  let t = 0;
  function bucle() {
    idFrame = requestAnimationFrame(bucle);
    t += Math.min(reloj.getDelta(), 0.1);

    matHolo.uniforms.uTime.value = t;
    base.mDisco.uniforms.uTime.value = t;
    particulas.material.uniforms.uTime.value = t;

    controles.update();
    render.render(scene, camara);
  }
  bucle();

  return {
    setModo,
    reiniciarCamara() {
      camara.position.copy(POS_CAMARA);
      controles.target.copy(MIRA);
      controles.update();
    },
    destruir() {
      if (destruido) return;
      destruido = true;
      cancelAnimationFrame(idFrame);
      clearTimeout(temporizadorGiro);
      observador.disconnect();
      controles.dispose();

      liberar(modeloGrupo);
      matHolo.dispose();
      matMalla.dispose();
      base.grupo.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      particulas.geometry.dispose();
      particulas.material.dispose();

      render.dispose();
      render.forceContextLoss();
      render.domElement.remove();
    },
  };
}