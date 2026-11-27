import * as THREE from 'three';

/**
 * Hace que la habitacion "navegue" sobre el agua:
 *  - balanceo muy suave (sube/baja y se inclina unos milimetros)
 *  - 3 ondas concentricas que se expanden desde el casco y se desvanecen
 *
 * caja: Box3 de la habitacion (calculada en main.js ANTES de mover nada).
 */
export function iniciarFlotacion({ scene, modelo, caja, nivelAgua }) {
  const tamano = caja.getSize(new THREE.Vector3());
  const centro = caja.getCenter(new THREE.Vector3());
  const radioBase = Math.hypot(tamano.x, tamano.z) * 0.5;

  const baseY = modelo.position.y;

  // ---- ondas alrededor del casco ----
  const geo = new THREE.RingGeometry(0.96, 1, 96);
  const ondas = [0, 1, 2].map((i) => {
    const malla = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color: 0x7fe9ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    malla.rotation.x = -Math.PI / 2;
    malla.position.set(centro.x, nivelAgua + 0.03, centro.z);
    scene.add(malla);
    return { malla, fase: i / 3 };
  });

  return {
    actualizar(t) {
      // balanceo (amplitudes en metros / radianes: deliberadamente diminutas)
      modelo.position.y = baseY + Math.sin(t * 0.8) * 0.025;
      modelo.rotation.z = Math.sin(t * 0.6) * 0.004;
      modelo.rotation.x = Math.sin(t * 0.47 + 1.3) * 0.003;

      ondas.forEach((o) => {
        const p = (t * 0.18 + o.fase) % 1;       // 0 -> 1 y reinicia
        const escala = radioBase * (1.08 + p * 0.9);
        o.malla.scale.set(escala, escala, 1);
        o.malla.material.opacity = (1 - p) * (1 - p) * 0.35;
      });
    },
  };
}