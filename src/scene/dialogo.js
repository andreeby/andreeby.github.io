import * as THREE from 'three';
import './dialogo.css';

// =====================================================================
//  GLOBO DE DIALOGO DE LA NUTRIA
//
//  - Aparece sobre su cabeza (sigue a la nutria y a la camara) y escribe el
//    texto letra a letra.
//  - Cola de mensajes con prioridades:
//        0 = ambiente (se descarta si hay otro mensaje o cola)
//        1 = normal   (espera su turno)
//        2 = importante (interrumpe a uno de menor prioridad)
//  - Frases espontaneas cada cierto tiempo (iniciarOciosos).
//  - Se puede pausar (por ejemplo, mientras hay una ventana abierta).
//
//  Uso:
//    const dialogo = crearDialogo({ camera, anclaje: (out) => personaje.posicionCabeza(out), catalogo: MENSAJES.eventos });
//    dialogo.decir('Hola');                    // texto suelto
//    dialogo.decirEvento('subirCama');         // un evento de mensajes.js
//    dialogo.actualizar(delta);                // en cada frame, DESPUES de mover la camara
// =====================================================================

const MARGEN = 12;                 // px de separacion con el borde de la pantalla
const PAUSA_VACIO = 0.9;           // segundos sin hablar antes de avisar a cuandoVacio()
const MAX_COLA = 4;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const azar = ([a, b]) => a + Math.random() * (b - a);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * camera:  la camara de la escena (para proyectar la cabeza a la pantalla)
 * anclaje: (vector) => void, escribe en el vector la posicion de mundo de la cabeza
 * catalogo: { clave: { variantes, prioridad, enfriamiento, prob } }  (MENSAJES.eventos)
 * alHablar(mensaje): se llama cuando un mensaje empieza a mostrarse
 */
export function crearDialogo({
  camera,
  anclaje,
  catalogo = {},
  alHablar = null,
  nombre = 'Andreeby',
  alturaExtra = 0.32,              // metros por encima del punto de anclaje (sube/baja el globo)
  caracteresPorSegundo = 42,
  pausaEntreMensajes = 0.35,
  contenedor = document.body,
} = {}) {
  // ---------- DOM ----------
  const el = document.createElement('div');
  el.className = 'burbuja';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="burbuja-cuerpo">
      <span class="burbuja-nombre">${esc(nombre)}</span>
      <p class="burbuja-texto"></p>
    </div>
    <i class="burbuja-cola"></i>`;

  // Lectores de pantalla: leen el mensaje completo de una vez (no letra a letra)
  const sr = document.createElement('div');
  sr.className = 'burbuja-sr';
  sr.setAttribute('role', 'status');
  sr.setAttribute('aria-live', 'polite');

  contenedor.append(el, sr);
  const txt = el.querySelector('.burbuja-texto');

  // ---------- estado ----------
  let actual = null;            // { msg, chars, n, acum, fase: 'escribiendo' | 'leyendo', espera }
  const cola = [];
  let hueco = 0;                // pausa entre un mensaje y el siguiente
  let pausado = false;
  let tVacio = 0;
  let reloj = 0;                // segundos acumulados (sirve para los enfriamientos)
  const esperaVacio = [];
  let ocio = null;              // { lista, puede, cada, t }
  const recientes = [];
  let ancho = 200;
  let alto = 60;

  const vistos = new Set();
  const frios = {};
  const ultimaVariante = {};
  const punto = new THREE.Vector3();

  // ---------- utilidades ----------
  function normalizar(m, forzar = {}, porDefecto = {}) {
    const base = typeof m === 'string' ? { texto: m } : { ...m };
    if (!base.texto) return null;
    return { prioridad: 1, ...porDefecto, ...base, ...forzar };
  }

  const tiempoLectura = (msg, n) => msg.duracion ?? clamp(1.4 + n * 0.05, 2.2, 7.5);

  function pintar() {
    const hecho = actual.chars.slice(0, actual.n).join('');
    const resto = actual.chars.slice(actual.n).join('');
    // el texto que falta se escribe invisible: asi el globo ya tiene su tamano final
    txt.innerHTML = esc(hecho) + (resto ? `<span class="oculto">${esc(resto)}</span>` : '');
  }

  function medir() {
    ancho = el.offsetWidth || ancho;
    alto = el.offsetHeight || alto;
  }

  // ---------- posicion en pantalla ----------
  let ultimoCSS = '';
  function colocar() {
    anclaje(punto);
    punto.y += alturaExtra;
    camera.updateMatrixWorld();          // la camara se movio este frame: la proyeccion debe ser la actual
    punto.project(camera);

    const W = window.innerWidth;
    const H = window.innerHeight;
    // detras de la camara o fuera de pantalla: el globo se acopla abajo, en el centro
    const fuera = punto.z > 1 || Math.abs(punto.x) > 1.05 || punto.y > 1.05 || punto.y < -1.05;

    const x = fuera ? W / 2 : (punto.x * 0.5 + 0.5) * W;
    const y = fuera ? H - 96 : (-punto.y * 0.5 + 0.5) * H - 12;

    const cx = clamp(x, ancho / 2 + MARGEN, W - ancho / 2 - MARGEN);
    const cy = clamp(y, alto + MARGEN, H - MARGEN);
    const colaPx = clamp(x - cx, -(ancho / 2 - 24), ancho / 2 - 24);

    const css = `translate3d(${Math.round(cx)}px, ${Math.round(cy)}px, 0) translate(-50%, -100%)`;
    if (css !== ultimoCSS) { el.style.transform = css; ultimoCSS = css; }
    el.style.setProperty('--cola-x', `${Math.round(colaPx)}px`);
    el.classList.toggle('acoplada', fuera);
  }

  // ---------- mostrar / terminar ----------
  function mostrar(msg) {
    const chars = Array.from(msg.texto);          // Array.from: los emojis cuentan como 1 caracter
    actual = {
      msg,
      chars,
      n: reducido ? chars.length : 0,
      acum: 0,
      fase: reducido ? 'leyendo' : 'escribiendo',
      espera: tiempoLectura(msg, chars.length),
    };
    pintar();
    medir();
    sr.textContent = msg.texto;
    if (!pausado) {
      colocar();
      el.classList.add('visible');
    }
    if (alHablar) alHablar(msg);
  }

  function terminar() {
    const msg = actual.msg;
    actual = null;
    el.classList.remove('visible');
    hueco = pausaEntreMensajes;
    tVacio = 0;
    if (ocio) ocio.t = Math.max(ocio.t, 10);      // tras hablar, un respiro antes de la siguiente frase espontanea
    if (msg.alTerminar) msg.alTerminar();
  }

  function cortar() {
    actual = null;
    el.classList.remove('visible');
  }

  // ---------- API: decir ----------
  function decir(m, forzar = {}, porDefecto = {}) {
    const msg = normalizar(m, forzar, porDefecto);
    if (!msg) return false;

    // en pausa: lo importante espera su turno, lo ambiental se pierde
    if (pausado) {
      if (msg.prioridad === 0 || cola.length >= MAX_COLA) return false;
      cola.push(msg);
      return true;
    }
    if (!actual && !cola.length) { mostrar(msg); return true; }
    if (actual && msg.prioridad > actual.msg.prioridad) { cortar(); mostrar(msg); return true; }
    if (msg.prioridad === 0 || cola.length >= MAX_COLA) return false;
    cola.push(msg);
    return true;
  }

  function decirEvento(clave, opciones = {}) {
    const ev = catalogo[clave];
    if (!ev || !ev.variantes || !ev.variantes.length) return false;

    if (frios[clave] && reloj < frios[clave]) return false;
    if (vistos.has(clave) && ev.prob !== undefined && Math.random() > ev.prob) return false;

    let i = Math.floor(Math.random() * ev.variantes.length);
    if (ev.variantes.length > 1 && i === ultimaVariante[clave]) i = (i + 1) % ev.variantes.length;

    const prioridad = opciones.prioridad ?? ev.prioridad ?? 1;
    const ok = decir(ev.variantes[i], { prioridad });
    if (ok) {
      frios[clave] = reloj + (ev.enfriamiento ?? 30);
      vistos.add(clave);
      ultimaVariante[clave] = i;
    }
    return ok;
  }

  // Ejecuta fn cuando la nutria lleva un rato sin decir nada (y no queda nada en cola)
  function cuandoVacio(fn) { esperaVacio.push(fn); }

  // ---------- frases espontaneas ----------
  function iniciarOciosos({ lista, puede = () => true, cada = [28, 50], primero = 20 }) {
    ocio = { lista, puede, cada, t: primero };
  }
  function detenerOciosos() { ocio = null; }

  function lanzarOcio() {
    const lista = ocio.lista();
    if (!lista || !lista.length) return;
    // se evitan las ultimas frases dichas (como maximo 3, y siempre queda alguna disponible)
    const libres = lista.filter((f) => !recientes.includes(f));
    const pool = libres.length ? libres : lista;
    const frase = pool[Math.floor(Math.random() * pool.length)];
    recientes.push(frase);
    while (recientes.length > Math.min(3, lista.length - 1)) recientes.shift();
    decir(frase, { prioridad: 0 }, { expresion: 'charla' });
  }

  // ---------- pausa ----------
  function pausar(valor) {
    pausado = !!valor;
    if (pausado) {
      el.classList.remove('visible');
    } else if (actual) {
      colocar();
      el.classList.add('visible');
    }
  }

  function limpiar() {
    cola.length = 0;
    if (actual) cortar();
  }

  // ---------- bucle ----------
  function actualizar(delta) {
    reloj += delta;
    if (pausado) return;

    if (actual) {
      tVacio = 0;
      if (actual.fase === 'escribiendo') {
        actual.acum += delta * caracteresPorSegundo;
        const n = Math.min(actual.chars.length, Math.floor(actual.acum));
        if (n !== actual.n) { actual.n = n; pintar(); }
        if (n >= actual.chars.length) actual.fase = 'leyendo';
      } else {
        actual.espera -= delta;
        if (actual.espera <= 0) terminar();
      }
      if (actual) colocar();
      return;
    }

    if (cola.length) {
      hueco -= delta;
      if (hueco <= 0) mostrar(cola.shift());
      return;
    }

    tVacio += delta;
    if (esperaVacio.length && tVacio > PAUSA_VACIO) {
      esperaVacio.splice(0).forEach((fn) => fn());
    }
    if (ocio && ocio.puede()) {
      ocio.t -= delta;
      if (ocio.t <= 0) {
        ocio.t = azar(ocio.cada);
        lanzarOcio();
      }
    }
  }

  window.addEventListener('resize', () => { if (actual) medir(); });

  return {
    decir,
    decirEvento,
    cuandoVacio,
    iniciarOciosos,
    detenerOciosos,
    pausar,
    limpiar,
    actualizar,
    get hablando() { return !!actual; },
  };
}
