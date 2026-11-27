// =====================================================================================
//  optimizar-modelos.mjs  —  Optimizador de modelos .glb del portafolio
// =====================================================================================
//  Procesa DOS carpetas:
//    - public/models                (habitacion, otter, props)
//    - public/portafolio/modelos    (Eye-Main, Heart-Main, Room-Main)
//
//  omite:       otter.glb, habitacion.glb (ya optimizados)
//  optimiza:    Eye-Main.glb, Heart-Main.glb, Room-Main.glb
//
//  Estrategia por modelo:
//   - Simplificación geométrica (con error relajado para que sí haga algo).
//   - limpiarAtributos: si el modelo NO tiene texturas, elimina TANGENT y TEXCOORD.
//   - textureCompress: texturas a WebP 2048px (si tiene).
//   - quantize: cuantiza posiciones/normales/UVs a enteros (KHR_mesh_quantization,
//     soportado por three.js sin tocar tu código).
//
//  Uso:
//    node optimizar-modelos.mjs --informe   (no modifica nada)
//    node optimizar-modelos.mjs             (optimiza de verdad)
//
//  Respaldos en modelos-originales/. Siempre parte de ahí, así que puedes
//  reejecutar sin degradar la calidad. Si cambias un modelo en Blender,
//  borra su copia en modelos-originales/ para que se regenere.
// =====================================================================================

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress, weldPrimitive, simplifyPrimitive, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';
import { readdirSync, statSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

// ------------------------------- AJUSTES GENERALES -------------------------------
const CARPETAS = [
  'public/models',                 // habitacion, otter, props
  'public/portafolio/modelos',     // Eye-Main, Heart-Main, Room-Main
];
const RESPALDO = 'modelos-originales';   // copias de seguridad (fuera de public)
const MAX_TEXTURA = 2048;                // px máximos por lado
const CALIDAD_WEBP = 85;                 // 1-100
const SOLO_SI_PESA_MAS_DE_MB = 2;        // props pequeños se ignoran

// Archivos que NO se tocan (ya optimizados o que no queremos modificar).
const SALTAR = new Set([
  'otter.glb',
  'habitacion.glb',
]);

// ------------------------- QUÉ SE HACE EN CADA ARCHIVO ---------------------------
// Los archivos que no aparezcan aquí solo reciben optimización de texturas.
const HABITACION_SIMPLIFICAR = [
  'cama', 'bed', 'almohada', 'pillow', 'sabana', 'manta', 'blanket',
  'ropa', 'cloth', 'alfombra', 'rug', 'peluche', 'planta', 'plant',
];
const HABITACION_RESPETAR = [
  'laptop', 'pantalla', 'screen', 'display', 'monitor', 'teclado', 'keyboard', 'mouse',
  'escritorio', 'desk', 'repisa', 'estanteria', 'estantería', 'shelf', 'libro', 'book',
  'puerta', 'door', 'cartelera', 'silla', 'chair', 'espejo', 'mirror', 'cortina', 'curtain',
];

const PERFILES = {
  // Eye-Main: 2.16M tris, 0 texturas. error relajado a 0.001 para que simplifique.
  'Eye-Main.glb': {
    texturas: true,
    geometria: { ratio: 0.7, error: 0.001, nodos: 'todos', respetar: [] },
    limpiarAtributos: true,   // no hay texturas -> TANGENT/TEXCOORD inútiles
    quantizar: true,
  },
  // Heart-Main: 797K tris pero 2.38M vértices (no comparte vértices). El grueso del
  // peso son TANGENT/TEXCOORD por vértice sin texturas. error relajado a 0.002.
  'Heart-Main.glb': {
    texturas: true,
    geometria: { ratio: 0.6, error: 0.002, nodos: 'todos', respetar: [] },
    limpiarAtributos: true,
    quantizar: true,
  },
  // Room-Main: sí tiene texturas -> conservar UVs y tangentes. Cuantizar es seguro.
  'Room-Main.glb': {
    texturas: true,
    geometria: { ratio: 0.8, error: 0.0005, nodos: HABITACION_SIMPLIFICAR, respetar: HABITACION_RESPETAR },
    limpiarAtributos: false,
    quantizar: true,
  },
};

// ---------------------------------------------------------------------------------
const SOLO_INFORMAR = process.argv.includes('--informe');
const mb = (bytes) => (bytes / 1048576).toFixed(2) + ' MB';
const num = (n) => Math.round(n).toLocaleString('es-ES');

function trisDe(prim) {
  if (prim.getMode() !== 4) return 0;
  const idx = prim.getIndices();
  const pos = prim.getAttribute('POSITION');
  return idx ? idx.getCount() / 3 : pos ? pos.getCount() / 3 : 0;
}
function trisMesh(mesh) {
  return mesh.listPrimitives().reduce((a, p) => a + trisDe(p), 0);
}
function nombresDe(node) {
  const lista = [];
  for (let n = node; n; n = n.getParentNode()) lista.push((n.getName() || '').toLowerCase());
  const mesh = node.getMesh();
  if (mesh) lista.push((mesh.getName() || '').toLowerCase());
  return lista;
}
const coincide = (nombres, fragmentos) =>
  fragmentos.some((f) => nombres.some((n) => n.includes(f.toLowerCase())));

function elegirMallas(doc, cfg) {
  const elegidas = new Set();
  const descartadas = new Set();
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const nombres = nombresDe(node);
    const quiere = cfg.nodos === 'todos' ? true : coincide(nombres, cfg.nodos);
    const bloqueado = cfg.respetar.length > 0 && coincide(nombres, cfg.respetar);
    if (quiere && !bloqueado) elegidas.add(mesh);
    else descartadas.add(mesh);
  }
  for (const m of descartadas) elegidas.delete(m);
  return elegidas;
}
function rutaDe(node) {
  const partes = [];
  for (let n = node; n; n = n.getParentNode()) partes.unshift(n.getName() || '(sin nombre)');
  return partes.join(' / ');
}

function informe(doc, titulo, cfgGeo) {
  const root = doc.getRoot();
  let vertices = 0, triangulos = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (pos) vertices += pos.getCount();
      triangulos += trisDe(prim);
    }
  }
  const texturas = root.listTextures().map((t) => ({
    nombre: t.getName() || t.getURI() || '(sin nombre)',
    tam: (t.getSize() || [0, 0]).join('x'),
    bytes: t.getImage() ? t.getImage().byteLength : 0,
    tipo: t.getMimeType(),
  }));
  const totalTex = texturas.reduce((a, t) => a + t.bytes, 0);

  console.log(`  [${titulo}] nodos: ${root.listNodes().length} | vértices: ${num(vertices)} | triángulos: ${num(triangulos)}`);
  console.log(`  [${titulo}] texturas: ${texturas.length} (${mb(totalTex)})`);
  texturas.sort((a, b) => b.bytes - a.bytes).slice(0, 6)
    .forEach((t) => console.log(`      ${mb(t.bytes).padStart(10)}  ${t.tam.padEnd(10)} ${t.tipo.padEnd(11)} ${t.nombre}`));

  if (cfgGeo) {
    const elegidas = elegirMallas(doc, cfgGeo);
    const filas = root.listNodes().filter((n) => n.getMesh())
      .map((n) => ({ ruta: rutaDe(n), tris: trisMesh(n.getMesh()), s: elegidas.has(n.getMesh()) }))
      .sort((a, b) => b.tris - a.tris).slice(0, 12);
    console.log(`  [${titulo}] mallas con más triángulos ([S] = se simplifica):`);
    filas.forEach((f) => console.log(`      ${num(f.tris).padStart(10)}  ${f.s ? '[S]' : '   '} ${f.ruta}`));
  }
  return { vertices, triangulos };
}

async function simplificarGeometria(doc, cfg) {
  await MeshoptSimplifier.ready;
  const elegidas = elegirMallas(doc, cfg);
  if (elegidas.size === 0) {
    console.log('  Geometría: ninguna malla coincide con la lista. No se simplificó nada.');
    console.log('  (Ejecuta con --informe para ver los nombres y ajusta HABITACION_SIMPLIFICAR.)');
    return;
  }
  const resumen = [];
  for (const mesh of elegidas) {
    const antes = trisMesh(mesh);
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== 4) continue;
      weldPrimitive(prim);
      simplifyPrimitive(prim, {
        simplifier: MeshoptSimplifier,
        ratio: cfg.ratio,
        error: cfg.error,
        lockBorder: true,
      });
    }
    resumen.push({ nombre: mesh.getName() || '(sin nombre)', antes, despues: trisMesh(mesh) });
  }
  const totA = resumen.reduce((a, r) => a + r.antes, 0);
  const totD = resumen.reduce((a, r) => a + r.despues, 0);
  console.log(`  Geometría: ${elegidas.size} mallas simplificadas, triángulos ${num(totA)} -> ${num(totD)} (${((totD / totA) * 100).toFixed(0)}%)`);
  resumen.sort((a, b) => b.antes - a.antes).slice(0, 8)
    .forEach((r) => console.log(`      ${num(r.antes).padStart(10)} -> ${num(r.despues).padStart(10)}  ${r.nombre}`));
}

// Quita TANGENT y TEXCOORD si el modelo no tiene NINGUNA textura (serían inútiles).
function limpiarAtributos(doc) {
  const tieneTexturas = doc.getRoot().listTextures().length > 0;
  if (tieneTexturas) {
    console.log('  Limpieza: hay texturas, se conservan UVs y tangentes.');
    return;
  }
  let quitados = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      if (prim.getAttribute('TANGENT'))    { prim.setAttribute('TANGENT', null);    quitados++; }
      if (prim.getAttribute('TEXCOORD_0')) { prim.setAttribute('TEXCOORD_0', null); quitados++; }
      if (prim.getAttribute('TEXCOORD_1')) { prim.setAttribute('TEXCOORD_1', null); quitados++; }
    }
  }
  if (quitados > 0) console.log(`  Limpieza: ${quitados} atributos inútiles eliminados (sin texturas).`);
  else console.log('  Limpieza: no había atributos que quitar.');
}

// ----------------------------------- PRINCIPAL -----------------------------------
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });

if (!SOLO_INFORMAR) mkdirSync(RESPALDO, { recursive: true });

for (const carpeta of CARPETAS) {
  if (!existsSync(carpeta)) {
    console.log(`\n(No existe ${carpeta}, se omite)`);
    continue;
  }
  const archivos = readdirSync(carpeta).filter((f) => f.toLowerCase().endsWith('.glb'));

  for (const nombre of archivos) {
    if (SALTAR.has(nombre)) {
      console.log(`\n- ${nombre} -> omitido (ya optimizado)`);
      continue;
    }

    const destino = join(carpeta, nombre);
    const respaldo = join(RESPALDO, nombre);
    const perfil = PERFILES[nombre] || { texturas: true, geometria: null };
    const pesoActual = statSync(destino).size;

    if (pesoActual / 1048576 < SOLO_SI_PESA_MAS_DE_MB && !existsSync(respaldo)) {
      console.log(`\n- ${nombre} (${mb(pesoActual)}) -> omitido, ya es ligero`);
      continue;
    }

    console.log(`\n=== ${nombre} === (${carpeta})`);

    if (!SOLO_INFORMAR && !existsSync(respaldo)) copyFileSync(destino, respaldo);
    const origen = existsSync(respaldo) ? respaldo : destino;
    const pesoOriginal = statSync(origen).size;

    const doc = await io.read(origen);
    console.log(`  Original: ${mb(pesoOriginal)}`);
    informe(doc, 'antes', perfil.geometria);

    if (SOLO_INFORMAR) continue;

    const draco = doc.getRoot().listExtensionsUsed()
      .find((e) => e.extensionName === 'KHR_draco_mesh_compression');
    if (draco) draco.dispose();

    if (perfil.geometria) {
      console.log('  Simplificando geometría (puede tardar)...');
      await simplificarGeometria(doc, perfil.geometria);
    }

    if (perfil.limpiarAtributos) limpiarAtributos(doc);

    if (perfil.texturas) {
      await doc.transform(
        textureCompress({
          encoder: sharp,
          targetFormat: 'webp',
          resize: [MAX_TEXTURA, MAX_TEXTURA],
          quality: CALIDAD_WEBP,
        })
      );
    }

    if (perfil.quantizar) {
      console.log('  Cuantizando atributos (14/10/12 bits)...');
      await doc.transform(quantize({
        quantizePosition: 14,
        quantizeNormal: 10,
        quantizeTexcoord: 12,
        quantizeColor: 8,
      }));
    }

    await io.write(destino, doc);
    const pesoNuevo = statSync(destino).size;
    informe(doc, 'después', null);
    console.log(`  RESULTADO: ${mb(pesoOriginal)} -> ${mb(pesoNuevo)}`);
  }
}

console.log(SOLO_INFORMAR
  ? '\nInforme terminado. No se modificó nada.'
  : `\nListo. Los originales están en ${RESPALDO}/ (si algo falla, cópialos de vuelta).`);