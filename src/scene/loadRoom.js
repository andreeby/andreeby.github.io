import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import * as THREE from 'three';
import { scene } from '../core/renderer.js';

const dracoLoader = new DRACOLoader();
// Decodificador Draco LOCAL (public/draco/), copiado de node_modules/three/examples/jsm/libs/draco/gltf/
// Asi siempre coincide con tu version de three y no depende de gstatic.com
dracoLoader.setDecoderPath('/draco/');

const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

// =====================================================================
//  SILLA: material negro
//  Si la silla llega del .glb sin material (se ve blanca/gris), se le pone uno negro.
//  Se respetan las piezas con textura y las que brillan (neones, pantallas).
// =====================================================================
const SILLA = {
  buscar: /silla/i,                              // nodos de Blender que son la silla
  excepto: /led|neon|luz|emis|pantalla|screen|glow/i,   // materiales que NO se tocan
  color: 0x16181f,
  rugosidad: 0.55,
  metalico: 0.15,
  brilloBase: 0x0a1220,                          // un toque azul para que no se pierda en la oscuridad
};

function corregirSilla(modelo) {
  const nodos = [];
  modelo.traverse((o) => { if (o.name && SILLA.buscar.test(o.name)) nodos.push(o); });
  const raices = nodos.filter((o) => {
    for (let p = o.parent; p; p = p.parent) if (nodos.includes(p)) return false;
    return true;
  });
  if (!raices.length) {
    console.warn('[silla] no se encontro ningun nodo con "silla" en el nombre.');
    return;
  }

  const materialSilla = new THREE.MeshStandardMaterial({
    color: SILLA.color,
    roughness: SILLA.rugosidad,
    metalness: SILLA.metalico,
    emissive: SILLA.brilloBase,
    side: THREE.DoubleSide,
  });
  materialSilla.name = 'Silla_Negra';

  let cambiados = 0;
  const elegir = (m) => {
    if (!m) { cambiados++; return materialSilla; }
    if (m.map) return m;                                            // tiene textura propia
    if (SILLA.excepto.test(m.name || '')) return m;
    if (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.2) return m;   // brilla
    cambiados++;
    return materialSilla;
  };

  raices.forEach((raiz) => {
    raiz.traverse((o) => {
      if (!o.isMesh) return;
      o.material = Array.isArray(o.material) ? o.material.map(elegir) : elegir(o.material);
    });
  });
  console.log(`[silla] material negro aplicado a ${cambiados} pieza(s) de: ${raices.map((r) => r.name).join(', ')}`);
}

export function cargarHabitacion(ruta = '/models/habitacion.glb', onProgress) {
  return new Promise((resolve, reject) => {
    loader.load(
      ruta,
      (gltf) => {
        const modelo = gltf.scene;
        scene.add(modelo);
        corregirSilla(modelo);

        let mixer = null;
        const acciones = {};

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(modelo);
          gltf.animations.forEach((clip) => {
            acciones[clip.name] = mixer.clipAction(clip);
          });
        }

        resolve({ modelo, mixer, acciones });
      },
      (progreso) => {
        if (onProgress) onProgress((progreso.loaded / progreso.total) * 100);
      },
      (error) => {
        console.error('Error cargando la habitacion:', error);
        reject(error);
      }
    );
  });
}