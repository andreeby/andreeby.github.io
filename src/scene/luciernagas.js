import * as THREE from 'three';

// --- Ajustes rapidos ---
const CANTIDAD = 280;        // sube para mas luciernagas (en movil conviene no pasar de ~300)
const RADIO_MAX = 36;        // hasta donde se reparten (la ciudad empieza en 38)
const ALTURA_MIN = 0.35;     // metros sobre el agua
const ALTURA_MAX = 4.5;
const TAMANO = 1.0;          // multiplica el tamano de todas

// Paleta de la marca: esmeralda, cian, turquesa y algun morado
const PALETA = [0x2effc0, 0x5ff5ff, 0x00d4ff, 0x7dffd6, 0x9b5cff].map((c) => new THREE.Color(c));

/**
 * Luciernagas que flotan sobre el agua. El movimiento y el parpadeo se
 * calculan en la GPU (un solo draw call). Como son parte de la escena, el
 * Reflector del lago tambien las refleja en el agua.
 */
export function crearLuciernagas({ scene, caja, nivelAgua }) {
  const centro = caja.getCenter(new THREE.Vector3());
  const radioCasco = Math.hypot(caja.max.x - caja.min.x, caja.max.z - caja.min.z) * 0.5;

  const pos = new Float32Array(CANTIDAD * 3);
  const fase = new Float32Array(CANTIDAD);
  const tam = new Float32Array(CANTIDAD);
  const col = new Float32Array(CANTIDAD * 3);

  const dentroDelCuarto = (x, z) =>
    x > caja.min.x - 1 && x < caja.max.x + 1 && z > caja.min.z - 1 && z < caja.max.z + 1;

  for (let i = 0; i < CANTIDAD; i++) {
    let x, z;
    do {
      // la mitad cerca de la habitacion (se ven mejor), la otra mitad repartida lejos
      const [r0, r1] = i % 2 === 0 ? [radioCasco + 1, 14] : [14, RADIO_MAX];
      const r = Math.sqrt(r0 * r0 + Math.random() * (r1 * r1 - r0 * r0)); // reparto uniforme por area
      const a = Math.random() * Math.PI * 2;
      x = centro.x + Math.cos(a) * r;
      z = centro.z + Math.sin(a) * r;
    } while (dentroDelCuarto(x, z));   // nunca nacen dentro de la habitacion

    pos[i * 3] = x;
    pos[i * 3 + 1] = nivelAgua + ALTURA_MIN + Math.random() * (ALTURA_MAX - ALTURA_MIN);
    pos[i * 3 + 2] = z;
    fase[i] = Math.random();
    tam[i] = (0.7 + Math.pow(Math.random(), 2) * 1.3) * TAMANO;

    const c = PALETA[Math.floor(Math.random() * PALETA.length)];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aFase', new THREE.BufferAttribute(fase, 1));
  geo.setAttribute('aTam', new THREE.BufferAttribute(tam, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: `
      attribute float aFase;
      attribute float aTam;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vBrillo;
      void main() {
        vColor = aColor;
        float t = uTime;
        float p = aFase * 6.2831;

        // deriva lenta e irregular (dos armonicos por eje)
        vec3 deriva = vec3(
          sin(t * 0.31 + p) + 0.5 * sin(t * 0.77 + p * 2.3),
          0.45 * sin(t * 0.52 + p * 3.1),
          cos(t * 0.27 + p * 1.7) + 0.5 * sin(t * 0.69 + p * 2.9)
        ) * 1.2;

        // parpadeo suave y desfasado: cada una late a su propio ritmo
        float latido = sin(t * (0.7 + fract(aFase * 7.0)) + p * 3.0) * 0.5 + 0.5;
        vBrillo = 0.15 + 0.85 * smoothstep(0.25, 0.95, latido);

        vec4 mv = modelViewMatrix * vec4(position + deriva, 1.0);
        gl_PointSize = clamp(aTam * uPixelRatio * 70.0 / -mv.z, 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vBrillo;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;     // 0 centro -> 1 borde
        float halo = pow(max(1.0 - d, 0.0), 2.5);
        float nucleo = smoothstep(0.35, 0.0, d);
        vec3 c = vColor * halo + vec3(1.0) * nucleo * 0.6;
        gl_FragColor = vec4(c, (halo + nucleo) * vBrillo);
      }
    `,
  });

  const puntos = new THREE.Points(geo, material);
  puntos.frustumCulled = false;   // se mueven en GPU: la caja de la geometria no es fiable
  scene.add(puntos);

  return {
    actualizar(t) {
      material.uniforms.uTime.value = t;
    },
  };
}
