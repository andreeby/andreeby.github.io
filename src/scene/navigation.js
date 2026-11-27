import * as THREE from 'three';

const DIRECCIONES = ['adelante', 'atras', 'izquierda', 'derecha', 'acercar', 'alejar'];

// Letras por posicion fisica (event.code): funcionan igual en teclado QWERTY o espanol
const TECLAS = {
  KeyW: 'adelante', ArrowUp: 'adelante',
  KeyS: 'atras', ArrowDown: 'atras',
  KeyA: 'izquierda', ArrowLeft: 'izquierda',
  KeyD: 'derecha', ArrowRight: 'derecha',
  Equal: 'acercar', NumpadAdd: 'acercar',
  Minus: 'alejar', NumpadSubtract: 'alejar',
};
// "+" y "-" cambian de tecla fisica segun el idioma del teclado: se detectan por su caracter
const TECLAS_CARACTER = { '+': 'acercar', '-': 'alejar' };

const ETIQUETAS = {
  adelante: 'Avanzar',
  atras: 'Retroceder',
  izquierda: 'Ir a la izquierda',
  derecha: 'Ir a la derecha',
  acercar: 'Acercar',
  alejar: 'Alejar',
};
const SIMBOLOS = {
  adelante: '▲', atras: '▼', izquierda: '◀', derecha: '▶', acercar: '+', alejar: '−',
};

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Botones de navegacion + teclado + "jaula" que mantiene la camara dentro del mapa.
 *
 * Fuentes que iluminan un boton:  'teclado' | 'boton' | 'raton'
 * Fuentes que MUEVEN la camara:   'teclado' | 'boton'
 * (el mouse sigue orbitando con OrbitControls; solo ilumina la direccion del arrastre)
 */
export function crearNavegacion({ camera, controls, domElement, contenedor, centro, limites }) {
  const cfg = {
    velocidad: 3,          // unidades por segundo al desplazarse
    velocidadZoom: 1.4,    // proporcion de distancia por segundo
    radioCamara: 26,       // la camara no puede salir de este circulo
    radioObjetivo: 22,     // ni el punto al que mira
    yMin: 0.5,
    yMax: 14,
    ...limites,
  };

  // ---------- UI ----------
  const ui = document.createElement('div');
  ui.className = 'nav-ui';
  ui.innerHTML = `
    <div class="nav-grupo nav-pad" role="group" aria-label="Moverse por el mapa">
      ${['adelante', 'izquierda', 'derecha', 'atras']
        .map((d) => `<button type="button" class="nav-btn" data-dir="${d}" aria-label="${ETIQUETAS[d]}">${SIMBOLOS[d]}</button>`)
        .join('')}
    </div>
    <div class="nav-grupo nav-zoom" role="group" aria-label="Zoom">
      ${['acercar', 'alejar']
        .map((d) => `<button type="button" class="nav-btn" data-dir="${d}" aria-label="${ETIQUETAS[d]}">${SIMBOLOS[d]}</button>`)
        .join('')}
    </div>
  `;
  contenedor.appendChild(ui);

  const botones = {};
  ui.querySelectorAll('.nav-btn').forEach((el) => { botones[el.dataset.dir] = el; });

  // ---------- Estado de iluminacion / movimiento ----------
  const fuentes = {};
  DIRECCIONES.forEach((d) => { fuentes[d] = new Set(); });

  const refrescar = (dir) => botones[dir].classList.toggle('activo', fuentes[dir].size > 0);
  const encender = (dir, f) => { fuentes[dir].add(f); refrescar(dir); };
  const apagar = (dir, f) => { fuentes[dir].delete(f); refrescar(dir); };
  const mueve = (dir) => fuentes[dir].has('teclado') || fuentes[dir].has('boton');

  let activo = false;

  // ---------- Botones en pantalla (mouse y tactil) ----------
  DIRECCIONES.forEach((dir) => {
    const el = botones[dir];
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      encender(dir, 'boton');
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) =>
      el.addEventListener(ev, () => apagar(dir, 'boton'))
    );
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // ---------- Teclado ----------
  const presionadas = new Map(); // code -> direccion
  const esCampoDeTexto = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

  window.addEventListener('keydown', (e) => {
    if (!activo || e.ctrlKey || e.metaKey || e.altKey || esCampoDeTexto(e.target)) return;
    const dir = TECLAS[e.code] || TECLAS_CARACTER[e.key];
    if (!dir) return;
    e.preventDefault();
    presionadas.set(e.code, dir);
    encender(dir, 'teclado');
  });

  window.addEventListener('keyup', (e) => {
    const dir = presionadas.get(e.code);
    if (!dir) return;
    presionadas.delete(e.code);
    // solo apagar si no queda otra tecla (p. ej. W y ArrowUp) sosteniendo la misma direccion
    if (![...presionadas.values()].includes(dir)) apagar(dir, 'teclado');
  });

  window.addEventListener('blur', () => {
    presionadas.clear();
    DIRECCIONES.forEach((d) => apagar(d, 'teclado'));
  });

  // ---------- Mouse / tactil sobre el canvas: ilumina hacia donde arrastras ----------
  let temporizadorRaton = null;
  const luzRaton = (dir) => {
    DIRECCIONES.forEach((d) => apagar(d, 'raton'));
    if (!dir) return;
    encender(dir, 'raton');
    clearTimeout(temporizadorRaton);
    temporizadorRaton = setTimeout(() => apagar(dir, 'raton'), 160);
  };

  let ultimo = null;
  domElement.addEventListener('pointerdown', (e) => { ultimo = { x: e.clientX, y: e.clientY }; });
  const soltar = () => { ultimo = null; luzRaton(null); };
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);

  domElement.addEventListener('pointermove', (e) => {
    if (!activo || !ultimo || e.buttons === 0) return;
    const dx = e.clientX - ultimo.x;
    const dy = e.clientY - ultimo.y;
    if (Math.abs(dx) + Math.abs(dy) < 2) return;
    ultimo = { x: e.clientX, y: e.clientY };
    luzRaton(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'derecha' : 'izquierda') : (dy > 0 ? 'atras' : 'adelante'));
  });

  domElement.addEventListener('wheel', (e) => {
    if (activo) luzRaton(e.deltaY < 0 ? 'acercar' : 'alejar');
  }, { passive: true });

  // ---------- Movimiento ----------
  const adelanteV = new THREE.Vector3();
  const derechaV = new THREE.Vector3();
  const paso = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const antes = new THREE.Vector3();

  function desplazar(delta) {
    const f = (mueve('adelante') ? 1 : 0) - (mueve('atras') ? 1 : 0);
    const r = (mueve('derecha') ? 1 : 0) - (mueve('izquierda') ? 1 : 0);
    if (!f && !r) return;

    camera.getWorldDirection(adelanteV);
    adelanteV.y = 0;                                    // moverse sobre el plano, no volar
    if (adelanteV.lengthSq() < 1e-6) adelanteV.set(0, 0, -1);
    adelanteV.normalize();
    derechaV.crossVectors(adelanteV, UP);

    paso.set(0, 0, 0).addScaledVector(adelanteV, f).addScaledVector(derechaV, r);
    if (paso.lengthSq() > 1) paso.normalize();          // la diagonal no es mas rapida
    paso.multiplyScalar(cfg.velocidad * delta);

    camera.position.add(paso);
    controls.target.add(paso);
  }

  function zoom(delta) {
    const z = (mueve('alejar') ? 1 : 0) - (mueve('acercar') ? 1 : 0);
    if (!z) return;
    offset.copy(camera.position).sub(controls.target);
    const nueva = THREE.MathUtils.clamp(
      offset.length() * (1 + z * cfg.velocidadZoom * delta),
      controls.minDistance,
      controls.maxDistance
    );
    camera.position.copy(controls.target).add(offset.setLength(nueva));
  }

  // ---------- Jaula ----------
  function limitarCilindro(punto, radio, yMin, yMax) {
    const dx = punto.x - centro.x;
    const dz = punto.z - centro.z;
    const d = Math.hypot(dx, dz);
    if (d > radio) {
      punto.x = centro.x + (dx / d) * radio;
      punto.z = centro.z + (dz / d) * radio;
    }
    punto.y = THREE.MathUtils.clamp(punto.y, yMin, yMax);
  }

  function limitar() {
    // 1) el punto de mira; si se corrige, la camara se corre igual para no cambiar el encuadre
    antes.copy(controls.target);
    limitarCilindro(controls.target, cfg.radioObjetivo, cfg.yMin, cfg.yMax);
    camera.position.add(antes.subVectors(controls.target, antes));
    // 2) la camara en si (por si el orbitado o el zoom la sacan del limite)
    limitarCilindro(camera.position, cfg.radioCamara, cfg.yMin, cfg.yMax);
  }

  return {
    activar() {
      activo = true;
      ui.classList.add('visible');
    },
    // Detiene el movimiento y oculta los botones (mientras hay un modal abierto)
    desactivar() {
      activo = false;
      ui.classList.remove('visible');
      presionadas.clear();
      DIRECCIONES.forEach((d) => { fuentes[d].clear(); refrescar(d); });
    },
    // Llamar en cada frame DESPUES de controls.update()
    actualizar(delta) {
      if (!activo) return;
      desplazar(delta);
      zoom(delta);
      limitar();
    },
  };
}
