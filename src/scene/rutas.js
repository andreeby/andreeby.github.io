// =====================================================================
//  RUTAS: busca un camino que rodee los muebles (A* sobre una cuadricula)
//
//  Todo en coordenadas locales de la habitacion (x, z).
//  - area:       { minX, maxX, minZ, maxZ }  zona por donde se puede caminar
//  - obstaculos: lista de rectangulos { minX, maxX, minZ, maxZ } (se lee en cada
//                busqueda, asi que se puede ir modificando)
//  - radio:      cuanto se inflan los obstaculos para que el cuerpo no los roce
// =====================================================================

const DIAG = Math.SQRT2;

export function crearRutas({ area, obstaculos, radio = 0.18, celda = 0.08 }) {
  const nx = Math.max(2, Math.ceil((area.maxX - area.minX) / celda) + 1);
  const nz = Math.max(2, Math.ceil((area.maxZ - area.minZ) / celda) + 1);

  const aX = (i) => area.minX + i * celda;
  const aZ = (j) => area.minZ + j * celda;
  const aI = (x) => Math.round((x - area.minX) / celda);
  const aJ = (z) => Math.round((z - area.minZ) / celda);
  const dentro = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz;

  // Un punto esta bloqueado si queda dentro de un obstaculo inflado
  function bloqueado(x, z, extra = 0) {
    const r = radio + extra;
    for (const o of obstaculos) {
      if (x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r) return true;
    }
    return false;
  }

  // Hay camino recto y libre entre dos puntos?
  function lineaLibre(x0, z0, x1, z1) {
    const d = Math.hypot(x1 - x0, z1 - z0);
    const pasos = Math.max(1, Math.ceil(d / (celda * 0.5)));
    for (let k = 1; k < pasos; k++) {
      const t = k / pasos;
      if (bloqueado(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)) return false;
    }
    return true;
  }

  // Celda libre mas cercana a un punto (espiral de anillos)
  function celdaLibreCerca(x, z, libre) {
    const i0 = Math.min(nx - 1, Math.max(0, aI(x)));
    const j0 = Math.min(nz - 1, Math.max(0, aJ(z)));
    if (libre(i0, j0)) return [i0, j0];
    const max = Math.max(nx, nz);
    for (let r = 1; r < max; r++) {
      let mejor = null;
      let mejorD = Infinity;
      for (let di = -r; di <= r; di++) {
        for (let dj = -r; dj <= r; dj++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;     // solo el borde del anillo
          const i = i0 + di;
          const j = j0 + dj;
          if (!dentro(i, j) || !libre(i, j)) continue;
          const d = (i - i0) ** 2 + (j - j0) ** 2;
          if (d < mejorD) { mejorD = d; mejor = [i, j]; }
        }
      }
      if (mejor) return mejor;
    }
    return null;
  }

  /**
   * Devuelve los puntos INTERMEDIOS del camino de (x0,z0) a (x1,z1), en orden
   * (sin incluir el inicio ni el final). [] = el camino recto ya esta libre.
   * null = no hay camino.
   */
  function ruta(x0, z0, x1, z1) {
    if (lineaLibre(x0, z0, x1, z1)) return [];

    // cuadricula de bloqueos
    const bloq = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) bloq[j * nx + i] = bloqueado(aX(i), aZ(j)) ? 1 : 0;
    }
    const libre = (i, j) => dentro(i, j) && !bloq[j * nx + i];

    const ini = celdaLibreCerca(x0, z0, libre);
    const fin = celdaLibreCerca(x1, z1, libre);
    if (!ini || !fin) return null;

    // A*
    const g = new Float32Array(nx * nz).fill(Infinity);
    const padre = new Int32Array(nx * nz).fill(-1);
    const cerrado = new Uint8Array(nx * nz);
    const h = (i, j) => {
      const dx = Math.abs(i - fin[0]);
      const dz = Math.abs(j - fin[1]);
      return (dx + dz) + (DIAG - 2) * Math.min(dx, dz);     // distancia "octil"
    };

    const abierto = [];                                      // monton binario [f, indice]
    const push = (f, idx) => {
      abierto.push([f, idx]);
      let k = abierto.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (abierto[p][0] <= abierto[k][0]) break;
        [abierto[p], abierto[k]] = [abierto[k], abierto[p]];
        k = p;
      }
    };
    const pop = () => {
      const tope = abierto[0];
      const ult = abierto.pop();
      if (abierto.length) {
        abierto[0] = ult;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1;
          const r = l + 1;
          let m = k;
          if (l < abierto.length && abierto[l][0] < abierto[m][0]) m = l;
          if (r < abierto.length && abierto[r][0] < abierto[m][0]) m = r;
          if (m === k) break;
          [abierto[m], abierto[k]] = [abierto[k], abierto[m]];
          k = m;
        }
      }
      return tope;
    };

    const idxIni = ini[1] * nx + ini[0];
    const idxFin = fin[1] * nx + fin[0];
    g[idxIni] = 0;
    push(h(ini[0], ini[1]), idxIni);

    let encontrado = false;
    while (abierto.length) {
      const [, idx] = pop();
      if (cerrado[idx]) continue;
      cerrado[idx] = 1;
      if (idx === idxFin) { encontrado = true; break; }
      const ci = idx % nx;
      const cj = (idx - ci) / nx;

      for (let di = -1; di <= 1; di++) {
        for (let dj = -1; dj <= 1; dj++) {
          if (!di && !dj) continue;
          const i = ci + di;
          const j = cj + dj;
          if (!libre(i, j)) continue;
          // sin cortar esquinas: en diagonal, los dos vecinos laterales tambien deben estar libres
          if (di && dj && (!libre(ci + di, cj) || !libre(ci, cj + dj))) continue;
          const n = j * nx + i;
          if (cerrado[n]) continue;
          const nuevo = g[idx] + (di && dj ? DIAG : 1);
          if (nuevo < g[n]) {
            g[n] = nuevo;
            padre[n] = idx;
            push(nuevo + h(i, j), n);
          }
        }
      }
    }
    if (!encontrado) return null;

    // camino de celdas -> puntos
    let puntos = [];
    for (let n = idxFin; n !== -1; n = padre[n]) {
      const i = n % nx;
      puntos.push({ x: aX(i), z: aZ((n - i) / nx) });
    }
    puntos.reverse();
    // el inicio y el final reales (no los centros de celda)
    puntos[0] = { x: x0, z: z0 };
    puntos.push({ x: x1, z: z1 });

    // "estirar la cuerda": se saltan los puntos que se pueden unir en linea recta
    const suave = [puntos[0]];
    let a = 0;
    while (a < puntos.length - 1) {
      let b = puntos.length - 1;
      while (b > a + 1 && !lineaLibre(puntos[a].x, puntos[a].z, puntos[b].x, puntos[b].z)) b--;
      suave.push(puntos[b]);
      a = b;
    }
    return suave.slice(1, -1);
  }

  return { ruta, lineaLibre, bloqueado, celdaLibreCerca };
}
