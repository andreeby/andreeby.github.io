import gsap from 'gsap';
import * as THREE from 'three';

// ---------------------------------------------------------------------
//  AJUSTES RAPIDOS (metros)
// ---------------------------------------------------------------------
const PISO_OFFSET = 0.15;          // igual que PISO_OFFSET en personaje.js

// Donde aparece la nutria, medido desde la cara interior de la pared de la puerta
const PERSONAJE_DENTRO = 2.0;      // hacia adentro del cuarto
const PERSONAJE_LADO = 0;          // desplazamiento en X respecto al centro de la puerta

// Camara al empezar (afuera, mirando la puerta)
const CAM_INICIO = { fuera: 3.4, altura: 1.25, lado: -0.4 };

// Camara al terminar (justo pasando la puerta, vista 3/4 sobre la nutria)
const CAM_FINAL = { dentro: 0.5, altura: 1.6, lado: 0.6 };

const ALTURA_MIRA_NUTRIA = 0.55;   // a que altura de la nutria apunta la camara al final
const PAUSA_INICIAL = 0.6;         // segundos antes de que se abra la puerta
const DURACION_CAMARA = 4.6;       // duracion del recorrido de camara
const APERTURA_PUERTA = 1.3;       // radianes que gira la hoja de la puerta

/**
 * Calcula, a partir de la puerta y la pared del frente, donde debe estar la
 * nutria y por donde pasa la camara. Llamar ANTES de crear el personaje y
 * ANTES de que empiece la animacion (con la puerta aun cerrada).
 *
 * Devuelve { personaje, camaraInicio, camaraControl, camaraFinal, miraInicio, miraFinal }
 * (todo en coordenadas de mundo).
 */
export function planificarIntro(modelo, caja) {
  const puerta = modelo.getObjectByName('Puerta_Hoja');
  const pared = modelo.getObjectByName('Habitacion_Pared_Frente');

  const cajaPared = pared ? new THREE.Box3().setFromObject(pared) : caja.clone();
  const centroPared = cajaPared.getCenter(new THREE.Vector3());
  const centroSala = caja.getCenter(new THREE.Vector3());

  // dir = hacia que lado de Z queda el interior (+1 o -1)
  const dir = centroSala.z >= centroPared.z ? 1 : -1;
  const zDentro = dir > 0 ? cajaPared.max.z : cajaPared.min.z;   // cara interior de la pared
  const zFuera = dir > 0 ? cajaPared.min.z : cajaPared.max.z;    // cara exterior

  const x = puerta
    ? new THREE.Box3().setFromObject(puerta).getCenter(new THREE.Vector3()).x
    : centroPared.x;

  const pisoY = caja.min.y + PISO_OFFSET;

  const personaje = new THREE.Vector3(
    x + PERSONAJE_LADO,
    pisoY,
    zDentro + dir * PERSONAJE_DENTRO
  );

  const camaraInicio = new THREE.Vector3(
    x + CAM_INICIO.lado,
    pisoY + CAM_INICIO.altura,
    zFuera - dir * CAM_INICIO.fuera
  );
  // punto de control: la camara pasa por el hueco de la puerta
  const camaraControl = new THREE.Vector3(x, pisoY + 1.45, (zFuera + zDentro) / 2);
  const camaraFinal = new THREE.Vector3(
    x + CAM_FINAL.lado,
    pisoY + CAM_FINAL.altura,
    zDentro + dir * CAM_FINAL.dentro
  );

  // Empieza mirando la puerta y el foco baja hasta la nutria
  const miraInicio = new THREE.Vector3(x, pisoY + 1.2, zDentro + dir * 1.0);
  const miraFinal = personaje.clone().add(new THREE.Vector3(0, ALTURA_MIRA_NUTRIA, 0));

  console.log('[intro] interior hacia Z', dir > 0 ? '+' : '-', '| puerta x =', x.toFixed(2),
    '| nutria en', personaje.toArray().map((n) => n.toFixed(2)).join(', '));

  return { personaje, camaraInicio, camaraControl, camaraFinal, miraInicio, miraFinal };
}

export function reproducirIntro({ modelo, camera, plan, onComplete, onProgreso }) {
  const puerta = modelo.getObjectByName('Puerta_Hoja');
  if (!puerta) console.warn('No se encontro "Puerta_Hoja" en el modelo.');

  // Posicion de partida
  camera.position.copy(plan.camaraInicio);
  camera.lookAt(plan.miraInicio);

  const curva = new THREE.QuadraticBezierCurve3(
    plan.camaraInicio,
    plan.camaraControl,
    plan.camaraFinal
  );
  const mira = plan.miraInicio.clone();
  const punto = new THREE.Vector3();
  const prog = { p: 0 };

  const tl = gsap.timeline({
    onComplete: () => {
      if (onComplete) onComplete({ lookTarget: mira.clone() });
    },
  });

  tl.to({}, { duration: PAUSA_INICIAL });

  if (puerta) {
    tl.to(puerta.rotation, { y: APERTURA_PUERTA, duration: 1.8, ease: 'power2.inOut' });
  }

  // Camara y punto de mira avanzan juntos por la misma progresion
  tl.to(prog, {
    p: 1,
    duration: DURACION_CAMARA,
    ease: 'power2.inOut',
    onUpdate: () => {
      curva.getPoint(prog.p, punto);
      camera.position.copy(punto);
      mira.lerpVectors(plan.miraInicio, plan.miraFinal, prog.p);
      camera.lookAt(mira);
      if (onProgreso) onProgreso(prog.p);   // 0 a 1: sirve para sincronizar mensajes
    },
  }, puerta ? '<0.3' : '>');

  return tl;
}