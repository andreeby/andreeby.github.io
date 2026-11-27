import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { scene, camera, renderer } from './core/renderer.js';
import { cargarHabitacion } from './scene/loadRoom.js';
import { planificarIntro, reproducirIntro } from './scene/intro.js';
import {
  configurarParedesTransparentes,
  actualizarParedesTransparentes
} from './scene/wallVisibility.js';
import { crearEntorno } from './scene/environment.js';
import { iniciarFlotacion } from './scene/flotacion.js';
import { crearIluminacionInterior } from './scene/interiorLighting.js';
import { crearNavegacion } from './scene/navigation.js';
import { crearLuciernagas } from './scene/luciernagas.js';
import { crearPeces } from './scene/peces.js';
import { crearPersonaje } from './scene/personaje.js';
import { aplicarLuzPropia } from './scene/luzPropia.js';
import { crearPuerta } from './scene/puerta.js';
import { crearHologramas } from './scene/hologramas.js';
import { crearEstanteria } from './scene/estanteria.js';

import { crearPantallaLaptop } from './scene/pantallaLaptop.js';
import { crearModalLaptop } from './scene/laptopModal.js';

import { crearDialogo } from './scene/dialogo.js';
import { crearTutorial } from './scene/tutorial.js';
import { MENSAJES } from './scene/mensajes.js';
import { crearPantallaCarga } from './scene/pantallaCarga.js';


// --- Ajustes rapidos ---
const HUNDIMIENTO = 0.3;
const RADIO_JAULA = 26;
const ALTURA_MAX_CAMARA = 14;


// --- Pantalla de carga unica (logo Y que se dibuja con tinta de neon) ---
// Un solo porcentaje para TODO: habitacion + nutria.
const pantallaCarga = crearPantallaCarga();


// Fondo: cielo estrellado + ciudad + lago
const entorno = crearEntorno(scene);


// Camara provisional mientras carga (la intro la coloca bien al empezar)
camera.position.set(0.6, 1.5, 2.5);
camera.lookAt(0.6, 1.0, 0);


// OrbitControls deshabilitado hasta que termine la intro
const controls = new OrbitControls(camera, renderer.domElement);

controls.enabled = false;
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 0.4;
controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI * 0.495;


// --- Estado global ---
let mixer = null;
let paredesTransparentes = [];
let flotacion = null;
let iluminacion = null;
let navegacion = null;
let luciernagas = null;
let peces = null;
let personaje = null;
let puerta = null;
let hologramas = null;
let estanteria = null;

let pantallaLaptop = null;
let modalLaptop = null;

let dialogo = null;
let tutorial = null;
let yaAbrioLaptop = false;      // true cuando la nutria ya abrio la laptop alguna vez
let pistaLaptopDicha = false;   // la pista "toca la laptop" se dice una sola vez

let tiempo = 0;

const clock = new THREE.Clock();


cargarHabitacion('/models/habitacion.glb', (pct) => {
  pantallaCarga.progreso('habitacion', pct);
}).then(async ({ modelo, mixer: m, acciones }) => {

  pantallaCarga.progreso('habitacion', 100);

  mixer = m;


  // ------------------------------------------------------------
  // MEDIDAS DE LA HABITACION
  // ------------------------------------------------------------

  const caja = new THREE.Box3().setFromObject(modelo);
  const centro = caja.getCenter(new THREE.Vector3());

  console.log(
    'Base de la habitacion en Y =',
    caja.min.y.toFixed(2)
  );


  // ------------------------------------------------------------
  // PLAN DE LA INTRO (posicion de la nutria + recorrido de camara)
  // Se calcula ahora, con la puerta aun cerrada.
  // ------------------------------------------------------------

  const plan = planificarIntro(modelo, caja);


  // ------------------------------------------------------------
  // AGUA + FLOTACION
  // ------------------------------------------------------------

  const nivelAgua = caja.min.y + HUNDIMIENTO;

  entorno.ajustarAlturaLago(nivelAgua);
  entorno.abrirHueco(caja);

  flotacion = iniciarFlotacion({
    scene,
    modelo,
    caja,
    nivelAgua,
  });


  // ------------------------------------------------------------
  // LUCIERNAGAS
  // ------------------------------------------------------------

  luciernagas = crearLuciernagas({
    scene,
    caja,
    nivelAgua,
  });


  // ------------------------------------------------------------
  // PECES (nadando y saltando sobre el lago)
  // ------------------------------------------------------------

  peces = crearPeces({
    scene,
    caja,
    nivelAgua,
  });


  // ------------------------------------------------------------
  // ILUMINACION INTERIOR
  // (se le pasa el modelo para anclar luces a escritorio / lamparas)
  // ------------------------------------------------------------

  iluminacion = crearIluminacionInterior(
    scene,
    caja,
    modelo
  );


  // ------------------------------------------------------------
  // NAVEGACION
  // ------------------------------------------------------------

  navegacion = crearNavegacion({
    camera,
    controls,
    domElement: renderer.domElement,
    contenedor: document.querySelector('#app'),
    centro,
    limites: {
      radioCamara: RADIO_JAULA,
      radioObjetivo: RADIO_JAULA - 4,
      yMin: nivelAgua + 0.5,
      yMax: nivelAgua + ALTURA_MAX_CAMARA,
    },
  });


  // ------------------------------------------------------------
  // LAPTOP
  // ------------------------------------------------------------

  // Hace que la pantalla fisica de la laptop pueda iluminarse.
  pantallaLaptop = crearPantallaLaptop({
    modelo,
  });


  // Crea el modal HTML que representa el "sistema operativo".
  modalLaptop = crearModalLaptop({
    onAbrir: () => {
      // Al abrir el portafolio:
      // - detenemos la navegacion 3D
      // - dejamos la pantalla encendida

      if (navegacion) {
        navegacion.desactivar?.();
      }

      controls.enabled = false;

      // Los globos de la nutria esperan mientras el portafolio esta abierto
      dialogo?.pausar(true);
    },

    onCerrar: () => {
      // Al cerrar el portafolio:
      // - volvemos a la habitacion
      // - apagamos la pantalla

      pantallaLaptop?.apagar();

      controls.enabled = true;

      if (navegacion) {
        navegacion.activar();
      }

      dialogo?.pausar(false);
      dialogo?.decirEvento('laptopCerrada');
    },
  });


  // ------------------------------------------------------------
  // PERSONAJE
  // ------------------------------------------------------------

  personaje = crearPersonaje({

    modelo,
    camera,
    domElement: renderer.domElement,
    caja,

    // La nutria aparece frente a la puerta (calculado en la intro)
    spawn: { x: plan.personaje.x, z: plan.personaje.z },

    // ----------------------------------------------------------
    // CUANDO TERMINA LA INTERACCION
    // ----------------------------------------------------------

    onInteractuar: (id) => {

      console.log(
        'Interaccion terminada con:',
        id
      );

      if (id === 'laptop') {

        yaAbrioLaptop = true;

        // La pantalla queda encendida.
        pantallaLaptop?.encender();

        // Abrimos el sistema operativo.
        modalLaptop?.abrir();
      }
    },


    // ----------------------------------------------------------
    // CUANDO LA NUTRIA LLEGA AL OBJETO
    // ----------------------------------------------------------

    onComenzarInteraccion: (id) => {

      console.log(
        'Comenzando interaccion con:',
        id
      );

      if (id === 'laptop') {

        // Encendemos la pantalla cuando la nutria
        // comienza a interactuar con ella.
        pantallaLaptop?.encender();
        dialogo?.decirEvento('laptopEncendiendo');
      }
    },


    // ----------------------------------------------------------
    // SI LA INTERACCION SE CANCELA
    // ----------------------------------------------------------

    onCancelarInteraccion: (id) => {

      console.log(
        'Interaccion cancelada con:',
        id
      );

      if (id === 'laptop') {
        pantallaLaptop?.apagar();
      }
    },


    // ----------------------------------------------------------
    // CUANDO SE SUBE A UN MUEBLE, SE BAJA, SE ACUESTA O DESPIERTA
    // ----------------------------------------------------------

    onEvento: (tipo, id) => {

      if (tipo === 'subir') {
        if (id === 'silla') dialogo?.decirEvento('subirSilla');   // en la cama habla al acostarse
      } else if (tipo === 'bajar') {
        dialogo?.decirEvento('bajar');
      } else if (tipo === 'acostar') {
        dialogo?.decirEvento('acostar');
      } else if (tipo === 'dormir') {
        dialogo?.decirEvento('dormir');
      } else if (tipo === 'despertar') {
        dialogo?.decirEvento('despertar');
      }
    },
  });


  // ------------------------------------------------------------
  // GLOBOS DE DIALOGO DE LA NUTRIA
  // Los textos estan en scene/mensajes.js
  // ------------------------------------------------------------

  dialogo = crearDialogo({
    camera,
    catalogo: MENSAJES.eventos,

    // el globo se ancla a la cabeza de la nutria (sube/baja con alturaExtra en dialogo.js)
    anclaje: (salida) => personaje.posicionCabeza(salida),

    // si el mensaje trae `expresion`, la nutria la hace al empezar a hablar
    alHablar: (mensaje) => {
      if (mensaje.expresion) personaje.expresion(mensaje.expresion);
    },
  });


  // La pista de la laptop se dice una vez; desde ahi empiezan las frases espontaneas
  function pistaLaptop() {
    if (pistaLaptopDicha) return;
    pistaLaptopDicha = true;

    dialogo.decirEvento('laptopPista');

    dialogo.iniciarOciosos({
      lista: () => (yaAbrioLaptop
        ? MENSAJES.ociosos
        : [...MENSAJES.ociososSinLaptop, ...MENSAJES.ociosos]),

      // solo habla si esta quieta (y despierta) y no hay ninguna ventana abierta
      puede: () => personaje.estado === 'idle'
        && !personaje.acostada
        && !modalLaptop?.estaAbierto()
        && !tutorial?.estaAbierto()
        && !estanteria?.estaAbierto(),
    });
  }


  // ------------------------------------------------------------
  // TUTORIAL (se abre solo al terminar la intro la primera vez)
  // ------------------------------------------------------------

  tutorial = crearTutorial({
    onAbrir: () => {
      navegacion?.desactivar();
      controls.enabled = false;
      dialogo.pausar(true);
    },

    onCerrar: () => {
      controls.enabled = true;
      navegacion?.activar();
      dialogo.pausar(false);

      pistaLaptop();     // (no hace nada si ya se dijo)
    },
  });


  // Luz propia de la nutria provisional (queda de respaldo si otter.glb no carga).
  aplicarLuzPropia(personaje.grupo);


  // ------------------------------------------------------------
  // NUTRIA FINAL (public/models/otter.glb)
  // Se espera a que cargue antes de empezar la intro.
  // ------------------------------------------------------------

  try {
    await personaje.cargarNutria('/models/otter.glb', {
      onProgress: (pct) => {
        pantallaCarga.progreso('nutria', pct);
      },
    });

    // Luz propia tambien para los materiales del modelo nuevo.
    aplicarLuzPropia(personaje.grupo);

    // Para probar poses desde la consola del navegador:
    //   nutria.poner('BrazoR', -50, 0, 30)   nutria.soltar()   nutria.expresion('sorpresa')
    window.nutria = personaje.rig;
  } catch (error) {
    console.warn('No se pudo cargar otter.glb; se queda la nutria provisional.', error);
  }

  // Avisa que ya todo cargo; la pantalla termina su dibujo y se desvanece sola.
  // Se espera justo antes de la intro para que esta no empiece tapada.
  const finCarga = pantallaCarga.terminar();


  // ------------------------------------------------------------
  // PUERTA (el pomo gira con la hoja; clic = abrir / cerrar)
  // Se crea DESPUES del personaje y ANTES de la intro.
  // ------------------------------------------------------------

  puerta = crearPuerta({
    modelo,
    camera,
    domElement: renderer.domElement,
    ignorar: [personaje.grupo.parent],   // la nutria no bloquea el clic
  });


  // ------------------------------------------------------------
  // HOLOGRAMAS (laptop siempre; cama y silla al pasar el mouse)
  // Se activan ya, antes de que empiece la intro.
  // ------------------------------------------------------------

  hologramas = crearHologramas({
    modelo,
    camera,
    domElement: renderer.domElement,
    objetos: [...personaje.interactivos, ...personaje.subibles],
    ignorar: [personaje.grupo.parent],
  });

  hologramas.activar();


  // ------------------------------------------------------------
  // ESTANTERIA (libros y mangas interactivos)
  // Carga los .glb de los libros y los coloca en las filas del cuarto
  // (Empties Fila_Libro_01_Inicio / _Fin ... creados en Blender).
  // Los datos de cada libro estan en data/libros.js.
  // Si algo falla, el resto del portafolio sigue funcionando.
  // ------------------------------------------------------------

  try {
    estanteria = await crearEstanteria({
      scene,
      modelo,
      camera,
      domElement: renderer.domElement,

      // Mientras se lee un libro: sin navegacion, sin orbitar y sin globos de la nutria
      onAbrir: () => {
        navegacion?.desactivar();
        controls.enabled = false;
        dialogo?.pausar(true);
      },

      onCerrar: () => {
        controls.enabled = true;
        navegacion?.activar();
        dialogo?.pausar(false);
      },
    });
  } catch (error) {
    console.warn('No se pudo crear la estanteria; el cuarto queda sin libros interactivos.', error);
  }


  // ------------------------------------------------------------
  // INTRO
  // ------------------------------------------------------------

  await finCarga;

  let introMensaje = 0;

  reproducirIntro({
    modelo,
    camera,
    plan,

    // La nutria saluda cuando la camara ya cruzo la puerta
    onProgreso: (p) => {
      if (introMensaje === 0 && p > 0.45) {
        introMensaje = 1;
        MENSAJES.intro.forEach((m) => dialogo.decir(m));
      }
    },

    onComplete: ({ lookTarget }) => {

      controls.target.copy(lookTarget);

      controls.enabled = true;

      navegacion.activar();

      personaje.activar();

      estanteria?.activar();

      personaje.saludar();


      // Cuando la nutria termina de presentarse:
      //   - primera vez: se abre el tutorial (y al cerrarlo, ella da la pista de la laptop)
      //   - si ya lo viste: pasa directo a la pista de la laptop
      tutorial.mostrarBoton();

      if (introMensaje === 0) {      // por si la intro fue tan corta que no llego a hablar
        introMensaje = 1;
        MENSAJES.intro.forEach((m) => dialogo.decir(m));
      }

      dialogo.cuandoVacio(() => {
        if (tutorial.yaVisto()) pistaLaptop();
        else tutorial.abrir();
      });


      // La puerta se cierra sola (con una pequena pausa) y desde ahora se puede tocar
      puerta.cerrar(0.5);
      puerta.activar();


      paredesTransparentes =
        configurarParedesTransparentes(
          modelo,
          controls.target
        );


      const balanceo =
        acciones['Silla_Balanceo_Idle'];

      if (balanceo) {
        balanceo.play();
      }
    },
  });

});


// ============================================================
// BUCLE PRINCIPAL
// ============================================================

function animar() {

  requestAnimationFrame(animar);


  const delta = clock.getDelta();

  tiempo += delta;


  // Entorno
  entorno.actualizar(delta);


  // Animaciones de la habitacion
  if (mixer) {
    mixer.update(delta);
  }


  // Flotacion
  if (flotacion) {
    flotacion.actualizar(tiempo);
  }


  // Iluminacion
  if (iluminacion) {
    iluminacion.actualizar(tiempo);
  }


  // Luciernagas
  if (luciernagas) {
    luciernagas.actualizar(tiempo);
  }


  // Peces
  if (peces) {
    peces.actualizar(tiempo, delta);
  }


  // Personaje
  if (personaje) {
    personaje.actualizar(delta);
  }


  // Hologramas
  if (hologramas) {
    hologramas.actualizar(delta, tiempo);
  }


  // Camara
  if (controls.enabled) {
    controls.update();
  }


  // Navegacion
  if (navegacion) {
    navegacion.actualizar(delta);
  }


  // Globo de dialogo (despues de mover la camara y la nutria)
  if (dialogo) {
    dialogo.actualizar(delta);
  }


  // Libros y mangas (despues de mover la camara: el libro que se lee la sigue)
  if (estanteria) {
    estanteria.actualizar(delta, tiempo);
  }


  // Paredes transparentes
  if (paredesTransparentes.length) {

    actualizarParedesTransparentes(
      paredesTransparentes,
      camera,
      delta
    );
  }


  // Render
  renderer.render(
    scene,
    camera
  );
}


animar();