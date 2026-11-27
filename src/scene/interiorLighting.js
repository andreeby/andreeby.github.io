import * as THREE from 'three';

// =====================================================================
//  AJUSTES RAPIDOS
// =====================================================================
// Sube o baja TODA la iluminacion interior de una vez.
// (1 = ambiente nocturno; 0.6 = aun mas oscuro; 1.5 = mas luminoso)
const INTENSIDAD_GLOBAL = 1.0;

// Paleta de la marca: cian #35C7F4 / #68E5FF, morado #A855F7, esmeralda #22D3A7,
// y un unico acento calido (como la lampara naranja de la imagen de referencia).
//
//  frac:    posicion como fraccion de la caja de la habitacion [x, y, z] (0 = minimo, 1 = maximo)
//  buscar:  nombres de nodos de Blender donde anclar la luz (si existen; si no, usa frac)
//  offset:  metros respecto al centro del nodo encontrado
//  max:     cuantos nodos encontrados pueden llevar luz
//  vibra:   cuanto "respira" la luz (0.08 = +-8 %)
//  base:    intensidad en candelas (Three r155+)
const LUCES = [
  // relleno frio del techo, muy tenue
  { id: 'techo', color: 0x35c7f4, base: 2.0, frac: [0.5, 0.88, 0.5], fase: 0, vibra: 0.06 },
  // neblina morada de fondo
  { id: 'morado', color: 0xa855f7, base: 3.2, frac: [0.2, 0.55, 0.2], fase: 2.1, vibra: 0.08 },
  // acento esmeralda en la esquina opuesta
  { id: 'esmeralda', color: 0x22d3a7, base: 1.8, frac: [0.8, 0.45, 0.8], fase: 4.2, vibra: 0.08 },
  // brillo cian que sube desde el piso
  { id: 'piso', color: 0x68e5ff, base: 1.2, frac: [0.5, 0.1, 0.5], fase: 1.0, vibra: 0.08 },
  // resplandor de las pantallas sobre el escritorio
  {
    id: 'pantallas', color: 0x68e5ff, base: 1.1, fase: 1.7, vibra: 0.14,
    buscar: ['tablero', 'escritorio'], offset: [0, 0.7, 0], frac: [0.8, 0.45, 0.2],
  },
  // punto calido de lampara
  {
    id: 'lampara', color: 0xffa861, base: 1.6, fase: 3.3, vibra: 0.03,
    buscar: ['lampara', 'lámpara', 'lamp'], max: 3, offset: [0, -0.05, 0], frac: [0.12, 0.78, 0.2],
  },
];

// =====================================================================

// Devuelve los nodos del modelo cuyo nombre contiene alguna de las claves
// (usa la primera clave que encuentre algo; descarta hijos de nodos ya hallados).
function buscarNodos(raiz, claves, max) {
  for (const clave of claves) {
    const k = clave.toLowerCase();
    const hallados = [];
    raiz.traverse((o) => {
      if (o.name && o.name.toLowerCase().includes(k)) hallados.push(o);
    });
    const topes = hallados.filter((o) => {
      for (let p = o.parent; p; p = p.parent) if (hallados.includes(p)) return false;
      return true;
    });
    if (topes.length) return topes.slice(0, max);
  }
  return [];
}

/**
 * Luces de neon dentro de la habitacion, colocadas en proporcion a su caja
 * (Box3). `modelo` es opcional: si se pasa, algunas luces se anclan a objetos
 * de Blender (escritorio, lamparas) cuando existen.
 */
export function crearIluminacionInterior(scene, caja, modelo) {
  const tamano = caja.getSize(new THREE.Vector3());
  const alcance = Math.max(tamano.x, tamano.z) * 1.6;

  const desdeFraccion = (f) => new THREE.Vector3(
    caja.min.x + tamano.x * f[0],
    caja.min.y + tamano.y * f[1],
    caja.min.z + tamano.z * f[2]
  );

  const luces = [];

  LUCES.forEach((d) => {
    let posiciones = [];

    if (modelo && d.buscar) {
      const nodos = buscarNodos(modelo, d.buscar, d.max || 1);
      posiciones = nodos.map((n) => {
        const c = new THREE.Box3().setFromObject(n).getCenter(new THREE.Vector3());
        if (d.offset) c.add(new THREE.Vector3(...d.offset));
        return { pos: c, nombre: n.name };
      });
    }
    if (!posiciones.length) posiciones = [{ pos: desdeFraccion(d.frac), nombre: null }];

    posiciones.forEach(({ pos, nombre }, k) => {
      const base = d.base * INTENSIDAD_GLOBAL;
      const luz = new THREE.PointLight(d.color, base, alcance, 2);
      luz.position.copy(pos);
      scene.add(luz);
      luces.push({ luz, base, fase: d.fase + k * 1.3, vibra: d.vibra });
      console.log(`[luces] ${d.id}${nombre ? ` anclada a "${nombre}"` : ' (posicion por defecto)'}`);
    });
  });

  return {
    // respiracion lenta: se siente "viva" sin parpadear
    actualizar(t) {
      luces.forEach((l) => {
        const v = 1 + l.vibra * Math.sin(t * 0.9 + l.fase) + l.vibra * 0.4 * Math.sin(t * 2.7 + l.fase * 1.3);
        l.luz.intensity = l.base * v;
      });
    },
  };
}