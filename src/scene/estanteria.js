import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MANGAS, LIBROS } from '../data/libros.js';
import { cargarPortada } from '../interactions/portadas.js';

// =====================================================================
//  AJUSTES RAPIDOS
// =====================================================================
// Modelos exportados desde Blender (public/models/)
const RUTAS = {
  libro: '/models/prop-libro-novela.glb',
  manga: '/models/prop-libro-manga.glb',
};

// Prefijo de los nombres de las piezas dentro de cada .glb
// (Novela_TapaFrontal, Novela_Hoja_01, Manga_TapaFrontal, ...)
const PREFIJOS = { libro: 'Novela', manga: 'Manga' };

// Medidas reales de cada plantilla, en metros (las mismas que usamos en Blender)
//   espesor: lo que ocupa a lo largo de la fila (tapas incluidas)
//   fondo:   distancia entre la punta del lomo y el centro del libro
const MEDIDAS = {
  libro: { ancho: 0.15, alto: 0.225, espesor: 0.036, fondo: 0.093 },
  manga: { ancho: 0.115, alto: 0.175, espesor: 0.0192, fondo: 0.0581 },
};

// Si tus estantes son mas pequenos o grandes, cambia estos numeros (1 = tamano real)
const ESCALA_ESTANTE = { libro: 1, manga: 1 };

// Cada libro varia un poquito de altura (+-4 %) para que no parezcan clones
const VARIACION_ALTURA = 0.04;

const HOLGURA = 0.002;          // espacio entre libros vecinos (metros)
const ELEVACION = 0.001;        // los libros flotan 1 mm sobre la tabla (evita parpadeos)
const SACAR_AL_PASAR = 0.03;    // cuanto se asoma el libro al pasar el mouse (metros)

// ---- Color y brillo de los libros ----
// Cada libro usa su  color  de src/data/libros.js (lomo y tapas). Si un libro no lo trae,
// se toma el color dominante de su portada y, si no se puede leer, la paleta de abajo.
const BRILLO_BASE = 0.45;       // luz propia de los lomos en el estante (0 = sin luz propia)
const BRILLO_HOVER = 0.9;       // brillo EXTRA que gana solo el libro bajo el mouse
const BRILLO_LECTURA = 0.25;    // brillo extra mientras se lee
const BRILLO_HOJAS = 0.3;       // las hojas brillan este factor del resto (canto crema, discreto)
const COLOR_HOJAS = 0xf1e6cf;
const SATURACION = [0.55, 0.9];     // limites de saturacion (solo para el color sacado de la portada)
const LUMINOSIDAD = [0.4, 0.6];     // limites de luminosidad (idem)
const PALETA = [
  '#e0567a', '#f2a03d', '#3fc1a5', '#5b8def', '#9b6bdc',
  '#e8c547', '#4fb6d9', '#d96a4a', '#6fcf7f', '#d672b8',
];

// ---- Modo lectura (el libro viaja hasta delante de la camara) ----
const DISTANCIA_LECTURA = 0.6;  // metros delante de la camara
const ESCALA_LECTURA = 1.6;     // el libro se agranda para leerlo
const FRACCION_ANCHO = 0.8;     // el libro abierto ocupa como maximo este % del ancho de pantalla
const FRACCION_ALTO = 0.7;      // ...y este % del alto
const INTENSIDAD_LUZ = 1.2;     // luz suave que se enciende al leer

// ---- Apertura ----
const ANGULO_TAPA = THREE.MathUtils.degToRad(165);          // cuanto se abre la tapa
const SEPARACION_HOJAS = THREE.MathUtils.degToRad(3);       // cada hoja cae un poco mas "arriba"
// Si al abrir la tapa gira hacia ADENTRO del libro en vez de hacia afuera, cambia -1 por 1
const SENTIDO_APERTURA = -1;

// Que parte del recorrido del mouse (de izquierda a derecha de la pantalla) se usa para
// abrir la tapa y para pasar las hojas
const MOUSE_INICIO = 0.15;
const MOUSE_FIN = 0.85;
const PARTE_TAPA = 0.28;        // el primer 28 % del recorrido abre la tapa; el resto pasa hojas
const HOJAS_ANIMADAS = 2;       // al leer solo se ven (y pasan) estas hojas; las demas se ocultan

// ---- Correccion de posicion ----
// Las plantillas .glb a veces conservan la posicion que tenian en la escena de Blender
// (el libro queda desplazado y, al abrirlo, sale descuadrado). Con esto se re-centran:
//   lomo a `fondo` del centro, grosor centrado y base del libro en y = 0.
// Los libros normales ya estaban bien, por eso solo se corrige el manga.
const NORMALIZAR_PLANTILLA = { libro: false, manga: true };

// Ajuste fino por tipo (metros): mueve TODA la fila de ese tipo
//   adelante: hacia afuera del estante (+) o hacia la pared (-)
//   lado:     a lo largo de la fila
//   alto:     sube (+) o baja (-)
const AJUSTE_FILA = {
  libro: { adelante: 0, lado: 0, alto: 0 },
  manga: { adelante: 0, lado: 0, alto: 0 },
};

// =====================================================================

const EJE_Y = new THREE.Vector3(0, 1, 0);
const EJE_X = new THREE.Vector3(1, 0, 0);
const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;
const suave = (x) => x * x * (3 - 2 * x);

const RE_FILA = /^Fila_(Manga|Libro)_(\d+)_(Inicio|Fin)$/i;

// ---------------------------------------------------------------------
//  Utilidades
// ---------------------------------------------------------------------
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('/draco/');
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

function cargarGLB(ruta) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(ruta, (gltf) => resolve(gltf.scene), undefined, (error) => {
      console.error(`[estanteria] no se pudo cargar ${ruta}`, error);
      reject(error);
    });
  });
}

function esVisible(o) {
  for (let n = o; n; n = n.parent) if (!n.visible) return false;
  return true;
}

// Numero estable entre 0 y 1 a partir de un texto (siempre da lo mismo para el mismo libro)
function hashUnitario(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

// ---------------------------------------------------------------------
//  Color de cada libro
// ---------------------------------------------------------------------
// Color dominante (y vistoso) de la portada; null si no se puede leer la imagen
function colorDominante(textura) {
  try {
    const img = textura && textura.image;
    if (!img) return null;
    const N = 16;
    const lienzo = document.createElement('canvas');
    lienzo.width = N;
    lienzo.height = N;
    const ctx = lienzo.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, N, N);
    const datos = ctx.getImageData(0, 0, N, N).data;

    const hsl = {};
    const tmp = new THREE.Color();
    let r = 0;
    let g = 0;
    let b = 0;
    let peso = 0;
    for (let i = 0; i < datos.length; i += 4) {
      if (datos[i + 3] < 128) continue;
      tmp.setRGB(datos[i] / 255, datos[i + 1] / 255, datos[i + 2] / 255, THREE.SRGBColorSpace);
      tmp.getHSL(hsl, THREE.SRGBColorSpace);
      // los pixeles vistosos pesan mas que los blancos, grises y negros
      const w = hsl.s * (1 - Math.abs(2 * hsl.l - 1));
      if (w < 0.05) continue;
      r += datos[i] * w;
      g += datos[i + 1] * w;
      b += datos[i + 2] * w;
      peso += w;
    }
    if (peso < 0.5) return null;      // portada casi gris: mejor la paleta

    const color = new THREE.Color().setRGB(r / peso / 255, g / peso / 255, b / peso / 255, THREE.SRGBColorSpace);
    color.getHSL(hsl, THREE.SRGBColorSpace);
    color.setHSL(
      hsl.h,
      clamp(hsl.s, SATURACION[0], SATURACION[1]),
      clamp(hsl.l, LUMINOSIDAD[0], LUMINOSIDAD[1]),
      THREE.SRGBColorSpace
    );
    return color;
  } catch (e) {
    return null;       // imagen de otro origen o no legible
  }
}

function colorDeLibro(item, textura) {
  if (item.color !== undefined && item.color !== null) return new THREE.Color(item.color);
  const dominante = colorDominante(textura);
  if (dominante) return dominante;
  return new THREE.Color(PALETA[Math.floor(hashUnitario(item.id) * PALETA.length)]);
}

const RE_PORTADA = /portada/i;
const RE_HOJA = /hoja|papel|page|paper|pagina/i;
const materialesRegistrados = new Set();

function esPieza(o, raiz, re) {
  for (let n = o; n && n !== raiz.parent; n = n.parent) if (re.test(n.name || '')) return true;
  return false;
}

// Clona los materiales de UN libro (para que cada uno tenga su color y su brillo) y
// devuelve la lista de materiales con luz propia: [{ mat, k }]
function prepararMateriales(raiz, item, textura, tipo) {
  const color = colorDeLibro(item, textura);
  const copias = new Map();
  const luces = [];

  const copiar = (m, rol) => {
    const clave = `${rol}:${m.uuid}`;
    if (copias.has(clave)) return copias.get(clave);

    const copia = m.clone();
    copia.name = m.name;
    let k = 1;

    if (rol === 'portada') {
      copia.map = textura;
      copia.color.set(0xffffff);
      if (copia.emissive) { copia.emissive.set(0xffffff); copia.emissiveMap = textura; }
    } else if (rol === 'hoja') {
      if (copia.emissive) copia.emissive.set(COLOR_HOJAS);
      k = BRILLO_HOJAS;
    } else if (rol === 'otro') {          // material con textura propia (p. ej. un titulo): se respeta
      if (copia.emissive) { copia.emissive.set(0xffffff); copia.emissiveMap = copia.map; }
      k = 0.5;
    } else {                              // tapas y lomo: el color del libro
      copia.color.copy(color);
      if (copia.emissive) copia.emissive.copy(color);
    }

    copia.needsUpdate = true;
    if (copia.emissive) luces.push({ mat: copia, k });
    copias.set(clave, copia);
    return copia;
  };

  raiz.traverse((o) => {
    if (!o.isMesh) return;
    const hoja = esPieza(o, raiz, RE_HOJA);
    const lista = Array.isArray(o.material) ? o.material : [o.material];

    if (!materialesRegistrados.has(tipo)) {
      materialesRegistrados.add(tipo);
      console.log(`[estanteria] ${tipo}: pieza "${o.name}" con materiales`, lista.map((m) => m && m.name));
    }

    const nuevos = lista.map((m) => {
      if (!m) return m;
      let rol = 'tinte';
      if (RE_PORTADA.test(m.name || '')) rol = 'portada';
      else if (hoja || RE_HOJA.test(m.name || '')) rol = 'hoja';
      else if (m.map) rol = 'otro';
      return copiar(m, rol);
    });
    o.material = Array.isArray(o.material) ? nuevos : nuevos[0];
  });

  return luces;
}

function aplicarBrillo(libro, brillo) {
  libro.brillo = brillo;
  libro.luces.forEach(({ mat, k }) => { mat.emissiveIntensity = brillo * k; });
}

// ---------------------------------------------------------------------
//  Plantilla: re-centrar el modelo exportado
// ---------------------------------------------------------------------
function normalizarPlantilla(plantilla, tipo) {
  if (!NORMALIZAR_PLANTILLA[tipo]) return plantilla;

  plantilla.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(plantilla);
  if (caja.isEmpty()) return plantilla;

  const m = MEDIDAS[tipo];
  const tam = caja.getSize(new THREE.Vector3());

  // si la altura real difiere mucho de la esperada, el modelo salio con otra escala
  let k = 1;
  if (Math.abs(tam.y / m.alto - 1) > 0.15) k = m.alto / tam.y;

  const envoltura = new THREE.Group();
  envoltura.name = `plantilla_${tipo}`;
  envoltura.scale.setScalar(k);
  envoltura.position.set(
    -m.fondo - caja.min.x * k,
    -caja.min.y * k,
    -((caja.min.z + caja.max.z) / 2) * k
  );
  envoltura.add(plantilla);

  console.log(
    `[estanteria] plantilla ${tipo}: tamano real (${tam.x.toFixed(3)}, ${tam.y.toFixed(3)}, ${tam.z.toFixed(3)}) m ` +
    `| esperado ancho ${m.ancho}, alto ${m.alto}, espesor ${m.espesor} ` +
    `| correccion de posicion (${envoltura.position.x.toFixed(3)}, ${envoltura.position.y.toFixed(3)}, ${envoltura.position.z.toFixed(3)})` +
    (k !== 1 ? ` | escala x${k.toFixed(3)}` : '')
  );
  return envoltura;
}

// ---------------------------------------------------------------------
//  Filas del estante (Empties de Blender: Fila_Libro_01_Inicio / _Fin)
// ---------------------------------------------------------------------
function buscarFilas(modelo) {
  const puntos = {};

  modelo.traverse((o) => {
    const m = RE_FILA.exec(o.name || '');
    if (!m) return;
    const tipo = m[1].toLowerCase() === 'manga' ? 'manga' : 'libro';
    const clave = `${tipo}_${m[2]}`;
    const v = new THREE.Vector3();
    o.getWorldPosition(v);
    modelo.worldToLocal(v);
    puntos[clave] = puntos[clave] || { tipo, numero: parseInt(m[2], 10), nombre: clave };
    puntos[clave][m[3].toLowerCase()] = v;
  });

  // centro del cuarto: sirve para saber hacia que lado "mira" el estante
  const caja = new THREE.Box3().setFromObject(modelo);
  const centro = modelo.worldToLocal(caja.getCenter(new THREE.Vector3()));

  const filas = [];
  Object.values(puntos).forEach((f) => {
    if (!f.inicio || !f.fin) {
      console.warn(`[estanteria] la fila "${f.nombre}" necesita sus dos puntos (_Inicio y _Fin); se ignora.`);
      return;
    }
    const dir = f.fin.clone().sub(f.inicio);
    dir.y = 0;
    const largo = dir.length();
    if (largo < 0.05) {
      console.warn(`[estanteria] la fila "${f.nombre}" mide menos de 5 cm; se ignora.`);
      return;
    }
    dir.normalize();

    // perpendicular a la fila, la que apunta hacia el centro del cuarto
    const frente = new THREE.Vector3(-dir.z, 0, dir.x);
    const haciaCentro = centro.clone().sub(f.inicio);
    haciaCentro.y = 0;
    if (frente.dot(haciaCentro) < 0) frente.negate();

    filas.push({ ...f, dir, largo, frente });
  });

  filas.sort((a, b) => a.numero - b.numero);
  return filas;
}

// ---------------------------------------------------------------------
//  Construccion de UN libro a partir de la plantilla
// ---------------------------------------------------------------------
function construirLibro({ item, tipo, plantilla, textura }) {
  const prefijo = PREFIJOS[tipo];
  const raiz = new THREE.Group();
  raiz.name = `libro_${item.id}`;
  raiz.add(plantilla.clone(true));

  // Cada libro tiene sus propios materiales: portada, color del lomo (item.color) y brillo
  const luces = prepararMateriales(raiz, item, textura, tipo);

  // Piezas que se mueven
  const tapa = raiz.getObjectByName(`${prefijo}_TapaFrontal`);
  if (!tapa) console.warn(`[estanteria] "${item.titulo}": no se encontro ${prefijo}_TapaFrontal en el .glb`);

  const hojas = [];
  for (let k = 1; k < 40; k++) {
    const hoja = raiz.getObjectByName(`${prefijo}_Hoja_${String(k).padStart(2, '0')}`);
    if (!hoja) break;
    hojas.push(hoja);
  }

  const libro = {
    id: item.id,
    tipo,
    item,
    raiz,
    medidas: MEDIDAS[tipo],
    tapa,
    tapaQ: tapa ? tapa.quaternion.clone() : null,
    hojas,
    hojasAnim: hojas.slice(0, HOJAS_ANIMADAS),
    hojasQ: hojas.map((h) => h.quaternion.clone()),
    pos: new THREE.Vector3(),
    quat: new THREE.Quaternion(),
    escala: 1,
    frente: new THREE.Vector3(),
    hover: 0,
    lectura: 0,
    progreso: 0,
    enReposo: true,
    luces,
    brillo: -1,
  };

  raiz.userData.libro = libro;
  return libro;
}

// Coloca los items de un tipo a lo largo de sus filas
function repartir({ items, tipo, plantilla, texturas, filas, destino }) {
  const m = MEDIDAS[tipo];
  const filasTipo = filas.filter((f) => f.tipo === tipo);

  if (!filasTipo.length) {
    console.warn(
      `[estanteria] no hay filas de tipo "${tipo}" en el cuarto. ` +
      `Crea Empties llamados Fila_${tipo === 'manga' ? 'Manga' : 'Libro'}_01_Inicio y Fila_${tipo === 'manga' ? 'Manga' : 'Libro'}_01_Fin en Blender.`
    );
    return;
  }

  let indiceFila = 0;
  let cursor = 0;         // metros ocupados de la fila actual
  let sinSitio = 0;

  items.forEach((item, i) => {
    const variacion = 1 + (hashUnitario(item.id) * 2 - 1) * VARIACION_ALTURA;
    const escala = ESCALA_ESTANTE[tipo] * variacion;
    const espesor = m.espesor * escala;

    // Si ya no cabe, pasa a la siguiente fila
    while (indiceFila < filasTipo.length && cursor + espesor > filasTipo[indiceFila].largo) {
      indiceFila++;
      cursor = 0;
    }
    if (indiceFila >= filasTipo.length) {
      sinSitio++;
      return;
    }

    const fila = filasTipo[indiceFila];
    const libro = construirLibro({ item, tipo, plantilla, textura: texturas[i] });

    // El borde de la fila marca donde queda la PUNTA DEL LOMO; el centro del libro va mas atras
    const posicion = fila.inicio.clone()
      .addScaledVector(fila.dir, cursor + espesor / 2)
      .addScaledVector(fila.frente, -(m.fondo * escala));
    const aj = AJUSTE_FILA[tipo];
    posicion.addScaledVector(fila.frente, aj.adelante).addScaledVector(fila.dir, aj.lado);
    posicion.y = fila.inicio.y + ELEVACION + aj.alto;

    // El lomo del modelo esta en su lado -X: gira el libro para que ese lado mire al frente
    const angulo = Math.atan2(fila.frente.z, -fila.frente.x);

    libro.pos.copy(posicion);
    libro.quat.setFromAxisAngle(EJE_Y, angulo);
    libro.escala = escala;
    libro.frente.copy(fila.frente);

    libro.raiz.position.copy(libro.pos);
    libro.raiz.quaternion.copy(libro.quat);
    libro.raiz.scale.setScalar(escala);

    destino.push(libro);
    cursor += espesor + HOLGURA;
  });

  if (sinSitio) {
    console.warn(`[estanteria] ${sinSitio} ${tipo === 'manga' ? 'manga(s)' : 'libro(s)'} no caben en las filas. Anade otra fila (Fila_..._02_Inicio / _Fin).`);
  }
}

// ---------------------------------------------------------------------
//  Interfaz HTML (etiqueta al pasar el mouse + panel de lectura)
// ---------------------------------------------------------------------
function crearInterfaz({ alCerrar }) {
  const tip = document.createElement('div');
  tip.className = 'libro-tip';
  document.body.appendChild(tip);

  const tactil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  const info = document.createElement('div');
  info.className = 'libro-info';
  info.innerHTML = `
    <p class="libro-info-tipo"></p>
    <h2 class="libro-info-titulo"></h2>
    <p class="libro-info-autor"></p>
    <p class="libro-info-pista"></p>
    <button class="libro-cerrar" type="button" aria-label="Cerrar libro">&#10005;</button>
  `;
  document.body.appendChild(info);

  const q = (s) => info.querySelector(s);
  const campos = {
    tipo: q('.libro-info-tipo'),
    titulo: q('.libro-info-titulo'),
    autor: q('.libro-info-autor'),
    pista: q('.libro-info-pista'),
  };
  campos.pista.textContent = tactil
    ? 'Desliza para pasar las paginas \u00b7 toca fuera para cerrar'
    : 'Mueve el mouse para pasar las paginas \u00b7 Esc para cerrar';

  q('.libro-cerrar').addEventListener('click', alCerrar);

  return {
    mostrarTip(libro, x, y) {
      tip.textContent = '';
      const titulo = document.createElement('span');
      titulo.textContent = libro.item.titulo;
      tip.appendChild(titulo);
      if (libro.item.autor) {
        const autor = document.createElement('small');
        autor.textContent = libro.item.autor;
        tip.appendChild(autor);
      }
      this.moverTip(x, y);
      tip.classList.add('visible');
    },
    moverTip(x, y) {
      tip.style.transform = `translate(${x + 16}px, ${y + 18}px)`;
    },
    ocultarTip() {
      tip.classList.remove('visible');
    },
    mostrarInfo(libro) {
      campos.tipo.textContent = libro.tipo === 'manga' ? 'MANGA' : 'LITERATURA';
      campos.titulo.textContent = libro.item.titulo;
      campos.autor.textContent = libro.item.autor || '';
      campos.autor.style.display = libro.item.autor ? '' : 'none';
      info.classList.add('visible');
    },
    ocultarInfo() {
      info.classList.remove('visible');
    },
  };
}

// =====================================================================
//  API
// =====================================================================
/**
 * Libros y mangas interactivos sobre los estantes del cuarto.
 *
 * Los libros se colocan solos a lo largo de las filas que marcaste en Blender
 * (Empties Fila_Libro_01_Inicio / Fila_Libro_01_Fin, Fila_Manga_01_...).
 * Los datos de cada libro salen de src/data/libros.js.
 *
 *  - al pasar el mouse: el libro se asoma, se ilumina y aparece su titulo
 *  - al hacer clic: viaja hasta delante de la camara; moviendo el mouse se abre la tapa
 *    y se pasan las dos primeras hojas
 *  - Esc, clic fuera del libro o el boton X: vuelve a su sitio
 *
 * onAbrir / onCerrar: para pausar navegacion, camara y dialogos mientras se lee.
 * activar(): empieza a responder al mouse (llamar cuando termine la intro).
 */
export async function crearEstanteria({ scene, modelo, camera, domElement, onAbrir, onCerrar }) {
  modelo.updateWorldMatrix(true, true);

  // ---------- 1) filas ----------
  const filas = buscarFilas(modelo);
  if (filas.length) {
    console.log('[estanteria] filas encontradas:',
      filas.map((f) => `${f.nombre} (${f.largo.toFixed(2)} m)`).join(', '));
  } else {
    console.warn('[estanteria] no se encontro ninguna fila (Fila_Libro_01_Inicio / _Fin ...).');
    const candidatos = [];
    modelo.traverse((o) => {
      if (o.name && /estant|repisa|shelf/i.test(o.name)) candidatos.push(o.name);
    });
    console.log('[estanteria] nodos del cuarto que parecen estantes:', candidatos);
  }

  // ---------- 2) modelos y portadas ----------
  const [glbLibro, glbManga] = await Promise.all([
    cargarGLB(RUTAS.libro),
    cargarGLB(RUTAS.manga),
  ]);
  const plantillaLibro = normalizarPlantilla(glbLibro, 'libro');
  const plantillaManga = normalizarPlantilla(glbManga, 'manga');
  const contarMallas = (raiz) => {
    let n = 0;
    raiz.traverse((o) => { if (o.isMesh) n++; });
    return n;
  };
  const mallasLibro = contarMallas(plantillaLibro);
  const mallasManga = contarMallas(plantillaManga);
  console.log(`[estanteria] plantilla libro: ${mallasLibro} mallas | plantilla manga: ${mallasManga} mallas`);
  if (!mallasLibro) {
    console.warn('[estanteria] prop-libro-novela.glb no tiene ninguna malla. En Blender: clic derecho sobre Novela_Base > Select Hierarchy, y exporta con "Selected Objects".');
  }
  if (!mallasManga) {
    console.warn('[estanteria] prop-libro-manga.glb no tiene ninguna malla. En Blender: clic derecho sobre Manga_Base > Select Hierarchy, y exporta con "Selected Objects".');
  }

  const [texturasLibros, texturasMangas] = await Promise.all([
    Promise.all(LIBROS.map(cargarPortada)),
    Promise.all(MANGAS.map(cargarPortada)),
  ]);

  // ---------- 3) colocar ----------
  const libros = [];
  repartir({ items: LIBROS, tipo: 'libro', plantilla: plantillaLibro, texturas: texturasLibros, filas, destino: libros });
  repartir({ items: MANGAS, tipo: 'manga', plantilla: plantillaManga, texturas: texturasMangas, filas, destino: libros });

  libros.forEach((l) => modelo.add(l.raiz));      // hijos del cuarto: flotan junto con el
  console.log(`[estanteria] colocados: ${libros.filter((l) => l.tipo === 'libro').length} libros y ${libros.filter((l) => l.tipo === 'manga').length} mangas`);

  // Aviso si algun libro quedo fuera de la caja del cuarto (filas mal puestas en Blender)
  {
    modelo.updateWorldMatrix(true, true);
    const cajaCuarto = new THREE.Box3().setFromObject(modelo);
    const w = new THREE.Vector3();
    ['libro', 'manga'].forEach((tipo) => {
      const fuera = libros.filter((l) => {
        if (l.tipo !== tipo) return false;
        l.raiz.getWorldPosition(w);
        return w.x < cajaCuarto.min.x || w.x > cajaCuarto.max.x || w.z < cajaCuarto.min.z || w.z > cajaCuarto.max.z;
      });
      if (fuera.length) {
        console.warn(
          `[estanteria] ${fuera.length} ${tipo}(s) quedaron FUERA del cuarto. ` +
          `Revisa los Empties Fila_${tipo === 'manga' ? 'Manga' : 'Libro'}_xx o usa AJUSTE_FILA.${tipo}.`
        );
      }
    });
  }

  // ---------- 4) luz suave para leer ----------
  const luz = new THREE.PointLight(0xdff6ff, 0, 3, 2);
  scene.add(luz);

  // ---------- 5) estado ----------
  let activo = false;
  let leyendo = null;          // libro que se esta leyendo
  let hoverLibro = null;       // libro bajo el mouse
  let progresoMouse = 0;       // 0..1 segun la posicion horizontal del mouse
  let pulsado = null;
  let ultimaHover = 0;

  const ui = crearInterfaz({ alCerrar: () => cerrar() });

  // ---------- deteccion ----------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const libroDe = (o) => {
    for (let n = o; n; n = n.parent) {
      if (n.userData && n.userData.libro) return n.userData.libro;
    }
    return null;
  };

  function libroBajo(e) {
    const r = domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(modelo, true);
    for (const h of hits) {
      const o = h.object;
      if (!o.isMesh || !esVisible(o)) continue;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (mat && mat.transparent && mat.opacity < 0.5) continue;      // paredes casi invisibles
      return libroDe(o);      // si lo primero que se ve no es un libro, devuelve null
    }
    return null;
  }

  // ---------- abrir / cerrar ----------
  function abrir(libro) {
    if (leyendo) return;
    if (libros.some((l) => l.lectura > 0.2)) return;     // todavia esta volviendo a su sitio
    leyendo = libro;
    hoverLibro = null;
    ui.ocultarTip();
    ui.mostrarInfo(libro);
    domElement.style.cursor = '';
    if (onAbrir) onAbrir(libro.item);
  }

  function cerrar() {
    if (!leyendo) return;
    leyendo = null;
    ui.ocultarInfo();
    if (onCerrar) onCerrar();
  }

  // ---------- eventos ----------
  domElement.addEventListener('pointerdown', (e) => {
    if (e.button === 0) pulsado = { x: e.clientX, y: e.clientY, t: performance.now() };
  });

  // Va en "window" y en fase de captura para llegar ANTES que el clic de la nutria:
  // asi un clic sobre un libro (o para cerrarlo) no la manda caminando.
  window.addEventListener('pointerup', (e) => {
    if (e.target !== domElement) return;
    const p = pulsado;
    pulsado = null;
    if (!activo || !p) return;

    const movido = Math.hypot(e.clientX - p.x, e.clientY - p.y);
    if (movido > 6 || performance.now() - p.t > 400) return;     // fue un arrastre, no un clic

    if (leyendo) {
      e.stopPropagation();
      const bajo = libroBajo(e);
      if (bajo !== leyendo) cerrar();
      return;
    }

    const libro = libroBajo(e);
    if (libro) {
      e.stopPropagation();
      abrir(libro);
    }
  }, true);

  domElement.addEventListener('pointermove', (e) => {
    progresoMouse = clamp((e.clientX / window.innerWidth - MOUSE_INICIO) / (MOUSE_FIN - MOUSE_INICIO), 0, 1);

    if (!activo || leyendo) { ui.ocultarTip(); return; }
    if (e.pointerType === 'touch') return;
    if (e.buttons) {                       // arrastrando (orbitar): sin hover
      hoverLibro = null;
      ui.ocultarTip();
      return;
    }

    ui.moverTip(e.clientX, e.clientY);

    const ahora = performance.now();
    if (ahora - ultimaHover < 80) {
      if (hoverLibro) domElement.style.cursor = 'pointer';
      return;
    }
    ultimaHover = ahora;

    const nuevo = libroBajo(e);
    if (nuevo !== hoverLibro) {
      hoverLibro = nuevo;
      if (nuevo) ui.mostrarTip(nuevo, e.clientX, e.clientY);
      else ui.ocultarTip();
    }
    if (hoverLibro) domElement.style.cursor = 'pointer';
  });

  domElement.addEventListener('pointerleave', () => {
    hoverLibro = null;
    ui.ocultarTip();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && leyendo) cerrar();
  });

  // ---------- animacion de apertura ----------
  const qTemp = new THREE.Quaternion();

  function aplicarApertura(libro, g) {
    if (libro.tapa) {
      const gt = clamp(g / PARTE_TAPA, 0, 1);
      const ang = suave(gt) * ANGULO_TAPA;
      qTemp.setFromAxisAngle(EJE_Y, SENTIDO_APERTURA * ang);
      libro.tapa.quaternion.copy(libro.tapaQ).multiply(qTemp);
    }

    const n = libro.hojasAnim.length;
    const u = clamp((g - PARTE_TAPA) / (1 - PARTE_TAPA), 0, 1) * n;
    libro.hojasAnim.forEach((hoja, k) => {
      const f = suave(clamp(u - k, 0, 1));
      const final = ANGULO_TAPA - SEPARACION_HOJAS * (k + 1);
      qTemp.setFromAxisAngle(EJE_Y, SENTIDO_APERTURA * final * f);
      hoja.quaternion.copy(libro.hojasQ[k]).multiply(qTemp);
    });
  }

  // ---------- bucle ----------
  const dirCam = new THREE.Vector3();
  const derecha = new THREE.Vector3();
  const arriba = new THREE.Vector3();
  const atras = new THREE.Vector3();
  const posMundo = new THREE.Vector3();
  const posLeer = new THREE.Vector3();
  const posEstante = new THREE.Vector3();
  const qMundo = new THREE.Quaternion();
  const qModelo = new THREE.Quaternion();
  const qLeer = new THREE.Quaternion();
  const qInclinacion = new THREE.Quaternion();
  const eInclinacion = new THREE.Euler();
  const escalaModelo = new THREE.Vector3();

  return {
    activar() { activo = true; },
    desactivar() {
      activo = false;
      hoverLibro = null;
      ui.ocultarTip();
    },
    cerrar,
    estaAbierto: () => !!leyendo,
    libros,

    actualizar(delta, t) {
      if (!libros.length) return;

      modelo.updateWorldMatrix(true, false);
      modelo.getWorldQuaternion(qModelo);
      modelo.getWorldScale(escalaModelo);
      const inversaModelo = qModelo.clone().invert();

      camera.getWorldDirection(dirCam);
      camera.updateWorldMatrix(true, false);
      camera.matrixWorld.extractBasis(derecha, arriba, atras);

      const altoVista = 2 * DISTANCIA_LECTURA * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const anchoVista = altoVista * camera.aspect;

      let lecturaMax = 0;

      libros.forEach((libro) => {
        const esteLeyendo = libro === leyendo;
        const quiereHover = activo && !leyendo && hoverLibro === libro;

        libro.hover = damp(libro.hover, quiereHover ? 1 : 0, 10, delta);
        libro.lectura = damp(libro.lectura, esteLeyendo ? 1 : 0, 4.5, delta);

        // la tapa solo empieza a abrirse cuando el libro ya llego delante de la camara
        const objetivoProgreso = esteLeyendo && libro.lectura > 0.92 ? progresoMouse : 0;
        libro.progreso = damp(libro.progreso, objetivoProgreso, 6, delta);

        // luz propia del libro: fija en el estante, mas fuerte SOLO en el que esta bajo el mouse
        const brillo = BRILLO_BASE + BRILLO_HOVER * libro.hover + BRILLO_LECTURA * libro.lectura;
        if (Math.abs(brillo - libro.brillo) > 0.002) aplicarBrillo(libro, brillo);

        // al leer solo se ven las primeras hojas; en el estante se ven todas
        const mostrarTodas = libro.lectura < 0.02;
        libro.hojas.forEach((h, k) => { h.visible = mostrarTodas || k < HOJAS_ANIMADAS; });

        const reposo = libro.hover < 0.002 && libro.lectura < 0.002 && libro.progreso < 0.002 && !esteLeyendo && !quiereHover;
        if (reposo) {
          if (!libro.enReposo) {
            libro.enReposo = true;
            libro.raiz.position.copy(libro.pos);
            libro.raiz.quaternion.copy(libro.quat);
            libro.raiz.scale.setScalar(libro.escala);
            aplicarApertura(libro, 0);
          }
          return;
        }
        libro.enReposo = false;
        lecturaMax = Math.max(lecturaMax, libro.lectura);

        // ---- pose en el estante (con el pequeno "asomarse" del hover) ----
        posEstante.copy(libro.pos).addScaledVector(libro.frente, SACAR_AL_PASAR * libro.hover);

        if (libro.lectura > 0.001) {
          // ---- pose de lectura: delante de la camara, mirando hacia ella ----
          const m = libro.medidas;
          const escalaMax = Math.min(
            ESCALA_LECTURA,
            (FRACCION_ANCHO * anchoVista) / (2.05 * m.ancho),
            (FRACCION_ALTO * altoVista) / m.alto
          );
          const aperturaTapa = clamp(libro.progreso / PARTE_TAPA, 0, 1);

          posMundo.copy(camera.position)
            .addScaledVector(dirCam, DISTANCIA_LECTURA)
            .addScaledVector(arriba, -(m.alto * escalaMax) / 2)
            // al abrir, la tapa se va a la izquierda: se desplaza el libro para que quede centrado
            .addScaledVector(derecha, (m.ancho * escalaMax / 2) * suave(aperturaTapa));

          posLeer.copy(posMundo);
          modelo.worldToLocal(posLeer);

          eInclinacion.set(-0.12, (-0.22 * (1 - suave(aperturaTapa))) + Math.sin(t * 0.8) * 0.02, 0, 'YXZ');
          qInclinacion.setFromEuler(eInclinacion);
          qMundo.copy(camera.quaternion).multiply(qInclinacion);
          qLeer.copy(inversaModelo).multiply(qMundo);

          const e = suave(clamp(libro.lectura, 0, 1));
          libro.raiz.position.copy(posEstante).lerp(posLeer, e);
          libro.raiz.position.y += Math.sin(Math.PI * clamp(libro.lectura, 0, 1)) * 0.06;     // pequeno arco al viajar
          libro.raiz.quaternion.copy(libro.quat).slerp(qLeer, e);
          libro.raiz.scale.setScalar(THREE.MathUtils.lerp(libro.escala, escalaMax / escalaModelo.x, e));
        } else {
          libro.raiz.position.copy(posEstante);
          libro.raiz.quaternion.copy(libro.quat);
          libro.raiz.scale.setScalar(libro.escala);
        }

        aplicarApertura(libro, libro.progreso);
      });

      // ---- luz de lectura ----
      luz.intensity = damp(luz.intensity, INTENSIDAD_LUZ * lecturaMax, 8, delta);
      if (luz.intensity > 0.001) {
        luz.position.copy(camera.position)
          .addScaledVector(dirCam, DISTANCIA_LECTURA * 0.45)
          .addScaledVector(arriba, 0.18)
          .addScaledVector(derecha, 0.1);
      }
    },
  };
}