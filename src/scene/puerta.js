import * as THREE from 'three';
import gsap from 'gsap';

// =====================================================================
//  AJUSTES RAPIDOS
// =====================================================================
const ANGULO_ABIERTA = 1.3;   // radianes. Debe ser igual a APERTURA_PUERTA en intro.js
const DURACION = 1.0;         // segundos que tarda en abrir / cerrar

// =====================================================================

function esVisible(o) {
  for (let n = o; n; n = n.parent) if (!n.visible) return false;
  return true;
}
function dentroDe(o, raiz) {
  for (let n = o; n; n = n.parent) if (n === raiz) return true;
  return false;
}

/**
 * Puerta interactiva:
 *  - une el pomo a la hoja para que gire con ella
 *  - abrir() / cerrar() / alternar()
 *  - clic sobre la puerta (o el pomo) = abrir o cerrar
 *
 * ignorar: raices que no deben bloquear el clic (por ejemplo la nutria).
 * Crear DESPUES de crearPersonaje() para que el cursor se pinte en el orden correcto.
 * activar(): habilita el clic (llamar cuando termina la intro).
 */
export function crearPuerta({ modelo, camera, domElement, ignorar = [] }) {
  const hoja = modelo.getObjectByName('Puerta_Hoja');
  if (!hoja) {
    console.warn('[puerta] no se encontro "Puerta_Hoja" en el modelo.');
    return { abrir() {}, cerrar() {}, alternar() {}, activar() {}, estaAbierta: () => false };
  }

  // ---- el pomo pasa a ser hijo de la hoja (attach conserva su posicion en el mundo) ----
  modelo.updateWorldMatrix(true, true);
  const pomos = [];
  modelo.traverse((o) => {
    if (o !== hoja && o.name && /^puerta_pomo/i.test(o.name) && !dentroDe(o, hoja)) pomos.push(o);
  });
  pomos.forEach((p) => hoja.attach(p));
  if (!pomos.length) console.warn('[puerta] no se encontro "Puerta_Pomo"; solo girara la hoja.');
  else console.log('[puerta] unido a la hoja:', pomos.map((p) => p.name).join(', '));

  const cerradaY = hoja.rotation.y;
  let abierta = false;
  let activa = false;

  // ---- movimiento ----
  function ir(y, ease, retraso = 0) {
    gsap.to(hoja.rotation, { y, duration: DURACION, ease, delay: retraso, overwrite: true });
  }
  function abrir() {
    abierta = true;
    ir(cerradaY + ANGULO_ABIERTA, 'power2.out');
  }
  function cerrar(retraso = 0) {
    abierta = false;
    ir(cerradaY, 'power2.inOut', retraso);
  }
  function alternar() {
    if (abierta) cerrar(); else abrir();
  }

  // ---- clic sobre la puerta ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function elegir(e) {
    const r = domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(modelo, true);
    for (const h of hits) {
      const o = h.object;
      if (!o.isMesh || !esVisible(o) || ignorar.some((raiz) => dentroDe(o, raiz))) continue;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (mat && mat.transparent && mat.opacity < 0.5) continue;
      return h;
    }
    return null;
  }

  let pulsado = null;
  domElement.addEventListener('pointerdown', (e) => {
    if (e.button === 0) pulsado = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  domElement.addEventListener('pointerup', (e) => {
    const p = pulsado;
    pulsado = null;
    if (!p || !activa) return;
    const movido = Math.hypot(e.clientX - p.x, e.clientY - p.y);
    if (movido > 6 || performance.now() - p.t > 400) return;   // fue un arrastre, no un clic
    const h = elegir(e);
    if (h && dentroDe(h.object, hoja)) alternar();
  });

  // cursor "pointer" sobre la puerta (se aplica despues del de personaje.js en el mismo evento)
  let sobrePuerta = false;
  let ultimaHover = 0;
  domElement.addEventListener('pointermove', (e) => {
    if (!activa || e.buttons) return;
    const ahora = performance.now();
    if (ahora - ultimaHover >= 80) {
      ultimaHover = ahora;
      const h = elegir(e);
      sobrePuerta = !!(h && dentroDe(h.object, hoja));
    }
    if (sobrePuerta) domElement.style.cursor = 'pointer';
  });

  return {
    abrir,
    cerrar,
    alternar,
    estaAbierta: () => abierta,
    activar() { activa = true; },
  };
}