import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { crearRigNutria } from './nutriaRig.js';
import { crearRutas } from './rutas.js';

// ---------- Ajustes rapidos ----------
const DEBUG = false;               // true: muestra el plano del area caminable + lista los nombres del modelo en consola
const ESCALA = 1.0;               // tamano de la nutria provisional (mas alto = mas grande)
const ESCALA_NUTRIA_FINAL = 0.85; // tamano de otter.glb (1 = tamano de Blender, ~1.04 m). Ajustalo a ojo
const VELOCIDAD = 1.5;            // metros por segundo
const VELOCIDAD_GIRO = 10;        // que tan rapido gira hacia donde camina
const RADIO_CUERPO = 0.18;        // margen para no pegarse a los muebles
const MARGEN_PARED = 0.3;         // distancia minima a los bordes de la habitacion
const PISO_OFFSET = 0.15;         // altura del piso sobre la base de la caja de la habitacion (ajustala con DEBUG)
const TOLERANCIA_PISO = 0.15;     // un clic cuenta como "piso" si esta a esta altura del piso
const DURACION_INTERACCION = 1.6; // segundos (si el GLB trae clip, se usa la duracion del clip)
const DURACION_SALUDO = 2.6;      // segundos que dura el saludo (el clip del GLB manda si existe)
const PAUSA_SENTARSE = 0.7;       // segundos que espera sentada en la silla antes de usar la laptop

// ---- Rutas: rodear muebles en vez de atravesarlos ----
const CELDA_RUTA = 0.08;              // tamano de la cuadricula de busqueda (metros)

// ---- Acostarse en la cama ----
const ALMOHADA = /almohada|pillow|cojin|cushion/i;  // nombre del nodo de la almohada en Blender (si no existe, usa el extremo de la cama pegado a la pared)
const ACOSTADA_LARGO = 0.7;           // metros de los pies a la cabeza estando acurrucada (ajustalo a ojo)
const ACOSTADA_CABEZA = 0.55;         // radianes que mete la cabeza hacia el pecho
const TIEMPO_BOSTEZO = 1.4;           // segundos tras tumbarse antes de bostezar
const TIEMPO_DORMIR = 3.2;            // segundos tras tumbarse antes de cerrar los ojos
const TIEMPO_LEVANTARSE = 0.8;        // segundos que tarda en incorporarse cuando le haces clic a otra cosa

// ---- Mirada: la nutria sigue a la camara con la cabeza y, si hace falta, gira el cuerpo ----
const SEGUIR_CAMARA = true;           // false = nunca sigue a la camara
const LIMITE_CABEZA = 0.9;            // radianes: cuanto puede girar la cabeza respecto al cuerpo (~50 grados)
const LIMITE_CABEZA_VERTICAL = 0.45;  // radianes: cuanto puede subir/bajar la cabeza (~26 grados)
const GIRO_CUERPO_DESDE = 0.75;       // radianes: el cuerpo empieza a girar cuando la camara pasa de este angulo (~43 grados)
const GIRO_CUERPO_HASTA = 0.2;        // radianes: el cuerpo deja de girar al quedar la camara dentro de este angulo (~11 grados)
const VELOCIDAD_GIRO_CAMARA = 3.0;    // velocidad con que el cuerpo se gira hacia la camara (mas bajo = mas pausado)
const VELOCIDAD_CABEZA = 7;           // que tan rapido la cabeza sigue a la camara
const ALTURA_CABEZA = 0.68;           // metros sobre el piso (para calcular si la camara esta arriba o abajo)
const HUESO_CABEZA = /head|cabeza/i;  // nombre del hueso/nodo de la cabeza en el GLB final

// ---- Subir a muebles (cama, silla) ----
const DIST_SALTO = 0.55;              // a cuantos metros del mueble se detiene antes de saltar
const DIST_BAJADA = 0.6;              // a cuantos metros del borde aterriza al bajar
const SALTO_ALTURA_BASE = 0.18;       // altura minima extra del arco del salto (metros)
const ASIENTO_ELEVACION = 0.075;      // cuanto baja el cuerpo al sentarse (la nutria provisional)

// Muebles a los que puede subirse. `buscar`: fragmentos del nombre del nodo en Blender.
//   aterrizaje:      metros hacia ADENTRO del borde donde cae ('centro' = el centro del mueble)
//   hundir:          cuanto se hunde en el cojin/colchon (metros)
//   alturaFallback:  altura (sobre el piso) a usar si no se detecta la superficie
//   mira:            id de un interactivo al que se queda mirando mientras esta sentada
//   interactua:      ids de interactivos con los que puede interactuar SIN bajarse
//   seguir:          true = acompana el movimiento del mueble (silla que se balancea)
const SUBIBLES = [
  {
    id: 'cama', etiqueta: 'Cama', buscar: ['importado_cama'],
    aterrizaje: 0.45, hundir: 0.04, alturaFallback: 0.55,
    acostar: true,   // camina hasta la almohada y se acurruca
  },
  {
    id: 'silla', etiqueta: 'Silla', buscar: ['importado_silla'],
    aterrizaje: 'centro', hundir: 0.03, alturaFallback: 0.5,
    mira: 'laptop', interactua: ['laptop'], seguir: true,
  },
];

// Objetos con los que se puede interactuar. `buscar`: fragmentos del nombre del nodo en Blender
// (no distingue mayusculas). `distancia`: a cuantos metros del objeto se detiene la nutria.
const INTERACTIVOS = [
  { id: 'laptop', etiqueta: 'Laptop', buscar: ['laptop', 'portatil', 'notebook'], distancia: 0.6 },
];

// Muebles que bloquean el paso: fragmentos de nombre, p. ej. ['escritorio', 'closet'].
// La cama y la silla ya cuentan como obstaculos (se sube a ellas saltando, nunca caminando por encima).
const OBSTACULOS = ['escritorio'];

// Nombres de los clips del GLB final (expresiones regulares)
const CLIPS = {
  idle: /idle|reposo/i,
  caminar: /walk|camin/i,
  interactuar: /interact|type|tecle/i,
  saludar: /wave|salud/i,
  sentada: /sit|sent/i,
  saltar: /jump|salt/i,
};

// ---------- Utilidades ----------
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const suave = THREE.MathUtils.smoothstep;
const anguloCorto = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function esVisible(o) {
  for (let n = o; n; n = n.parent) if (!n.visible) return false;
  return true;
}
function dentroDe(o, raiz) {
  for (let n = o; n; n = n.parent) if (n === raiz) return true;
  return false;
}
// Nodos cuyo nombre contiene alguna clave (descarta hijos de otro nodo ya encontrado)
function buscarNodos(raiz, claves) {
  const minus = claves.map((c) => c.toLowerCase());
  const halladas = [];
  raiz.traverse((o) => {
    if (o.name && minus.some((c) => o.name.toLowerCase().includes(c))) halladas.push(o);
  });
  return halladas.filter((o) => {
    for (let p = o.parent; p; p = p.parent) if (halladas.includes(p)) return false;
    return true;
  });
}

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

// ---------- Nutria provisional ----------
function texturaLogo() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.strokeStyle = '#3df0ff';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(30, 24); ctx.lineTo(64, 70); ctx.lineTo(98, 24);
  ctx.moveTo(64, 70); ctx.lineTo(64, 108);
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function crearNutriaProvisional() {
  const visual = new THREE.Group();
  const pelo = new THREE.MeshStandardMaterial({ color: 0x8b6a50, roughness: 0.85 });
  const claro = new THREE.MeshStandardMaterial({ color: 0xe0c9ab, roughness: 0.85 });
  const sudadera = new THREE.MeshStandardMaterial({ color: 0x14161d, roughness: 0.9 });
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.4 });
  const blanco = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const esfera = (r, mat, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
    m.scale.set(sx, sy, sz);
    return m;
  };

  // --- cuerpo (se mece al caminar) ---
  const cuerpo = new THREE.Group();
  cuerpo.position.y = 0.30;
  visual.add(cuerpo);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.12, 6, 14), sudadera);
  torso.scale.z = 0.9;
  cuerpo.add(torso);

  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.1),
    new THREE.MeshBasicMaterial({ map: texturaLogo(), transparent: true, toneMapped: false })
  );
  logo.position.set(0, 0.03, 0.148);
  cuerpo.add(logo);

  const capucha = esfera(0.15, sudadera, 1.2, 0.8, 0.9);
  capucha.position.set(0, 0.24, -0.12);
  cuerpo.add(capucha);

  // --- cabeza ---
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.36, 0.02);
  cabeza.rotation.order = 'YXZ';          // primero gira (Y), luego sube/baja (X): asi mira bien a la camara
  cuerpo.add(cabeza);
  cabeza.add(esfera(0.2, pelo, 1.1, 0.95, 1));

  [-1, 1].forEach((s) => {
    const oreja = esfera(0.05, pelo);
    oreja.position.set(s * 0.15, 0.16, -0.02);
    cabeza.add(oreja);
  });

  const hocico = esfera(0.085, claro, 1.2, 0.8, 1);
  hocico.position.set(0, -0.05, 0.16);
  cabeza.add(hocico);

  const nariz = esfera(0.025, oscuro, 1.3, 0.9, 1);
  nariz.position.set(0, -0.025, 0.24);
  cabeza.add(nariz);

  const sonrisa = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), oscuro);
  sonrisa.rotation.z = Math.PI;
  sonrisa.position.set(0, -0.07, 0.225);
  cabeza.add(sonrisa);

  const ojos = [-1, 1].map((s) => {
    const ojo = new THREE.Group();
    ojo.position.set(s * 0.085, 0.04, 0.175);
    ojo.add(esfera(0.036, oscuro, 1, 1.15, 0.7));
    const brillo = esfera(0.011, blanco);
    brillo.position.set(0.008, 0.012, 0.022);
    ojo.add(brillo);
    cabeza.add(ojo);
    return ojo;
  });

  // --- brazos ---
  const crearBrazo = (lado) => {
    const pivote = new THREE.Group();
    pivote.position.set(lado * 0.185, 0.10, 0);
    const manga = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.09, 4, 10), sudadera);
    manga.position.y = -0.07;
    pivote.add(manga);
    const mano = esfera(0.052, pelo);
    mano.position.y = -0.17;
    pivote.add(mano);
    cuerpo.add(pivote);
    return pivote;
  };
  const brazoA = crearBrazo(1);
  const brazoB = crearBrazo(-1);

  // --- cola gruesa ---
  const cola = new THREE.Group();
  cola.position.set(0, -0.12, -0.14);
  cola.rotation.x = 0.35;
  const colaMalla = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 6, 12), pelo);
  colaMalla.rotation.x = -Math.PI / 2;
  colaMalla.position.z = -0.16;
  cola.add(colaMalla);
  cuerpo.add(cola);

  // --- pies (en el piso, no se mecen con el cuerpo) ---
  const crearPie = (lado) => {
    const pie = esfera(0.07, pelo, 1, 0.6, 1.4);
    pie.position.set(lado * 0.085, 0.045, 0.03);
    visual.add(pie);
    return pie;
  };
  const pieA = crearPie(1);
  const pieB = crearPie(-1);

  return {
    visual, cuerpo, torso, cabeza, brazoA, brazoB, cola, pieA, pieB, ojos,
    w: 0, i: 0, s: 0, q: 0, j: 0,        // pesos: caminar, interactuar, saludar, sentada, salto
    sentada: false,                       // lo fija el bucle del personaje
    saltoU: 0, dirSalto: 1,               // progreso del salto (0..1) y si sube (+1) o baja (-1)
    miradaYaw: 0, miradaPitch: 0,         // los rellena el bucle del personaje (seguimiento de la camara)
  };
}

function animarProvisional(p, estado, t, dt) {
  const mezcla = (actual, activo, vel) => actual + ((activo ? 1 : 0) - actual) * Math.min(dt * vel, 1);
  p.w = mezcla(p.w, estado === 'caminar', 10);
  p.i = mezcla(p.i, estado === 'interactuar', 8);
  p.s = mezcla(p.s, estado === 'saludar', 8);
  p.q = mezcla(p.q, p.sentada, 7);
  p.j = mezcla(p.j, estado === 'saltar', 16);

  const fase = t * 9;
  const sw = Math.sin(fase);

  // salto: se agacha al despegar y al caer; en el aire estira los brazos y encoge los pies
  const u = p.saltoU;
  const agacha = p.j * Math.max(1 - suave(u, 0, 0.15), suave(u, 0.85, 1));
  const aire = p.j * suave(u, 0.1, 0.3) * (1 - suave(u, 0.7, 0.9));

  // parpadeo
  const ojoY = t % 3.6 > 3.45 ? 0.12 : 1;
  p.ojos.forEach((o) => { o.scale.y = lerp(o.scale.y, ojoY, 0.5); });

  // cuerpo: respiracion en reposo, balanceo al caminar, mas bajo al sentarse
  p.cuerpo.position.y = 0.30
    + Math.abs(sw) * 0.03 * p.w
    + Math.sin(t * 2) * 0.005 * (1 - p.w)
    - ASIENTO_ELEVACION * p.q
    - 0.06 * agacha
    + 0.02 * aire;
  p.cuerpo.rotation.x = 0.08 * p.w - 0.3 * aire * p.dirSalto;
  p.cuerpo.rotation.z = sw * 0.04 * p.w;
  p.torso.scale.y = 1 + Math.sin(t * 2) * 0.015 - 0.1 * agacha;

  // cabeza: balanceo suave + mirada hacia la camara
  p.cabeza.rotation.z = Math.sin(t * 0.9) * 0.04 + sw * 0.03 * p.w + Math.sin(t * 6) * 0.05 * p.s;
  p.cabeza.rotation.y = p.miradaYaw;
  p.cabeza.rotation.x = 0.12 * p.i + p.miradaPitch;

  // pies: al caminar se alternan; sentada quedan estirados al frente; en el aire se encogen
  const baseZ = 0.03 + 0.17 * p.q;
  p.pieA.position.z = baseZ + sw * 0.07 * p.w - 0.04 * aire;
  p.pieB.position.z = baseZ - sw * 0.07 * p.w - 0.04 * aire;
  p.pieA.position.y = 0.045 + Math.max(0, Math.cos(fase)) * 0.04 * p.w + 0.07 * aire;
  p.pieB.position.y = 0.045 + Math.max(0, -Math.cos(fase)) * 0.04 * p.w + 0.07 * aire;

  // brazos: balanceo al caminar -> manos en el regazo sentada -> al frente "tecleando" -> arriba en el salto
  const tecleo = Math.sin(t * 14) * 0.12;
  let ax = lerp(sw * 0.6 * p.w, -0.45, p.q);
  let bx = lerp(-sw * 0.6 * p.w, -0.45, p.q);
  ax = lerp(ax, -1.35 + tecleo, p.i);
  bx = lerp(bx, -1.35 - tecleo, p.i);
  ax = lerp(ax, -2.5, aire);
  bx = lerp(bx, -2.5, aire);
  p.brazoA.rotation.x = ax * (1 - p.s);
  p.brazoB.rotation.x = bx;
  // saludo: un brazo arriba, moviendose
  p.brazoA.rotation.z = (2.4 + Math.sin(t * 12) * 0.3) * p.s + 0.06;
  p.brazoB.rotation.z = -0.06;

  p.cola.rotation.y = Math.sin(t * (1.3 + 2 * p.w)) * (0.25 + 0.15 * p.w);
}

// ---------- Personaje ----------
/**
 * modelo: la habitacion (el personaje es su hijo, asi se mece con ella)
 * caja:   Box3 de la habitacion calculada en main.js
 * spawn:  {x, z} en coordenadas de mundo (opcional; por defecto el centro de la habitacion)
 * onInteractuar(id, interactivo): se llama cuando termina el gesto de interaccion
 * onComenzarInteraccion(id, interactivo): se llama cuando la nutria llega y empieza a interactuar
 * onCancelarInteraccion(id, interactivo): se llama si se la manda a otro sitio a mitad de la interaccion
 * onEvento(tipo, id): 'subir' (aterriza en un mueble), 'bajar', y en la cama: 'acostar' (se tumba),
 *   'dormir' (cierra los ojos) y 'despertar'  (id = 'cama' | 'silla')
 */
export function crearPersonaje({ modelo, camera, domElement, caja, spawn, onInteractuar, onComenzarInteraccion, onCancelarInteraccion, onEvento }) {
  const aLocal = (v) => modelo.worldToLocal(v.clone());

  // ----- medidas en coordenadas locales de la habitacion -----
  const pisoY = aLocal(new THREE.Vector3(0, caja.min.y + PISO_OFFSET, 0)).y;
  const a = aLocal(caja.min);
  const b = aLocal(caja.max);
  const area = {
    minX: Math.min(a.x, b.x) + MARGEN_PARED,
    maxX: Math.max(a.x, b.x) - MARGEN_PARED,
    minZ: Math.min(a.z, b.z) + MARGEN_PARED,
    maxZ: Math.max(a.z, b.z) - MARGEN_PARED,
  };

  const rectDe = (box) => {
    const p = aLocal(box.min);
    const q = aLocal(box.max);
    return {
      minX: Math.min(p.x, q.x), maxX: Math.max(p.x, q.x),
      minZ: Math.min(p.z, q.z), maxZ: Math.max(p.z, q.z),
    };
  };

  // ----- objetos interactivos y obstaculos (se buscan ANTES de anadir la nutria) -----
  const interactivos = INTERACTIVOS.map((def) => {
    const nodos = buscarNodos(modelo, def.buscar);
    if (!nodos.length) {
      console.warn(`personaje: no se encontro ningun nodo para "${def.id}" (buscar: ${def.buscar.join(', ')})`);
      return null;
    }
    const mallas = new Set();
    const box = new THREE.Box3();
    nodos.forEach((n) => {
      n.traverse((o) => { if (o.isMesh) mallas.add(o); });
      box.expandByObject(n);
    });
    return { ...def, mallas, rect: rectDe(box), centro: aLocal(box.getCenter(new THREE.Vector3())) };
  }).filter(Boolean);

  // muebles a los que puede subirse
  const subibles = SUBIBLES.map((def) => {
    const nodos = buscarNodos(modelo, def.buscar);
    if (!nodos.length) {
      console.warn(`personaje: no se encontro ningun nodo para "${def.id}" (buscar: ${def.buscar.join(', ')})`);
      return null;
    }
    const mallas = new Set();
    const box = new THREE.Box3();
    nodos.forEach((n) => {
      n.traverse((o) => { if (o.isMesh) mallas.add(o); });
      box.expandByObject(n);
    });
    return {
      ...def,
      nodos,
      nodo: nodos[0],
      mallas,
      lista: [...mallas],
      rect: rectDe(box),
      centro: aLocal(box.getCenter(new THREE.Vector3())),
      maxYMundo: box.max.y,
    };
  }).filter(Boolean);

  const obstaculosNombrados = OBSTACULOS.flatMap((nombre) =>
    buscarNodos(modelo, [nombre]).map((n) => rectDe(new THREE.Box3().setFromObject(n)))
  );
  const obstaculos = [...obstaculosNombrados, ...subibles.map((s) => s.rect)];

  // busca caminos que rodeen los muebles
  const rutas = crearRutas({ area, obstaculos, radio: RADIO_CUERPO + 0.03, celda: CELDA_RUTA });

  console.log(`[personaje] muebles que bloquean el paso: ${obstaculosNombrados.length} por nombre (${OBSTACULOS.join(', ') || 'ninguno'}) + ${subibles.length} subibles`);
  if (OBSTACULOS.length && !obstaculosNombrados.length) {
    console.warn(`[personaje] ningun nodo del modelo coincide con OBSTACULOS (${OBSTACULOS.join(', ')}). Pon DEBUG = true para ver los nombres de los nodos.`);
  }

  if (DEBUG) {
    const nombres = [];
    modelo.traverse((o) => { if (o.name) nombres.push(o.name); });
    console.log('[personaje] nodos del modelo:\n' + nombres.join('\n'));
    console.log('[personaje] interactivos hallados:', interactivos.map((i) => i.id));
    console.log('[personaje] subibles hallados:', subibles.map((s) => `${s.id} (${s.nodos.map((n) => n.name).join(', ')})`));
  }

  // ----- grupos -----
  const raiz = new THREE.Group();          // todo lo que anade este modulo (se ignora en los clics)
  modelo.add(raiz);
  const ayudas = new THREE.Group();
  raiz.add(ayudas);
  const grupo = new THREE.Group();         // posicion + giro de la nutria
  raiz.add(grupo);
  grupo.scale.setScalar(ESCALA);

  const provisional = crearNutriaProvisional();
  grupo.add(provisional.visual);

  if (DEBUG) {
    const plano = new THREE.Mesh(
      new THREE.PlaneGeometry(area.maxX - area.minX, area.maxZ - area.minZ),
      new THREE.MeshBasicMaterial({ color: 0x3df0ff, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })
    );
    plano.rotation.x = -Math.PI / 2;
    plano.position.set((area.minX + area.maxX) / 2, pisoY + 0.005, (area.minZ + area.maxZ) / 2);
    ayudas.add(plano);

    // contorno ROJO de cada mueble que bloquea el paso (con el margen del cuerpo)
    obstaculos.forEach((r) => {
      const y = pisoY + 0.012;
      const m = RADIO_CUERPO;
      const puntos = [
        new THREE.Vector3(r.minX - m, y, r.minZ - m), new THREE.Vector3(r.maxX + m, y, r.minZ - m),
        new THREE.Vector3(r.maxX + m, y, r.maxZ + m), new THREE.Vector3(r.minX - m, y, r.maxZ + m),
      ];
      ayudas.add(new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(puntos),
        new THREE.LineBasicMaterial({ color: 0xff4d4d })
      ));
    });

    // contorno naranja de cada mueble al que puede subirse
    subibles.forEach((s) => {
      const r = s.rect;
      const y = pisoY + 0.01;
      const puntos = [
        new THREE.Vector3(r.minX, y, r.minZ), new THREE.Vector3(r.maxX, y, r.minZ),
        new THREE.Vector3(r.maxX, y, r.maxZ), new THREE.Vector3(r.minX, y, r.maxZ),
      ];
      ayudas.add(new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(puntos),
        new THREE.LineBasicMaterial({ color: 0xffa861 })
      ));
    });
  }

  // marcador de destino
  const marcador = new THREE.Mesh(
    new THREE.RingGeometry(0.07, 0.1, 32),
    new THREE.MeshBasicMaterial({
      color: 0x3df0ff, transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    })
  );
  marcador.rotation.x = -Math.PI / 2;
  ayudas.add(marcador);
  let tMarcador = 1;

  // ----- estado -----
  const pos = grupo.position;
  let estado = 'idle';
  let tEstado = 0;
  let t = 0;
  let yaw = 0;
  let yawObjetivo = 0;
  let destino = null;
  let pendiente = null;       // interactivo al que va
  let pendienteSub = null;    // mueble al que va a subirse
  let mirar = null;           // Vector3 local, o 'camara'
  let activo = false;
  let velActual = 0;
  let atascado = 0;
  let puntosRuta = [];        // puntos intermedios para rodear muebles (se van consumiendo)
  let despuesDeSubir = null;  // interactivo que usara en cuanto se siente (la laptop desde la silla)
  let sentadaPendiente = null; // { it, t }: ya sentada, espera un momento y luego interactua

  // cama: caminar hasta la almohada y acurrucarse
  let enMueble = null;        // { sub, y0, y1, d0 } mientras camina SOBRE un mueble
  let acostada = false;       // tumbada (o poniendose a ello)
  let dormida = false;        // ojos cerrados
  let tAcostada = 0;
  let bostezoHecho = false;
  let pose = null;            // { px, pz, y, psi, lado } de la postura acostada
  let despertando = null;     // { orden, t } mientras se incorpora antes de obedecer
  let pesoAc = 0;             // 0..1 suavizado, para meter la cabeza al acostarse

  // subida a muebles
  let salto = null;           // datos del salto en curso
  let posado = null;          // { sub, salida } mientras esta sobre un mueble
  let seguimiento = null;     // acompanar el movimiento de un mueble (silla que se balancea)
  let yawMueble = 0;          // giro extra que aporta el mueble

  // mirada (seguimiento de la camara)
  let seguirCamara = SEGUIR_CAMARA;
  let girandoCuerpo = false;  // true mientras el cuerpo se gira para quedar de frente a la camara
  let pesoMirada = 0;         // 0 = mira al frente, 1 = sigue a la camara
  let miradaYaw = 0;          // giro actual de la cabeza (radianes, respecto al cuerpo)
  let miradaPitch = 0;        // subida/bajada actual de la cabeza

  let mixer = null;
  let acciones = {};
  let accionActual = null;
  let rig = null;             // nutria final (otter.glb) movida por codigo; null = se usa la provisional

  // mirada aplicada al hueso de la cabeza del modelo final
  let huesoCabeza = null;
  let huesoAplicado = false;
  const qSinMirada = new THREE.Quaternion();
  const qAplicada = new THREE.Quaternion();
  const qMirada = new THREE.Quaternion();
  const eMirada = new THREE.Euler(0, 0, 0, 'YXZ');
  const qPadre = new THREE.Quaternion();
  const qGrupo = new THREE.Quaternion();
  const qPadreRel = new THREE.Quaternion();
  const qPadreInv = new THREE.Quaternion();

  // para seguir el movimiento de un mueble
  const qMuebleAct = new THREE.Quaternion();
  const qMuebleDif = new THREE.Quaternion();
  const eMuebleDif = new THREE.Euler();

  // ----- colisiones -----
  function resolver(p) {
    const limitar = () => {
      p.x = clamp(p.x, area.minX, area.maxX);
      p.z = clamp(p.z, area.minZ, area.maxZ);
    };
    limitar();
    obstaculos.forEach((r) => {
      const minX = r.minX - RADIO_CUERPO, maxX = r.maxX + RADIO_CUERPO;
      const minZ = r.minZ - RADIO_CUERPO, maxZ = r.maxZ + RADIO_CUERPO;
      if (p.x > minX && p.x < maxX && p.z > minZ && p.z < maxZ) {
        const d = [p.x - minX, maxX - p.x, p.z - minZ, maxZ - p.z];
        const m = Math.min(...d);
        if (m === d[0]) p.x = minX;
        else if (m === d[1]) p.x = maxX;
        else if (m === d[2]) p.z = minZ;
        else p.z = maxZ;
      }
    });
    limitar();
    return p;
  }

  // ----- spawn -----
  const sp = spawn ? aLocal(new THREE.Vector3(spawn.x, 0, spawn.z)) : null;
  pos.set(sp ? sp.x : (area.minX + area.maxX) / 2, pisoY, sp ? sp.z : (area.minZ + area.maxZ) / 2);
  resolver(pos);
  pos.y = pisoY;

  // ----- altura de la superficie de un mueble (rayo hacia abajo) -----
  const rayoAltura = new THREE.Raycaster();
  const ABAJO = new THREE.Vector3(0, -1, 0);

  function alturaSuperficie(sub, x, z) {
    modelo.updateWorldMatrix(true, true);
    const origen = modelo.localToWorld(new THREE.Vector3(x, 0, z));
    origen.y = sub.maxYMundo + 1;
    rayoAltura.set(origen, ABAJO);
    const hits = rayoAltura.intersectObjects(sub.lista, false);
    const h = hits.find((hh) => esVisible(hh.object));
    if (h) return aLocal(h.point).y;
    console.warn(
      `personaje: no se detecto la superficie de "${sub.id}" en (${x.toFixed(2)}, ${z.toFixed(2)}); ` +
      `se usa una altura de ${sub.alturaFallback} m sobre el piso.`
    );
    return pisoY + sub.alturaFallback;
  }

  if (DEBUG) {
    subibles.forEach((s) => {
      const y = alturaSuperficie(s, s.centro.x, s.centro.z);
      console.log(`[personaje] "${s.id}": superficie detectada a ${(y - pisoY).toFixed(2)} m sobre el piso (en su centro)`);
    });
  }

  // ----- animacion con GLB -----
  function reproducirClip(nombre) {
    const nueva = acciones[nombre] || acciones.idle;
    if (!nueva) return;
    if (nueva === accionActual) {
      if (nueva.loop === THREE.LoopOnce) nueva.reset().play();
      return;
    }
    nueva.reset().fadeIn(0.25).play();
    if (accionActual) accionActual.fadeOut(0.25);
    accionActual = nueva;
  }

  // sentada y quieta usa el clip "sentada"; el resto, el de su estado
  const claveClip = (e = estado) => (e === 'idle' && posado ? 'sentada' : e);

  function cambiarEstado(nuevo) {
    estado = nuevo;
    tEstado = 0;
    if (mixer) reproducirClip(claveClip(nuevo));
  }

  function duracionDe(e) {
    const base = e === 'interactuar' ? DURACION_INTERACCION : DURACION_SALUDO;
    const accion = acciones[e];
    return accion ? accion.getClip().duration : base;
  }

  // ----- salto -----
  function iniciarSalto(x1, y1, z1, alAterrizar) {
    const dx = x1 - pos.x;
    const dz = z1 - pos.z;
    const dy = y1 - pos.y;
    const dist = Math.hypot(dx, dz);
    const dur = clamp(0.5 + dist * 0.18 + Math.max(dy, 0) * 0.5, 0.55, 1.1);
    const h = SALTO_ALTURA_BASE + 0.25 * Math.abs(dy) + 0.1 * dist;

    salto = { x0: pos.x, y0: pos.y, z0: pos.z, x1, y1, z1, dur, h, t: 0, alAterrizar };
    if (dist > 1e-3) yawObjetivo = Math.atan2(dx, dz);

    provisional.dirSalto = dy >= 0 ? 1 : -1;
    provisional.saltoU = 0;
    destino = null;
    velActual = 0;
    mirar = null;
    cambiarEstado('saltar');

    const clip = acciones.saltar;
    if (clip) clip.timeScale = clip.getClip().duration / dur;   // el clip dura lo mismo que el arco
  }

  // ----- subir a un mueble -----
  function iniciarSubida(sub) {
    const r = sub.rect;
    let lx;
    let lz;

    if (sub.aterrizaje === 'centro') {
      lx = sub.centro.x;
      lz = sub.centro.z;
    } else {
      // desde donde esta, hacia el centro del mueble, pasando el borde `aterrizaje` metros
      const bx = clamp(pos.x, r.minX, r.maxX);
      const bz = clamp(pos.z, r.minZ, r.maxZ);
      const hastaBorde = Math.hypot(bx - pos.x, bz - pos.z);
      const dx = sub.centro.x - pos.x;
      const dz = sub.centro.z - pos.z;
      const len = Math.hypot(dx, dz) || 1;
      const avance = hastaBorde + sub.aterrizaje;
      lx = pos.x + (dx / len) * avance;
      lz = pos.z + (dz / len) * avance;
      const m = 0.15;
      lx = clamp(lx, Math.min(r.minX + m, sub.centro.x), Math.max(r.maxX - m, sub.centro.x));
      lz = clamp(lz, Math.min(r.minZ + m, sub.centro.z), Math.max(r.maxZ - m, sub.centro.z));
    }

    const y = alturaSuperficie(sub, lx, lz) - sub.hundir;
    const salida = { x: pos.x, z: pos.z };
    iniciarSalto(lx, y, lz, () => posar(sub, salida));
  }

  function posar(sub, salida) {
    posado = { sub, salida };
    const it = sub.mira ? interactivos.find((i) => i.id === sub.mira) : null;
    mirar = it ? it.centro : null;

    seguimiento = null;
    yawMueble = 0;
    if (sub.seguir && sub.nodo) {
      modelo.updateWorldMatrix(true, false);
      sub.nodo.updateWorldMatrix(true, false);
      const mundo = modelo.localToWorld(pos.clone());
      seguimiento = {
        nodo: sub.nodo,
        local: sub.nodo.worldToLocal(mundo),
        qInicial: sub.nodo.getWorldQuaternion(new THREE.Quaternion()),
      };
    }
    cambiarEstado('idle');
    if (onEvento) onEvento('subir', sub.id);
    if (despuesDeSubir && sub.interactua && sub.interactua.includes(despuesDeSubir.id)) {
      // se sento para usar algo (la laptop): primero se acomoda y luego interactua
      sentadaPendiente = { it: despuesDeSubir, t: PAUSA_SENTARSE };
    }
    despuesDeSubir = null;
    if (sub.acostar) iniciarAcostada(sub);
  }

  // la silla se balancea: la nutria va pegada a ella
  function seguirMueble() {
    if (!seguimiento) { yawMueble = 0; return; }
    const n = seguimiento.nodo;
    modelo.updateWorldMatrix(true, false);
    n.updateWorldMatrix(true, false);
    const mundo = n.localToWorld(seguimiento.local.clone());
    pos.copy(modelo.worldToLocal(mundo));

    n.getWorldQuaternion(qMuebleAct);
    qMuebleDif.copy(seguimiento.qInicial).invert().premultiply(qMuebleAct);   // actual * inicial^-1
    eMuebleDif.setFromQuaternion(qMuebleDif, 'YXZ');
    yawMueble = eMuebleDif.y;
  }

  const miradaPosado = () => {
    if (!posado || !posado.sub.mira) return null;
    const it = interactivos.find((i) => i.id === posado.sub.mira);
    return it ? it.centro : null;
  };

  // ----- bajar de un mueble -----
  function puntoDeBajada(sub, objetivo) {
    const r = sub.rect;
    const px = clamp(objetivo.x, r.minX, r.maxX);
    const pz = clamp(objetivo.z, r.minZ, r.maxZ);
    const dx = objetivo.x - px;
    const dz = objetivo.z - pz;
    const len = Math.hypot(dx, dz);
    if (len < 1e-3) return { x: posado.salida.x, z: posado.salida.z };   // objetivo "dentro": sale por donde entro
    const avance = clamp(len, 0.35, DIST_BAJADA);
    const p = new THREE.Vector3(px + (dx / len) * avance, pisoY, pz + (dz / len) * avance);
    resolver(p);
    return { x: p.x, z: p.z };
  }

  function bajar(orden) {
    if (estado === 'interactuar' && pendiente && onCancelarInteraccion) onCancelarInteraccion(pendiente.id, pendiente);
    if (onEvento) onEvento('bajar', posado.sub.id);
    sentadaPendiente = null;
    despuesDeSubir = null;
    enMueble = null;
    acostada = false;
    dormida = false;
    puntosRuta = [];

    const objetivo = orden.tipo === 'ir'
      ? { x: orden.x, z: orden.z }
      : orden.tipo === 'interactuar' ? orden.it.centro : orden.sub.centro;
    const a = puntoDeBajada(posado.sub, objetivo);

    // soltar el mueble
    if (seguimiento) { yaw += yawMueble; yawMueble = 0; seguimiento = null; }
    posado = null;
    pendiente = null;
    pendienteSub = null;

    iniciarSalto(a.x, pisoY, a.z, () => {
      cambiarEstado('idle');
      ejecutar(orden);           // y de ahi continua hacia lo que se le pidio
    });
  }

  // ----- punto desde el que alcanza un objeto SIN quedar dentro de un mueble -----
  // Prueba puntos alrededor del objeto (cada vez mas lejos) y elige el de camino mas corto
  // que no caiga dentro de la silla, el escritorio, la cama...
  function puntoDeAccesoLibre(it) {
    const r = it.rect;
    const cx = (r.minX + r.maxX) / 2;
    const cz = (r.minZ + r.maxZ) / 2;
    const hx = (r.maxX - r.minX) / 2;
    const hz = (r.maxZ - r.minZ) / 2;

    for (let extra = 0; extra <= 1.2001; extra += 0.2) {
      const d = it.distancia + extra;
      const candidatos = [];
      for (let k = 0; k < 24; k++) {
        const ang = (k / 24) * Math.PI * 2;
        const ux = Math.cos(ang);
        const uz = Math.sin(ang);
        const tx = Math.abs(ux) > 1e-6 ? (hx + d) / Math.abs(ux) : Infinity;
        const tz = Math.abs(uz) > 1e-6 ? (hz + d) / Math.abs(uz) : Infinity;
        const alcance = Math.min(tx, tz);                 // borde del rectangulo inflado en esa direccion
        const p = { x: cx + ux * alcance, z: cz + uz * alcance };
        if (p.x < area.minX || p.x > area.maxX || p.z < area.minZ || p.z > area.maxZ) continue;
        if (rutas.bloqueado(p.x, p.z)) continue;
        candidatos.push(p);
      }
      if (!candidatos.length) continue;

      candidatos.sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z));
      let mejor = null;
      let mejorLargo = Infinity;
      candidatos.slice(0, 6).forEach((p) => {
        const via = rutas.ruta(pos.x, pos.z, p.x, p.z);
        if (via === null) return;
        const pts = [{ x: pos.x, z: pos.z }, ...via, p];
        const largo = pts.reduce((s, q, i) => (i ? s + Math.hypot(q.x - pts[i - 1].x, q.z - pts[i - 1].z) : 0), 0);
        if (largo < mejorLargo) { mejorLargo = largo; mejor = p; }
      });
      if (mejor) return mejor;
    }
    return puntoDeAcceso(it);                              // sin alternativa: lo de siempre
  }

  // ----- acostarse en la cama -----
  let avisoAlmohada = false;

  // Donde y como se tumba: cabeza en la almohada (o en el extremo de la cama pegado a la pared),
  // cuerpo a lo largo de la cama, de lado y con la barriga hacia la camara.
  function datosAcostada(sub) {
    const r = sub.rect;
    const c = sub.centro;
    const ejeX = (r.maxX - r.minX) >= (r.maxZ - r.minZ);   // eje largo de la cama

    // 1) almohada por nombre
    const centros = [];
    modelo.traverse((o) => {
      if (!o.name || !ALMOHADA.test(o.name) || dentroDe(o, raiz)) return;
      const p = aLocal(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
      if (p.x >= r.minX - 0.3 && p.x <= r.maxX + 0.3 && p.z >= r.minZ - 0.3 && p.z <= r.maxZ + 0.3) centros.push(p);
    });
    let almohada = null;
    if (centros.length) {
      almohada = centros.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(centros.length);
    } else if (!avisoAlmohada) {
      avisoAlmohada = true;
      console.warn(`[personaje] no se encontro ningun nodo de almohada (nombre con "almohada", "pillow" o "cojin"); se usa el extremo de la cama mas cercano a una pared.`);
    }

    // 2) direccion hacia donde mira la cabeza (dx, dz) sobre el eje largo de la cama
    let dx = 0;
    let dz = 0;
    const hayAlmohada = almohada && (Math.abs(almohada.x - c.x) + Math.abs(almohada.z - c.z)) > 0.15;
    if (ejeX) {
      dx = hayAlmohada ? (Math.sign(almohada.x - c.x) || 1) : ((r.minX - area.minX) < (area.maxX - r.maxX) ? -1 : 1);
    } else {
      dz = hayAlmohada ? (Math.sign(almohada.z - c.z) || 1) : ((r.minZ - area.minZ) < (area.maxZ - r.maxZ) ? -1 : 1);
    }

    // 3) donde queda la cabeza y donde los pies (el origen de la nutria esta en los pies)
    let hx;
    let hz;
    if (hayAlmohada) { hx = almohada.x; hz = almohada.z; }
    else if (ejeX) { hx = dx > 0 ? r.maxX - 0.3 : r.minX + 0.3; hz = c.z; }
    else { hx = c.x; hz = dz > 0 ? r.maxZ - 0.3 : r.minZ + 0.3; }

    const m = 0.08;
    const px = clamp(hx - dx * ACOSTADA_LARGO, r.minX + m, r.maxX - m);
    const pz = clamp(hz - dz * ACOSTADA_LARGO, r.minZ + m, r.maxZ - m);

    // 4) altura del colchon a mitad del cuerpo
    const mx = px + dx * ACOSTADA_LARGO / 2;
    const mz = pz + dz * ACOSTADA_LARGO / 2;
    const y = alturaSuperficie(sub, mx, mz) - sub.hundir;

    // 5) hacia que lado se tumba: la barriga mira a la camara
    //    lado +1: barriga hacia (dz, -dx), psi = atan2(dz, -dx)
    //    lado -1: barriga hacia (-dz, dx), psi = atan2(-dz, dx)
    const cam = aLocal(camera.position);
    const haciaCam = { x: cam.x - mx, z: cam.z - mz };
    const lado = (dz * haciaCam.x - dx * haciaCam.z) >= 0 ? 1 : -1;
    const psi = lado > 0 ? Math.atan2(dz, -dx) : Math.atan2(-dz, dx);

    return { px, pz, y, psi, lado };
  }

  // Al aterrizar en la cama: camina (sobre el colchon) hasta donde va a tumbarse
  function iniciarAcostada(sub) {
    if (!rig) return;                                      // la nutria provisional no sabe acostarse
    pose = datosAcostada(sub);
    const d0 = Math.hypot(pose.px - pos.x, pose.pz - pos.z);
    if (d0 < 0.05) { enMueble = { sub }; empezarAcostarse(); return; }
    enMueble = { sub, y0: pos.y, y1: pose.y, d0 };
    destino = new THREE.Vector3(pose.px, pose.y, pose.pz);
    puntosRuta = [];
    velActual = 0;
    atascado = 0;
    mirar = null;
    cambiarEstado('caminar');
  }

  function empezarAcostarse() {
    const sub = enMueble.sub;
    enMueble = null;
    destino = null;
    puntosRuta = [];
    pos.y = pose.y;
    mirar = null;
    girandoCuerpo = false;
    yawObjetivo = pose.psi;
    acostada = true;
    dormida = false;
    tAcostada = 0;
    bostezoHecho = false;
    cambiarEstado('idle');
    if (onEvento) onEvento('acostar', sub.id);
  }

  // Un clic mientras duerme: primero se incorpora (con su cara de recien despertada) y luego obedece
  function despertar(orden) {
    acostada = false;
    dormida = false;
    if (rig) rig.expresion('despertar');
    if (onEvento && posado) onEvento('despertar', posado.sub.id);
    despertando = { orden, t: TIEMPO_LEVANTARSE };
  }

  // ----- ordenes -----
  function irA(x, z, interactivo = null, sub = null, despues = null) {
    if (estado === 'interactuar' && pendiente && onCancelarInteraccion) onCancelarInteraccion(pendiente.id, pendiente);
    const d = resolver(new THREE.Vector3(x, pisoY, z));
    destino = d;
    puntosRuta = rutas.ruta(pos.x, pos.z, d.x, d.z) || [];   // null (sin camino) = linea recta, como antes
    pendiente = interactivo;
    pendienteSub = sub;
    despuesDeSubir = sub ? despues : null;
    sentadaPendiente = null;
    mirar = null;
    atascado = 0;
    cambiarEstado('caminar');
    marcador.position.set(d.x, pisoY + 0.012, d.z);
    tMarcador = 0;
  }

  function llegar() {
    destino = null;
    velActual = 0;
    puntosRuta = [];
    if (enMueble) { empezarAcostarse(); return; }   // llego a la almohada
    if (pendienteSub) {
      const s = pendienteSub;
      pendienteSub = null;
      iniciarSubida(s);
      return;
    }
    if (pendiente) {
      mirar = pendiente.centro;
      cambiarEstado('interactuar');
      if (onComenzarInteraccion) onComenzarInteraccion(pendiente.id, pendiente);
    } else {
      cambiarEstado('idle');
    }
  }

  // interactuar sin moverse (por ejemplo, la laptop desde la silla)
  function interactuarEnSitio(it) {
    sentadaPendiente = null;
    pendiente = it;
    mirar = it.centro;
    cambiarEstado('interactuar');
    if (onComenzarInteraccion) onComenzarInteraccion(it.id, it);
  }

  function saludar() {
    if (estado !== 'idle' || acostada || despertando) return;
    mirar = 'camara';
    cambiarEstado('saludar');
  }

  function puntoDeAcceso(it, distancia = it.distancia) {
    const r = it.rect;
    const cx = clamp(pos.x, r.minX, r.maxX);
    const cz = clamp(pos.z, r.minZ, r.maxZ);
    let dx = pos.x - cx;
    let dz = pos.z - cz;
    let len = Math.hypot(dx, dz);
    if (len < 1e-4) {
      dx = pos.x - it.centro.x;
      dz = pos.z - it.centro.z;
      len = Math.hypot(dx, dz) || 1;
    }
    return { x: cx + (dx / len) * distancia, z: cz + (dz / len) * distancia };
  }

  // orden = { tipo: 'ir', x, z } | { tipo: 'interactuar', it } | { tipo: 'subir', sub, despues? }
  //   despues: interactivo que usara al sentarse (la laptop desde la silla)
  function ejecutar(o) {
    if (o.tipo === 'ir') {
      irA(o.x, o.z);
    } else if (o.tipo === 'interactuar') {
      const p = puntoDeAccesoLibre(o.it);
      irA(p.x, p.z, o.it);
    } else if (o.tipo === 'subir') {
      const p = puntoDeAcceso(o.sub, DIST_SALTO);
      irA(p.x, p.z, null, o.sub, o.despues || null);
    }
  }

  function ordenar(o) {
    if (estado === 'saltar') return;       // en el aire no atiende clics
    if (acostada) { despertar(o); return; }              // dormida: primero se incorpora
    if (despertando) { despertando.orden = o; return; }  // ya se esta incorporando: se queda con la ultima orden
    if (posado) bajar(o);                  // si esta sobre un mueble, primero baja de un salto
    else ejecutar(o);
  }

  // ----- clics -----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function elegir(e) {
    const r = domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(modelo, true);
    for (const h of hits) {
      const o = h.object;
      if (!o.isMesh || !esVisible(o) || dentroDe(o, raiz)) continue;   // paredes ocultas, la propia nutria, ayudas
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (mat && mat.transparent && mat.opacity < 0.5) continue;       // paredes casi invisibles, cristales
      return h;
    }
    return null;
  }

  const interactivoDe = (o) => interactivos.find((it) => it.mallas.has(o));
  const subibleDe = (o) => subibles.find((s) => s.mallas.has(o));

  function manejarClic(e) {
    const h = elegir(e);
    if (!h) return;

    const it = interactivoDe(h.object);
    if (it) {
      if (estado === 'interactuar' && pendiente === it) return;     // ya la esta usando

      // asiento desde el que se alcanza el objeto (la silla para la laptop)
      const asiento = subibles.find((s) => s.interactua && s.interactua.includes(it.id));
      if (asiento) {
        if (posado && posado.sub === asiento) {
          // ya esta sentada ahi: la usa sin bajarse
          if (estado === 'idle') interactuarEnSitio(it);
          return;
        }
        // primero camina a la silla, se sienta y SOLO ENTONCES usa la laptop
        ordenar({ tipo: 'subir', sub: asiento, despues: it });
        return;
      }
      ordenar({ tipo: 'interactuar', it });
      return;
    }

    const sub = subibleDe(h.object);
    if (sub) {
      if (posado && posado.sub === sub) return;      // ya esta ahi
      ordenar({ tipo: 'subir', sub });
      return;
    }

    const pisoMundo = modelo.localToWorld(new THREE.Vector3(0, pisoY, 0)).y;
    if (Math.abs(h.point.y - pisoMundo) < TOLERANCIA_PISO) {
      const l = aLocal(h.point);
      ordenar({ tipo: 'ir', x: l.x, z: l.z });
    }
  }

  let pulsado = null;
  domElement.addEventListener('pointerdown', (e) => {
    if (e.button === 0) pulsado = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  domElement.addEventListener('pointerup', (e) => {
    const p = pulsado;
    pulsado = null;
    if (!p || !activo) return;
    const movido = Math.hypot(e.clientX - p.x, e.clientY - p.y);
    if (movido > 6 || performance.now() - p.t > 400) return;   // fue un arrastre (orbitar), no un clic
    manejarClic(e);
  });

  let ultimaHover = 0;
  domElement.addEventListener('pointermove', (e) => {
    if (!activo || e.buttons) return;
    const ahora = performance.now();
    if (ahora - ultimaHover < 80) return;
    ultimaHover = ahora;
    const h = elegir(e);
    domElement.style.cursor = h && (interactivoDe(h.object) || subibleDe(h.object)) ? 'pointer' : '';
  });

  // ----- mirada en el hueso de la cabeza (modelo final) -----
  // Aplica el giro de la mirada sobre lo que haya dejado la animacion, sin importar
  // hacia donde apunten los ejes del hueso en Blender.
  function aplicarMiradaHueso() {
    if (!huesoCabeza || !huesoCabeza.parent) return;

    // si ningun clip movio el hueso este frame, volver a su valor sin mirada
    // (si no, el giro se acumularia frame tras frame)
    if (huesoAplicado && huesoCabeza.quaternion.equals(qAplicada)) {
      huesoCabeza.quaternion.copy(qSinMirada);
    }
    qSinMirada.copy(huesoCabeza.quaternion);

    grupo.updateWorldMatrix(true, true);
    huesoCabeza.parent.getWorldQuaternion(qPadre);
    grupo.getWorldQuaternion(qGrupo).invert();
    qPadreRel.copy(qGrupo).multiply(qPadre);   // orientacion del padre respecto a la nutria
    qPadreInv.copy(qPadreRel).invert();

    eMirada.set(miradaPitch, miradaYaw, 0, 'YXZ');
    qMirada.setFromEuler(eMirada);
    huesoCabeza.quaternion.premultiply(qPadreRel).premultiply(qMirada).premultiply(qPadreInv);

    qAplicada.copy(huesoCabeza.quaternion);
    huesoAplicado = true;
  }

  // ----- bucle -----
  function actualizar(delta) {
    t += delta;
    tEstado += delta;

    // acostada: bosteza, luego cierra los ojos
    if (acostada) {
      tAcostada += delta;
      if (!bostezoHecho && tAcostada > TIEMPO_BOSTEZO) {
        bostezoHecho = true;
        if (rig) rig.expresion('bostezo');
      }
      if (!dormida && tAcostada > TIEMPO_DORMIR) {
        dormida = true;
        if (onEvento && posado) onEvento('dormir', posado.sub.id);
      }
    }

    // se incorpora y luego atiende la orden que le dieron
    if (despertando) {
      despertando.t -= delta;
      if (despertando.t <= 0) {
        const orden = despertando.orden;
        despertando = null;
        ordenar(orden);
      }
    }

    // caminar
    if (estado === 'caminar' && destino) {
      // con puntos intermedios (rodeando muebles) va primero a ellos
      const intermedio = puntosRuta.length > 0;
      const tramo = intermedio ? puntosRuta[0] : destino;
      const dx = tramo.x - pos.x;
      const dz = tramo.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < (intermedio ? 0.08 : 0.04)) {
        if (intermedio) puntosRuta.shift();
        else llegar();
      } else {
        const objetivoVel = intermedio ? VELOCIDAD : VELOCIDAD * Math.min(1, dist / 0.4 + 0.25);   // frena solo al final
        velActual += (objetivoVel - velActual) * Math.min(delta * 8, 1);
        const paso = Math.min(velActual * delta, dist);
        const x0 = pos.x, z0 = pos.z;
        pos.x += (dx / dist) * paso;
        pos.z += (dz / dist) * paso;
        if (enMueble) {
          // sobre la cama: sin choques; la altura va de la del aterrizaje a la del sitio donde se tumba
          const k = clamp(Math.hypot(destino.x - pos.x, destino.z - pos.z) / enMueble.d0, 0, 1);
          pos.y = lerp(enMueble.y1, enMueble.y0, k);
          atascado = 0;
        } else {
          resolver(pos);
          pos.y = pisoY;
          const movido = Math.hypot(pos.x - x0, pos.z - z0);
          atascado = movido < paso * 0.25 ? atascado + delta : 0;
        }
        yawObjetivo = Math.atan2(dx, dz);
        if (atascado > 0.7) {
          // un mueble en el camino: si ya esta cerca de su objetivo, sigue con lo que iba a hacer
          const meta = pendiente || pendienteSub;
          const cerca = meta && Math.hypot(meta.centro.x - pos.x, meta.centro.z - pos.z) < 1.5;
          if (cerca) llegar();
          else { destino = null; puntosRuta = []; pendiente = null; pendienteSub = null; velActual = 0; cambiarEstado('idle'); }
        }
      }
    }

    // saltar
    if (estado === 'saltar' && salto) {
      salto.t += delta;
      const u = clamp(salto.t / salto.dur, 0, 1);
      pos.x = lerp(salto.x0, salto.x1, u);
      pos.z = lerp(salto.z0, salto.z1, u);
      pos.y = lerp(salto.y0, salto.y1, u) + 4 * salto.h * u * (1 - u);
      provisional.saltoU = u;
      if (u >= 1) {
        const s = salto;
        salto = null;
        pos.set(s.x1, s.y1, s.z1);
        s.alAterrizar();
      }
    }

    // sobre un mueble que se mueve (silla): ir pegada a el
    if (posado && seguimiento && estado !== 'saltar') seguirMueble();

    // donde esta la camara, vista desde la nutria
    const camLocal = aLocal(camera.position);
    const dxC = camLocal.x - pos.x;
    const dzC = camLocal.z - pos.z;
    const distCam = Math.hypot(dxC, dzC);
    const hayCamara = distCam > 0.3;                       // justo encima no hay "hacia donde" mirar
    const angCam = hayCamara ? Math.atan2(dxC, dzC) : yaw;

    // mirar hacia un punto cuando esta quieta; si no hay nada que mirar, seguir a la camara
    if (estado !== 'caminar' && estado !== 'saltar' && mirar) {
      const m = mirar === 'camara' ? camLocal : mirar;
      yawObjetivo = Math.atan2(m.x - pos.x, m.z - pos.z);
    } else if (estado === 'idle' && seguirCamara && hayCamara && !acostada) {
      // la cabeza sigue primero; el cuerpo solo se gira cuando la camara queda muy de lado o detras
      const rel = anguloCorto(angCam - yaw);
      if (!girandoCuerpo && Math.abs(rel) > GIRO_CUERPO_DESDE) girandoCuerpo = true;
      else if (girandoCuerpo && Math.abs(rel) < GIRO_CUERPO_HASTA) girandoCuerpo = false;
      if (girandoCuerpo) yawObjetivo = angCam;
    }
    if (estado !== 'idle') girandoCuerpo = false;

    const velGiro = girandoCuerpo ? VELOCIDAD_GIRO_CAMARA : VELOCIDAD_GIRO;
    yaw += anguloCorto(yawObjetivo - yaw) * Math.min(delta * velGiro, 1);
    grupo.rotation.y = yaw + yawMueble;

    // ----- mirada de la cabeza -----
    const sinMirada = !seguirCamara || estado === 'interactuar' || estado === 'saltar' || acostada;
    const pesoObjetivo = sinMirada ? 0 : estado === 'caminar' ? 0.5 : 1;
    pesoMirada += (pesoObjetivo - pesoMirada) * Math.min(delta * 4, 1);

    const relAhora = hayCamara ? anguloCorto(angCam - yaw) : 0;
    const limite = estado === 'caminar' ? 0.6 : LIMITE_CABEZA;
    // si la camara esta casi justo detras, la cabeza se relaja al centro mientras el
    // cuerpo da la vuelta (evita un giro brusco de un lado al otro)
    const relajar = 1 - suave(Math.abs(relAhora), 2.4, 3.0);
    pesoAc += ((acostada ? 1 : 0) - pesoAc) * Math.min(delta * 3, 1);
    // tumbada de lado, "meter la cabeza hacia el pecho" es girarla sobre el eje vertical del cuarto
    const yawNormal = clamp(relAhora, -limite, limite) * relajar * pesoMirada;
    const yawObj = lerp(yawNormal, (pose ? pose.lado : 1) * ACOSTADA_CABEZA, pesoAc);

    const alturaOjos = rig
      ? rig.alturaOjos - (posado ? rig.bajarSentada : 0)
      : (posado ? ALTURA_CABEZA - ASIENTO_ELEVACION : ALTURA_CABEZA) * ESCALA;
    const elevacion = Math.atan2(camLocal.y - (pos.y + alturaOjos), Math.max(distCam, 0.01));
    const pitchObj = clamp(-elevacion, -LIMITE_CABEZA_VERTICAL, LIMITE_CABEZA_VERTICAL) * pesoMirada * (1 - pesoAc);

    const k = Math.min(delta * VELOCIDAD_CABEZA, 1);
    miradaYaw += (yawObj - miradaYaw) * k;
    miradaPitch += (pitchObj - miradaPitch) * k;

    // recien sentada en la silla: espera un momento y luego usa la laptop
    if (sentadaPendiente) {
      if (estado !== 'idle' || !posado) {
        sentadaPendiente = null;
      } else {
        sentadaPendiente.t -= delta;
        if (sentadaPendiente.t <= 0) interactuarEnSitio(sentadaPendiente.it);
      }
    }

    // fin de interaccion / saludo
    if ((estado === 'interactuar' || estado === 'saludar') && tEstado >= duracionDe(estado)) {
      const it = estado === 'interactuar' ? pendiente : null;
      pendiente = null;
      mirar = miradaPosado();      // sentada en la silla vuelve a mirar la laptop
      cambiarEstado('idle');
      if (it && onInteractuar) onInteractuar(it.id, it);
    }

    // animacion
    if (rig) {
      // nutria final: cuerpo por codigo + expresiones de la cara
      rig.actualizar(delta, {
        estado,
        sentada: !!posado && !enMueble,      // caminando sobre la cama no va "sentada"
        saltoU: provisional.saltoU,
        dirSalto: provisional.dirSalto,
        acostada,
        dormida,
        lado: pose ? pose.lado : 1,
      });
      aplicarMiradaHueso();
    } else if (mixer) {
      mixer.update(delta);
      aplicarMiradaHueso();
    } else {
      provisional.miradaYaw = miradaYaw;
      provisional.miradaPitch = miradaPitch;
      provisional.sentada = !!posado;
      animarProvisional(provisional, estado, t, delta);
    }

    // marcador de destino
    if (tMarcador < 1) {
      tMarcador = Math.min(1, tMarcador + delta / 0.9);
      const s = 1 + tMarcador * 1.2;
      marcador.scale.set(s, s, 1);
      marcador.material.opacity = (1 - tMarcador) * 0.9;
    }
  }

  // ----- nutria final (otter.glb), movida por codigo -----
  async function cargarNutria(ruta = '/models/otter.glb', { escala = ESCALA_NUTRIA_FINAL, onProgress } = {}) {
    const gltf = await gltfLoader.loadAsync(ruta, (e) => {
      if (onProgress && e.total) onProgress((e.loaded / e.total) * 100);
    });

    // si ya habia una cargada, se quita
    if (rig) grupo.remove(rig.raiz);

    rig = crearRigNutria(gltf, { escala });
    grupo.add(rig.raiz);
    provisional.visual.visible = false;

    // la cabeza sigue a la camara con el mismo sistema de siempre
    huesoCabeza = rig.nodos.Cabeza || null;
    huesoAplicado = false;
    if (!huesoCabeza) console.warn('[personaje] otter.glb no trae el hueso "Cabeza": no podra mirar a la camara.');

    return rig;
  }

  // ----- sustituir por el modelo real -----
  async function cargarModelo(ruta, escala = 1) {
    const gltf = await gltfLoader.loadAsync(ruta);
    const modeloNutria = gltf.scene;
    modeloNutria.scale.setScalar(escala);
    grupo.add(modeloNutria);
    provisional.visual.visible = false;

    mixer = new THREE.AnimationMixer(modeloNutria);
    acciones = {};
    Object.entries(CLIPS).forEach(([clave, re]) => {
      const clip = gltf.animations.find((c) => re.test(c.name));
      if (!clip) return;
      const accion = mixer.clipAction(clip);
      if (clave === 'interactuar' || clave === 'saludar' || clave === 'saltar') {
        accion.setLoop(THREE.LoopOnce, 1);
        accion.clampWhenFinished = true;
      }
      acciones[clave] = accion;
    });
    if (!acciones.idle) console.warn('personaje: el GLB no trae un clip "idle"; clips:', gltf.animations.map((c) => c.name));
    if (!acciones.sentada) console.warn('personaje: el GLB no trae un clip de sentada ("sit"); se usara "idle" al estar sobre un mueble.');
    if (!acciones.saltar) console.warn('personaje: el GLB no trae un clip de salto ("jump").');
    accionActual = null;
    reproducirClip(claveClip());

    // hueso / nodo de la cabeza para seguir a la camara (prefiere huesos reales)
    huesoCabeza = null;
    huesoAplicado = false;
    let candidato = null;
    modeloNutria.traverse((o) => {
      if (!o.name || !HUESO_CABEZA.test(o.name)) return;
      if (o.isBone && !huesoCabeza) huesoCabeza = o;
      else if (!candidato) candidato = o;
    });
    if (!huesoCabeza) huesoCabeza = candidato;
    if (huesoCabeza) console.log('[personaje] cabeza para seguir a la camara:', huesoCabeza.name);
    else console.warn('[personaje] no se encontro hueso de cabeza (nombre con "head" o "cabeza"): no podra mover la cabeza hacia la camara.');
  }

  // posicion de la cabeza en coordenadas de mundo (para anclar el globo de dialogo)
  function posicionCabeza(salida) {
    if (huesoCabeza && huesoCabeza.parent) return huesoCabeza.getWorldPosition(salida);
    return provisional.cabeza.getWorldPosition(salida);
  }

  return {
    grupo,
    interactivos,
    subibles,
    posicionCabeza,
    get estado() { return estado; },        // 'idle' | 'caminar' | 'interactuar' | 'saludar' | 'saltar'
    get sentada() { return !!posado; },
    get acostada() { return acostada; },
    activar() { activo = true; },
    saludar,
    irA: (x, z) => ordenar({ tipo: 'ir', x, z }),
    actualizar,
    cargarModelo,
    cargarNutria,
    // reproduce una expresion de la nutria final: 'curiosidad', 'sorpresa', 'alegria', 'charla', 'bostezo'...
    expresion: (nombre, opciones) => rig && rig.expresion(nombre, opciones),
    get rig() { return rig; },
    // activa o desactiva el seguimiento de la camara (por ejemplo mientras esta abierto el modal)
    seguirCamara(valor) { seguirCamara = !!valor; },
  };
}