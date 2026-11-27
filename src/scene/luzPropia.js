import * as THREE from 'three';

// =====================================================================
//  AJUSTES RAPIDOS
// =====================================================================
const RELLENO = 0.9;               // luz de relleno que multiplica el color propio (0 = sin relleno)
const COLOR_RELLENO = 0xbfd8ff;    // tinte del relleno (azul palido: luz de luna)
const PISO_MINIMO = 0.025;         // luz minima aun en lo mas negro (para que la sudadera no se pierda)
const COLOR_PISO = 0x2a4a8a;       // color de ese piso minimo
const COLOR_BORDE = 0x35c7f4;      // borde luminoso (cian de la marca)
const INTENSIDAD_BORDE = 0.55;     // 0 = sin borde
const POTENCIA_BORDE = 2.5;        // mas alto = borde mas fino

// ---- Brazos de la nutria final (otter.glb) ----
// Si los brazos llegan del .glb sin su material (se ven blancos), se les pone el de la sudadera.
const FORZAR_BRAZOS = true;        // true = siempre; false = solo si se ven claros / sin color
const COLOR_BRAZOS = 0x14161d;     // mismo negro de la sudadera
const RUGOSIDAD_BRAZOS = 0.9;
const HUESOS_BRAZO = /^(Brazo|Antebrazo)[RL]$/;           // huesos que mueven los brazos
const NOMBRE_BRAZO = /brazo|sleeve|manga|(^|[^a-z])arm([^a-z]|[rl]?$)/i;   // malla o material llamado "brazo"...
const FRACCION_BRAZO = 0.6;        // una malla es "brazo" si al menos este % de su peso va a esos huesos

// =====================================================================

// Uniforms compartidos: todos los materiales de la nutria usan los mismos
const U = {
  relleno: { value: new THREE.Color(COLOR_RELLENO).multiplyScalar(RELLENO) },
  piso: { value: new THREE.Color(COLOR_PISO).multiplyScalar(PISO_MINIMO / 0.1) },
  borde: { value: new THREE.Color(COLOR_BORDE) },
  intBorde: { value: INTENSIDAD_BORDE },
  potBorde: { value: POTENCIA_BORDE },
};

// ---------------------------------------------------------------------
//  Correccion de brazos
// ---------------------------------------------------------------------
let materialBrazos = null;

// Que parte de una malla con esqueleto esta pegada a los huesos del brazo (0 a 1)
function fraccionBrazo(malla) {
  if (!malla.isSkinnedMesh || !malla.skeleton) return 0;
  const idx = malla.geometry.attributes.skinIndex;
  const pesos = malla.geometry.attributes.skinWeight;
  if (!idx || !pesos) return 0;
  const huesos = malla.skeleton.bones;
  let brazo = 0;
  let total = 0;
  for (let i = 0; i < idx.count; i++) {
    for (let k = 0; k < 4; k++) {
      const w = pesos.getComponent(i, k);
      if (w <= 0) continue;
      const hueso = huesos[idx.getComponent(i, k)];
      total += w;
      if (hueso && HUESOS_BRAZO.test(hueso.name)) brazo += w;
    }
  }
  return total ? brazo / total : 0;
}

function seVeClaro(m) {
  if (!m) return true;
  if (!m.map && m.color) {
    const c = m.color;
    if (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.5) return true;
  }
  if (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.2) return true;
  return false;
}

function corregirBrazos(raiz) {
  if (!raiz.getObjectByName('BrazoR') && !raiz.getObjectByName('BrazoL')) return;   // no es la nutria final
  if (!materialBrazos) {
    materialBrazos = new THREE.MeshStandardMaterial({
      color: COLOR_BRAZOS,
      roughness: RUGOSIDAD_BRAZOS,
      metalness: 0,
    });
    materialBrazos.name = 'Brazos_Sudadera';
  }

  const informe = [];
  raiz.traverse((o) => {
    if (!o.isMesh || o.userData.brazosRevisados) return;
    o.userData.brazosRevisados = true;

    const fraccion = fraccionBrazo(o);
    const mallaBrazo = fraccion >= FRACCION_BRAZO || NOMBRE_BRAZO.test(o.name || '');
    const lista = Array.isArray(o.material) ? o.material : [o.material];
    informe.push(`${o.name || '(sin nombre)'} [${lista.map((m) => (m && m.name) || '-').join(', ')}] brazo=${Math.round(fraccion * 100)}%`);

    const nuevos = lista.map((m) => {
      const esBrazo = mallaBrazo || (m && NOMBRE_BRAZO.test(m.name || ''));
      if (!esBrazo) return m;
      if (!FORZAR_BRAZOS && !seVeClaro(m)) return m;
      return materialBrazos;
    });
    o.material = Array.isArray(o.material) ? nuevos : nuevos[0];
  });

  // Si los brazos siguen mal, copia esta lista y se ve que mallas y materiales trae el .glb
  if (informe.length) console.log('[luzPropia] mallas de la nutria final:\n  ' + informe.join('\n  '));
}

/**
 * Da "luz propia" a un personaje: su aspecto no depende de donde este parado
 * y NO ilumina nada a su alrededor (no es una luz de la escena, es un termino
 * extra dentro del shader de sus propios materiales).
 *
 * Se puede llamar varias veces sobre el mismo objeto: los materiales que ya
 * tienen la luz propia se saltan. Despues de cargar el modelo final:
 *   await personaje.cargarModelo('/models/personaje-nutria.glb');
 *   aplicarLuzPropia(personaje.grupo);
 */
export function aplicarLuzPropia(raiz) {
  corregirBrazos(raiz);     // primero el material de los brazos; despues se le suma la luz propia

  raiz.traverse((o) => {
    if (!o.isMesh) return;
    const materiales = Array.isArray(o.material) ? o.material : [o.material];

    materiales.forEach((m) => {
      // solo los materiales con iluminacion (los "Basic" ya se ven planos y brillantes)
      if (!m || !m.isMeshStandardMaterial || m.userData.luzPropia) return;
      m.userData.luzPropia = true;

      m.onBeforeCompile = (shader) => {
        shader.uniforms.uLP_relleno = U.relleno;
        shader.uniforms.uLP_piso = U.piso;
        shader.uniforms.uLP_borde = U.borde;
        shader.uniforms.uLP_intBorde = U.intBorde;
        shader.uniforms.uLP_potBorde = U.potBorde;

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform vec3 uLP_relleno;
            uniform vec3 uLP_piso;
            uniform vec3 uLP_borde;
            uniform float uLP_intBorde;
            uniform float uLP_potBorde;`
          )
          .replace(
            '#include <lights_fragment_end>',
            `#include <lights_fragment_end>
            {
              // ---- luz propia del personaje ----
              float lpBorde = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), uLP_potBorde);
              reflectedLight.indirectDiffuse += diffuseColor.rgb * uLP_relleno + uLP_piso;
              totalEmissiveRadiance += uLP_borde * lpBorde * uLP_intBorde;
            }`
          );
      };

      // cache propia para que el shader modificado no se mezcle con el de otros materiales
      m.customProgramCacheKey = () => 'luzPropiaPersonaje';
      m.needsUpdate = true;
    });
  });
}