import './pantallaCarga.css';
import { LOGO_Y_PATH } from './logoY.js';

// =====================================================================
//  PANTALLA DE CARGA UNICA
//  El logo (la Y) se dibuja solo, como firmado con tinta de neon cian;
//  al terminar se rellena, brilla y respira hasta que todo este cargado.
//
//  Uso (en main.js):
//    const pantallaCarga = crearPantallaCarga();
//    pantallaCarga.progreso('habitacion', 0..100);
//    pantallaCarga.progreso('nutria', 0..100);
//    await pantallaCarga.terminar();     // se desvanece y se elimina
// =====================================================================

// ---------- AJUSTES RAPIDOS ----------
const DURACION_TRAZO = 2.2;     // segundos que tarda en dibujarse el contorno
const DURACION_RELLENO = 0.8;   // segundos que tarda en rellenarse y brillar
const DURACION_SALIDA = 0.7;    // desvanecimiento final (mismo valor que en pantallaCarga.css)

// Cuanto pesa cada carga dentro del porcentaje unico (deben sumar 1)
const PESOS = { habitacion: 0.7, nutria: 0.3 };

// ---------- GEOMETRIA DEL LOGO (sacada de andreeby-04.svg) ----------
// El logo es una figura rellena con 3 contornos: el cuerpo de la Y, el hueco y la gota.
// Cada contorno se dibuja por separado (trazos) y el relleno usa la figura completa.
const TRAZOS = [
  'M242.56,923.11c-32.75.13-62.32-5.24-89.52-19.63-44.62-23.6-71.67-59.89-77.48-110.85C72.13,762.57,78,733.82,87.3,705.49c9.08-27.67,21.87-53.54,37.43-78.1a463.62,463.62,0,0,1,49.6-64.27c15.45-16.94,32.35-32.26,49.55-47.25,15.5-13.51,32.15-25.64,49.19-37.17A602.65,602.65,0,0,1,342.36,438a482,482,0,0,1,72.73-29.59c4.37-1.35,8.71-2.81,13.13-3.93,3-.77,4-2,2.78-5.15-4.21-10.62-8.39-21.25-13-31.69-1.66-3.73-3.73-3-6.52-1.63-16.21,8-32.94,14.64-50.93,17.07-34.41,4.66-67-.1-96.88-19.22S217.27,317.21,212,282.51c-3.89-25.41,0-50,7-74.4,3.73-12.93,9-25.25,13.88-37.73,10-25.5,13.45-51.4,1.75-77.29a60.8,60.8,0,0,0-36.78-33.53c-25.12-8.63-48.44-3.81-69.91,10.92-18.17,12.47-30.43,30-40.44,49.29A207.28,207.28,0,0,0,66.24,187c-6.1,43.73,3.42,83.11,32,117.46,6.65,8,14.52,14.73,21.17,22.66,9.36,11.16,11.17,24.28,4.55,35.51-7.18,12.17-20.78,18.09-34.74,15.54-10.07-1.84-17.94-7.35-25.18-14A196.25,196.25,0,0,1,24.82,314,200.38,200.38,0,0,1,.56,231.8c-2.9-38,5.79-73.7,20.27-108.47C31.3,98.18,44.9,74.86,63.31,55,89.87,26.26,122,6.4,161.55,1.28c35-4.53,67.42,2.84,95.72,24.49,26.78,20.49,42.4,48.09,47.57,81.19,3.65,23.35,1,46.43-6.41,69-4.89,14.91-11.11,29.36-15.28,44.53-4.83,17.6-6.52,35.38-2.5,53.32,6.61,29.53,32.17,51.8,63.42,52.17a84.52,84.52,0,0,0,43.24-11.23c3.61-2,3.82-3.78,2-7.17C377.93,286.35,366.86,265,359,242.13c-10.79-31.17-14.14-62.6-3-94.48,12.35-35.42,45.91-59.44,82.9-58.47,22.48.59,42.92,7.85,59.43,23.57,12.74,12.12,20.77,27.36,25.36,44.3,9.06,33.48,5.39,66.08-7,98.08-9.37,24.25-23.72,45.28-41.57,63.92-4.51,4.7-5.75,8.34-2.74,14.56A413,413,0,0,1,494,386.92c1,2.95,2.48,4.37,6,4.07a335.5,335.5,0,0,1,35.6-1.1c27.15.56,53.43,5.57,78,17.25,30.31,14.41,52.47,36.94,65.28,68.43,6.25,15.37,9.78,31.25,9.25,47.64a100.9,100.9,0,0,1-21.82,60c-12.73,16.29-28.21,29-48.3,35.32-8.29,2.62-16.69,3.81-25.23,2.1-12.32-2.46-21.75-12.25-23.19-23.53-1.59-12.46,4.46-23.74,16.12-29.67,6.92-3.52,14.09-6.6,19.81-12.08,14.44-13.84,19-30.84,15.36-50.08-4.87-25.49-21.52-40.75-44.7-50.18-18.8-7.65-38.47-8.61-58.37-8.33-4.17.06-5.06,2-4.12,5.92,4.79,19.69,9,39.51,11.43,59.66a427.46,427.46,0,0,1,1.72,90.25A412.36,412.36,0,0,1,498.27,720.8c-16.42,40.48-37.62,78.13-67.07,110.87-19.31,21.46-40.78,40.21-65.42,55.2a248.94,248.94,0,0,1-96.65,34.35C259.62,922.52,250.07,923.46,242.56,923.11Z',
  'M462.68,554.64c-.3-8.84-.33-17.66-.93-26.49a382.74,382.74,0,0,0-10.09-65.37c-1.54-6.29-1.56-6.26-8-4.51a430.62,430.62,0,0,0-84.5,33.08,494.65,494.65,0,0,0-81.3,52.35c-28.56,22.63-54.36,47.95-75.79,77.48-19.79,27.26-35.81,56.56-46.7,88.58-7.37,21.65-12.42,43.58-11.17,66.64,1.2,22,9.1,40.73,25.59,55.7,19,17.26,41.7,25.37,66.91,26.85,29.33,1.72,55.86-7.63,80.88-21.92,29.05-16.61,52-40,72.17-66.32,23.22-30.24,40.33-63.7,53.1-99.56C456.25,633.43,462.25,594.53,462.68,554.64Z',
  'M468.89,189.79c-.32-3.76-.45-8.19-1.09-12.55-1.52-10.18-3.82-20-11.74-27.58s-20.17-9.18-29.44-3.12-13.31,15.52-15.26,26c-2.72,14.63-.2,28.88,3.87,42.82,5.26,18.07,13.6,34.85,22.6,51.33,2,3.71,3.17,1.87,4.65-.16C459,243.85,467.66,218.44,468.89,189.79Z'
];

// RELLENO (la figura completa de la Y) vive ahora en logoY.js, para usar el mismo logo en todo el portafolio.
const RELLENO = LOGO_Y_PATH;

const NS = 'http://www.w3.org/2000/svg';
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // ease in-out cubico

export function crearPantallaCarga() {
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- DOM ----------
  const raiz = document.createElement('div');
  raiz.className = 'pc';
  raiz.setAttribute('role', 'status');
  raiz.setAttribute('aria-label', 'Cargando el portafolio');
  raiz.innerHTML = `
    <div class="pc-centro">
      <svg class="pc-logo" viewBox="0 0 688.18 923.18" aria-hidden="true">
        <defs>
          <linearGradient id="pc-degradado" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#6ff7ff"/>
            <stop offset="1" stop-color="#2878bd"/>
          </linearGradient>
        </defs>
        <path class="pc-relleno" d="${RELLENO}"/>
        <g class="pc-tinta">${TRAZOS.map((d) => `<path d="${d}"/>`).join('')}</g>
        <g class="pc-puntas">${TRAZOS.map(() => '<circle r="14"/>').join('')}</g>
      </svg>
      <div class="pc-barra" aria-hidden="true"><i></i></div>
      <span class="pc-texto" aria-hidden="true">Cargando 0%</span>
    </div>`;
  document.body.appendChild(raiz);

  const logo = raiz.querySelector('.pc-logo');
  const relleno = raiz.querySelector('.pc-relleno');
  const tinta = raiz.querySelector('.pc-tinta');
  const trazos = [...tinta.querySelectorAll('path')];
  const puntas = [...raiz.querySelectorAll('.pc-puntas circle')];
  const grupoPuntas = raiz.querySelector('.pc-puntas');
  const barra = raiz.querySelector('.pc-barra i');
  const texto = raiz.querySelector('.pc-texto');

  // Prepara el "dibujo": cada contorno empieza invisible (dash = su largo total)
  const largos = trazos.map((p) => p.getTotalLength());
  trazos.forEach((p, n) => {
    p.style.strokeDasharray = `${largos[n]} ${largos[n]}`;
    p.style.strokeDashoffset = largos[n];
  });

  // ---------- Progreso unico ----------
  const partes = { habitacion: 0, nutria: 0 };
  let destino = 0;       // porcentaje real (0-100)
  let mostrado = 0;      // porcentaje que se ve (suavizado)

  function progreso(parte, pct) {
    if (!(parte in partes) || !Number.isFinite(pct)) return;   // total desconocido -> se ignora
    partes[parte] = Math.max(partes[parte], limitar(pct, 0, 100));
    const suma = Object.keys(PESOS).reduce((s, k) => s + PESOS[k] * partes[k], 0);
    destino = Math.max(destino, suma);                          // nunca retrocede
  }

  // ---------- Fin ----------
  let pidioTerminar = false;
  let resolverFin;
  const promesaFin = new Promise((res) => { resolverFin = res; });

  function terminar() {
    pidioTerminar = true;
    destino = 100;
    return promesaFin;
  }

  // ---------- Animacion (basada en el reloj, no en frames) ----------
  const TOTAL_DIBUJO = DURACION_TRAZO + DURACION_RELLENO;
  let inicio = null;
  let anterior = null;
  let respirando = false;
  let saliendo = false;

  if (reducido) {
    // Sin movimiento: el logo aparece ya relleno
    trazos.forEach((p) => { p.style.strokeDashoffset = 0; });
  }

  function cuadro(ahora) {
    if (inicio === null) { inicio = ahora; anterior = ahora; }
    const t = reducido ? TOTAL_DIBUJO : (ahora - inicio) / 1000;
    const dt = Math.min((ahora - anterior) / 1000, 0.1);
    anterior = ahora;

    // 1) El contorno se dibuja
    const p = suave(limitar(t / DURACION_TRAZO));
    if (p < 1) {
      trazos.forEach((trazo, n) => {
        trazo.style.strokeDashoffset = largos[n] * (1 - p);
        const punto = trazo.getPointAtLength(largos[n] * p);   // la "punta de la pluma"
        puntas[n].setAttribute('cx', punto.x);
        puntas[n].setAttribute('cy', punto.y);
      });
      grupoPuntas.style.opacity = p > 0.003 ? 1 : 0;
    } else {
      trazos.forEach((trazo) => { trazo.style.strokeDashoffset = 0; });
      grupoPuntas.style.opacity = 0;
    }

    // 2) Se rellena y brilla (destello que sube y baja)
    const q = limitar((t - DURACION_TRAZO) / DURACION_RELLENO);
    relleno.style.opacity = suave(q);
    tinta.style.opacity = 1 - 0.55 * suave(q);

    if (q < 1) {
      const destello = Math.sin(Math.PI * q);
      logo.style.filter =
        `drop-shadow(0 0 ${5 + 20 * destello}px rgba(61, 240, 255, ${0.5 + 0.45 * destello}))`;
    } else if (!respirando) {
      respirando = true;
      logo.style.filter = '';          // desde aqui manda la animacion CSS de "respiracion"
      raiz.classList.add('lista');
    }

    // 3) Porcentaje unico y suave
    mostrado += (destino - mostrado) * Math.min(1, dt * 5);
    if (destino - mostrado < 0.05) mostrado = destino;
    barra.style.transform = `scaleX(${mostrado / 100})`;
    texto.textContent = `Cargando ${Math.round(mostrado)}%`;

    // 4) Salida: solo cuando todo cargo Y el logo ya termino de dibujarse
    if (pidioTerminar && t >= TOTAL_DIBUJO && mostrado >= 99.5 && !saliendo) {
      saliendo = true;
      texto.textContent = 'Cargando 100%';
      raiz.classList.add('saliendo');
      resolverFin();                    // la intro puede empezar mientras se desvanece
      setTimeout(() => raiz.remove(), DURACION_SALIDA * 1000 + 100);
      return;                           // detiene el bucle
    }

    requestAnimationFrame(cuadro);
  }

  requestAnimationFrame(cuadro);

  return { progreso, terminar };
}