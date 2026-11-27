import * as THREE from 'three';
import gsap from 'gsap';
import { renderer } from '../core/renderer.js';
import { FONDO_LAPTOP } from './fondoLaptop.js';

// =====================================================================
//  AJUSTES RAPIDOS
// =====================================================================
// true: en la consola aparece una tabla con todas las piezas de la laptop y puedes
//   laptopPartes.resaltar(3)   -> pinta la pieza 3 de magenta
//   laptopPartes.restaurar()   -> quita el magenta
//   laptopPartes.usar(3)       -> usa la pieza 3 como pantalla, al instante
const DEBUG = true;

// La pantalla se detecta sola por su forma (pieza plana, vertical, ancha y clara).
// Cuando des con la pieza correcta, fijala aqui (por ejemplo 4, o [4, 5] si la
// pantalla esta repartida en varias piezas):
const INDICE_PANTALLA = null;
// Alternativa: parte del nombre del MATERIAL (por ejemplo 'aiStandardSurface5SG')
const NOMBRE_MATERIAL_PANTALLA = null;

// ---- brillo del fondo de pantalla ----
const BRILLO_REPOSO = 0.55;      // con la laptop sobre el escritorio
const BRILLO_ENCENDIDA = 1.0;    // mientras se usa
const LUZ_REPOSO = 0.5;          // luz que cae sobre el escritorio (candelas)
const LUZ_ENCENDIDA = 2.2;

// ---- orientacion de la imagen ----
// Si la ves en espejo (letras al reves), prueba VOLTEAR_H; si esta boca abajo, VOLTEAR_V.
// Si sale en espejo Y boca abajo a la vez, activa INVERTIR_FRENTE.
const VOLTEAR_H = false;
const VOLTEAR_V = false;
const INVERTIR_FRENTE = false;

// ---- respaldo (si la imagen no carga): la pantalla solo brilla al usarla ----
const COLOR_BRILLO = 0x3df0ff;
const INTENSIDAD_PANTALLA = 1.6;
const INTENSIDAD_LUZ = 2.2;

// =====================================================================

const lerp = THREE.MathUtils.lerp;
const lum = (c) => (c ? 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b : 0);

// ---------- algebra: autovectores de una matriz simetrica 3x3 (Jacobi) ----------
function eigenSim3(a) {
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 30; it++) {
    let p = 0;
    let q = 1;
    let max = Math.abs(a[0][1]);
    if (Math.abs(a[0][2]) > max) { p = 0; q = 2; max = Math.abs(a[0][2]); }
    if (Math.abs(a[1][2]) > max) { p = 1; q = 2; max = Math.abs(a[1][2]); }
    if (max < 1e-14) break;

    const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
    const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
    const c = 1 / Math.sqrt(t * t + 1);
    const s = t * c;

    for (let k = 0; k < 3; k++) {
      const akp = a[k][p];
      const akq = a[k][q];
      a[k][p] = c * akp - s * akq;
      a[k][q] = s * akp + c * akq;
    }
    for (let k = 0; k < 3; k++) {
      const apk = a[p][k];
      const aqk = a[q][k];
      a[p][k] = c * apk - s * aqk;
      a[q][k] = s * apk + c * aqk;
    }
    for (let k = 0; k < 3; k++) {
      const vkp = v[k][p];
      const vkq = v[k][q];
      v[k][p] = c * vkp - s * vkq;
      v[k][q] = s * vkp + c * vkq;
    }
  }
  return {
    val: [a[0][0], a[1][1], a[2][2]],
    vec: [0, 1, 2].map((j) => new THREE.Vector3(v[0][j], v[1][j], v[2][j])),
  };
}

// ---------- piezas de la laptop: cada (malla, material) es una pieza ----------
const leerMat = (p) => (p.eraArreglo ? p.malla.material[p.i] : p.malla.material);
function ponerMat(p, m) {
  if (p.eraArreglo) {
    const copia = p.malla.material.slice();
    copia[p.i] = m;
    p.malla.material = copia;
  } else {
    p.malla.material = m;
  }
}

function recogerPartes(raiz) {
  const partes = [];
  raiz.traverse((malla) => {
    if (!malla.isMesh || !malla.geometry || !malla.geometry.attributes.position) return;
    const geo = malla.geometry;
    const total = geo.attributes.position.count;
    const eraArreglo = Array.isArray(malla.material);
    const mats = eraArreglo ? malla.material : [malla.material];

    mats.forEach((m, i) => {
      const rangos = eraArreglo
        ? geo.groups.filter((g) => g.materialIndex === i).map((g) => [g.start, g.count])
        : [[0, geo.index ? geo.index.count : total]];
      if (!rangos.length) return;

      const usados = new Set();
      rangos.forEach(([desde, cuenta]) => {
        for (let k = desde; k < desde + cuenta; k++) usados.add(geo.index ? geo.index.getX(k) : k);
      });
      if (usados.size < 3) return;

      partes.push({ malla, i, m, eraArreglo, vertices: [...usados] });
    });
  });
  return partes;
}

// Centro, normal (eje mas fino) y medidas de la pieza, en coordenadas de mundo
function analizar(p) {
  const pos = p.malla.geometry.attributes.position;
  const mw = p.malla.matrixWorld;
  const n = p.vertices.length;

  const pts = new Array(n);
  const c = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    pts[k] = new THREE.Vector3().fromBufferAttribute(pos, p.vertices[k]).applyMatrix4(mw);
    c.add(pts[k]);
  }
  c.divideScalar(n);

  const a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const d = new THREE.Vector3();
  pts.forEach((q) => {
    d.subVectors(q, c);
    const e = [d.x, d.y, d.z];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) a[i][j] += e[i] * e[j];
  });

  const { val, vec } = eigenSim3(a);
  const orden = [0, 1, 2].sort((x, y) => val[y] - val[x]);
  const ejes = orden.map((i) => vec[i]);

  const rango = ejes.map((ej) => {
    let mn = Infinity;
    let mx = -Infinity;
    pts.forEach((q) => {
      const s = d.subVectors(q, c).dot(ej);
      if (s < mn) mn = s;
      if (s > mx) mx = s;
    });
    return mx - mn;
  });

  p.centro = c;
  p.normal = ejes[2].clone();
  p.rU = rango[0];
  p.rV = rango[1];
  p.rN = rango[2];
  p.puntos = 0;
}

// Cuanto "parece" la pantalla: plana, ancha tipo 16:10, vertical, clara y arriba
function puntuar(p, ref) {
  if (p.rU < 1e-6 || p.rV < 1e-6) return -1;
  if (p.rN > 0.15 * p.rU) return -1;                       // no es plana
  const aspecto = p.rU / p.rV;
  if (aspecto < 1.2 || aspecto > 2.4) return -1;            // no tiene forma de pantalla
  if (p.rU < 0.45 * ref.ancho) return -1;                   // demasiado pequena

  const m = p.m;
  let s = 0;
  s += lum(m.color) * 2;                                    // la pantalla original es blanca / clara
  s += Math.min(lum(m.emissive) * (m.emissiveIntensity ?? 1), 1) * 2;
  s += (1 - Math.abs(p.normal.y)) * 1.5;                    // la pantalla esta vertical; la base, tumbada
  s += p.rU / ref.ancho;
  s += (p.centro.y - ref.minY) / ref.alto;
  return s;
}

/**
 * Pantalla de la laptop con fondo de pantalla.
 *  - Sobre el escritorio muestra el fondo con un brillo suave.
 *  - encender(): el fondo brilla mas y la luz sobre el escritorio sube.
 *  - apagar():   vuelve al brillo de reposo.
 * Detecta la pantalla por su forma (no por el nombre del material), clona su material
 * y le genera UVs propias, asi funciona con cualquier modelo importado.
 */
export function crearPantallaLaptop({ modelo }) {
  let raiz = null;
  modelo.traverse((o) => {
    if (!raiz && o.name && /laptop|portatil|notebook/i.test(o.name)) raiz = o;
  });
  if (!raiz) {
    console.warn('[laptop] no se encontro ningun nodo "laptop" en el modelo.');
    return { encender() {}, apagar() {}, encontrada: false };
  }

  raiz.updateWorldMatrix(true, true);

  // ---- piezas y su forma ----
  const partes = recogerPartes(raiz);
  partes.forEach(analizar);

  const caja = new THREE.Box3().setFromObject(raiz);
  const tamano = caja.getSize(new THREE.Vector3());
  const ref = {
    ancho: Math.max(tamano.x, tamano.z, 1e-6),
    alto: Math.max(tamano.y, 1e-6),
    minY: caja.min.y,
    centro: caja.getCenter(new THREE.Vector3()),
  };
  partes.forEach((p) => { p.puntos = puntuar(p, ref); });

  // ---- elegir la(s) pieza(s) de la pantalla ----
  let elegidas = [];
  let motivo = '';
  if (INDICE_PANTALLA !== null) {
    elegidas = [].concat(INDICE_PANTALLA).map((i) => partes[i]).filter(Boolean);
    motivo = 'indice manual';
  } else if (NOMBRE_MATERIAL_PANTALLA) {
    elegidas = partes.filter((p) => (p.m.name || '').includes(NOMBRE_MATERIAL_PANTALLA));
    motivo = 'nombre de material';
  } else {
    const candidatas = partes.filter((p) => p.puntos >= 0);
    let mejor = candidatas.reduce((b, p) => (!b || p.puntos > b.puntos ? p : b), null);
    if (mejor) {
      // si hay otra pieza plana mas pequena, paralela y pegada DENTRO de la elegida,
      // la elegida era el marco: la pantalla es la de adentro
      const m0 = mejor;
      const interiores = candidatas.filter((q) =>
        q !== m0 &&
        q.rU < m0.rU * 0.98 && q.rU > m0.rU * 0.5 &&
        Math.abs(q.normal.dot(m0.normal)) > 0.97 &&
        q.centro.distanceTo(m0.centro) < 0.25 * m0.rU
      );
      if (interiores.length) mejor = interiores.sort((a, b) => b.rU - a.rU)[0];
      elegidas = [mejor];
      motivo = interiores.length ? 'forma (pieza interior al marco)' : 'forma';
    } else {
      elegidas = partes.filter((p) => /screen|pantalla|display|monitor|lcd|vidrio|glass/i.test(p.m.name || '') || /screen|pantalla|display/i.test(p.malla.name || ''));
      motivo = 'nombre';
    }
  }

  if (DEBUG) {
    console.table(partes.map((p, i) => ({
      i,
      malla: p.malla.name,
      material: p.m.name || '(sin nombre)',
      color: '#' + (p.m.color ? p.m.color.getHexString() : '------'),
      emisivo: p.m.emissive ? +(lum(p.m.emissive) * (p.m.emissiveIntensity ?? 1)).toFixed(2) : 0,
      ancho: +p.rU.toFixed(3),
      alto: +p.rV.toFixed(3),
      grosor: +p.rN.toFixed(3),
      'normal.y': +p.normal.y.toFixed(2),
      puntos: +p.puntos.toFixed(2),
      elegida: elegidas.includes(p) ? 'SI' : '',
    })));
  }

  // ---- luz sobre el equipo (hija de la habitacion: se mece con ella) ----
  const centroLuz = caja.getCenter(new THREE.Vector3());
  const luz = new THREE.PointLight(COLOR_BRILLO, 0, 2.2, 2);
  luz.position.copy(modelo.worldToLocal(centroLuz.add(new THREE.Vector3(0, 0.2, 0))));
  modelo.add(luz);

  // ---- estado ----
  let pantallas = [];          // { p, m, basico, orig, uvBackup }
  let texFondo = null;
  let aspectoImagen = 16 / 10;
  let conFondo = false;
  const estado = { v: 0 };

  const poner = (s, valor) => {
    if (s.basico) s.m.color.setScalar(valor);
    else s.m.emissiveIntensity = valor;
  };
  const aplicar = () => {
    if (conFondo) {
      pantallas.forEach((s) => poner(s, lerp(BRILLO_REPOSO, BRILLO_ENCENDIDA, estado.v)));
      luz.intensity = lerp(LUZ_REPOSO, LUZ_ENCENDIDA, estado.v);
    } else {
      pantallas.forEach((s) => poner(s, s.basico ? 0 : estado.v * INTENSIDAD_PANTALLA));
      luz.intensity = estado.v * INTENSIDAD_LUZ;
    }
  };
  const ir = (valor, duracion, ease) => {
    gsap.killTweensOf(estado);
    gsap.to(estado, { v: valor, duration: duracion, ease, onUpdate: aplicar });
  };

  // ---- clon apagado del material de una pieza ----
  function prepararPantalla(p) {
    const orig = leerMat(p);
    const clon = orig.clone();
    const basico = !!clon.isMeshBasicMaterial;

    clon.map = null;
    clon.toneMapped = false;                       // colores fieles, como una pantalla real
    clon.transparent = false;
    clon.opacity = 1;
    if (basico) {
      clon.color.set(0x000000);
    } else if ('emissive' in clon) {
      clon.color.set(0x05080c);                    // la imagen es luz propia, no se ilumina
      clon.emissive.set(COLOR_BRILLO);
      clon.emissiveMap = null;
      clon.emissiveIntensity = 0;
      if ('metalness' in clon) clon.metalness = 0;
      if ('roughness' in clon) clon.roughness = 0.35;
      if ('transmission' in clon) clon.transmission = 0;
    } else {
      console.warn(`[laptop] el material de la pieza ${partes.indexOf(p)} no admite emision; se omite.`);
      return null;
    }
    clon.needsUpdate = true;
    ponerMat(p, clon);
    return { p, m: clon, basico, orig, uvBackup: null };
  }

  function quitarPantalla(s) {
    ponerMat(s.p, s.orig);
    if (s.uvBackup) {
      const uv = s.p.malla.geometry.attributes.uv;
      s.p.vertices.forEach((idx, k) => uv.setXY(idx, s.uvBackup[k][0], s.uvBackup[k][1]));
      uv.needsUpdate = true;
    }
  }

  // ---- UVs propias: proyeccion plana sobre la pantalla, mirando hacia el usuario ----
  function generarUV(s) {
    const { p } = s;
    const geo = p.malla.geometry;

    // copia de las UV originales en un Float32 (una sola vez por geometria)
    if (!geo.userData.uvPropio) {
      const total = geo.attributes.position.count;
      const arr = new Float32Array(total * 2);
      const viejo = geo.attributes.uv;
      if (viejo) {
        for (let k = 0; k < total; k++) {
          arr[k * 2] = viejo.getX(k);
          arr[k * 2 + 1] = viejo.getY(k);
        }
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(arr, 2));
      geo.userData.uvPropio = true;
    }
    const uv = geo.attributes.uv;
    s.uvBackup = p.vertices.map((idx) => [uv.getX(idx), uv.getY(idx)]);

    // normal hacia el usuario: del lado donde esta el resto de la laptop (el teclado)
    const n = p.normal.clone();
    const haciaCentro = ref.centro.clone().sub(p.centro);
    haciaCentro.y = 0;
    const nh = n.clone();
    nh.y = 0;
    let signo = nh.dot(haciaCentro);
    if (Math.abs(signo) < 1e-5) signo = n.y;
    if (signo < 0) n.negate();
    if (INVERTIR_FRENTE) n.negate();

    // derecha / arriba vistos desde el usuario
    const arriba = new THREE.Vector3(0, 1, 0);
    const R = new THREE.Vector3().crossVectors(arriba, n);
    if (R.lengthSq() < 1e-6) R.set(1, 0, 0);
    R.normalize();
    const U = new THREE.Vector3().crossVectors(n, R).normalize();

    const pos = geo.attributes.position;
    const mw = p.malla.matrixWorld;
    const w = new THREE.Vector3();
    const xs = new Float32Array(p.vertices.length);
    const ys = new Float32Array(p.vertices.length);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    p.vertices.forEach((idx, k) => {
      w.fromBufferAttribute(pos, idx).applyMatrix4(mw).sub(p.centro);
      const x = w.dot(R);
      const y = w.dot(U);
      xs[k] = x;
      ys[k] = y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    });

    const rx = Math.max(maxX - minX, 1e-6);
    const ry = Math.max(maxY - minY, 1e-6);

    // "cubrir": la imagen llena la pantalla sin deformarse (recorta lo que sobre)
    const aspectoPieza = rx / ry;
    let fu = 1;
    let fv = 1;
    if (aspectoPieza > aspectoImagen) fv = aspectoImagen / aspectoPieza;
    else fu = aspectoPieza / aspectoImagen;

    p.vertices.forEach((idx, k) => {
      let u = (xs[k] - minX) / rx;
      let v = (ys[k] - minY) / ry;
      u = 0.5 + (u - 0.5) * fu;
      v = 0.5 + (v - 0.5) * fv;
      if (VOLTEAR_H) u = 1 - u;
      if (VOLTEAR_V) v = 1 - v;
      uv.setXY(idx, u, v);
    });
    uv.needsUpdate = true;
  }

  function vestirPantalla(s) {
    generarUV(s);
    if (s.basico) {
      s.m.map = texFondo;
    } else {
      s.m.emissive.set(0xffffff);
      s.m.emissiveMap = texFondo;
    }
    s.m.needsUpdate = true;
  }

  // Cambia las piezas que hacen de pantalla (se puede llamar en vivo desde la consola)
  function fijarPantallas(lista, porque) {
    pantallas.forEach(quitarPantalla);
    pantallas = lista.map(prepararPantalla).filter(Boolean);
    if (texFondo) pantallas.forEach(vestirPantalla);
    conFondo = !!texFondo && pantallas.length > 0;
    aplicar();

    if (!pantallas.length) {
      console.warn(
        '[laptop] no se pudo identificar la pantalla; solo brillara la luz. ' +
        'Mira la tabla de la consola y prueba con laptopPartes.usar(N).'
      );
    } else {
      console.log(`[laptop] pantalla: pieza(s) ${pantallas.map((s) => partes.indexOf(s.p)).join(', ')} (${porque})`);
    }
  }

  // ---- ayuda de depuracion ----
  const originales = new Map();
  if (DEBUG && typeof window !== 'undefined') {
    window.laptopPartes = {
      // pinta una pieza de magenta para identificarla
      resaltar(i) {
        const p = partes[i];
        if (!p) return console.warn('[laptop] no existe la pieza', i);
        if (!originales.has(p)) originales.set(p, leerMat(p));
        ponerMat(p, new THREE.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false }));
      },
      restaurar() {
        originales.forEach((m, p) => ponerMat(p, m));
        originales.clear();
      },
      // usa la pieza N (o varias: [4, 5]) como pantalla, al instante
      usar(i) {
        this.restaurar();
        const lista = [].concat(i).map((k) => partes[k]).filter(Boolean);
        fijarPantallas(lista, 'prueba manual');
      },
    };
  }

  fijarPantallas(elegidas, `detectada por ${motivo}`);

  // ---- fondo de pantalla ----
  new THREE.TextureLoader().load(
    FONDO_LAPTOP,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;

      const img = tex.image;
      aspectoImagen = img && img.width && img.height ? img.width / img.height : 16 / 10;
      texFondo = tex;

      pantallas.forEach(vestirPantalla);
      conFondo = pantallas.length > 0;
      aplicar();
      console.log('[laptop] fondo de pantalla cargado:', FONDO_LAPTOP);
    },
    undefined,
    () => console.warn(`[laptop] no se pudo cargar "${FONDO_LAPTOP}". Revisa que exista en la carpeta public.`)
  );

  return {
    get encontrada() { return pantallas.length > 0; },
    encender() { ir(1, 0.7, 'power2.out'); },
    apagar() { ir(0, 0.9, 'power2.inOut'); },
  };
}