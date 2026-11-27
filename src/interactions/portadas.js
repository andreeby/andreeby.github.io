// src/interactions/portadas.js
// Genera o carga la textura de portada de cada libro.

import * as THREE from 'three';

const ANCHO = 512;
const ALTO = 768;
const DORADO = '#c9a24b';
const cargador = new THREE.TextureLoader();

// Parte un texto en varias líneas para que quepa en anchoMax píxeles.
function partirTexto(ctx, texto, anchoMax) {
  const palabras = texto.split(' ');
  const lineas = [];
  let actual = '';
  for (const palabra of palabras) {
    const prueba = actual ? actual + ' ' + palabra : palabra;
    if (ctx.measureText(prueba).width > anchoMax && actual) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

// Prepara una textura para usarla en un modelo que viene de un .glb.
// IMPORTANTE: los .glb usan flipY = false; si se olvida, la portada sale al revés.
function prepararTextura(textura) {
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.flipY = false;
  textura.anisotropy = 4;
  textura.needsUpdate = true;
  return textura;
}

// Portada de "libro clásico de colección" dibujada por código.
export function crearPortadaPorDefecto({ titulo, autor, color = '#0f4c5c' }) {
  const canvas = document.createElement('canvas');
  canvas.width = ANCHO;
  canvas.height = ALTO;
  const ctx = canvas.getContext('2d');

  // Fondo: color base + degradado suave para dar sensación de cuero.
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  const degradado = ctx.createLinearGradient(0, 0, ANCHO, ALTO);
  degradado.addColorStop(0, 'rgba(255,255,255,0.14)');
  degradado.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = degradado;
  ctx.fillRect(0, 0, ANCHO, ALTO);

  // Marco dorado doble.
  ctx.strokeStyle = DORADO;
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, ANCHO - 56, ALTO - 56);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(44, 44, ANCHO - 88, ALTO - 88);

  // Adorno: dos líneas con un rombo en el centro.
  const cx = ANCHO / 2;
  const cy = 210;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 130, cy);
  ctx.lineTo(cx - 20, cy);
  ctx.moveTo(cx + 20, cy);
  ctx.lineTo(cx + 130, cy);
  ctx.stroke();
  ctx.fillStyle = DORADO;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx + 12, cy);
  ctx.lineTo(cx, cy + 12);
  ctx.lineTo(cx - 12, cy);
  ctx.closePath();
  ctx.fill();

  // Título: se prueba un tamaño grande y se reduce hasta que quepa en 4 líneas.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = DORADO;
  const tamanos = [58, 50, 42, 36];
  let lineas = [];
  let tamano = tamanos[0];
  for (const t of tamanos) {
    tamano = t;
    ctx.font = `bold ${t}px Georgia, "Times New Roman", serif`;
    lineas = partirTexto(ctx, titulo, ANCHO - 140);
    if (lineas.length <= 4) break;
  }
  const alturaLinea = tamano * 1.2;
  const inicioY = 400 - ((lineas.length - 1) * alturaLinea) / 2;
  lineas.forEach((linea, i) => {
    ctx.fillText(linea, cx, inicioY + i * alturaLinea);
  });

  // Autor (si existe).
  if (autor) {
    ctx.font = 'italic 30px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText(autor, cx, ALTO - 130);
  }

  return prepararTextura(new THREE.CanvasTexture(canvas));
}

// Devuelve (como promesa) la textura de portada de un libro o manga.
// Si hay imagen la carga; si no existe o falla, usa la portada por defecto.
export function cargarPortada(item) {
  return new Promise((resolve) => {
    if (!item.portada) {
      resolve(crearPortadaPorDefecto(item));
      return;
    }
    cargador.load(
      item.portada,
      (textura) => resolve(prepararTextura(textura)),
      undefined,
      () => {
        console.warn(`No se encontró la portada ${item.portada}; se usa la predeterminada.`);
        resolve(crearPortadaPorDefecto(item));
      }
    );
  });
}