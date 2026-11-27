import './tutorial.css';
import { TUTORIAL } from './mensajes.js';

// =====================================================================
//  TUTORIAL EMERGENTE
//  Se abre solo despues de la intro. El texto esta en mensajes.js (TUTORIAL).
//
//  - Solo se abre solo la PRIMERA vez que alguien entra (se recuerda en el navegador).
//  - El boton ? (arriba a la derecha) lo vuelve a abrir cuando se quiera.
//  - Para verlo siempre mientras desarrollas: SOLO_PRIMERA_VEZ = false,
//    o entra con  ?tutorial  al final de la direccion (por ejemplo localhost:5173/?tutorial).
// =====================================================================
const SOLO_PRIMERA_VEZ = true;
const CLAVE = 'andreeby.tutorial.visto';

const leerVisto = () => { try { return localStorage.getItem(CLAVE) === '1'; } catch { return false; } };
const guardarVisto = () => { try { localStorage.setItem(CLAVE, '1'); } catch { /* modo privado: no se recuerda */ } };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

const SVG = (c) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c}</svg>`;

const ICONOS = {
  hola: SVG('<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2"/><circle cx="9" cy="10" r=".8"/><circle cx="15" cy="10" r=".8"/>'),
  mapa: SVG('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  mover: SVG('<path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),
  tocar: SVG('<path d="M5 3l14 7-6 2-2 6z"/>'),
  laptop: SVG('<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>'),
};

/**
 * onAbrir() / onCerrar(): para pausar la navegacion 3D mientras esta abierto.
 */
export function crearTutorial({ onAbrir, onCerrar } = {}) {
  const pasos = TUTORIAL.pasos;
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const forzado = new URLSearchParams(window.location.search).has('tutorial');

  // ---------- DOM ----------
  const modal = document.createElement('div');
  modal.className = 'tt';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', TUTORIAL.etiqueta);
  modal.innerHTML = `
    <div class="tt-tarjeta">
      <header class="tt-cabecera">
        <span class="tt-contador"></span>
        <button type="button" class="tt-omitir">${esc(TUTORIAL.omitir)}</button>
      </header>
      <div class="tt-cuerpo"></div>
      <div class="tt-puntos" aria-hidden="true">${pasos.map(() => '<i></i>').join('')}</div>
      <footer class="tt-pie">
        <button type="button" class="tt-btn tt-atras">${esc(TUTORIAL.atras)}</button>
        <button type="button" class="tt-btn tt-primario tt-sig"></button>
      </footer>
    </div>`;
  document.body.appendChild(modal);

  const ayuda = document.createElement('button');
  ayuda.type = 'button';
  ayuda.className = 'tt-ayuda';
  ayuda.hidden = true;
  ayuda.textContent = '?';
  ayuda.setAttribute('aria-label', `Ayuda: ${TUTORIAL.etiqueta}`);
  document.body.appendChild(ayuda);

  const $ = (sel) => modal.querySelector(sel);
  const cuerpo = $('.tt-cuerpo');
  const contador = $('.tt-contador');
  const puntos = [...modal.querySelectorAll('.tt-puntos i')];
  const btnOmitir = $('.tt-omitir');
  const btnAtras = $('.tt-atras');
  const btnSig = $('.tt-sig');

  let abierto = false;
  let i = 0;
  let temporizadorCierre = null;

  // ---------- contenido ----------
  function pintar() {
    const p = pasos[i];
    const ultimo = i === pasos.length - 1;

    const lista = p.lista
      ? `<dl class="tt-lista">${p.lista.map((l) => `<div><dt>${esc(l.clave)}</dt><dd>${esc(l.desc)}</dd></div>`).join('')}</dl>`
      : '';

    cuerpo.innerHTML = `
      <span class="tt-icono">${ICONOS[p.icono] || ''}</span>
      <h2 class="tt-titulo">${esc(p.titulo)}</h2>
      <p class="tt-texto">${esc(p.texto)}</p>
      ${lista}`;

    if (!reducido) {
      cuerpo.classList.remove('cambia');
      void cuerpo.offsetWidth;            // reinicia la animacion
      cuerpo.classList.add('cambia');
    }

    contador.textContent = `${i + 1} / ${pasos.length}`;
    puntos.forEach((d, n) => d.classList.toggle('on', n === i));
    btnAtras.disabled = i === 0;
    btnOmitir.hidden = ultimo;
    btnSig.textContent = ultimo ? TUTORIAL.entrar : TUTORIAL.siguiente;
  }

  const siguiente = () => { if (i < pasos.length - 1) { i++; pintar(); } else cerrar(); };
  const anterior = () => { if (i > 0) { i--; pintar(); } };

  // ---------- abrir / cerrar ----------
  function abrir() {
    if (abierto) return;
    abierto = true;
    clearTimeout(temporizadorCierre);
    i = 0;
    if (onAbrir) onAbrir();               // primero se detiene la navegacion (el teclado es solo del tutorial)

    pintar();
    modal.hidden = false;
    void modal.offsetWidth;
    modal.classList.add('abierto');
    btnSig.focus({ preventScroll: true });
  }

  function cerrar() {
    if (!abierto) return;
    abierto = false;
    guardarVisto();
    modal.classList.remove('abierto');
    temporizadorCierre = setTimeout(() => { if (!abierto) modal.hidden = true; }, 280);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (onCerrar) onCerrar();
  }

  btnSig.addEventListener('click', siguiente);
  btnAtras.addEventListener('click', anterior);
  btnOmitir.addEventListener('click', cerrar);
  ayuda.addEventListener('click', abrir);

  document.addEventListener('keydown', (e) => {
    if (!abierto) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); siguiente(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); anterior(); return; }
    if (e.key === 'Tab') {                 // el foco se queda dentro de la ventana
      const foco = [...modal.querySelectorAll('button')].filter((b) => !b.disabled && !b.hidden);
      if (!foco.length) return;
      const primero = foco[0];
      const ultimo = foco[foco.length - 1];
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    }
  });

  return {
    abrir,
    cerrar,
    estaAbierto: () => abierto,
    // true si NO hay que abrirlo solo (ya lo vio y no se esta forzando)
    yaVisto: () => SOLO_PRIMERA_VEZ && !forzado && leerVisto(),
    mostrarBoton() { ayuda.hidden = false; },
  };
}
