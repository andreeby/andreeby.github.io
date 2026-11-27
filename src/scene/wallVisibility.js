import * as THREE from 'three';

// ---------------------------------------------------------------------
//  QUE DESAPARECE SEGUN LA CAMARA
// ---------------------------------------------------------------------

// Paredes principales (cada una calcula su propio lado interior).
const PAREDES = [
  'Habitacion_Pared_Izquierda',
  'Habitacion_Pared_Derecha',
  'Habitacion_Pared_Fondo',
  'Habitacion_Pared_Frente',
];

// Paredes del closet: se tratan igual que las paredes principales.
const PAREDES_CLOSET = [
  'Habitacion_Pared_Closet_Derecha',
  'Habitacion_Pared_Closet_Fondo',
  'Habitacion_Pared_Closet_Lateral',
];

// Objetos que desaparecen en grupo.
//  - sigueA: nombre de la pared de la que dependen (la puerta sigue a la pared del frente).
//  - sin sigueA: se asocian solos a la pared principal mas cercana.
const GRUPOS = [
  {
    nombre: 'puerta',
    sigueA: 'Habitacion_Pared_Frente',
    nodos: [
      'Puerta_Hoja',
      'Puerta_Marco_Dintel',
      'Puerta_Marco_Jamba_Der',
      'Puerta_Marco_Jamba_Izq',
      'Puerta_Pomo',
    ],
  },
  {
    nombre: 'cortina',
    nodos: [
      'Importado_Cortina_Panel_01',
      'Importado_Cortina_Panel_02',
      'Importado_Cortina_Riel',
    ],
  },
  // {
  //   nombre: 'ropa',
  //   nodos: [
  //     'Sketchfab_model',
  //     'Sketchfab_model.001',
  //     'zara+dresses',
  //     'zara+dresses.001',
  //   ],
  // },
  {
    // OJO: en tu Blender el espejo se llama "Cartelera_..001" (colección "Espejo").
    // La cartelera de verdad (Importado_Cartelera) NO esta en esta lista.
    nombre: 'espejo',
    nodos: [
      'Cartelera_Marco.001',
      'Cartelera_Panel.001',
    ],
  },
];

// ---------------------------------------------------------------------
//  DIVISIONES INTERNAS
// ---------------------------------------------------------------------
// Una pared normal tiene su "adentro" del lado de la sala (controls.target).
// Pero una DIVISION INTERNA (como la pared lateral del closet) no es el borde
// del edificio: la sala queda a un lado y el closet al otro, y el punto de la
// sala puede caer en el lado equivocado.
//
// Aqui indicas, para cada una, uno o varios nodos que esten del lado que SI
// debe verse. Se usa el centro del primero que exista.
const INTERIOR_DESDE_NODO = {
  Habitacion_Pared_Closet_Lateral: [
    'Habitacion_Suelo_Closet',
    'Habitacion_Pared_Closet_Fondo',
  ],
};

// Alternativa manual: un punto exacto (coordenadas de Three.js, no de Blender).
//   'Habitacion_Pared_Closet_Lateral': new THREE.Vector3(x, y, z),
// Si una pared aparece en los dos, gana este.
const INTERIOR_FORZADO = {};

// ---------------------------------------------------------------------

// three.js quita los puntos de los nombres al cargar el .glb
// ("Cartelera_Marco.001" -> "Cartelera_Marco001"), asi que comparamos sin ellos.
const normalizar = (n = '') => n.replace(/[.\[\]:\/]/g, '').replace(/\s/g, '_');

function buscarNodos(modelo, nombre) {
  const objetivo = normalizar(nombre);
  const encontrados = [];
  modelo.traverse((o) => {
    if (o.name && normalizar(o.name) === objetivo) encontrados.push(o);
  });
  return encontrados;
}

// Clona los materiales de todas las mallas de las raices (para que cada grupo
// se desvanezca por su cuenta) y recuerda sus valores originales.
function prepararMateriales(raices, vistas) {
  const materiales = [];
  raices.forEach((raiz) => {
    raiz.traverse((o) => {
      if (!o.isMesh || vistas.has(o)) return;
      vistas.add(o);

      const eraArreglo = Array.isArray(o.material);
      const clones = (eraArreglo ? o.material : [o.material]).map((m) => m.clone());
      o.material = eraArreglo ? clones : clones[0];

      clones.forEach((m) => {
        materiales.push({ m, opBase: m.opacity, dwBase: m.depthWrite });
        m.transparent = true;
        m.needsUpdate = true;
      });
    });
  });
  return materiales;
}

function cajaDe(raices) {
  const caja = new THREE.Box3();
  raices.forEach((r) => caja.expandByObject(r));
  return caja;
}

// Punto que esta del lado "interior" de UNA pared concreta.
function puntoInteriorDe(modelo, nombre, puntoGlobal) {
  if (INTERIOR_FORZADO[nombre]) return INTERIOR_FORZADO[nombre];

  const candidatos = INTERIOR_DESDE_NODO[nombre];
  if (candidatos) {
    for (const candidato of candidatos) {
      const refs = buscarNodos(modelo, candidato);
      if (refs.length) return cajaDe(refs).getCenter(new THREE.Vector3());
    }
    console.warn(
      `wallVisibility: no se encontro ninguno de [${candidatos.join(', ')}] para orientar "${nombre}"; se usa el punto global.`
    );
  }

  return puntoGlobal;
}

/**
 * Prepara todo para el efecto de transparencia por camara.
 * puntoInterior: un punto que sepas que esta DENTRO de la habitacion
 * (se usa controls.target).
 */
export function configurarParedesTransparentes(modelo, puntoInterior) {
  const entradas = [];
  const vistas = new Set();
  const porNombre = {};

  // ---- 1) paredes (principales + closet) ----
  [...PAREDES, ...PAREDES_CLOSET].forEach((nombre) => {
    const raices = buscarNodos(modelo, nombre);
    if (!raices.length) {
      console.warn(`wallVisibility: no se encontro "${nombre}" en el modelo`);
      return;
    }

    const caja = cajaDe(raices);
    const tamano = caja.getSize(new THREE.Vector3());
    const centro = caja.getCenter(new THREE.Vector3());
    const interior = puntoInteriorDe(modelo, nombre, puntoInterior);

    // Eje donde la pared es mas fina = su eje normal (nunca 'y').
    const eje = tamano.z < tamano.x ? 'z' : 'x';
    const normal = new THREE.Vector3();
    normal[eje] = interior[eje] >= centro[eje] ? 1 : -1;

    console.log(
      `[paredes] ${nombre}: eje ${eje}, se ve desde el lado ${normal[eje] > 0 ? '+' : '-'} ` +
      `(pared en ${centro[eje].toFixed(2)}, interior en ${interior[eje].toFixed(2)})`
    );

    const entrada = {
      raices,
      materiales: prepararMateriales(raices, vistas),
      normal,
      centro,
      caja,
      opacidadActual: 1,
    };
    porNombre[nombre] = entrada;
    entradas.push(entrada);
  });

  // ---- 2) grupos de objetos (puerta, cortina, ropa, espejo) ----
  const principales = PAREDES.map((n) => porNombre[n]).filter(Boolean);

  GRUPOS.forEach((g) => {
    const raices = [];
    g.nodos.forEach((nombre) => {
      const hallados = buscarNodos(modelo, nombre);
      if (!hallados.length) {
        console.warn(`wallVisibility [${g.nombre}]: no se encontro "${nombre}"`);
      }
      raices.push(...hallados);
    });
    if (!raices.length) return;

    // A que pared siguen
    let pared = g.sigueA ? porNombre[g.sigueA] : null;
    if (!pared && principales.length) {
      const c = cajaDe(raices).getCenter(new THREE.Vector3());
      let mejor = Infinity;
      principales.forEach((p) => {
        const d = p.caja.distanceToPoint(c);
        if (d < mejor) { mejor = d; pared = p; }
      });
    }
    if (!pared) return;

    entradas.push({
      raices,
      materiales: prepararMateriales(raices, vistas),
      normal: pared.normal,
      centro: pared.centro,
      opacidadActual: 1,
    });
  });

  return entradas;
}

/**
 * Llamar en cada frame del loop de render (despues de que termine la intro).
 */
export function actualizarParedesTransparentes(paredes, camera, delta) {
  const direccion = new THREE.Vector3();
  const VELOCIDAD_TRANSICION = 6; // mas alto = se desvanece mas rapido

  paredes.forEach((p) => {
    direccion.copy(camera.position).sub(p.centro);
    const camaraAdentro = direccion.dot(p.normal) > 0;
    const objetivo = camaraAdentro ? 1 : 0;

    p.opacidadActual += (objetivo - p.opacidadActual) * Math.min(delta * VELOCIDAD_TRANSICION, 1);
    const o = p.opacidadActual;

    const visible = o > 0.01;
    p.raices.forEach((r) => { r.visible = visible; });

    p.materiales.forEach(({ m, opBase, dwBase }) => {
      m.opacity = opBase * o;
      // sin escribir profundidad mientras se desvanece, para evitar artefactos
      m.depthWrite = o > 0.99 ? dwBase : false;
    });
  });
}