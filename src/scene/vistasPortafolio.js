import './vistasPortafolio.css';
import { crearVisorHolograma } from './visorHolograma.js';
import { logoY } from './logoY.js';
import { MODELOS, ORIGENES, DISENO, PERFIL, ITCH, PROYECTOS_DESARROLLO, CONTACTO } from '../data/portafolio.js';

// =====================================================================
//  Utilidades (tambien las usa laptopModal.js)
// =====================================================================
export const esc = (t = '') =>
  String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Enlaces: solo https:// (o de tu propio sitio). Bloquea javascript:, data:, etc.
export function urlSegura(url = '') {
  try {
    const u = new URL(String(url), window.location.origin);
    return u.protocol === 'https:' || u.origin === window.location.origin ? u.href : '';
  } catch {
    return '';
  }
}

// Imagenes y modelos: solo de tu propio sitio (carpeta public)
export function rutaLocal(src = '') {
  try {
    const u = new URL(String(src), window.location.origin);
    return u.origin === window.location.origin ? u.pathname + u.search : '';
  } catch {
    return '';
  }
}

const HEX = /^#[0-9a-f]{3,8}$/i;
const RATIO = /^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/;
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Colores y proporciones llegan por data-*; se aplican con JS (sin atributos style en el HTML)
function aplicarEstilos(raiz) {
  raiz.querySelectorAll('[data-acento]').forEach((el) => {
    if (HEX.test(el.dataset.acento)) el.style.setProperty('--acento', el.dataset.acento);
  });
  raiz.querySelectorAll('[data-fondo]').forEach((el) => {
    if (HEX.test(el.dataset.fondo)) el.style.background = el.dataset.fondo;
  });
  raiz.querySelectorAll('[data-ratio]').forEach((el) => {
    if (RATIO.test(el.dataset.ratio)) el.style.aspectRatio = el.dataset.ratio;
  });
}

const ICONO_CUBO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/></svg>';
const MARCA_Y = logoY();   // logo Y relleno (mismo que la pantalla de carga)

const tags = (lista = []) => lista.map((t) => `<span class="vp-tag">${esc(t)}</span>`).join('');

const vacio = (texto) =>
  `<div class="lm-vacio"><span>${esc(texto)}</span><small>// pronto habrá más</small></div>`;

// =====================================================================
//  MODELADO 3D
// =====================================================================
function origenHTML(m) {
  if (m.origen === 'ia') {
    const ia = m.ia || {};
    return `
      <div class="vp-bloque">
        <span class="vp-etq-seccion">Origen</span>
        <p class="vp-texto">Generado con IA${ia.herramienta ? ` (${esc(ia.herramienta)})` : ''} y editado por mí.</p>
        ${ia.edicion ? `<p class="vp-texto"><b>Mi edición:</b> ${esc(ia.edicion)}</p>` : ''}
      </div>`;
  }
  if (m.origen === 'remix') {
    const r = m.remix || {};
    const url = urlSegura(r.url);
    const nombre = esc(r.titulo || 'modelo original');
    const enlace = url
      ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${nombre}</a>`
      : `<b>${nombre}</b>`;
    return `
      <div class="vp-bloque">
        <span class="vp-etq-seccion">Crédito</span>
        <p class="vp-texto">Basado en ${enlace}${r.autor ? ` de <b>${esc(r.autor)}</b>` : ''}.</p>
        ${r.licencia ? `<p class="vp-texto">Licencia: <b>${esc(r.licencia)}</b></p>` : ''}
        ${r.cambios ? `<p class="vp-texto"><b>Lo que modifiqué:</b> ${esc(r.cambios)}</p>` : ''}
      </div>`;
  }
  return `
    <div class="vp-bloque">
      <span class="vp-etq-seccion">Origen</span>
      <p class="vp-texto">Modelado desde cero por mí.</p>
    </div>`;
}

const num = (n) => Number(n).toLocaleString('es-ES');
const dato = (etq, valor) => `<div class="vp-dato"><span>${esc(etq)}</span><b>${esc(valor)}</b></div>`;

// Datos medidos directamente del .glb una vez cargado
function datosHTML(i) {
  const filas = [dato('Triángulos', num(i.triangulos)), dato('Vértices', num(i.vertices)), dato('Mallas', num(i.mallas))];
  if (i.animaciones && i.animaciones.length) {
    const mayor = Math.max(...i.animaciones.map((a) => a.duracion));
    filas.push(dato('Animaciones', `${i.animaciones.length} · hasta ${mayor.toFixed(1)} s`));
  }
  return filas.join('');
}

function montarModelado(cuerpo) {
  let filtro = 'todos';
  let enDetalle = false;
  let visor = null;

  const raiz = document.createElement('div');
  raiz.className = 'vp';
  cuerpo.appendChild(raiz);

  const origenDe = (m) => ORIGENES[m.origen] || ORIGENES.propio;

  function destruirVisor() {
    if (visor) { visor.destruir(); visor = null; }
  }

  // ---------- lista ----------
  function lista() {
    destruirVisor();
    enDetalle = false;

    const items = filtro === 'todos' ? MODELOS : MODELOS.filter((m) => (m.origen || 'propio') === filtro);
    const cuenta = (o) => MODELOS.filter((m) => (m.origen || 'propio') === o).length;

    const chip = (id, texto, n, color) => `
      <button type="button" class="vp-chip${filtro === id ? ' activo' : ''}" data-f="${esc(id)}"
        aria-pressed="${filtro === id}"${color ? ` data-acento="${esc(color)}"` : ''}>
        ${esc(texto)} <small>${n}</small>
      </button>`;

    const tarjeta = (m) => {
      const o = origenDe(m);
      const mini = rutaLocal(m.miniatura);
      return `
        <button type="button" class="vp-tarjeta vp-modelo" data-id="${esc(m.id)}" data-acento="${esc(o.color)}">
          <span class="vp-portada vp-portada-modelo">
            ${mini
              ? `<img src="${esc(mini)}" alt="" loading="lazy" decoding="async">`
              : `<span class="vp-placeholder">${ICONO_CUBO}</span>`}
            <span class="vp-insignia">${esc(o.etiqueta)}</span>
          </span>
          <span class="vp-pie">
            <strong class="vp-titulo">${esc(m.titulo)}</strong>
            <span class="vp-tags">${tags(m.herramientas)}</span>
            <span class="vp-ver">Ver en 3D →</span>
          </span>
        </button>`;
    };

    raiz.innerHTML = `
      <p class="vp-intro">Un espacio de aprendizaje y exploración. Cada modelo indica de dónde viene:
        hecho por mí, generado con IA y editado por mí, o remix de otro artista. Ábrelos y gíralos 360°.</p>
      <div class="vp-filtros" role="group" aria-label="Filtrar por origen">
        ${chip('todos', 'Todos', MODELOS.length)}
        ${Object.entries(ORIGENES).map(([id, o]) => chip(id, o.etiqueta, cuenta(id), o.color)).join('')}
      </div>
      ${items.length
        ? `<div class="vp-rejilla">${items.map(tarjeta).join('')}</div>`
        : vacio('Aún no hay modelos en esta categoría')}`;

    aplicarEstilos(raiz);
    raiz.querySelectorAll('.vp-chip').forEach((b) =>
      b.addEventListener('click', () => { filtro = b.dataset.f; lista(); })
    );
    raiz.querySelectorAll('.vp-modelo').forEach((b) =>
      b.addEventListener('click', () => detalle(b.dataset.id))
    );
  }

  // ---------- detalle con visor ----------
  function detalle(id) {
    const m = MODELOS.find((x) => x.id === id);
    if (!m) return;
    destruirVisor();
    enDetalle = true;
    const o = origenDe(m);

    raiz.innerHTML = `
      <div class="vp-detalle" data-acento="${esc(o.color)}">
        <div class="vp-cabecera">
          <button type="button" class="vp-volver">← Volver</button>
          <span class="vp-insignia vp-insignia-fija">${esc(o.etiqueta)}</span>
        </div>
        <div class="vp-detalle-cuerpo">
          <div class="vh-escena">
            <div class="vh-lienzo"></div>
            <div class="vh-hud">
              <div class="vh-modos" role="group" aria-label="Modo de visualización">
                <button type="button" class="vh-modo activo" data-modo="holo">Holograma</button>
                <button type="button" class="vh-modo" data-modo="real">Real</button>
                <button type="button" class="vh-modo" data-modo="malla">Malla</button>
              </div>
              <button type="button" class="vh-reiniciar" aria-label="Reiniciar cámara" title="Reiniciar cámara">⟲</button>
            </div>
            <p class="vh-ayuda">Arrastra para girar 360° · rueda o pellizco para acercar</p>
            <div class="vh-estado" role="status"><span class="vh-estado-txt">Cargando modelo…</span> <span class="vh-pct"></span></div>
          </div>
          <aside class="vp-info">
            <h3 class="vp-info-titulo">${esc(m.titulo)}</h3>
            ${m.descripcion ? `<p class="vp-texto">${esc(m.descripcion)}</p>` : ''}
            ${origenHTML(m)}
            ${m.herramientas && m.herramientas.length
              ? `<div class="vp-bloque"><span class="vp-etq-seccion">Herramientas</span><div class="vp-tags">${tags(m.herramientas)}</div></div>`
              : ''}
            <div class="vp-stats">${m.triangulos ? dato('Triángulos', num(m.triangulos)) : ''}</div>
            ${m.proceso
              ? `<div class="vp-bloque"><span class="vp-etq-seccion">Proceso</span><p class="vp-texto">${esc(m.proceso)}</p></div>`
              : ''}
          </aside>
        </div>
      </div>`;

    aplicarEstilos(raiz);
    raiz.querySelector('.vp-volver').addEventListener('click', lista);
    raiz.querySelector('.vp-volver').focus({ preventScroll: true });

    const estado = raiz.querySelector('.vh-estado');
    const estadoTxt = raiz.querySelector('.vh-estado-txt');
    const pct = raiz.querySelector('.vh-pct');

    visor = crearVisorHolograma({
      contenedor: raiz.querySelector('.vh-lienzo'),
      archivo: rutaLocal(m.archivo) || null,
      demo: m.demo || null,
      onProgreso: (p) => { pct.textContent = p == null ? '' : `${Math.round(p)}%`; },
      onListo: (info) => {
        estado.hidden = true;
        const caja = raiz.querySelector('.vp-stats');
        if (info && caja) caja.innerHTML = datosHTML(info);   // el conteo real reemplaza al manual
      },
      onError: (err) => {
        console.error('Error al cargar el modelo:', m.archivo, err);
        estado.hidden = false;
        estadoTxt.textContent = 'No se pudo cargar este modelo.';
        pct.textContent = '';
      },
    });

    raiz.querySelectorAll('.vh-modo').forEach((b) =>
      b.addEventListener('click', () => {
        raiz.querySelectorAll('.vh-modo').forEach((x) => x.classList.toggle('activo', x === b));
        if (visor) visor.setModo(b.dataset.modo);
      })
    );
    raiz.querySelector('.vh-reiniciar').addEventListener('click', () => { if (visor) visor.reiniciarCamara(); });
  }

  lista();

  return {
    // Esc: dentro del visor vuelve a la lista (y no cierra la ventana)
    escape() {
      if (enDetalle) { lista(); return true; }
      return false;
    },
    limpiar() {
      destruirVisor();
      raiz.remove();
    },
  };
}

// =====================================================================
//  DISEÑO GRAFICO
// =====================================================================
function montarDiseno(cuerpo) {
  let filtro = 'todos';       // tipo de pieza: todos | identidades | posts | ...
  let empresa = 'todas';      // empresa / cliente: todas | nombre
  let abierto = null;   // { p, i }
  let onTecla = null;

  const raiz = document.createElement('div');
  raiz.className = 'vp';
  cuerpo.appendChild(raiz);

  const categoria = (id) => DISENO.categorias.find((c) => c.id === id) || { etiqueta: id, color: '#35c7f4' };

  function quitarTeclado() {
    if (onTecla) { document.removeEventListener('keydown', onTecla); onTecla = null; }
  }

  // ---------- agrupar por empresa y por tipo ----------
  const SIN_CLIENTE = 'Proyectos propios';
  const empresaDe = (p) => String(p.cliente || '').trim() || SIN_CLIENTE;

  // ---------- lista ----------
  function lista() {
    quitarTeclado();
    abierto = null;

    const todos = DISENO.proyectos;
    const cuentaTipo = (id) => todos.filter((p) => p.categoria === id).length;

    // 1) filtro por tipo
    const porTipo = filtro === 'todos' ? todos : todos.filter((p) => p.categoria === filtro);

    // 2) empresas presentes (en el orden en que aparecen en portafolio.js; "propios" al final)
    const empresas = [];
    porTipo.forEach((p) => { const e = empresaDe(p); if (!empresas.includes(e)) empresas.push(e); });
    empresas.sort((a, b) => (a === SIN_CLIENTE) - (b === SIN_CLIENTE));
    if (empresa !== 'todas' && !empresas.includes(empresa)) empresa = 'todas';
    const cuentaEmpresa = (e) => porTipo.filter((p) => empresaDe(p) === e).length;

    const visibles = empresa === 'todas' ? empresas : [empresa];
    const total = visibles.reduce((s, e) => s + cuentaEmpresa(e), 0);

    const chip = (atributo, id, texto, n, color, activo) => `
      <button type="button" class="vp-chip${activo ? ' activo' : ''}" ${atributo}="${esc(id)}"
        aria-pressed="${activo}"${color ? ` data-acento="${esc(color)}"` : ''}>
        ${esc(texto)} <small>${n}</small>
      </button>`;

    const tarjeta = (p) => {
      const c = categoria(p.categoria);
      const portada = p.imagenes && p.imagenes[0];
      const src = portada ? rutaLocal(portada.src) : '';
      const n = p.imagenes ? p.imagenes.length : 0;
      return `
        <button type="button" class="vp-tarjeta vp-pieza vp-pieza-${esc(p.categoria)}" data-id="${esc(p.id)}" data-acento="${esc(c.color)}">
          <span class="vp-portada"${p.ratio ? ` data-ratio="${esc(p.ratio)}"` : ''}>
            ${src
              ? `<img src="${esc(src)}" alt="${esc((portada && portada.alt) || p.titulo)}" loading="lazy" decoding="async">`
              : `<span class="vp-placeholder">${MARCA_Y}</span>`}
          </span>
          <span class="vp-pie">
            <strong class="vp-titulo">${esc(p.titulo)}</strong>
            <span class="vp-sub">${esc(c.etiqueta)}${n > 1 ? ` · ${n} imágenes` : ''}</span>
          </span>
        </button>`;
    };

    // Un bloque por empresa; dentro, un subgrupo por tipo (Identidades, Posts...)
    const bloqueEmpresa = (nombre) => {
      const piezas = porTipo.filter((p) => empresaDe(p) === nombre);
      const grupos = DISENO.categorias
        .map((c) => ({ c, piezas: piezas.filter((p) => p.categoria === c.id) }))
        .filter((g) => g.piezas.length);
      const conocidas = DISENO.categorias.map((c) => c.id);
      const otras = piezas.filter((p) => !conocidas.includes(p.categoria));
      if (otras.length) grupos.push({ c: { id: 'otros', etiqueta: 'Otros', color: '#35c7f4' }, piezas: otras });

      const subtitulos = filtro === 'todos';   // con un tipo elegido, el subtitulo sobra
      return `
        <section class="vp-empresa" aria-label="${esc(nombre)}">
          <header class="vp-empresa-cab">
            <h4 class="vp-empresa-nombre">${esc(nombre)}</h4>
            <span class="vp-empresa-n">${piezas.length} ${piezas.length === 1 ? 'pieza' : 'piezas'}</span>
          </header>
          ${grupos.map((g) => `
            <div class="vp-tipo">
              ${subtitulos
                ? `<h5 class="vp-tipo-titulo" data-acento="${esc(g.c.color)}">${esc(g.c.etiqueta)} <small>${g.piezas.length}</small></h5>`
                : ''}
              <div class="vp-rejilla vp-rejilla-diseno">${g.piezas.map(tarjeta).join('')}</div>
            </div>`).join('')}
        </section>`;
    };

    raiz.innerHTML = `
      <p class="vp-intro">Trabajos organizados por empresa y por tipo: identidades visuales, posts e ilustraciones. Haz clic en una pieza para verla en grande.</p>

      <div class="vp-filtros-grupo">
        <div class="vp-filtros" role="group" aria-label="Filtrar por tipo">
          <span class="vp-filtros-etq">Tipo</span>
          ${chip('data-f', 'todos', 'Todo', todos.length, '', filtro === 'todos')}
          ${DISENO.categorias.map((c) => chip('data-f', c.id, c.etiqueta, cuentaTipo(c.id), c.color, filtro === c.id)).join('')}
        </div>
        ${empresas.length > 1
          ? `<div class="vp-filtros" role="group" aria-label="Filtrar por empresa">
              <span class="vp-filtros-etq">Empresa</span>
              ${chip('data-e', 'todas', 'Todas', porTipo.length, '', empresa === 'todas')}
              ${empresas.map((e) => chip('data-e', e, e, cuentaEmpresa(e), '', empresa === e)).join('')}
            </div>`
          : ''}
      </div>

      ${total
        ? visibles.map(bloqueEmpresa).join('')
        : vacio('Aún no hay piezas en esta categoría')}`;

    aplicarEstilos(raiz);
    raiz.querySelectorAll('.vp-chip[data-f]').forEach((b) =>
      b.addEventListener('click', () => { filtro = b.dataset.f; lista(); })
    );
    raiz.querySelectorAll('.vp-chip[data-e]').forEach((b) =>
      b.addEventListener('click', () => { empresa = b.dataset.e; lista(); })
    );
    raiz.querySelectorAll('.vp-pieza').forEach((b) =>
      b.addEventListener('click', () => abrir(b.dataset.id))
    );
  }

  // ---------- pieza en grande ----------
  function abrir(id) {
    const p = DISENO.proyectos.find((x) => x.id === id);
    if (!p) return;
    abierto = { p, i: 0 };
    const c = categoria(p.categoria);
    const imgs = p.imagenes || [];
    const varias = imgs.length > 1;

    const meta = [p.cliente, p.anio].filter(Boolean).map(esc).join(' · ');
    const paleta = (p.paleta || []).filter((h) => HEX.test(h));

    raiz.innerHTML = `
      <div class="vp-detalle vp-lightbox" data-acento="${esc(c.color)}">
        <div class="vp-cabecera">
          <button type="button" class="vp-volver">← Volver</button>
          <span class="vp-insignia vp-insignia-fija">${esc(c.etiqueta)}</span>
          <span class="vp-contador" aria-live="polite"></span>
        </div>

        <div class="vp-visor-img">
          ${varias ? '<button type="button" class="vp-nav" data-dir="-1" aria-label="Imagen anterior">‹</button>' : '<span></span>'}
          <figure class="vp-marco-holo">
            <img class="vp-img-grande" alt="" decoding="async">
            <span class="vp-placeholder vp-placeholder-grande" hidden>${MARCA_Y}<small>Imagen pendiente</small></span>
          </figure>
          ${varias ? '<button type="button" class="vp-nav" data-dir="1" aria-label="Imagen siguiente">›</button>' : '<span></span>'}
        </div>

        ${varias
          ? `<div class="vp-tira" role="group" aria-label="Imágenes del proyecto">${imgs.map((im, k) => {
              const s = rutaLocal(im.src);
              return `<button type="button" class="vp-mini" data-i="${k}" aria-label="Ver imagen ${k + 1}">${s ? `<img src="${esc(s)}" alt="" loading="lazy" decoding="async">` : ''}</button>`;
            }).join('')}</div>`
          : ''}

        <div class="vp-info-pieza">
          <h3 class="vp-info-titulo">${esc(p.titulo)}</h3>
          ${meta ? `<p class="vp-meta">${meta}</p>` : ''}
          ${p.descripcion ? `<p class="vp-texto">${esc(p.descripcion)}</p>` : ''}
          ${p.etiquetas && p.etiquetas.length ? `<div class="vp-tags">${tags(p.etiquetas)}</div>` : ''}
          ${paleta.length
            ? `<div class="vp-bloque"><span class="vp-etq-seccion">Paleta</span>
                <div class="vp-paleta">${paleta.map((h) => `<span class="vp-muestra"><i data-fondo="${esc(h)}"></i><code>${esc(h)}</code></span>`).join('')}</div></div>`
            : ''}
        </div>
      </div>`;

    aplicarEstilos(raiz);

    const img = raiz.querySelector('.vp-img-grande');
    const falta = raiz.querySelector('.vp-placeholder-grande');
    const contador = raiz.querySelector('.vp-contador');
    const minis = [...raiz.querySelectorAll('.vp-mini')];

    function mostrar(k) {
      if (!imgs.length) {
        img.hidden = true;
        falta.hidden = false;
        contador.textContent = '';
        return;
      }
      abierto.i = (k + imgs.length) % imgs.length;
      const im = imgs[abierto.i];
      const s = rutaLocal(im.src);
      img.hidden = !s;
      falta.hidden = !!s;
      if (s) { img.src = s; img.alt = im.alt || p.titulo; }
      contador.textContent = varias ? `${abierto.i + 1} / ${imgs.length}` : '';
      minis.forEach((b, j) => b.classList.toggle('activo', j === abierto.i));
    }
    mostrar(0);

    raiz.querySelector('.vp-volver').addEventListener('click', lista);
    raiz.querySelector('.vp-volver').focus({ preventScroll: true });
    raiz.querySelectorAll('.vp-nav').forEach((b) =>
      b.addEventListener('click', () => mostrar(abierto.i + Number(b.dataset.dir)))
    );
    minis.forEach((b) => b.addEventListener('click', () => mostrar(Number(b.dataset.i))));

    quitarTeclado();
    onTecla = (e) => {
      if (!abierto || !varias) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(abierto.i + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(abierto.i - 1); }
    };
    document.addEventListener('keydown', onTecla);

    // inclinacion 3D suave al mover el mouse (efecto holograma)
    const marco = raiz.querySelector('.vp-marco-holo');
    if (marco && !reducido) {
      marco.addEventListener('pointermove', (e) => {
        const r = marco.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        marco.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`);
        marco.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
      });
      marco.addEventListener('pointerleave', () => {
        marco.style.setProperty('--ry', '0deg');
        marco.style.setProperty('--rx', '0deg');
      });
    }
  }

  lista();

  return {
    escape() {
      if (abierto) { lista(); return true; }
      return false;
    },
    limpiar() {
      quitarTeclado();
      raiz.remove();
    },
  };
}

// =====================================================================
//  SOBRE MI  (solo habilidades; los datos viven en PERFIL)
// =====================================================================
const NIVELES = { 1: 'Básico', 2: 'Intermedio', 3: 'Avanzado' };

function montarSobre(cuerpo) {
  const raiz = document.createElement('div');
  raiz.className = 'vp vp-sobre';
  cuerpo.appendChild(raiz);

  const habilidad = (h) => {
    const nivel = Math.min(3, Math.max(1, h.nivel || 1));
    const texto = h.enFormacion ? `${NIVELES[nivel]} · en formación` : NIVELES[nivel];
    return `
      <li class="vp-hab">
        <span class="vp-hab-nombre">${esc(h.nombre)}</span>
        <span class="vp-nivel" role="img" aria-label="${esc(texto)}">
          ${[1, 2, 3].map((n) => `<i${n <= nivel ? ' class="on"' : ''}></i>`).join('')}
        </span>
        <small class="vp-hab-txt">${esc(texto)}</small>
      </li>`;
  };

  const grupo = (g) => `
    <section class="vp-grupo" data-acento="${esc(g.color)}">
      <h4 class="vp-etq-seccion">${esc(g.titulo)}</h4>
      <ul class="vp-habs">${g.habilidades.map(habilidad).join('')}</ul>
    </section>`;

  raiz.innerHTML = `
    <header class="vp-perfil">
      <span class="vp-avatar" aria-hidden="true">${MARCA_Y}</span>
      <div>
        <h3 class="vp-info-titulo">${esc(PERFIL.nombre)}</h3>
        <p class="vp-meta">${esc(PERFIL.datos)}</p>
        <p class="vp-sub">${esc(PERFIL.titular)}</p>
      </div>
    </header>
    <p class="vp-texto vp-resumen">${esc(PERFIL.resumen)}</p>

    <div class="vp-bloque">
      <span class="vp-etq-seccion">Lo que hago</span>
      <ul class="vp-lista">${PERFIL.hago.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </div>

    <div class="vp-grupos">${PERFIL.grupos.map(grupo).join('')}</div>

    <div class="vp-bloque">
      <span class="vp-etq-seccion">Aptitudes</span>
      <div class="vp-tags">${tags(PERFIL.aptitudes)}</div>
    </div>

    <div class="vp-bloque">
      <span class="vp-etq-seccion">Idiomas</span>
      <div class="vp-tags">${PERFIL.idiomas.map((i) => `<span class="vp-tag">${esc(i.nombre)} · ${esc(i.nivel)}</span>`).join('')}</div>
    </div>`;

  aplicarEstilos(raiz);

  return {
    escape() { return false; },
    limpiar() { raiz.remove(); },
  };
}

// =====================================================================
//  ITCH.IO  (ficha del juego + "Probar aqui" con el simulador embebido)
// =====================================================================
const HOST_ITCH = /(^|\.)itch\.(io|zone)$/i;

// Solo se incrusta contenido https de itch.io / itch.zone
function embedSeguro(url = '') {
  const u = urlSegura(url);
  if (!u) return '';
  try {
    return HOST_ITCH.test(new URL(u).hostname) ? u : '';
  } catch {
    return '';
  }
}

function montarItch(cuerpo) {
  const raiz = document.createElement('div');
  raiz.className = 'vp vp-itch-lista';
  cuerpo.appendChild(raiz);

  const activos = new Map();   // id -> funcion que cierra el juego de ese proyecto

  function ficha(p) {
    const color = HEX.test(p.color || '') ? p.color : '#35c7f4';
    const portada = rutaLocal(p.portada);
    const capturas = (p.capturas || []).filter((c) => rutaLocal(c.src));
    const imgs = [...(portada ? [{ src: portada, alt: `Portada de ${p.titulo}` }] : []), ...capturas];
    const enlace = urlSegura(p.url);
    const embed = embedSeguro(p.embed);

    return `
      <article class="vp-itch" data-id="${esc(p.id)}" data-acento="${esc(color)}">
        <div class="vp-cabecera">
          <span class="vp-insignia vp-insignia-fija">${esc(p.tipo || 'Proyecto')}</span>
          <span class="vp-contador vp-itch-contador" aria-live="polite"></span>
        </div>

        <div class="vp-detalle-cuerpo">
          <div class="vp-itch-escena">
            <div class="vp-itch-pantalla" data-ratio="${esc(p.ratio || '16/10')}">
              <img class="vp-itch-img" alt="" decoding="async" hidden>
              <span class="vp-placeholder vp-itch-vacio">${MARCA_Y}<small>${imgs.length ? '' : 'Capturas pendientes'}</small></span>
              <div class="vp-itch-juego" hidden>
                <div class="vh-estado vp-itch-cargando" role="status"><span>Cargando simulador…</span></div>
              </div>
            </div>
            ${imgs.length > 1
              ? `<div class="vp-tira" role="group" aria-label="Capturas de ${esc(p.titulo)}">${imgs.map((im, k) =>
                  `<button type="button" class="vp-mini" data-i="${k}" aria-label="Ver imagen ${k + 1}"><img src="${esc(rutaLocal(im.src))}" alt="" loading="lazy" decoding="async"></button>`
                ).join('')}</div>`
              : ''}
          </div>

          <aside class="vp-info">
            <h3 class="vp-info-titulo">${esc(p.titulo)}</h3>
            ${p.descripcion ? `<p class="vp-texto">${esc(p.descripcion)}</p>` : ''}
            ${p.caracteristicas && p.caracteristicas.length
              ? `<ul class="vp-lista">${p.caracteristicas.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
            ${p.herramientas && p.herramientas.length
              ? `<div class="vp-bloque"><span class="vp-etq-seccion">Hecho con</span><div class="vp-tags">${tags(p.herramientas)}</div></div>` : ''}
            <div class="vp-acciones">
              ${embed ? '<button type="button" class="vp-boton vp-boton-primario vp-jugar">▶ Probar aquí</button>' : ''}
              ${enlace ? `<a class="vp-boton" href="${esc(enlace)}" target="_blank" rel="noopener noreferrer">Abrir en itch.io ↗</a>` : ''}
            </div>
            ${embed ? '<p class="vp-nota">Si se ve pequeño o no responde, ábrelo en itch.io.</p>' : ''}
          </aside>
        </div>
      </article>`;
  }

  function activar(art, p) {
    const color = HEX.test(p.color || '') ? p.color : '#35c7f4';
    const imgs = [
      ...(rutaLocal(p.portada) ? [{ src: rutaLocal(p.portada), alt: `Portada de ${p.titulo}` }] : []),
      ...(p.capturas || []).filter((c) => rutaLocal(c.src)).map((c) => ({ src: rutaLocal(c.src), alt: c.alt || p.titulo })),
    ];
    const img = art.querySelector('.vp-itch-img');
    const vacio = art.querySelector('.vp-itch-vacio');
    const contador = art.querySelector('.vp-itch-contador');
    const minis = [...art.querySelectorAll('.vp-mini')];
    const juego = art.querySelector('.vp-itch-juego');
    const cargando = art.querySelector('.vp-itch-cargando');
    const btn = art.querySelector('.vp-jugar');
    let i = 0;

    function mostrar(k) {
      if (!imgs.length) return;
      i = (k + imgs.length) % imgs.length;
      img.src = imgs[i].src;
      img.alt = imgs[i].alt;
      img.hidden = false;
      vacio.hidden = true;
      contador.textContent = imgs.length > 1 ? `${i + 1} / ${imgs.length}` : '';
      minis.forEach((b, j) => b.classList.toggle('activo', j === i));
    }
    mostrar(0);
    minis.forEach((b) => b.addEventListener('click', () => { cerrarJuego(); mostrar(Number(b.dataset.i)); }));

    // ----- simulador embebido -----
    let frame = null;

    function cerrarJuego() {
      if (!frame) return;
      frame.src = 'about:blank';          // detiene el juego y libera la GPU
      frame.remove();
      frame = null;
      juego.hidden = true;
      cargando.hidden = false;
      img.hidden = !imgs.length;
      vacio.hidden = !!imgs.length;
      if (btn) btn.textContent = '▶ Probar aquí';
      activos.delete(p.id);
    }

    function abrirJuego() {
      const url = embedSeguro(p.embed);
      if (!url || frame) return;
      frame = document.createElement('iframe');
      frame.className = 'vp-itch-frame';
      frame.title = `Simulador ${p.titulo}`;
      frame.src = url;
      frame.allow = 'fullscreen; autoplay; gyroscope; accelerometer';
      frame.allowFullscreen = true;
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen allow-popups');
      frame.referrerPolicy = 'no-referrer';
      frame.addEventListener('load', () => { cargando.hidden = true; });
      juego.appendChild(frame);
      juego.hidden = false;
      img.hidden = true;
      vacio.hidden = true;
      if (btn) btn.textContent = '✕ Cerrar simulador';
      activos.set(p.id, cerrarJuego);
    }

    if (btn) btn.addEventListener('click', () => (frame ? cerrarJuego() : abrirJuego()));
    art.style.setProperty('--acento', color);
  }

  raiz.innerHTML = `
    <p class="vp-intro">Proyectos publicados en itch.io. Puedes probarlos aquí mismo o abrirlos en su página.</p>
    ${ITCH.proyectos.length ? ITCH.proyectos.map(ficha).join('') : vacio('Aún no hay proyectos publicados')}`;

  aplicarEstilos(raiz);
  ITCH.proyectos.forEach((p) => {
    const art = raiz.querySelector(`.vp-itch[data-id="${CSS.escape(p.id)}"]`);
    if (art) activar(art, p);
  });

  return {
    // Esc: si hay un simulador abierto, lo cierra (y no cierra la ventana)
    escape() {
      if (!activos.size) return false;
      [...activos.values()].forEach((cerrar) => cerrar());
      return true;
    },
    limpiar() {
      [...activos.values()].forEach((cerrar) => cerrar());
      raiz.remove();
    },
  };
}

// =====================================================================
//  DESARROLLO  (caso de estudio: texto + capturas, sin enlaces)
// =====================================================================
function montarDesarrollo(cuerpo) {
  let actual = PROYECTOS_DESARROLLO.length ? PROYECTOS_DESARROLLO[0].id : null;
  let onTecla = null;

  const raiz = document.createElement('div');
  raiz.className = 'vp vp-dev';
  cuerpo.appendChild(raiz);

  function quitarTeclado() {
    if (onTecla) { document.removeEventListener('keydown', onTecla); onTecla = null; }
  }

  const seccion = (s) => `
    <section class="vp-seccion">
      <h4 class="vp-etq-seccion">${esc(s.titulo)}</h4>
      ${s.texto ? `<p class="vp-texto">${esc(s.texto)}</p>` : ''}
      ${s.lista && s.lista.length ? `<ul class="vp-lista">${s.lista.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    </section>`;

  function render() {
    quitarTeclado();
    const todos = PROYECTOS_DESARROLLO;
    if (!todos.length) {
      raiz.innerHTML = vacio('Aún no hay proyectos de desarrollo');
      return;
    }
    const p = todos.find((x) => x.id === actual) || todos[0];
    actual = p.id;
    const color = HEX.test(p.color || '') ? p.color : '#35c7f4';
    const imgs = (p.capturas || [])
      .map((c) => ({ src: rutaLocal(c.src), alt: c.alt || `Captura de ${p.titulo}` }))
      .filter((c) => c.src);
    const varias = imgs.length > 1;

    raiz.innerHTML = `
      <p class="vp-intro">Proyectos explicados a fondo: qué son, qué resuelven, a quién ayudan y cómo los construí.</p>
      <div class="vp-filtros" role="group" aria-label="Elegir proyecto">
        ${todos.map((x) => `
          <button type="button" class="vp-chip${x.id === actual ? ' activo' : ''}" data-id="${esc(x.id)}"
            aria-pressed="${x.id === actual}"${HEX.test(x.color || '') ? ` data-acento="${esc(x.color)}"` : ''}>${esc(x.titulo)}</button>`).join('')}
      </div>

      <article class="vp-detalle vp-dev-ficha" data-acento="${esc(color)}">
        <header class="vp-dev-cabecera">
          <span class="vp-insignia vp-insignia-fija">${esc(p.tipo || 'Proyecto')}</span>
          <h3 class="vp-info-titulo">${esc(p.titulo)}</h3>
          ${p.resumen ? `<p class="vp-texto vp-dev-resumen">${esc(p.resumen)}</p>` : ''}
        </header>

        <div class="vp-detalle-cuerpo">
          <div class="vp-dev-texto">
            ${(p.secciones || []).map(seccion).join('')}
            ${p.lenguajes && p.lenguajes.length
              ? `<div class="vp-bloque"><span class="vp-etq-seccion">Lenguajes</span><div class="vp-tags">${tags(p.lenguajes)}</div></div>` : ''}
            ${p.herramientas && p.herramientas.length
              ? `<div class="vp-bloque"><span class="vp-etq-seccion">Herramientas y librerías</span><div class="vp-tags">${tags(p.herramientas)}</div></div>` : ''}
          </div>

          <div class="vp-dev-capturas">
            <div class="vp-dev-visor">
              ${varias ? '<button type="button" class="vp-nav vp-dev-nav" data-dir="-1" aria-label="Captura anterior">‹</button>' : ''}
              <figure class="vp-marco-holo vp-dev-marco" data-ratio="${esc(p.ratio || '16/10')}">
                <img class="vp-dev-img" alt="" decoding="async" hidden>
                <span class="vp-placeholder vp-dev-vacio">${MARCA_Y}<small>Capturas próximamente</small></span>
              </figure>
              ${varias ? '<button type="button" class="vp-nav vp-dev-nav" data-dir="1" aria-label="Captura siguiente">›</button>' : ''}
            </div>
            <p class="vp-dev-pie" aria-live="polite"></p>
            ${varias
              ? `<div class="vp-tira" role="group" aria-label="Capturas de ${esc(p.titulo)}">${imgs.map((im, k) =>
                  `<button type="button" class="vp-mini" data-i="${k}" aria-label="Ver captura ${k + 1}"><img src="${esc(im.src)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>`
              : ''}
          </div>
        </div>
      </article>`;

    aplicarEstilos(raiz);
    raiz.querySelectorAll('.vp-chip').forEach((b) =>
      b.addEventListener('click', () => { actual = b.dataset.id; render(); })
    );

    // ----- capturas -----
    const img = raiz.querySelector('.vp-dev-img');
    const vacioEl = raiz.querySelector('.vp-dev-vacio');
    const pie = raiz.querySelector('.vp-dev-pie');
    const minis = [...raiz.querySelectorAll('.vp-mini')];
    let i = 0;

    function mostrar(k) {
      if (!imgs.length) return;
      i = (k + imgs.length) % imgs.length;
      img.src = imgs[i].src;
      img.alt = imgs[i].alt;
      img.hidden = false;
      vacioEl.hidden = true;
      pie.textContent = `${imgs[i].alt}${varias ? `  ·  ${i + 1} / ${imgs.length}` : ''}`;
      minis.forEach((b, j) => b.classList.toggle('activo', j === i));
    }
    mostrar(0);

    raiz.querySelectorAll('.vp-dev-nav').forEach((b) =>
      b.addEventListener('click', () => mostrar(i + Number(b.dataset.dir)))
    );
    minis.forEach((b) => b.addEventListener('click', () => mostrar(Number(b.dataset.i))));

    if (varias) {
      onTecla = (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(i + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(i - 1); }
      };
      document.addEventListener('keydown', onTecla);
    }
  }

  render();

  return {
    escape() { return false; },
    limpiar() {
      quitarTeclado();
      raiz.remove();
    },
  };
}

// =====================================================================
//  CONTACTO  (GitHub, LinkedIn y formulario que llega al correo)
// =====================================================================
const ICONO_GITHUB =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>';
const ICONO_LINKEDIN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>';

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function montarContacto(cuerpo) {
  const raiz = document.createElement('div');
  raiz.className = 'vp vp-contacto';
  cuerpo.appendChild(raiz);

  let control = null;   // AbortController del envio en curso

  const red = (url, titulo, texto, icono, color) => {
    const href = urlSegura(url);
    if (!href) return '';
    return `
      <a class="vp-red" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-acento="${esc(color)}">
        <span class="vp-red-icono">${icono}</span>
        <span class="vp-red-txt">
          <strong>${esc(titulo)}</strong>
          <small>${esc(texto)}</small>
        </span>
        <span class="vp-red-flecha" aria-hidden="true">↗</span>
      </a>`;
  };

  raiz.innerHTML = `
    <p class="vp-intro">¿Tienes un proyecto, una idea o quieres colaborar? Escríbeme por aquí y el mensaje me llega directo al correo, o búscame en mis redes.</p>

    <div class="vp-detalle-cuerpo">
      <form class="vp-form" novalidate>
        <label class="vp-campo">
          <span class="vp-etq-seccion">Tu nombre</span>
          <input class="vp-input" name="nombre" type="text" maxlength="80" autocomplete="name" required>
        </label>
        <label class="vp-campo">
          <span class="vp-etq-seccion">Tu correo</span>
          <input class="vp-input" name="correo" type="email" maxlength="120" autocomplete="email" required>
        </label>
        <label class="vp-campo">
          <span class="vp-etq-seccion">Mensaje</span>
          <textarea class="vp-input vp-area" name="mensaje" rows="6" maxlength="2000" required></textarea>
        </label>
        <input type="checkbox" name="botcheck" class="vp-trampa" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="vp-acciones">
          <button type="submit" class="vp-boton vp-boton-primario">Enviar mensaje</button>
        </div>
        <p class="vp-form-estado" role="status" aria-live="polite"></p>
      </form>

      <aside class="vp-info">
        <div class="vp-bloque">
          <span class="vp-etq-seccion">También en</span>
          <div class="vp-redes">
            ${red(CONTACTO.github, 'GitHub', 'github.com/andreeby', ICONO_GITHUB, '#a855f7')}
            ${red(CONTACTO.linkedin, 'LinkedIn', 'linkedin.com/in/andreeby', ICONO_LINKEDIN, '#35c7f4')}
          </div>
        </div>
      </aside>
    </div>`;

  aplicarEstilos(raiz);

  const form = raiz.querySelector('.vp-form');
  const estado = raiz.querySelector('.vp-form-estado');
  const boton = raiz.querySelector('button[type="submit"]');

  const avisar = (texto, tipo = '') => {
    estado.textContent = texto;
    estado.className = `vp-form-estado${tipo ? ` ${tipo}` : ''}`;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (boton.disabled) return;

    const datos = new FormData(form);
    const nombre = String(datos.get('nombre') || '').trim();
    const correo = String(datos.get('correo') || '').trim();
    const mensaje = String(datos.get('mensaje') || '').trim();

    if (datos.get('botcheck')) return;   // trampa para bots: un humano no la ve ni la marca
    if (!nombre || !correo || !mensaje) return avisar('Completa tu nombre, tu correo y el mensaje.', 'error');
    if (!CORREO_VALIDO.test(correo)) return avisar('Revisa tu correo: no parece válido.', 'error');

    const { endpoint, accessKey } = CONTACTO.formulario;
    if (!accessKey) return avisar('El envío aún no está configurado. Escríbeme por GitHub o LinkedIn mientras tanto.', 'error');

    boton.disabled = true;
    boton.textContent = 'Enviando…';
    avisar('');

    control = new AbortController();
    const limite = setTimeout(() => control && control.abort(), 15000);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: accessKey,
          subject: `Mensaje del portafolio de ${nombre}`,
          from_name: 'Portafolio de Andreeby',
          name: nombre,
          email: correo,
          message: mensaje,
        }),
        signal: control.signal,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || `HTTP ${res.status}`);

      form.reset();
      avisar('¡Mensaje enviado! Te responderé pronto.', 'ok');
    } catch (err) {
      if (err.name === 'AbortError' && !raiz.isConnected) return;   // se cerro la ventana
      console.error('Error al enviar el formulario de contacto:', err);
      avisar('No se pudo enviar. Inténtalo de nuevo en un momento o escríbeme por LinkedIn.', 'error');
    } finally {
      clearTimeout(limite);
      control = null;
      boton.disabled = false;
      boton.textContent = 'Enviar mensaje';
    }
  });

  return {
    escape() { return false; },
    limpiar() {
      if (control) control.abort();
      raiz.remove();
    },
  };
}

// Vistas disponibles para las carpetas del escritorio (ver `vista` en laptopModal.js)
export const VISTAS = {
  contacto: montarContacto,
  modelado: montarModelado,
  diseno: montarDiseno,
  sobre: montarSobre,
  itch: montarItch,
  desarrollo: montarDesarrollo,
};