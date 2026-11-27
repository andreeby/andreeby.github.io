import './laptopModal.css';
import { FONDO_LAPTOP } from './fondoLaptop.js';
import { VISTAS, esc, urlSegura } from './vistasPortafolio.js';
import { logoY } from './logoY.js';

// =====================================================================
//  CONTENIDO DEL PORTAFOLIO
//  Cada entrada es un icono del escritorio.
//
//  - "Modelado 3D" y "Diseño gráfico" tienen su propia vista (`vista`) y su
//    contenido se escribe en src/data/portafolio.js.
//  - Las demas carpetas muestran tarjetas con su lista `items`:
//      { titulo: 'Mi proyecto', etiqueta: 'React · Node', descripcion: '...', url: 'https://...' }
//    (si no hay `url`, la tarjeta se muestra sin enlace)
// =====================================================================
const APPS = [
  {
    id: 'desarrollo',
    titulo: 'Desarrollo',
    icono: 'desarrollo',
    descripcion: 'Sistemas completos, aplicaciones web, dashboards, simuladores y pequeños experimentos.',
    vista: 'desarrollo',
    items: [],
  },
  {
    id: 'diseno',
    titulo: 'Diseño gráfico',
    icono: 'diseno',
    descripcion: 'Logotipos, branding, redes sociales, UI/UX, diseño web y papelería.',
    vista: 'diseno',
    items: [],
  },
  {
    id: 'modelado',
    titulo: 'Modelado 3D',
    icono: 'modelado',
    descripcion: 'Un espacio de aprendizaje y exploración creativa: modelos, herramientas y proceso.',
    vista: 'modelado',
    items: [],
  },
  {
    id: 'itch',
    titulo: 'Itch.io',
    icono: 'itch',
    descripcion: 'Juegos y proyectos publicados, con portada, capturas y enlace a su página.',
    vista: 'itch',
    items: [],
  },
  {
    id: 'sobre',
    titulo: 'Sobre Andreeby',
    icono: 'sobre',
    descripcion: 'Habilidades, tecnologías y forma de trabajar.',
    vista: 'sobre',
    items: [],
  },
  {
    id: 'contacto',
    titulo: 'Contacto',
    icono: 'contacto',
    descripcion: 'Para proyectos, colaboraciones o simplemente decir hola.',
    vista: 'contacto',
    items: [],
  },
];

const SVG = (contenido) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contenido}</svg>`;

const ICONOS = {
  desarrollo: SVG('<polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line x1="14" y1="5" x2="10" y2="19"/>'),
  diseno: SVG('<path d="M12 21l-6-9 6-9 6 9z"/><circle cx="12" cy="11" r="1.5"/><path d="M12 12.5V21"/>'),
  modelado: SVG('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/>'),
  itch: SVG('<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M8 11v4M6 13h4"/><circle cx="16" cy="12" r=".8"/><circle cx="18" cy="14" r=".8"/>'),
  sobre: logoY(),   // el logo Y (relleno, toma el color del texto)
  contacto: SVG('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
};

function tarjetaHTML(it) {
  const cuerpo = `
    <span class="lm-tarjeta-etiqueta">${esc(it.etiqueta || '')}</span>
    <strong class="lm-tarjeta-titulo">${esc(it.titulo)}</strong>
    <span class="lm-tarjeta-desc">${esc(it.descripcion || '')}</span>`;
  const url = urlSegura(it.url);   // solo https:// (o de tu propio sitio)
  return url
    ? `<a class="lm-tarjeta" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${cuerpo}</a>`
    : `<div class="lm-tarjeta">${cuerpo}</div>`;
}

/**
 * Modal con aspecto de laptop / sistema operativo.
 * onAbrir() / onCerrar(): para pausar la navegacion 3D y apagar el brillo de la pantalla.
 */
export function crearModalLaptop({ onAbrir, onCerrar } = {}) {
  const modal = document.createElement('div');
  modal.className = 'lm';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Portafolio de Andreeby');

  // Fondo de pantalla: el mismo que se ve en la laptop 3D (el CSS lo usa en .lm-pantalla)
  modal.style.setProperty('--lm-fondo', `url("${FONDO_LAPTOP}")`);

  modal.innerHTML = `
    <div class="lm-equipo">
      <button type="button" class="lm-cerrar" aria-label="Cerrar y volver a la habitación">×</button>
      <div class="lm-marco">
        <div class="lm-pantalla">
          <div class="lm-escritorio">
            ${logoY('lm-marca')}
            <div class="lm-iconos" role="list">
              ${APPS.map((a) => `
                <button type="button" class="lm-icono" role="listitem" data-app="${a.id}">
                  <span class="lm-icono-img">${ICONOS[a.icono]}</span>
                  <span class="lm-icono-txt">${esc(a.titulo)}</span>
                </button>`).join('')}
            </div>
            <section class="lm-ventana" hidden aria-live="polite"></section>
          </div>
          <footer class="lm-barra">
            <button type="button" class="lm-inicio" aria-label="Mostrar escritorio">${ICONOS.sobre}</button>
            <span class="lm-pildora" hidden></span>
            <span class="lm-barra-espacio"></span>
            <span class="lm-estado"><i></i>en línea</span>
            <time class="lm-reloj"></time>
          </footer>
          <div class="lm-boot" hidden>
            ${logoY('lm-boot-logo', '<defs><linearGradient id="lm-boot-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ff7ff"/><stop offset="1" stop-color="#2878bd"/></linearGradient></defs>')}
            <span class="lm-boot-nombre">andreeby<b>.os</b></span>
            <span class="lm-boot-barra"><i></i></span>
          </div>
        </div>
      </div>
      <div class="lm-base"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const $ = (sel) => modal.querySelector(sel);
  const btnCerrar = $('.lm-cerrar');
  const ventana = $('.lm-ventana');
  const pildora = $('.lm-pildora');
  const reloj = $('.lm-reloj');
  let boot = $('.lm-boot');
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let abierto = false;
  let appActual = null;
  let vistaActual = null;      // { limpiar(), escape() } de la vista que este abierta
  let primeraVez = true;
  let temporizadorReloj = null;
  let temporizadorCierre = null;
  let focoPrevio = null;

  // ---------- ventanas ----------
  function abrirApp(id) {
    const app = APPS.find((a) => a.id === id);
    if (!app) return;

    // si habia una vista abierta (por ejemplo el visor 3D), se libera antes de abrir otra
    if (vistaActual) { vistaActual.limpiar(); vistaActual = null; }

    appActual = id;
    ventana.innerHTML = `
      <header class="lm-ventana-barra">
        <span class="lm-ventana-icono">${ICONOS[app.icono]}</span>
        <span class="lm-ventana-titulo">${esc(app.titulo)}</span>
        <button type="button" class="lm-ventana-cerrar" aria-label="Cerrar ${esc(app.titulo)}">×</button>
      </header>
      <div class="lm-ventana-cuerpo">
        ${app.vista ? '' : `<p class="lm-desc">${esc(app.descripcion)}</p>`}
        <div class="lm-contenido"></div>
      </div>`;

    const contenido = ventana.querySelector('.lm-contenido');
    ventana.classList.toggle('ancha', !!app.vista);

    if (app.vista && VISTAS[app.vista]) {
      vistaActual = VISTAS[app.vista](contenido);
    } else {
      contenido.innerHTML = app.items.length
        ? `<div class="lm-rejilla">${app.items.map(tarjetaHTML).join('')}</div>`
        : `<div class="lm-vacio"><span>Esta carpeta aún está vacía</span><small>// pronto habrá algo aquí</small></div>`;
    }

    ventana.hidden = false;
    ventana.classList.remove('entrando');
    void ventana.offsetWidth;               // reinicia la animacion
    ventana.classList.add('entrando');
    ventana.querySelector('.lm-ventana-cerrar').addEventListener('click', cerrarApp);

    pildora.innerHTML = `${ICONOS[app.icono]}<span>${esc(app.titulo)}</span>`;
    pildora.hidden = false;
    modal.querySelectorAll('.lm-icono').forEach((b) => b.classList.toggle('activo', b.dataset.app === id));
  }

  function cerrarApp() {
    if (vistaActual) { vistaActual.limpiar(); vistaActual = null; }   // libera el visor 3D
    appActual = null;
    ventana.hidden = true;
    ventana.classList.remove('ancha');
    ventana.innerHTML = '';
    pildora.hidden = true;
    modal.querySelectorAll('.lm-icono').forEach((b) => b.classList.remove('activo'));
  }

  modal.querySelectorAll('.lm-icono').forEach((b) => b.addEventListener('click', () => abrirApp(b.dataset.app)));
  $('.lm-inicio').addEventListener('click', cerrarApp);

  // ---------- reloj ----------
  const actualizarReloj = () => {
    const ahora = new Date();
    reloj.textContent = ahora.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    reloj.dateTime = ahora.toISOString();
  };

  // ---------- abrir / cerrar el modal ----------
  function abrir() {
    if (abierto) return;
    abierto = true;
    clearTimeout(temporizadorCierre);
    focoPrevio = document.activeElement;
    cerrarApp();

    if (primeraVez && !reducido) {
      boot.hidden = false;
      boot.classList.remove('fuera');
      const clon = boot.cloneNode(true);    // reinicia las animaciones CSS
      boot.replaceWith(clon);
      boot = clon;
      setTimeout(() => clon.classList.add('fuera'), 1500);
      setTimeout(() => { clon.hidden = true; }, 2100);
    } else {
      boot.hidden = true;
    }
    primeraVez = false;

    modal.hidden = false;
    void modal.offsetWidth;
    modal.classList.add('abierto');

    actualizarReloj();
    temporizadorReloj = setInterval(actualizarReloj, 10000);
    btnCerrar.focus({ preventScroll: true });
    if (onAbrir) onAbrir();
  }

  function cerrar() {
    if (!abierto) return;
    abierto = false;
    modal.classList.remove('abierto');
    clearInterval(temporizadorReloj);
    temporizadorCierre = setTimeout(() => {
      if (!abierto) {
        modal.hidden = true;
        cerrarApp();                        // con el modal oculto, el visor 3D deja de gastar GPU
      }
    }, 420);
    if (focoPrevio && focoPrevio.blur) focoPrevio.blur();
    if (onCerrar) onCerrar();
  }

  btnCerrar.addEventListener('click', cerrar);
  modal.addEventListener('pointerdown', (e) => {
    if (e.target === modal) cerrar();       // clic en el fondo oscuro
  });

  document.addEventListener('keydown', (e) => {
    if (!abierto) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      // 1) dentro de un visor: vuelve a la lista  2) cierra la ventana  3) cierra el modal
      if (vistaActual && vistaActual.escape && vistaActual.escape()) return;
      if (appActual) cerrarApp(); else cerrar();
      return;
    }
    if (e.key === 'Tab') {                          // el foco se queda dentro del modal
      const foco = [...modal.querySelectorAll('button, a[href], input:not(.vp-trampa), textarea')].filter((el) => !el.closest('[hidden]') && !el.disabled);
      if (!foco.length) return;
      const primero = foco[0];
      const ultimo = foco[foco.length - 1];
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    }
  });

  return { abrir, cerrar, estaAbierto: () => abierto };
}