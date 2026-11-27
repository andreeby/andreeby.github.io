import * as THREE from 'three';

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02030a); // mismo tono nocturno que usamos en Blender

export const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(2.5, 2.2, 4.5);

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

document.querySelector('#app').appendChild(renderer.domElement);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------
// Luz base NOCTURNA. Solo da una silueta azul indigo a los objetos; el
// caracter de la habitacion lo ponen las luces de neon de interiorLighting.js.
//   - sube/baja el valor 0.28 si quieres mas o menos luz ambiente general
// ---------------------------------------------------------------------
const luzAmbiente = new THREE.HemisphereLight(0x4a5cc0, 0x080b1e, 0.28);
scene.add(luzAmbiente);

// Luz de luna: casi imperceptible, solo para dar forma a los volumenes
const luzPrincipal = new THREE.DirectionalLight(0x6f8fff, 0.12);
luzPrincipal.position.set(2, 4, 2);
scene.add(luzPrincipal);