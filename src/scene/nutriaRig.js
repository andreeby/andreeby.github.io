import * as THREE from 'three';

// =====================================================================
//  NUTRIA FINAL (otter.glb) - movimiento por codigo
//
//  - El CUERPO (torso, brazos, piernas, pelvis) se mueve aqui, con codigo.
//  - La CARA (cabeza, ojos, parpados, boca) usa las expresiones que ya hiciste
//    en Blender (clip "Expresiones_01"), cortadas por segundos en clips cortos:
//    neutro, curiosidad, sorpresa, alegria, charla, bostezo, despertar.
//  - Los giros usan los ejes medidos en Nutria_Documentacion_Tecnica.md (seccion 5).
//    Si algun movimiento sale al reves, cambia el signo de su constante abajo.
// =====================================================================

// ---------------------------------------------------------------------
//  AJUSTES RAPIDOS (grados, salvo que se indique)
// ---------------------------------------------------------------------
const BRAZO_BAJADO = -50;       // X del hombro con el brazo caido (el reposo del modelo es una T)
const CODO_REPOSO = 10;         // flexion del codo en reposo
const BRAZO_CAMINAR = 28;       // cuanto se balancea el brazo al caminar
const PIERNA_CAMINAR = 22;      // cuanto se balancea la pierna al caminar
const BRAZO_TECLEAR = 48;       // brazos al frente al interactuar con la laptop
const CODO_TECLEAR = 65;        // codo flexionado al teclear
const BRAZO_SENTADA = 14;       // brazos sobre el regazo
const CODO_SENTADA = 45;
const PIERNA_SENTADA = -80;     // piernas estiradas al frente (X negativo = adelante)
// ---- Saludo: el brazo derecho sube hacia un lado, el antebrazo queda casi vertical y la mano se mueve de lado a lado ----
// Si algo sale al reves, cambia el SIGNO de la constante correspondiente (o ajustala con window.nutria.poner(...)).
const BRAZO_SALUDO = 50;        // X del hombro: brazo levantado a un lado (0 = horizontal, negativo = hacia abajo)
const BRAZO_SALUDO_ADELANTE = 12; // Z del hombro: lo adelanta un poco para que la camara vea la mano
const ANTEBRAZO_SALUDO = 40;    // X del antebrazo: lo sube hasta dejarlo casi vertical (mano arriba)
const CODO_SALUDO = 6;          // Z del codo: casi recto hacia los lados (antes doblaba el antebrazo hacia el frente)
const TORSION_SALUDO = 90;      // giro del antebrazo sobre su propio eje: es lo que decide HACIA DONDE MIRA LA PALMA
                                // (si la palma mira hacia atras o hacia el cuerpo, cambia el signo: -90)
const ONDA_SALUDO = 22;         // grados que oscila la mano de lado a lado
const VELOCIDAD_ONDA = 10;      // rapidez de la ondulacion
const BAJAR_SENTADA = 0.2;      // metros que baja el cuerpo al sentarse

// ---- Acostada: acurrucada de lado (en la cama) ----
const ROLL_ACOSTADA = 90;       // grados que se tumba de lado
const ESPESOR_ACOSTADA = 0.17;  // metros que sube el cuerpo para no hundirse en el colchon estando de lado
const TORSO_ACOSTADA = 32;      // el torso se encorva hacia la barriga
const PIERNA_ACOSTADA = -75;    // piernas recogidas hacia la barriga (X negativo = hacia adelante)
const BRAZO_ACOSTADA = 36;      // brazos recogidos sobre el pecho
const CODO_ACOSTADA = 80;
const ALTURA_OJOS = 0.835;      // metros (medida en Blender, escala 1)
const VELOCIDAD_FASE = 9;       // ritmo de los pasos
const MEZCLA_EXPRESION = 0.2;   // segundos de transicion entre expresiones

const PARPADEO_CADA = [2.5, 5.5];       // segundos entre parpadeos (min, max)
const EXPRESION_CADA = [9, 20];         // segundos entre expresiones espontaneas en reposo
const EXPRESIONES_ESPONTANEAS = ['curiosidad', 'alegria'];
const BOSTEZO_TRAS = 25;                // segundos sentada y quieta antes de bostezar

// Frames de Expresiones_01 (24 fps). Ver seccion 7.1 de la documentacion.
const FPS = 24;
const EXPRESIONES = {
  neutro: [1, 24],
  curiosidad: [25, 48],
  sorpresa: [49, 72],
  alegria: [73, 96],
  charla: [97, 120],
  bostezo: [121, 150],
  despertar: [151, 193],
};

// ---------------------------------------------------------------------
//  Nombres de huesos TAL COMO LOS VE THREE.JS (sin puntos)
// ---------------------------------------------------------------------
const HUESOS = [
  'Mundo', 'Pelvis', 'Torso', 'Cabeza',
  'OjoR', 'OjoL', 'ParpadoR', 'ParpadoL',
  'BrazoR', 'AntebrazoR', 'ManoR',
  'BrazoL', 'AntebrazoL', 'ManoL',
  'PiernaR', 'PiernaL',
];
const CARA = ['Cabeza', 'OjoR', 'OjoL', 'ParpadoR', 'ParpadoL'];

// ---------------------------------------------------------------------
const D = Math.PI / 180;
const lerp = THREE.MathUtils.lerp;
const suave = THREE.MathUtils.smoothstep;
const azar = ([a, b]) => a + Math.random() * (b - a);
const EJE_X = new THREE.Vector3(1, 0, 0);

/**
 * gltf:   resultado de GLTFLoader.loadAsync('/models/otter.glb')
 * escala: tamano de la nutria dentro de su grupo (1 = tamano de Blender, ~1.04 m)
 */
export function crearRigNutria(gltf, { escala = 0.85 } = {}) {
  const raiz = gltf.scene;
  raiz.scale.setScalar(escala);

  // La nutria no debe recibir rayos: tiene muchos triangulos y los clics/hover
  // ya la ignoran de todos modos. Sin esto cada movimiento del mouse seria pesado.
  let triangulos = 0;
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    o.raycast = () => {};
    const g = o.geometry;
    triangulos += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  console.log(`[nutria] ${Math.round(triangulos).toLocaleString('es')} triangulos`);
  if (triangulos > 400000) {
    console.warn('[nutria] el modelo es MUY pesado para web (objetivo: 150-250 mil triangulos). Conviene reducirlo antes de publicar.');
  }

  // ---------- huesos ----------
  const nodos = {};
  const reposo = {};
  const faltan = [];
  HUESOS.forEach((nombre) => {
    const nodo = raiz.getObjectByName(nombre);
    if (nodo) {
      nodos[nombre] = nodo;
      reposo[nombre] = nodo.quaternion.clone();   // orientacion de reposo, guardada ANTES de animar
    } else {
      faltan.push(nombre);
    }
  });
  if (faltan.length) console.warn('[nutria] no se encontraron estos huesos:', faltan.join(', '));

  // ---------- boca (morph target "Abierta") ----------
  const bocaMeshes = [];
  const boca = raiz.getObjectByName('Boca-Abierta');
  if (boca) boca.traverse((o) => { if (o.isMesh && o.morphTargetInfluences) bocaMeshes.push(o); });
  let bocaValor = null;       // null = lo controla la expresion; un numero = lo controlas tu

  // ---------- expresiones: solo las pistas de la cara y la boca ----------
  const mixer = new THREE.AnimationMixer(raiz);
  const acciones = {};
  let base = null;            // cara en reposo (siempre disponible para volver a ella)
  let actual = null;
  let mantenida = false;      // true = la expresion se queda hasta que cambie el estado
  let siguiente = null;       // expresion que sigue automaticamente (bostezo -> despertar)

  const clipCuerpo = gltf.animations.find((c) => /expresion/i.test(c.name) && !/boca/i.test(c.name));
  const clipBoca = gltf.animations.find((c) => /expresion/i.test(c.name) && /boca/i.test(c.name));
  if (!clipCuerpo) {
    console.warn('[nutria] no hay clip "Expresiones_*" en el GLB; la cara no tendra expresiones. Clips:', gltf.animations.map((c) => c.name));
  }

  const pistas = [];
  [clipCuerpo, clipBoca].forEach((clip) => {
    if (!clip) return;
    clip.tracks.forEach((t) => {
      const punto = t.name.lastIndexOf('.');
      const nodo = t.name.slice(0, punto);
      const prop = t.name.slice(punto + 1);
      if ((prop === 'quaternion' && CARA.includes(nodo)) || prop === 'morphTargetInfluences') pistas.push(t);
    });
  });

  if (pistas.length) {
    const todas = new THREE.AnimationClip('cara', -1, pistas);

    // Cara en reposo: dos fotogramas iguales (un clip de duracion 0 da errores en three.js)
    const pistasBase = pistas.map((t) => {
      const punto = t.name.lastIndexOf('.');
      const nodo = t.name.slice(0, punto);
      if (t.name.endsWith('.quaternion')) {
        const q = reposo[nodo];
        if (!q) return null;
        return new THREE.QuaternionKeyframeTrack(t.name, [0, 1], [q.x, q.y, q.z, q.w, q.x, q.y, q.z, q.w]);
      }
      const n = t.getValueSize();
      return new THREE.NumberKeyframeTrack(t.name, [0, 1], new Array(n * 2).fill(0));
    }).filter(Boolean);
    base = mixer.clipAction(new THREE.AnimationClip('cara-reposo', 1, pistasBase));
    base.play();
    actual = base;

    Object.entries(EXPRESIONES).forEach(([nombre, [ini, fin]]) => {
      // 0.5 de margen para no perder el primer/ultimo fotograma por redondeo
      const clip = THREE.AnimationUtils.subclip(todas, nombre, ini - 0.5, fin + 0.5, FPS);
      const accion = mixer.clipAction(clip);
      accion.setLoop(THREE.LoopOnce, 1);
      accion.clampWhenFinished = true;
      acciones[nombre] = accion;
    });

    mixer.addEventListener('finished', (e) => {
      if (e.action !== actual || mantenida) return;
      if (siguiente) {
        const n = siguiente;
        siguiente = null;
        expresion(n, { mezcla: 0.05 });
      } else {
        volverBase();
      }
    });
  }

  function volverBase(mezcla = 0.3) {
    if (!base) return;
    mantenida = false;
    siguiente = null;
    if (actual === base) return;
    base.reset().fadeIn(mezcla).play();
    actual.fadeOut(mezcla);
    actual = base;
  }

  // Reproduce una expresion. mantener: se queda hasta que cambie el estado. despues: expresion que sigue sola.
  function expresion(nombre, { mantener = false, despues = null, mezcla = MEZCLA_EXPRESION } = {}) {
    const accion = acciones[nombre];
    if (!accion) return;
    parpadeo = null;                       // un parpadeo manual no debe pelear con la expresion
    mantenida = mantener;
    siguiente = despues;
    if (actual === accion) { accion.reset().play(); return; }
    accion.reset().fadeIn(mezcla).play();
    if (actual) actual.fadeOut(mezcla);
    actual = accion;
  }

  // ---------- poses por codigo ----------
  const euler = new THREE.Euler();
  const giro = new THREE.Quaternion();

  // Giro "estilo Blender": grados en X, Y, Z del hueso. Blender 'XYZ' = Euler 'ZYX' de three.js.
  // orden: 'ZYX' (normal) o 'XYZ' (primero se tuerce sobre su eje Y y DESPUES se levanta con X:
  // asi la torsion del antebrazo gira la palma aunque el antebrazo ya este levantado)
  function aplicar(hueso, x, y, z, orden = 'ZYX') {
    const nodo = nodos[hueso];
    if (!nodo) return;
    euler.set(x * D, y * D, z * D, orden);
    giro.setFromEuler(euler);
    nodo.quaternion.copy(reposo[hueso]).multiply(giro);
  }

  // Para probar a mano desde la consola: window.nutria.poner('BrazoR', -50, 0, 30)
  const manual = new Map();
  const poner = (hueso, x = 0, y = 0, z = 0) => manual.set(hueso, [x, y, z]);
  const soltar = (hueso) => (hueso ? manual.delete(hueso) : manual.clear());

  // ---------- estado ----------
  let t = 0;
  let fase = 0;
  let w = 0;   // caminar
  let i = 0;   // interactuar
  let s = 0;   // saludar
  let q = 0;   // sentada
  let j = 0;   // salto
  let ac = 0;  // acostada
  let cierre = 0;   // ojos cerrados (dormida)
  let estadoPrevio = 'idle';
  let proxParpadeo = azar(PARPADEO_CADA);
  let proxExpresion = azar(EXPRESION_CADA);
  let tSentada = 0;
  let parpadeo = null;

  const mezcla = (actualV, activo, vel, dt) => actualV + ((activo ? 1 : 0) - actualV) * Math.min(dt * vel, 1);

  function cambioDeEstado(nuevo) {
    if (mantenida) volverBase();
    else if (actual !== base && nuevo === 'caminar') volverBase();

    if (nuevo === 'saludar') expresion('alegria');
    else if (nuevo === 'interactuar') expresion('curiosidad', { mantener: true });
    else if (nuevo === 'saltar') expresion('sorpresa');
  }

  /**
   * estado: { estado, sentada, saltoU, dirSalto }
   *   estado: 'idle' | 'caminar' | 'interactuar' | 'saludar' | 'saltar'
   *   acostada / dormida: postura acurrucada de lado y ojos cerrados; lado: +1 | -1 (hacia que lado se tumba)
   */
  function actualizar(dt, estado) {
    t += dt;

    // 1) expresiones segun el estado
    if (estado.estado !== estadoPrevio) {
      cambioDeEstado(estado.estado);
      estadoPrevio = estado.estado;
    }

    if (estado.estado === 'idle' && actual === base && !estado.acostada) {
      proxExpresion -= dt;
      if (estado.sentada) tSentada += dt; else tSentada = 0;
      if (tSentada > BOSTEZO_TRAS) {
        tSentada = 0;
        expresion('bostezo', { despues: 'despertar' });
        proxExpresion = azar(EXPRESION_CADA);
      } else if (proxExpresion <= 0) {
        proxExpresion = azar(EXPRESION_CADA);
        expresion(EXPRESIONES_ESPONTANEAS[Math.floor(Math.random() * EXPRESIONES_ESPONTANEAS.length)]);
      }
    } else if (estado.estado !== 'idle') {
      tSentada = 0;
    }

    // 2) las expresiones (cara + boca) las mueve el mixer
    mixer.update(dt);

    // 3) el cuerpo, por codigo
    w = mezcla(w, estado.estado === 'caminar', 10, dt);
    i = mezcla(i, estado.estado === 'interactuar', 8, dt);
    s = mezcla(s, estado.estado === 'saludar', 8, dt);
    q = mezcla(q, !!estado.sentada, 7, dt);
    j = mezcla(j, estado.estado === 'saltar', 16, dt);
    ac = mezcla(ac, !!estado.acostada, 3.5, dt);
    cierre = mezcla(cierre, !!estado.dormida, 2.5, dt);
    fase += dt * VELOCIDAD_FASE * w;

    const sw = Math.sin(fase);
    const resp = Math.sin(t * 2);
    const u = estado.saltoU || 0;
    const dirSalto = estado.dirSalto || 1;
    const agacha = j * Math.max(1 - suave(u, 0, 0.15), suave(u, 0.85, 1));
    const aire = j * suave(u, 0.1, 0.3) * (1 - suave(u, 0.7, 0.9));

    // pelvis y torso
    aplicar('Pelvis', 0, 2.5 * sw * w, 0);
    aplicar('Torso',
      1.2 * resp * (1 - w) + 4 * w + 7 * i + 10 * agacha + 8 * aire * dirSalto + TORSO_ACOSTADA * ac,
      0,
      -4 * sw * w);

    // piernas (X negativo = hacia adelante; la derecha avanza cuando sw < 0)
    [['R', -1], ['L', 1]].forEach(([lado, signo]) => {
      let x = signo * PIERNA_CAMINAR * sw * w;
      x = lerp(x, PIERNA_SENTADA, q);
      x = lerp(x, PIERNA_ACOSTADA + signo * 6, ac);
      x += -25 * agacha - 35 * aire;
      aplicar(`Pierna${lado}`, x, 0, 0);
    });

    // brazos: R adelante = Z+, L adelante = Z-  (lado = +1 / -1)
    [['R', 1], ['L', -1]].forEach(([lado, k]) => {
      const paso = k === 1 ? -sw : sw;                 // brazo opuesto a su pierna
      let x = BRAZO_BAJADO;
      let adelante = BRAZO_CAMINAR * paso * w;
      let codo = CODO_REPOSO + 12 * Math.max(0, paso) * w;

      adelante = lerp(adelante, BRAZO_SENTADA, q);
      codo = lerp(codo, CODO_SENTADA, q);
      adelante = lerp(adelante, BRAZO_ACOSTADA, ac);
      codo = lerp(codo, CODO_ACOSTADA, ac);
      adelante = lerp(adelante, BRAZO_TECLEAR, i);
      codo = lerp(codo, CODO_TECLEAR, i);

      // en el aire: brazos arriba
      x = lerp(x, 55, aire);
      adelante = lerp(adelante, 0, aire);

      // saludo: el brazo derecho sube, el antebrazo queda vertical y la mano ondea de lado a lado
      let codoX = 0;
      let torsion = 0;
      if (k === 1) {
        torsion = s * TORSION_SALUDO;
        x = lerp(x, BRAZO_SALUDO, s);
        adelante = lerp(adelante, BRAZO_SALUDO_ADELANTE, s);
        codo = lerp(codo, CODO_SALUDO, s);
        codoX = s * (ANTEBRAZO_SALUDO + Math.sin(t * VELOCIDAD_ONDA) * ONDA_SALUDO);
      }

      const tecleo = Math.sin(t * 14 + (k === 1 ? 0 : Math.PI)) * 10 * i;
      aplicar(`Brazo${lado}`, x, 0, k * adelante);
      aplicar(`Antebrazo${lado}`, codoX, torsion, k * codo, 'XYZ');
      aplicar(`Mano${lado}`, tecleo, 0, 0);
    });

    // todo el cuerpo: respiracion, rebote al caminar, mas bajo al sentarse / agacharse
    raiz.position.y =
      0.004 * resp * (1 - w)
      + 0.02 * Math.abs(sw) * w
      - BAJAR_SENTADA * q * (1 - ac)
      - 0.05 * agacha
      + 0.02 * aire
      + ESPESOR_ACOSTADA * ac;

    // tumbada de lado (gira sobre el eje que sale de su barriga); lado = +1 | -1
    raiz.rotation.z = (estado.lado || 1) * ROLL_ACOSTADA * D * ac;

    // 4) ajustes a mano (pruebas desde la consola)
    manual.forEach(([x, y, z], hueso) => aplicar(hueso, x, y, z));

    // 5) parpadeo aleatorio (solo con la cara en reposo; las expresiones ya traen los suyos)
    if (!parpadeo && actual === base && !estado.dormida) {
      proxParpadeo -= dt;
      if (proxParpadeo <= 0) { parpadear(); proxParpadeo = azar(PARPADEO_CADA); }
    }
    if (parpadeo) {
      parpadeo.t += dt;
      const p = Math.min(parpadeo.t / parpadeo.dur, 1);
      giro.setFromAxisAngle(EJE_X, -Math.PI * Math.sin(Math.PI * p));   // 0 -> -180 -> 0 grados
      ['ParpadoR', 'ParpadoL'].forEach((h) => {
        if (nodos[h]) nodos[h].quaternion.copy(reposo[h]).multiply(giro);
      });
      if (p >= 1) parpadeo = null;
    }

    // 5b) ojos cerrados mientras duerme (el parpado gira -180 grados, igual que al parpadear)
    if (cierre > 0.001) {
      giro.setFromAxisAngle(EJE_X, -Math.PI * cierre);
      ['ParpadoR', 'ParpadoL'].forEach((h) => {
        if (nodos[h]) nodos[h].quaternion.copy(reposo[h]).multiply(giro);
      });
    }

    // 6) boca controlada a mano (por ejemplo, para voz)
    if (bocaValor !== null) {
      bocaMeshes.forEach((m) => {
        // si el GLB no trae nombres de morph targets, se usa el primero (la boca solo tiene "Abierta")
        const dic = m.morphTargetDictionary;
        const idx = dic && dic.Abierta !== undefined ? dic.Abierta : 0;
        m.morphTargetInfluences[idx] = bocaValor;
      });
    }
  }

  function parpadear(dur = 0.16) {
    if (actual !== base) return;
    parpadeo = { t: 0, dur };
  }

  return {
    raiz,
    nodos,
    faltan,
    triangulos,
    alturaOjos: ALTURA_OJOS * escala,
    bajarSentada: BAJAR_SENTADA,
    expresiones: Object.keys(acciones),
    actualizar,
    expresion,
    volverBase,
    parpadear,
    setBoca(valor) { bocaValor = valor; },   // 0 a 1; null devuelve el control a la expresion
    poner,
    soltar,
  };
}