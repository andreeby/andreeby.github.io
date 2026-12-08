# Portafolio Web Interactivo de Andreeby
### Documento de Preproducción, Contexto y Estado Actual del Proyecto

> Este documento es la fuente única de verdad del proyecto. Toda decisión de arte, código, modelado o contenido debe remitirse a este archivo antes de tomarse. Se actualiza conforme avanza la producción: lo que aquí aparece como "hecho" existe en el código; lo que aparece como "pendiente" aún no.

**Última revisión del documento:** diciembre de 2026
**Estado general:** experiencia 3D completa y funcional; contenido real cargado; despliegue automático configurado. Quedan tareas de pulido y limpieza antes de la publicación final (ver sección 15).

---

## Índice

1. Visión general del proyecto
2. Concepto artístico (decisión tomada)
3. Decisión técnica y stack final
4. Arquitectura del proyecto
5. Flujo de la experiencia
6. Módulos de la escena 3D (qué hace cada archivo)
7. El escritorio de la laptop (portafolio dentro del portafolio)
8. Contenido: cómo se edita
9. Contacto y envío de mensajes
10. Pipeline de modelos 3D (Blender → web)
11. Convenciones de nombres en Blender
12. Rendimiento, accesibilidad y seguridad
13. Despliegue
14. Herramientas
15. Estado actual, pendientes y deuda técnica
16. Guía de aprendizaje: conceptos que se practicaron
17. Ideas futuras
18. Comandos útiles
19. Guía paso a paso (instalar, subir a GitHub y actualizar cada día)

---

## 1. Visión general del proyecto

### 1.1 Objetivo

Presentar el trabajo profesional de **Andreeby** (desarrolladora de software, diseñadora gráfica y artista 3D en formación) mediante una experiencia 3D interactiva que corre íntegramente en el navegador, en lugar de un sitio web tradicional de secciones y tarjetas.

El propio portafolio es la pieza más importante: demuestra desarrollo (Three.js, shaders, interfaz sin frameworks), diseño (identidad visual, paleta, UI) y modelado 3D (habitación, personaje, props).

### 1.2 Público objetivo

- Empresas y reclutadores que buscan talento en desarrollo web, frontend o diseño.
- Clientes particulares que buscan servicios freelance.
- Estudios de software, diseño o videojuegos.
- Cualquier persona interesada en colaborar con Andreeby.

### 1.3 Filosofía

El visitante no debe sentir que navega un portafolio, sino que **visita el cuarto donde trabaja Andreeby**.

- Cada objeto tiene un significado y cada interacción genera curiosidad.
- La identidad gira alrededor de una **nutria antropomórfica** (con hoodie negro y el logo "Y") que representa a Andreeby.
- **Privacidad:** el portafolio no muestra correo, teléfono, ubicación, universidad, empresas ni fotografías personales. Los únicos datos personales públicos son: nombre artístico ("Andre"), género y edad (definidos en `PERFIL`, `src/data/portafolio.js`).

### 1.4 Experiencia buscada

Curiosidad → exploración → descubrimiento → sorpresa → confianza profesional. Más cercana a un videojuego narrativo y cozy que a una web corporativa, con navegación intuitiva incluso para quien nunca ha jugado un juego 3D (teclado, ratón y táctil).

---

## 2. Concepto artístico (decisión tomada)

Las dos direcciones del preproyecto (Estudio Futurista Kawaii y Bosque Tecnológico) se fusionaron en una propuesta propia:

> **Una habitación-estudio que flota sobre un lago nocturno, con una ciudad futurista en el horizonte.**

| Elemento | Implementación |
|---|---|
| Habitación | Modelada en Blender, exportada como `habitacion.glb` (Draco). Flota con un balanceo suave sobre el agua. |
| Cielo | Degradado petróleo → negro, estrellas parpadeantes y luna con halo (shaders propios). |
| Lago | `Reflector` de Three.js con shader de ondas, Fresnel y destellos de luna. |
| Ciudad | 85 torres procedurales con ventanas, neón y balizas, más vehículos voladores y hologramas gigantes. |
| Vida ambiental | Luciérnagas (GPU), peces nadando y saltando, ondas alrededor del casco. |
| Personaje | Nutria animada por código (ver sección 6.3). |
| Iluminación | Ambiente nocturno + luces puntuales de neón (cian, morado, esmeralda) + una lámpara cálida como único acento. |

### 2.1 Paleta

- Principal: azul petróleo, cian (`#35c7f4`, `#3df0ff`, `#68e5ff`), turquesa (`#19d3c5`).
- Neutros: negro azulado (`#02030a`), grises, blanco.
- Acentos: morado (`#a855f7`, `#9b5cff`), esmeralda (`#22d3a7`, `#2effc0`) y ámbar (`#f0b429`, `#ffa861`) para detalles puntuales.

### 2.2 Estilo de animación

Movimientos suaves (ease-in/out, amortiguación), idle sutil en personaje y entorno, transiciones cinematográficas de cámara y micro-interacciones breves. Todo respeta `prefers-reduced-motion`.

---

## 3. Decisión técnica y stack final

**Motor elegido: Three.js (confirmado).** Razones: carga ligera, control fino del rendimiento, UI en HTML/CSS real, bajo coste de mantenimiento y buena compatibilidad móvil.

| Capa | Tecnología |
|---|---|
| Render 3D | Three.js `^0.186.1` |
| Animación / cámara | GSAP `^3.15.0` |
| Bundler / dev server | Vite `^8.3.0` |
| Lenguajes | JavaScript (ES modules), GLSL, HTML, CSS (sin frameworks) |
| Modelos | `.glb` con compresión Draco; scripts de optimización con glTF-Transform, meshoptimizer y sharp |
| Modelado | Blender (habitación, props, rig), Nomad Sculpt (nutria, corazón) |
| Hosting | GitHub Pages (despliegue automático con GitHub Actions) |
| Formulario de contacto | Web3Forms (sin servidor propio) |

> **Cambio respecto al preproyecto:** se descartó la idea de Cloudflare Workers + Resend + Turnstile para la primera versión. Web3Forms resuelve el envío sin backend propio (ver sección 9).

---

## 4. Arquitectura del proyecto

Toda la navegación ocurre dentro de **una única escena 3D persistente**. No hay cambios de página: la interfaz HTML (laptop, tutorial, globos de diálogo, lector de libros) aparece superpuesta solo cuando hace falta.

### 4.1 Estructura de carpetas (real)

```
/portafolio-andreeby
├── .github/workflows/deploy.yml     → despliegue automático a GitHub Pages
├── index.html
├── package.json
├── vite.config.js
├── optimizar-modelos.mjs            → optimizador de .glb (ver sección 10)
├── modelos-originales/              → respaldos generados por el optimizador (fuera de public)
├── public/
│   ├── favicon.png
│   ├── fondo-laptop.png             → fondo de pantalla de la laptop (3D y modal)
│   ├── draco/                       → decodificador Draco local
│   ├── covers/                      → portadas de libros y mangas
│   ├── models/                      → habitacion.glb, otter.glb, prop-libro-novela.glb, prop-libro-manga.glb
│   └── portafolio/
│       ├── modelos/                 → Heart-Main.glb, Eye-Main.glb, Room-Main.glb, radiologico-plano.glb
│       │   └── miniaturas/          → .webp de cada modelo
│       ├── diseno/                  → identidades/ y posts/ (.webp)
│       ├── desarrollo/              → capturas por proyecto (.webp)
│       └── itch/morphomobile/       → portada.webp
└── src/
    ├── main.js                      → orquestador: carga, intro, bucle principal
    ├── style.css                    → estilos globales + navegación + libros
    ├── core/
    │   └── renderer.js              → escena, cámara, renderer, luz base nocturna
    ├── data/
    │   ├── portafolio.js            → TODO el contenido editable (modelos, diseño, perfil, itch, desarrollo, contacto)
    │   └── libros.js                → datos de libros y mangas de la estantería
    ├── interactions/
    │   └── portadas.js              → carga o genera las portadas de los libros
    └── scene/
        ├── loadRoom.js              → carga habitacion.glb + corrección de la silla
        ├── environment.js           → cielo, estrellas, luna, ciudad, lago, hologramas lejanos
        ├── flotacion.js             → balanceo de la habitación y ondas del casco
        ├── interiorLighting.js      → luces de neón interiores
        ├── luciernagas.js           → partículas luminosas (GPU)
        ├── peces.js                 → cardúmenes y peces saltadores
        ├── intro.js                 → secuencia cinematográfica de entrada
        ├── navigation.js            → botones, teclado, zoom y "jaula" de cámara
        ├── wallVisibility.js        → paredes que se desvanecen según la cámara
        ├── puerta.js                → puerta interactiva
        ├── personaje.js             → lógica de la nutria (movimiento, subir, acostarse, mirada)
        ├── nutriaRig.js             → animación por código del otter.glb + expresiones
        ├── luzPropia.js             → iluminación propia del personaje + corrección de brazos
        ├── rutas.js                 → búsqueda de caminos A* sobre cuadrícula
        ├── hologramas.js            → hologramas sobre laptop / cama / silla
        ├── estanteria.js            → libros y mangas 3D interactivos
        ├── dialogo.js / .css        → globos de diálogo de la nutria
        ├── mensajes.js              → textos del diálogo y del tutorial
        ├── tutorial.js / .css       → tutorial emergente (primera visita)
        ├── pantallaCarga.js / .css  → carga con el logo Y dibujado con "tinta de neón"
        ├── pantallaLaptop.js        → hace que la pantalla 3D de la laptop se ilumine
        ├── fondoLaptop.js           → ruta del fondo de pantalla
        ├── laptopModal.js / .css    → escritorio simulado (el "sistema operativo")
        ├── vistasPortafolio.js/.css → vistas: Desarrollo, Diseño, Modelado, Itch.io, Sobre mí, Contacto
        ├── visorHolograma.js        → visor 3D de modelos (holograma / real / malla)
        ├── logoY.js                 → logo Y (fuente única, SVG)
        └── lectorLibro.css          → estilos del lector de libros (ver pendientes)
```

> **Nota:** el preproyecto proponía carpetas `/character`, `/camera`, `/particles`, `/ui`. En la práctica todo vive en `src/scene/` porque los módulos son pequeños y cohesivos. Si el proyecto crece, conviene dividirlo (ver sección 15).

### 4.2 Escena única

Una sola `THREE.Scene` durante toda la sesión. La habitación es un grupo con todo lo relacionado como hijo (nutria, libros, hologramas, luces de laptop), de modo que **flotan y se balancean juntos**.

### 4.3 Patrón de módulos

Cada archivo exporta una función `crearXxx(...)` que recibe lo que necesita (`scene`, `modelo`, `camera`, `domElement`...) y devuelve un objeto con métodos como `activar()`, `actualizar(delta)`, `pausar()` o `limpiar()`. `main.js` los crea en orden y los actualiza en el bucle.

---

## 5. Flujo de la experiencia

```
Carga (logo Y dibujándose + % único)
  → habitación.glb + otter.glb cargados
  → Intro cinematográfica (cámara cruza la puerta, la nutria saluda)
  → Tutorial (solo la primera visita; botón "?" para repetirlo)
  → Exploración libre (arrastrar, rueda, WASD/flechas, botones en pantalla)
  → Interacción: clic en suelo / cama / silla / puerta / laptop / libros
  → Laptop → escritorio simulado → carpetas del portafolio
  → Esc → vuelve a la habitación
```

Detalles del orden de arranque (`main.js`):

1. Se crea la pantalla de carga y el entorno (cielo, ciudad, lago).
2. Se carga la habitación; con su caja (`Box3`) se calculan: nivel del agua, hueco del lago, luciérnagas, peces, iluminación interior y navegación.
3. Se crean la laptop (pantalla + modal), el personaje, los diálogos y el tutorial.
4. Se carga la nutria final (`otter.glb`); si falla, queda la **nutria provisional** generada por código.
5. Se crean puerta, hologramas y estantería (esta última con `try/catch`: si falla, el resto sigue funcionando).
6. Se reproduce la intro; al terminar se activan controles, personaje, estantería y paredes transparentes.

---

## 6. Módulos de la escena 3D

### 6.1 Entorno (`environment.js`)

- **Cielo:** esfera con shader de degradado (`BackSide`).
- **Estrellas:** 1800 `Points` con parpadeo individual.
- **Luna:** esfera + halo con sprite aditivo; la ciudad limita la altura de las torres cerca de su dirección para no taparla.
- **Ciudad:** 85 torres de 3 tipos (escalonada, hexagonal/octogonal, aguja con antena). Un único shader de edificios dibuja ventanas, franjas de neón, aletas y bruma atmosférica. Balizas rojas/cian parpadeantes.
- **Bruma luminosa** entre edificios, **60 vehículos** voladores (puntos de luz) y **5 hologramas** flotantes.
- **Lago:** `Reflector` con shader propio (ondas direccionales, Fresnel, destello lunar, desvanecimiento en el borde). `usarReflejo: false` da una versión más ligera para móviles.
- `abrirHueco(caja)` recorta el agua dentro de la huella de la habitación; `ajustarAlturaLago(y)` la apoya sobre el agua.

### 6.2 Habitación y flotación

- `loadRoom.js` carga el `.glb` (Draco local en `/draco/`) y corrige el material de la silla si llegó sin color.
- `flotacion.js` aplica un balanceo de milímetros y tres ondas concéntricas alrededor del casco.
- `wallVisibility.js` hace que cada pared (y puerta, cortina, espejo) se desvanezca cuando la cámara queda **fuera** de ese lado. Soporta divisiones internas (closet) con `INTERIOR_DESDE_NODO`.

### 6.3 La nutria

Dos capas:

**`personaje.js` (cerebro):**
- Máquina de estados: `idle`, `caminar`, `interactuar`, `saludar`, `saltar`.
- Clic en el suelo → camina; clic en la **cama** → salta, camina hasta la almohada y se acurruca (bosteza y se duerme); clic en la **silla** → salta y se sienta; clic en la **laptop** → se sienta, teclea y abre el portafolio.
- **Rutas A\*** (`rutas.js`) para rodear muebles en una cuadrícula de 8 cm.
- **Mirada:** la cabeza sigue a la cámara; el cuerpo solo gira si la cámara queda muy de lado o detrás.
- Se mece junto con la silla cuando está sentada (seguimiento del nodo del mueble).
- Eventos (`onEvento`) alimentan los globos de diálogo.

**`nutriaRig.js` (cuerpo y cara):**
- El **cuerpo** (pelvis, torso, brazos, piernas) se anima **por código** con cuaterniones sobre las poses de reposo. Constantes en grados al inicio del archivo (`BRAZO_SALUDO`, `PIERNA_CAMINAR`...) permiten ajustar a ojo.
- La **cara** (cabeza, ojos, párpados, boca) usa el clip `Expresiones_01` de Blender cortado en sub-clips (24 fps):

| Expresión | Frames |
|---|---|
| neutro | 1–24 |
| curiosidad | 25–48 |
| sorpresa | 49–72 |
| alegría | 73–96 |
| charla | 97–120 |
| bostezo | 121–150 |
| despertar | 151–193 |

- Parpadeo aleatorio y expresiones espontáneas en reposo.
- Desde la consola del navegador: `nutria.poner('BrazoR', -50, 0, 30)`, `nutria.soltar()`, `nutria.expresion('sorpresa')`.

**`luzPropia.js`:** añade luz de relleno y borde cian **dentro del shader** de los materiales de la nutria (no ilumina nada alrededor). También corrige los brazos si llegan sin material.

### 6.4 Interactivos

| Módulo | Qué hace |
|---|---|
| `puerta.js` | Une el pomo a la hoja; clic abre/cierra con GSAP. |
| `hologramas.js` | Panel holográfico sobre laptop (siempre visible), cama y silla (al pasar el ratón o tocar en móvil). Se desvanece al acercar la cámara. |
| `estanteria.js` | Carga plantillas `prop-libro-*.glb`, coloca cada libro a lo largo de filas marcadas con Empties en Blender, color propio por libro, "asomarse" al pasar el ratón y modo lectura (el libro viaja frente a la cámara y la tapa/hojas se abren con el movimiento del ratón). |
| `pantallaLaptop.js` | Detecta la pantalla de la laptop **por su forma** (análisis de componentes principales), le genera UVs y le pone el fondo de pantalla; se ilumina al usarla. |

### 6.5 Interfaz superpuesta

- **`pantallaCarga.js`:** logo Y dibujado con trazo de neón → relleno → respiración; porcentaje único ponderado (habitación 70 %, nutria 30 %).
- **`navigation.js`:** botones (móvil y escritorio), teclado (por posición física: funciona en QWERTY y español), zoom y **jaula** cilíndrica que mantiene la cámara dentro del mapa.
- **`dialogo.js` + `mensajes.js`:** globos con escritura letra a letra, cola con prioridades (0 ambiente, 1 normal, 2 importante), enfriamientos por evento, frases espontáneas y pausa cuando hay ventanas abiertas.
- **`tutorial.js`:** 5 pasos; se abre solo la primera vez (`localStorage`); forzable con `?tutorial` en la URL.

### 6.6 Ambiente

- **`luciernagas.js`:** 280 partículas con movimiento y parpadeo calculados en GPU (un solo draw call).
- **`peces.js`:** 7 cardúmenes + 6 saltadores, geometría de pez procedural con onda corporal en shader, ondas, gotas y destellos sobre el agua; evitan acercarse a la habitación.
- **`interiorLighting.js`:** 6 luces puntuales "que respiran"; algunas se anclan a nodos de Blender (escritorio, lámparas).

---

## 7. El escritorio de la laptop

Al usar la laptop se abre un **modal con forma de equipo y sistema operativo** (`andreeby.os`): arranque animado la primera vez, iconos, ventanas, barra de tareas con reloj y estado. `Esc` retrocede por niveles: dentro de un visor → lista → cierra ventana → cierra modal.

| Carpeta | Contenido |
|---|---|
| **Desarrollo** | Casos de estudio: qué es, qué problema resuelve, a quién beneficia, cómo se hizo, retos. Capturas con carrusel. |
| **Diseño gráfico** | Filtros por **tipo** (Identidades, Posts, Ilustraciones) y por **empresa**; visor ampliable con paleta de colores y efecto de inclinación holográfica. |
| **Modelado 3D** | Filtro por origen (Hecho por mí / IA + mi edición / Remix) y visor holográfico 360° con tres modos: Holograma, Real y Malla. Mide triángulos, vértices y animaciones del `.glb` real. |
| **Itch.io** | Ficha del juego, capturas y botón "Probar aquí" (iframe sandbox, solo itch.io/itch.zone). |
| **Sobre Andreeby** | Perfil, "lo que hago", habilidades por nivel (básico/intermedio/avanzado, "en formación"), aptitudes, idiomas. |
| **Contacto** | Formulario + GitHub y LinkedIn. |

---

## 8. Contenido: cómo se edita

**Todo el contenido vive en `src/data/portafolio.js`** (y los libros en `src/data/libros.js`). No hace falta tocar el código de las vistas.

- `MOSTRAR_EJEMPLOS` (`true` muestra piezas de muestra; **debe estar en `false` al publicar**, hoy lo está).
- `MODELOS` → plantilla documentada en el propio archivo (origen `propio`, `ia` o `remix`, con crédito obligatorio para remix).
- `DISENO` → categorías y proyectos agrupados por cliente.
- `PERFIL`, `ITCH`, `PROYECTOS_DESARROLLO`, `CONTACTO`.

### 8.1 Contenido actual

**Desarrollo (6):** MorphoMobile, Este portafolio, Cutie's Finder (juego en Unity, sin capturas todavía), Clínica Web, Control de Licencias, Web Promocional Oftalmológica.

**Diseño gráfico:**
- Identidades: Don Reyes, Dra. Elena Chavez Sivoli, Gota de Agua Andinita, Morpho Mobile, TechSoplado Mérida.
- Posts: Clínica Santa Lucía (2), Puntos Óptico (1), Innosistemas (post + carrusel de 4 imágenes).
- Ilustraciones: pendiente (falta la imagen).

**Modelado 3D (5):** Corazón animado con patologías (remix), Ojo anatómico (remix), Nutria (IA + edición), Room (propio), Plano radiológico (propio).

**Itch.io (1):** MorphoMobile (embed aún vacío: el botón "Probar aquí" no aparece hasta pegar la URL).

**Estantería:** 7 mangas y 11 libros con color de lomo propio y portada (imagen o generada por código).

### 8.2 Seguridad del contenido

Todo texto pasa por `esc()` antes de insertarse como HTML; los enlaces solo aceptan `https:` o el mismo origen (`urlSegura`); imágenes y modelos solo desde el propio sitio (`rutaLocal`); colores y proporciones llegan por `data-*` y se aplican con JS (sin atributos `style` en el HTML generado).

---

## 9. Contacto y envío de mensajes

**Implementación real: Web3Forms** (plan gratuito, sin servidor propio).

```
Formulario (vistasPortafolio.js) → POST https://api.web3forms.com/submit → correo de Andreeby
```

- La clave (`accessKey`) es **pública por diseño**: solo permite *enviar* mensajes, no leerlos.
- El correo real **nunca aparece** en el frontend.
- Validación en cliente (campos obligatorios, formato de correo), límite de 15 s con `AbortController` y mensajes de estado accesibles (`aria-live`).
- Antispam: campo trampa (`botcheck`) invisible para humanos.
- Si `accessKey` está vacía, el formulario avisa que no está configurado.

> La validación en servidor y el captcha tipo Turnstile del preproyecto quedaron fuera de la v1. Se pueden añadir más adelante (ver sección 17).

---

## 10. Pipeline de modelos 3D (Blender → web)

1. **Modelar** en Blender (o Nomad Sculpt para esculpido orgánico).
2. **Exportar** como `.glb` (con Draco para la habitación y el personaje).
3. **Optimizar** los modelos del portafolio con `optimizar-modelos.mjs`:

```bash
node optimizar-modelos.mjs --informe   # solo analiza, no modifica nada
node optimizar-modelos.mjs             # optimiza de verdad
```

El script:
- Procesa `public/models` y `public/portafolio/modelos`.
- **Omite** `otter.glb` y `habitacion.glb` (ya optimizados) y archivos de menos de 2 MB.
- Hace **respaldo** en `modelos-originales/` y siempre parte de ahí (se puede repetir sin degradar).
- Por modelo: simplifica geometría (Eye-Main, Heart-Main, Room-Main con perfiles propios), elimina `TANGENT`/`TEXCOORD` si no hay texturas, comprime texturas a WebP (máx. 2048 px) y cuantiza atributos.
- Si cambias un modelo en Blender, **borra su copia en `modelos-originales/`** para que se regenere.

**Objetivo de la nutria:** 150–250 mil triángulos (el código avisa en consola si pasa de 400 mil).

---

## 11. Convenciones de nombres en Blender

El código **busca nodos por nombre**. Si renombras algo en Blender, la función asociada deja de funcionar (la consola avisa con `console.warn`).

| Nombre en Blender | Lo usa | Para qué |
|---|---|---|
| `Puerta_Hoja`, `Puerta_Pomo`, `Puerta_Marco_*` | intro, puerta, paredes | Abrir la puerta; el pomo se une a la hoja |
| `Habitacion_Pared_Izquierda/Derecha/Fondo/Frente` | wallVisibility, intro | Transparencia según cámara; posición de la nutria |
| `Habitacion_Pared_Closet_*`, `Habitacion_Suelo_Closet` | wallVisibility | Paredes del closet |
| `Importado_Cortina_*`, `Cartelera_Marco.001`, `Cartelera_Panel.001` | wallVisibility | Cortina y espejo (la cartelera real no se desvanece) |
| nombre con `laptop` / `portatil` / `notebook` | personaje, pantallaLaptop | Objeto interactivo y su pantalla |
| `Importado_Cama`, `Importado_Silla` | personaje | Muebles a los que se sube |
| nombre con `almohada` / `pillow` / `cojin` | personaje | Dónde se acurruca (si no existe, usa el extremo de la cama junto a la pared) |
| `escritorio` | personaje, luces | Obstáculo y ancla de luz |
| nombre con `lampara` / `lamp` | interiorLighting | Luz cálida |
| `Silla_Balanceo_Idle` (animación) | main | Balanceo de la silla |
| `Fila_Libro_01_Inicio` / `_Fin`, `Fila_Manga_01_Inicio` / `_Fin` | estanteria | Empties que marcan cada fila del estante (añade `_02` para otra fila) |
| `Novela_TapaFrontal`, `Novela_Hoja_01…`, `Manga_TapaFrontal`, `Manga_Hoja_01…` | estanteria | Piezas móviles de los libros |
| Huesos: `Mundo, Pelvis, Torso, Cabeza, OjoR/L, ParpadoR/L, BrazoR/L, AntebrazoR/L, ManoR/L, PiernaR/L` | nutriaRig | Rig de la nutria (three.js quita los puntos de los nombres) |
| `Boca-Abierta` (morph target `Abierta`) | nutriaRig | Boca |
| Clip `Expresiones_01` | nutriaRig | Expresiones faciales |

---

## 12. Rendimiento, accesibilidad y seguridad

### Rendimiento
- Resolución limitada (`pixelRatio` máx. 2) y reflejo del lago a 60 % de resolución.
- Partículas y peces en GPU (instancias y shaders), sin trabajo por frame en CPU.
- Visor 3D del portafolio: se destruye el renderer (`destruir()`), se liberan geometrías, materiales y texturas y se hace `forceContextLoss()` al cerrar.
- Los raycasts ignoran la nutria (`raycast = () => {}`) y el hover se limita a una comprobación cada 80 ms.
- Simplificación y cuantización de modelos pesados (sección 10).

### Accesibilidad
- Respeta `prefers-reduced-motion` en todos los CSS y en la lógica (diálogo, tutorial, arranque de la laptop, tinta de carga).
- Diálogos modales con `role="dialog"`, `aria-modal`, foco atrapado y devuelto, `Esc` para cerrar.
- Globos de diálogo con región `aria-live` que lee el mensaje completo (no letra a letra).
- Navegación por teclado y botones táctiles de 44 px o más.

### Seguridad
- Escapado de HTML, enlaces solo `https`, iframes de itch.io en `sandbox`, `referrerPolicy: no-referrer`, `rel="noopener noreferrer"` en enlaces externos.
- Sin correo ni teléfono en el frontend.

---

## 13. Despliegue

Archivo: `.github/workflows/deploy.yml`.

- Se ejecuta en cada `push` a `main` (o manualmente con *workflow_dispatch*).
- Pasos: `npm ci` → `npm run build` → sube `dist/` → despliega en **GitHub Pages**.
- Node 22 con caché de npm.

> **Importante:** el código usa rutas absolutas (`/models/...`, `/draco/`, `/portafolio/...`, `/fondo-laptop.png`). Funcionan si el sitio se sirve desde la **raíz** del dominio (usuario.github.io o dominio propio). Si se publica en un subdirectorio (`usuario.github.io/portafolio-andreeby/`), hay que configurar `base` en `vite.config.js` y adaptar esas rutas.

---

## 14. Herramientas

| Categoría | Herramienta |
|---|---|
| Modelado 3D | Blender, Nomad Sculpt |
| Código | VS Code |
| Bundler | Vite |
| Motor 3D | Three.js |
| Animación | GSAP |
| Optimización de modelos | glTF-Transform, meshoptimizer, draco3dgltf, sharp |
| Control de versiones | Git + GitHub |
| Hosting | GitHub Pages (GitHub Actions) |
| Formulario | Web3Forms |
| Diseño del logo y marcas | Illustrator, Affinity, Canva |

---

## 15. Estado actual, pendientes y deuda técnica

### 15.1 Checklist

- [x] Dirección artística decidida (habitación flotante sobre lago nocturno con ciudad futurista)
- [x] Motor decidido (Three.js + Vite + GSAP)
- [x] Habitación modelada y exportada (`habitacion.glb`)
- [x] Nutria modelada, rigueada y animada (`otter.glb`, movimiento por código)
- [x] Entorno completo (cielo, estrellas, luna, ciudad, lago reflectante, vehículos, hologramas)
- [x] Luciérnagas, peces y ondas
- [x] Pantalla de carga con identidad (logo Y) y barra única
- [x] Intro cinematográfica
- [x] Sistema de cámara, navegación (teclado, botones, táctil) y jaula
- [x] Interacción con objetos (suelo, cama, silla, puerta, laptop, libros) y rutas A*
- [x] Hologramas interactivos
- [x] Estantería con libros y mangas 3D
- [x] Diálogos de la nutria y tutorial
- [x] Escritorio de la laptop con 6 carpetas
- [x] Visor 3D holográfico de modelos
- [x] Contenido real cargado en Desarrollo, Diseño, Modelado, Sobre mí
- [x] Formulario de contacto funcional (Web3Forms)
- [x] Optimización de modelos (script con respaldos)
- [x] Despliegue automático (GitHub Actions → Pages)
- [ ] Contenido pendiente (ver 15.2)
- [ ] Limpieza previa a la publicación (ver 15.3)
- [ ] Pruebas en móvil y distintos navegadores
- [ ] Optimización final de carga y peso de assets

### 15.2 Contenido pendiente

- **Ilustraciones** (Diseño gráfico): falta la imagen.
- **Itch.io:** pegar la URL `embed` de MorphoMobile para activar "Probar aquí"; añadir capturas.
- **Cutie's Finder:** sin capturas.
- **Créditos de remix (Corazón y Ojo):** `autor` y `url` son marcadores (`Autor original`, `Autor desconocido`, `https://example.com`). **Hay que completarlos con el autor, enlace y licencia reales antes de publicar**: la licencia CC BY exige atribución.
- **Libros y mangas:** el campo `nota` y `capitulo` están vacíos (ver 15.3, lector de libros).
- Revisar que el logo, textos y datos de clientes tengan permiso de publicación.

### 15.3 Deuda técnica y mejoras detectadas en la revisión

1. **`src/style.css` tiene su contenido duplicado** (los estilos globales y de navegación aparecen dos veces seguidos). Funciona, pero conviene dejar una sola copia.
2. **`DEBUG = true` en `pantallaLaptop.js`:** imprime una tabla en consola y expone `window.laptopPartes`. Ponerlo en `false` para producción (cuando ya se fije `INDICE_PANTALLA`).
3. **Decodificador Draco inconsistente:** `loadRoom.js` y `estanteria.js` usan `/draco/` (local); `personaje.js` y `visorHolograma.js` usan `gstatic.com`. Unificar en el local evita dependencias externas y desajustes de versión.
4. **Lector de libros a medias:** `lectorLibro.css` existe (créditos → mi nota → primer capítulo) pero `estanteria.js` hoy solo muestra título/autor y mueve la tapa y hojas. Decidir si se completa el lector o se elimina el CSS.
5. **README original mencionaba `all-pages.css`:** en el proyecto real los estilos están repartidos (`style.css` más un CSS por módulo). Este documento ya lo refleja.
6. **Rutas absolutas y GitHub Pages:** ver nota de la sección 13.
7. **Privacidad:** el portafolio muestra "Mujer · 23 años" y la nutria dice su edad. Es una decisión consciente documentada en 1.3; si se quiere más anonimato, se cambia en `PERFIL`, `mensajes.js`.
8. **`console.log` de depuración** (`[luces]`, `[hologramas]`, `[estanteria]`...): útiles en desarrollo; se pueden silenciar antes de publicar.
9. **Pruebas pendientes:** rendimiento en móviles de gama media (considerar `usarReflejo: false`), Safari/iOS, y comportamiento táctil de hover/hologramas.

---

## 16. Guía de aprendizaje: conceptos que se practicaron

Este proyecto sirve también como material de estudio. Dónde mirar para cada concepto:

| Concepto | Archivo para estudiar |
|---|---|
| Escena, cámara, renderer, luces | `core/renderer.js` |
| Cargar `.glb` y Draco | `scene/loadRoom.js` |
| Shaders GLSL (cielo, estrellas, agua) | `scene/environment.js` |
| Instancias en GPU, partículas | `scene/peces.js`, `scene/luciernagas.js` |
| Animación con GSAP y curvas Bézier | `scene/intro.js`, `scene/puerta.js` |
| Raycasting (clic y hover sobre 3D) | `scene/puerta.js`, `scene/hologramas.js` |
| Máquina de estados | `scene/personaje.js` |
| Búsqueda de caminos A* | `scene/rutas.js` |
| Cuaterniones y rigs animados por código | `scene/nutriaRig.js` |
| Modificar materiales con `onBeforeCompile` | `scene/luzPropia.js` |
| Álgebra (autovectores) para detectar una pantalla | `scene/pantallaLaptop.js` |
| UI en JS puro, foco y accesibilidad | `scene/laptopModal.js`, `scene/tutorial.js` |
| Liberar memoria de GPU | `scene/visorHolograma.js` |
| Seguridad frontend (escapado, URLs, sandbox) | `scene/vistasPortafolio.js` |
| Optimización de modelos por script | `optimizar-modelos.mjs` |
| CI/CD con GitHub Actions | `.github/workflows/deploy.yml` |

---

## 17. Ideas futuras

- Validación en servidor y captcha silencioso (Cloudflare Turnstile) para el formulario.
- Completar el lector de libros (créditos, nota personal, primer capítulo con enlace oficial).
- Ciclo de día y noche en el escenario.
- Sistema de logros por explorar zonas o interactuar con todos los objetos.
- Minijuegos escondidos como easter eggs.
- Voz o chat de la nutria como guía conversacional con IA.
- Blog o bitácora integrado en la misma experiencia.
- Más proyectos jugables embebidos desde itch.io.
- Dividir `src/scene/` en subcarpetas (`character/`, `ui/`, `environment/`) si sigue creciendo.

---

## 18. Comandos útiles

```bash
npm install                            # instalar dependencias
npm run dev                            # servidor de desarrollo (Vite)
npm run build                          # compilar a dist/
npm run preview                        # previsualizar la compilación
node optimizar-modelos.mjs --informe   # analizar modelos sin tocarlos
node optimizar-modelos.mjs             # optimizar modelos (con respaldo)
```

**Atajos útiles en el navegador:**

- `?tutorial` al final de la URL → fuerza a mostrar el tutorial.
- Consola: `nutria.poner('BrazoR', -50, 0, 30)`, `nutria.soltar()`, `nutria.expresion('alegria')`.
- Consola (con `DEBUG` activo en `pantallaLaptop.js`): `laptopPartes.resaltar(3)`, `laptopPartes.restaurar()`, `laptopPartes.usar(3)`.

---

## 19. Guía paso a paso

Esta guía está pensada para aprender cómo funciona cada cosa, no solo para copiar comandos. Cada paso explica **qué hace** y **por qué**.

### 19.0 Ideas básicas (léelas una vez)

- **Git** es un programa que guarda el historial de tu proyecto. Funciona en tu computadora, sin internet.
- **GitHub** es la página web donde se guarda una copia de ese historial en la nube.
- **Commit** = una "foto" de tu proyecto en un momento concreto, con un mensaje que explica qué cambiaste.
- **Push** = enviar tus commits desde tu computadora a GitHub.
- **Pull** = traer a tu computadora lo que haya en GitHub.
- **Clone** = descargar por primera vez un repositorio de GitHub.
- **Rama (`branch`)**: este proyecto usa una sola, llamada `main`. Todo lo que llegue a `main` se publica solo (ver 19.7).

El ciclo de todos los días es siempre el mismo:

```
Editas archivos → Commit (guardas la foto) → Push (subes a GitHub) → GitHub Actions publica la web
```

---

### 19.1 Instalar lo necesario (solo la primera vez en cada computadora)

1. **Visual Studio Code:** https://code.visualstudio.com
2. **Git:** https://git-scm.com/downloads (instala con las opciones por defecto).
3. **Node.js versión 22 (LTS):** https://nodejs.org (el despliegue de GitHub usa Node 22, así que usar la misma evita sorpresas).
4. Una cuenta en https://github.com

Comprueba que todo quedó instalado. Abre una terminal (en VS Code: menú **Terminal → Nueva terminal**) y escribe:

```bash
git --version
node --version
npm --version
```

Cada comando debe mostrar un número de versión. Si dice "no se reconoce el comando", cierra y vuelve a abrir VS Code (o reinicia la computadora).

### 19.2 Decirle a Git quién eres (solo una vez por computadora)

Git firma cada commit con tu nombre y correo. Escribe tus datos (usa el mismo correo de tu cuenta de GitHub, o el correo privado que GitHub te da en *Settings → Emails*):

```bash
git config --global user.name "Tu Nombre"
git config --global user.email "tu-correo@ejemplo.com"
```

> Estos datos quedan visibles en los commits del repositorio. Si quieres mantener tu correo real privado, usa el correo `noreply` que ofrece GitHub.

---

### 19.3 Primera vez: crear el repositorio y subir el proyecto

Haz esto **una sola vez**, cuando el proyecto todavía no está en GitHub.

**Paso 1. Crea el repositorio vacío en GitHub**

1. Entra a https://github.com/new
2. Ponle nombre (por ejemplo `portafolio-andreeby`).
3. Elige **Public** (necesario para GitHub Pages gratis).
4. **No marques** "Add a README", ".gitignore" ni "license": el repositorio debe quedar vacío, porque tu proyecto ya tiene sus propios archivos.
5. Pulsa **Create repository**. GitHub te mostrará una dirección parecida a `https://github.com/tu-usuario/portafolio-andreeby.git`. Cópiala.

**Paso 2. Revisa que exista un `.gitignore`**

Es un archivo en la raíz del proyecto que le dice a Git qué **no** subir. Si no lo tienes, créalo con este contenido:

```
node_modules
dist
.DS_Store
*.log
.env
```

- `node_modules` pesa cientos de MB y se regenera con `npm install`.
- `dist` es la carpeta compilada; GitHub la genera sola al desplegar.
- `.env` es donde se guardan claves privadas (ahora no tienes, pero es buena costumbre ignorarlo).

> **Sobre `modelos-originales/`:** guarda los respaldos de tus modelos, que pueden pesar mucho. GitHub **rechaza archivos de más de 100 MB**. Si algún `.glb` o `.blend` supera ese tamaño, no lo subas (agrégalo al `.gitignore`) y guarda esa copia en otro lugar (disco externo o nube). Tus archivos `.blend` de trabajo tampoco necesitan estar en el repositorio.

**Paso 3. Inicializa Git en la carpeta del proyecto**

Abre la carpeta del proyecto en VS Code (**Archivo → Abrir carpeta**) y, en la terminal, escribe:

```bash
git init
git branch -M main
```

- `git init` convierte la carpeta en un repositorio de Git.
- `git branch -M main` llama `main` a la rama principal (el workflow de despliegue escucha esa rama).

**Paso 4. Haz el primer commit**

```bash
git add .
git commit -m "Primer commit: portafolio 3D de Andreeby"
```

- `git add .` marca **todos** los archivos para la "foto".
- `git commit -m "..."` toma la foto y le pone un mensaje.

**Paso 5. Conecta con GitHub y sube**

Pega la dirección que copiaste en el paso 1:

```bash
git remote add origin https://github.com/TU-USUARIO/portafolio-andreeby.git
git push -u origin main
```

- `git remote add origin ...` le dice a Git dónde está el repositorio remoto.
- `git push -u origin main` sube todo. El `-u` recuerda la conexión, así que la próxima vez bastará con `git push`.

La primera vez, VS Code o Git abrirá una ventana del navegador para que inicies sesión en GitHub. Acepta.

**Paso 6. Activa GitHub Pages**

1. En tu repositorio de GitHub, ve a **Settings → Pages**.
2. En **Build and deployment → Source**, elige **GitHub Actions**.
3. Ve a la pestaña **Actions**: verás un proceso llamado "Desplegar en GitHub Pages". Cuando se ponga en verde, tu web está publicada.
4. La dirección aparece en **Settings → Pages** (o en el resultado del paso `deploy`).

> Si tu repositorio se llama `portafolio-andreeby` y **no** es `tu-usuario.github.io`, la web se publicará en `https://tu-usuario.github.io/portafolio-andreeby/`. Como el código usa rutas que empiezan con `/` (`/models/...`), en ese caso las imágenes y modelos no cargarán. Soluciones: usar un dominio propio, nombrar el repositorio `tu-usuario.github.io`, o configurar `base` en `vite.config.js` (ver sección 13).

---

### 19.4 Actualizar GitHub cada vez que haces un cambio (el ciclo diario)

#### Opción A: con la interfaz de VS Code (la más cómoda)

1. Edita y **guarda** tus archivos (`Ctrl + S`).
2. Abre el panel **Control de código fuente**: icono de ramas en la barra izquierda, o `Ctrl + Shift + G`. Verás la lista de archivos modificados.
3. Pasa el ratón sobre **Cambios** y pulsa el **+** para añadirlos todos (esto equivale a `git add .`). También puedes pulsar el **+** de un archivo concreto si solo quieres subir ese.
4. Escribe un **mensaje** corto en la caja de texto de arriba, por ejemplo: `Agrego proyecto Clínica Web al portafolio`.
5. Pulsa el botón **Confirmar** (commit).
6. Pulsa **Sincronizar cambios** (o **Publicar rama** la primera vez). Esto hace `pull` + `push`.
7. En GitHub, abre la pestaña **Actions** y espera a que el proceso termine en verde (suele tardar 1-3 minutos). Después recarga tu sitio; si ves lo viejo, fuerza la recarga con `Ctrl + Shift + R`.

#### Opción B: con la terminal (aprendes más)

```bash
git status                       # ver qué archivos cambiaron
git add .                        # preparar todos los cambios
git commit -m "Describo lo que cambié"
git push                         # subir a GitHub
```

Comandos útiles para mirar sin modificar nada:

```bash
git status      # qué cambió y qué está preparado
git diff        # las líneas exactas que cambiaste
git log --oneline   # historial de commits, uno por línea
```

#### Cómo escribir buenos mensajes de commit

Un mensaje claro te ayuda a ti dentro de 6 meses. Ejemplos:

- `Agrego captura nueva a MorphoMobile`
- `Corrijo créditos del modelo del corazón`
- `Quito DEBUG de pantallaLaptop`
- `Ajusto velocidad de la nutria al caminar`

Evita mensajes como `cambios`, `fix` o `asdf`.

#### Buenos hábitos

- **Haz commits pequeños y frecuentes** (uno por tarea terminada), no uno gigante a la semana. Si algo se rompe, es fácil volver atrás.
- **Antes de subir, comprueba que compila:** `npm run build`. Si falla en tu computadora, también fallará en GitHub.
- **Antes de modificar algo importante,** crea un commit con lo que funciona. Siempre podrás volver a él.
- **Si trabajas desde dos computadoras,** haz `git pull` antes de empezar a editar (ver 19.8 si da error).

---

### 19.5 Primera vez en otra computadora (o si borraste la carpeta local)

```bash
git clone https://github.com/TU-USUARIO/portafolio-andreeby.git
cd portafolio-andreeby
npm install
npm run dev
```

- `git clone` descarga el proyecto con todo su historial.
- `npm install` instala las dependencias (Three.js, GSAP, Vite...) leyendo `package.json`. Crea la carpeta `node_modules`.
- `npm run dev` arranca el servidor local. La terminal mostrará una dirección, normalmente `http://localhost:5173`. Ábrela en el navegador.

Para detener el servidor: `Ctrl + C` en la terminal.

> Los archivos pesados que dejaste fuera con `.gitignore` (por ejemplo originales `.blend`) no se descargan. Si el proyecto los necesita para funcionar, deben estar en el repositorio; si solo son respaldos, guárdalos aparte.

### 19.6 Iniciar el proyecto en local cada día

Una vez instalado todo, el día a día es solo:

1. Abre la carpeta del proyecto en VS Code.
2. Terminal → `npm run dev`.
3. Abre `http://localhost:5173`. Cada vez que guardes un archivo, la página se recarga sola.
4. Cuando termines una tarea → ciclo de la sección 19.4.

Para ver cómo quedará la versión final compilada (la que se publica):

```bash
npm run build      # genera la carpeta dist/
npm run preview    # la sirve en local para probarla
```

**¿Cuándo hay que volver a hacer `npm install`?** Solo si cambió `package.json` (por ejemplo, instalaste una librería nueva o hiciste `git pull` y alguien la añadió).

### 19.7 Cómo funciona la publicación automática

El archivo `.github/workflows/deploy.yml` hace esto cada vez que llega un `push` a `main`:

```
push a main → GitHub instala Node 22 → npm ci → npm run build → sube dist/ → publica en Pages
```

Por eso **no hace falta** subir la carpeta `dist` ni publicar a mano. También puedes lanzar el despliegue manualmente: pestaña **Actions → Desplegar en GitHub Pages → Run workflow**.

---

### 19.8 Si algo sale mal

| Problema | Causa probable | Solución |
|---|---|---|
| `git push` dice **rejected / non-fast-forward** | GitHub tiene commits que tu computadora no tiene | `git pull` y luego `git push` |
| **Authentication failed** | No iniciaste sesión | Vuelve a ejecutar `git push` e inicia sesión en la ventana del navegador, o usa el botón de cuentas de VS Code (abajo a la izquierda) |
| `fatal: not a git repository` | Estás en la carpeta equivocada | Abre en VS Code la carpeta que contiene `package.json` |
| `remote origin already exists` | Ya conectaste el remoto antes | Comprueba con `git remote -v`; si está mal: `git remote set-url origin URL-CORRECTA` |
| Push rechazado por archivo de más de **100 MB** | Un `.glb`, `.blend` o video es demasiado grande | Optimízalo (sección 10), añádelo al `.gitignore`, o usa Git LFS. Si ya lo commiteaste, pídeme ayuda: hay que quitarlo del historial |
| Advertencia **LF will be replaced by CRLF** | Diferencia de saltos de línea entre Windows y Linux | Es solo un aviso, puedes ignorarlo |
| El workflow en **Actions** sale en rojo | Falló `npm ci` o `npm run build` | Abre el proceso rojo, lee el paso que falló, y prueba `npm run build` en tu computadora para ver el mismo error |
| `npm ci` falla en Actions | Falta `package-lock.json` en el repositorio | Ejecuta `npm install` en local y sube también `package-lock.json` |
| La web publicada se ve vieja | Caché del navegador | `Ctrl + Shift + R`. Comprueba que el proceso de Actions terminó |
| La web publicada no carga modelos o imágenes | Rutas absolutas con sitio en subdirectorio | Ver nota de 19.3 (paso 6) y sección 13 |
| Hice un commit con algo que no quería | Error humano | Si aún **no** hiciste push: `git reset --soft HEAD~1` deshace el commit y deja tus archivos intactos |

> **Regla de oro:** si no estás segura de un comando, usa `git status`, que solo informa y nunca rompe nada.

### 19.9 Resumen de una página (para pegar en tu escritorio)

```
PRIMERA VEZ EN EL PROYECTO
  git clone URL  →  cd carpeta  →  npm install  →  npm run dev

CADA DÍA
  npm run dev                       (trabajar y probar)
  npm run build                     (comprobar que compila)
  git add .
  git commit -m "qué cambié"
  git push                          (se publica sola en ~2 min)

SI GITHUB TIENE COSAS NUEVAS
  git pull
```

---

*Documento vivo: se actualiza conforme avanza la producción. Cualquier cambio de alcance debe reflejarse aquí antes de implementarse.*