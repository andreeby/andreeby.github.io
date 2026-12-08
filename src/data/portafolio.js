// =====================================================================
//  CONTENIDO DEL PORTAFOLIO
//  Aqui se escribe lo que se muestra en "Modelado 3D" y "Diseno grafico".
// =====================================================================

// true = muestra piezas de EJEMPLO (formas geometricas y placeholders) para ver como queda.
// Ponlo en false cuando ya tengas tu contenido real, ANTES de publicar.
export const MOSTRAR_EJEMPLOS = false;

// ---------------------------------------------------------------------
//  CONTACTO  (carpeta "Contacto")
//
//  El formulario usa Web3Forms (gratis): los mensajes llegan a tu correo sin servidor propio.
//  Para activarlo:
//    1) Entra a https://web3forms.com, escribe TU correo y pulsa "Create Access Key".
//    2) Te llega una clave por correo: pegala abajo en `accessKey`.
//  (La clave es publica por diseno: solo permite ENVIARTE mensajes, no leerlos.)
//  Mientras `accessKey` este vacia, el formulario avisa que aun no esta configurado.
// ---------------------------------------------------------------------
export const CONTACTO = {
  github: 'https://github.com/andreeby',
  linkedin: 'https://www.linkedin.com/in/andreeby',
  formulario: {
    endpoint: 'https://api.web3forms.com/submit',
    accessKey: '1073703b-2176-4cba-af30-66f44332005e',
  },
};

// ---------------------------------------------------------------------
//  ORIGEN DE LOS MODELOS 3D
// ---------------------------------------------------------------------
export const ORIGENES = {
  propio: { etiqueta: 'Hecho por mí', color: '#35c7f4' },
  ia: { etiqueta: 'IA + mi edición', color: '#a855f7' },
  remix: { etiqueta: 'Remix de otro artista', color: '#22d3a7' },
};

// ---------------------------------------------------------------------
//  MODELOS 3D
//
//  Plantilla (copiala, pegala abajo y cambia los datos):
//
//  {
//    id: 'mi-modelo',                                   // unico, sin espacios
//    titulo: 'Nombre del modelo',
//    origen: 'propio',                                  // 'propio' | 'ia' | 'remix'
//    descripcion: 'Una o dos frases.',
//    herramientas: ['Blender', 'Substance Painter'],
//    archivo: '/portafolio/modelos/mi-modelo.glb',      // .glb dentro de public/
//    miniatura: '/portafolio/modelos/miniaturas/mi-modelo.webp',   // opcional
//    triangulos: 12000,                                 // opcional (si no lo pones, se mide solo)
//    proceso: 'Como lo hiciste, en pocas lineas.',      // opcional
//
//    // SOLO si origen es 'ia':
//    ia: { herramienta: 'Nombre de la IA', edicion: 'Que editaste: retopologia, UV, texturas...' },
//
//    // SOLO si origen es 'remix' (modelo de otro artista que modificaste):
//    remix: {
//      titulo: 'Nombre del modelo original',
//      autor: 'Nombre del artista',
//      url: 'https://...',                              // pagina original (debe ser https)
//      licencia: 'CC BY 4.0',
//      cambios: 'Que modificaste.',
//    },
//  },
// ---------------------------------------------------------------------
const MODELOS_REALES = [
  {
    id: 'heart-main',
    titulo: 'Corazón animado con patologías',
    origen: 'remix',
    descripcion:
      'Modelo anatómico de corazón que perfeccioné y animé, con patologías derivadas: comunicación interventricular, infarto e hipertrofia ventricular.',
    herramientas: ['Nomad Sculpt'],
    archivo: '/portafolio/modelos/Heart-Main.glb',
    miniatura: '/portafolio/modelos/miniaturas/heart-main.webp',
    proceso:
      'Partí de un modelo base de otro artista, lo refiné, lo animé y creé las variantes patológicas: comunicación interventricular, infarto e hipertrofia ventricular.',
    remix: {
      titulo: 'Heart (modelo original)',
      autor: 'Autor original',
      url: 'https://example.com',
      licencia: 'CC BY 4.0',
      cambios:
        'Mejoré el modelo, lo animé y agregué patologías derivadas: comunicación interventricular, infarto e hipertrofia ventricular.',
    },
  },
  {
    id: 'eye-main',
    titulo: 'Ojo anatómico',
    origen: 'remix',
    descripcion: 'Modelo de ojo humano al que le hice una mejora general sobre la versión original.',
    herramientas: ['Blender'],
    archivo: '/portafolio/modelos/Eye-Main.glb',
    miniatura: '/portafolio/modelos/miniaturas/eye-main.webp',
    remix: {
      titulo: 'Eye (modelo original)',
      autor: 'Autor desconocido',
      url: 'https://example.com',
      licencia: 'CC BY 4.0',
      cambios: 'Mejoré el modelo original (malla, materiales y detalles).',
    },
  },
  {
    id: 'otter',
    titulo: 'Nutria',
    origen: 'ia',
    descripcion:
      'Modelo generado con IA que rehíce para dejarlo ligero, ordenado y listo para animar.',
    herramientas: ['Nomad Sculpt'],
    archivo: '/models/otter.glb',
    miniatura: '/portafolio/modelos/miniaturas/otter.webp',
    proceso:
      'Reduje drásticamente la cantidad de polígonos y separé las partes del modelo para poder animarlo.',
    ia: {
      herramienta: 'Herramienta de IA',
      edicion:
        'reducción de polígonos y separación de partes para poder animarlo.',
    },
  },
  {
    id: 'room-main',
    titulo: 'Room',
    origen: 'propio',
    descripcion: 'Escena de habitación modelada por completo por mí.',
    herramientas: ['Blender'],
    archivo: '/portafolio/modelos/Room-Main.glb',
    miniatura: '/portafolio/modelos/miniaturas/room-main.webp',
  },
  {
    id: 'radiologico-plano',
    titulo: 'Plano radiológico',
    origen: 'propio',
    descripcion: 'Modelo de plano radiológico creado por mí.',
    herramientas: ['Blender'],
    archivo: '/portafolio/modelos/radiologico-plano.glb',
    miniatura: '/portafolio/modelos/miniaturas/radiologico-plano.webp',
  },
];

const MODELOS_EJEMPLO = [
  {
    id: 'ejemplo-propio',
    titulo: 'Ejemplo: modelo hecho por mí',
    origen: 'propio',
    descripcion: 'Así se verá uno de tus modelos en el visor holográfico. Esta forma es solo de muestra.',
    herramientas: ['Blender'],
    demo: 'nudo',
    triangulos: 10560,
    proceso: 'Aquí contarás brevemente cómo lo modelaste, texturizaste y exportaste.',
  },
  {
    id: 'ejemplo-ia',
    titulo: 'Ejemplo: IA + mi edición',
    origen: 'ia',
    descripcion: 'Modelo generado con IA que luego retocaste a mano.',
    herramientas: ['Blender'],
    demo: 'cristal',
    ia: {
      herramienta: 'herramienta de IA',
      edicion: 'limpieza de la malla, retopología, UVs y texturas nuevas.',
    },
  },
  {
    id: 'ejemplo-remix',
    titulo: 'Ejemplo: remix de otro artista',
    origen: 'remix',
    descripcion: 'Modelo descargado que modificaste. Siempre se acredita al artista original.',
    herramientas: ['Blender'],
    demo: 'anillo',
    remix: {
      titulo: 'nombre del modelo original',
      autor: 'nombre del artista',
      url: 'https://example.com',
      licencia: 'CC BY 4.0',
      cambios: 'cambié materiales, proporciones y añadí detalles.',
    },
  },
];

export const MODELOS = [...MODELOS_REALES, ...(MOSTRAR_EJEMPLOS ? MODELOS_EJEMPLO : [])];

// ---------------------------------------------------------------------
//  DISEÑO GRAFICO
//
//  Plantilla de un proyecto:
//
//  {
//    id: 'mi-marca',                                    // unico, sin espacios
//    categoria: 'identidades',                          // 'identidades' | 'posts' | 'ilustraciones'
//    titulo: 'Nombre del proyecto',
//    cliente: 'Nombre del cliente o marca',             // opcional
//    anio: 2026,                                        // opcional
//    descripcion: 'Que se hizo y por que.',
//    etiquetas: ['Logotipo', 'Branding'],               // opcional
//    paleta: ['#35c7f4', '#a855f7'],                    // opcional (colores de la marca, en hex)
//    ratio: '4/3',                                      // opcional: forma de la tarjeta (ancho/alto)
//    imagenes: [                                        // la primera es la portada
//      { src: '/portafolio/diseno/identidades/mi-marca/01.webp', alt: 'Logotipo principal' },
//      { src: '/portafolio/diseno/identidades/mi-marca/02.webp', alt: 'Aplicaciones' },
//    ],
//  },
// ---------------------------------------------------------------------
export const DISENO = {
  categorias: [
    { id: 'identidades', etiqueta: 'Identidades visuales', color: '#35c7f4' },
    { id: 'posts', etiqueta: 'Posts', color: '#a855f7' },
    { id: 'ilustraciones', etiqueta: 'Ilustraciones', color: '#22d3a7' },
  ],
  proyectos: [],
};

const PROYECTOS_REALES = [
  // ----- IDENTIDADES VISUALES -----
  {
    id: 'don-reyes',
    categoria: 'identidades',
    titulo: 'Don Reyes',
    cliente: 'Don Reyes',
    descripcion:
      'Identidad visual con una mascota de oso polar coronado que brinda con una jarra de cerveza, bajo el lema "Since 1998". Combina un dorado metálico con azul marino y vino, con tipografía serif para dar carácter clásico.',
    etiquetas: ['Logotipo', 'Mascota', 'Branding'],
    paleta: ['#FFFFFF', '#560216', '#022135', '#E8DBBB'],
    ratio: '4/3',
    imagenes: [
      { src: '/portafolio/diseno/identidades/don-reyes/01.webp', alt: 'Logotipo principal de Don Reyes' },
      { src: '/portafolio/diseno/identidades/don-reyes/02.webp', alt: 'Manual de marca de Don Reyes: paleta, tipografías y aplicaciones' },
    ],
  },
  {
    id: 'dra-elena-chavez',
    categoria: 'identidades',
    titulo: 'Dra. Elena Chavez Sivoli',
    cliente: 'Dra. Elena Chavez Sivoli',
    descripcion:
      'Identidad para una especialista en rinología, estética facial y otorrinolaringología. El isotipo es un perfil facial dentro de un círculo con planos azules, acompañado de una tipografía caligráfica elegante.',
    etiquetas: ['Logotipo', 'Branding', 'Salud'],
    paleta: ['#1EB5E9', '#0F2D83', '#E8DDCB', '#2D166F'],
    ratio: '4/3',
    imagenes: [
      { src: '/portafolio/diseno/identidades/dra-elena-chavez/01.webp', alt: 'Logotipo principal de la Dra. Elena Chavez Sivoli' },
      { src: '/portafolio/diseno/identidades/dra-elena-chavez/02.webp', alt: 'Manual de marca de la Dra. Elena Chavez Sivoli: paleta, tipografías y aplicaciones' },
    ],
  },
  {
    id: 'gota-de-agua-andinita',
    categoria: 'identidades',
    titulo: 'Gota de Agua Andinita',
    cliente: 'Gota de Agua Andinita C.A.',
    descripcion:
      'Identidad para una empresa de agua embotellada. Unas montañas nevadas dentro de un semicírculo azul evocan el origen andino del producto; la combinación de Impact y una caligrafía le da contraste a la marca.',
    etiquetas: ['Logotipo', 'Branding', 'Etiqueta'],
    paleta: ['#92CCCA', '#142656', '#E8DDCB', '#005F63'],
    ratio: '4/3',
    imagenes: [
      { src: '/portafolio/diseno/identidades/gota-de-agua-andinita/01.webp', alt: 'Logotipo principal de Gota de Agua Andinita' },
      { src: '/portafolio/diseno/identidades/gota-de-agua-andinita/02.webp', alt: 'Manual de marca de Gota de Agua Andinita: paleta, tipografías y etiqueta de botella' },
    ],
  },
  {
    id: 'morpho-mobile',
    categoria: 'identidades',
    titulo: 'Morpho Mobile',
    cliente: 'Morpho Mobile',
    descripcion:
      'Identidad para un proyecto de salud con una mascota de búho en bata médica sobre una rama con ADN. El logotipo incorpora detalles anatómicos dentro de las letras, y la paleta verde transmite confianza y bienestar.',
    etiquetas: ['Logotipo', 'Mascota', 'Branding', 'Salud'],
    paleta: ['#FFFFFF', '#3F794D', '#D8DCDE', '#65B378'],
    ratio: '4/3',
    imagenes: [
      { src: '/portafolio/diseno/identidades/morpho-mobile/01.webp', alt: 'Logotipo principal de Morpho Mobile' },
      { src: '/portafolio/diseno/identidades/morpho-mobile/02.webp', alt: 'Manual de marca de Morpho Mobile: mascota, paleta, tipografías y aplicaciones' },
    ],
  },
  {
    id: 'techsoplado-merida',
    categoria: 'identidades',
    titulo: 'TechSoplado Mérida',
    cliente: 'TechSoplado Mérida',
    descripcion:
      'Identidad para una empresa de soplado de envases, bajo el lema "Calidad con altura". Una montaña y una botella se integran en un solo isotipo, en verdes y azul claro que remiten al entorno de Mérida.',
    etiquetas: ['Logotipo', 'Branding'],
    paleta: ['#8BBEE8', '#4CA144', '#1C6536', '#A7A7A7'],
    ratio: '4/3',
    imagenes: [
      { src: '/portafolio/diseno/identidades/techsoplado-merida/01.webp', alt: 'Logotipo principal de TechSoplado Mérida' },
      { src: '/portafolio/diseno/identidades/techsoplado-merida/02.webp', alt: 'Manual de marca de TechSoplado Mérida: paleta, tipografías y aplicaciones' },
    ],
  },

  // ----- POSTS -----
  
  // --- CLÍNICA SANTA LUCÍA ---
  {
    id: 'santa-lucia-ambliopia',
    categoria: 'posts',
    titulo: 'Campaña Ambliopía 2026',
    cliente: 'Clínica Oftalmológica Santa Lucía',
    descripcion: 'Pieza promocional para la jornada gratuita de evaluación pediátrica por el Dr. Paulo Horta Barbosa.',
    etiquetas: ['Post', 'Instagram', 'Salud'],
    ratio: '4/5',
    imagenes: [
      { src: '/portafolio/diseno/posts/santa-lucia/post-ambliopia.webp', alt: 'Post de la campaña de ambliopía' },
    ],
  },
  {
    id: 'santa-lucia-cirugia',
    categoria: 'posts',
    titulo: 'Cirugía Refractiva y Córnea',
    cliente: 'Clínica Oftalmológica Santa Lucía',
    descripcion: 'Anuncio de consultas con la Dra. Anna Garcia, especialista en cirugía refractiva.',
    etiquetas: ['Post', 'Instagram', 'Salud'],
    ratio: '4/5',
    imagenes: [
      { src: '/portafolio/diseno/posts/santa-lucia/post-cirugia-refractiva.webp', alt: 'Post de consultas de cirugía refractiva' },
    ],
  },

  // --- PUNTOS ÓPTICO ---
  {
    id: 'punto-optico-precios',
    categoria: 'posts',
    titulo: 'Precios Especiales en Monturas',
    cliente: 'Puntos Óptico',
    descripcion: 'Pieza de acompañamiento para la jornada de la Clínica Santa Lucía, ofreciendo descuentos en monturas y fórmulas.',
    etiquetas: ['Post', 'Instagram', 'Salud'],
    ratio: '4/5',
    imagenes: [
      { src: '/portafolio/diseno/posts/punto-optico/post-precios-especiales.webp', alt: 'Post de precios especiales de Punto Óptico' },
    ],
  },

  // --- INNOSISTEMAS ---
  {
    id: 'innosistemas-vigilancia',
    categoria: 'posts',
    titulo: 'Automatización de Nóminas de Seguridad',
    cliente: 'Innosistemas',
    descripcion: 'Post enfocado en la automatización de nóminas para personal de vigilancia y valet parking.',
    etiquetas: ['Post', 'LinkedIn', 'Software'],
    ratio: '4/5',
    imagenes: [
      { src: '/portafolio/diseno/posts/innosistemas/post-vigilancia-valet.webp', alt: 'Post sobre control de personal de seguridad' },
    ],
  },
  {
    id: 'innosistemas-carrusel-zuhe',
    categoria: 'posts',
    titulo: 'El problema de administrar seguridad y valet parking',
    cliente: 'Innosistemas',
    descripcion: 'Carrusel explicativo sobre los problemas comunes de la gestión manual y cómo el módulo de ZUHE los resuelve.',
    etiquetas: ['Carrusel', 'LinkedIn', 'Software'],
    ratio: '4/5',
    imagenes: [
      { src: '/portafolio/diseno/posts/innosistemas/carrusel-zuhe-01.webp'},
      { src: '/portafolio/diseno/posts/innosistemas/carrusel-zuhe-02.webp'},
      { src: '/portafolio/diseno/posts/innosistemas/carrusel-zuhe-03.webp'},
      { src: '/portafolio/diseno/posts/innosistemas/carrusel-zuhe-04.webp'},
    ],
  },

  // ----- ILUSTRACIONES -----   (pendiente: falta la imagen)
];

const PROYECTOS_EJEMPLO = [
  {
    id: 'ejemplo-identidad',
    categoria: 'identidades',
    titulo: 'Ejemplo: identidad visual',
    cliente: 'Marca de ejemplo',
    anio: 2026,
    descripcion: 'Aquí irá el logotipo, la paleta, la tipografía y las aplicaciones de la marca.',
    etiquetas: ['Logotipo', 'Branding'],
    paleta: ['#0b1118', '#35c7f4', '#a855f7', '#22d3a7', '#f0e2bf'],
    imagenes: [],
  },
  {
    id: 'ejemplo-post',
    categoria: 'posts',
    titulo: 'Ejemplo: post para redes',
    cliente: 'Marca de ejemplo',
    anio: 2026,
    descripcion: 'Piezas para redes sociales, con su coherencia visual.',
    etiquetas: ['Redes sociales'],
    imagenes: [],
  },
  {
    id: 'ejemplo-ilustracion',
    categoria: 'ilustraciones',
    titulo: 'Ejemplo: ilustración',
    anio: 2026,
    descripcion: 'Ilustraciones y arte digital.',
    etiquetas: ['Digital'],
    imagenes: [],
  },
];

DISENO.proyectos = [...PROYECTOS_REALES, ...(MOSTRAR_EJEMPLOS ? PROYECTOS_EJEMPLO : [])];

// ---------------------------------------------------------------------
//  SOBRE MI  (carpeta "Sobre Andreeby")
//
//  Regla: solo habilidades. Aqui NO van correo, redes personales, ubicacion,
//  universidad, empresas ni fechas. Lo unico personal: nombre, genero y edad.
//
//  nivel: 1 = basico · 2 = intermedio · 3 = avanzado  (en formacion: enFormacion: true)
// ---------------------------------------------------------------------
export const PERFIL = {
  nombre: 'Andre',
  datos: 'Mujer · 23 años',
  titular: 'Desarrollo web, videojuegos y diseño',
  resumen:
    'Me muevo entre el diseño y desarrollo web y la creación de videojuegos. Me atraen los proyectos que '
    + 'me hacen pensar de verdad: construir cosas que se vean bien y funcionen todavía mejor. '
    + 'Aprendo por mi cuenta, con mucha curiosidad y constancia.',
  grupos: [
    {
      id: 'desarrollo',
      titulo: 'Desarrollo',
      color: '#35c7f4',
      habilidades: [
        { nombre: 'JavaScript', nivel: 3 },
        { nombre: 'HTML', nivel: 2 },
        { nombre: 'CSS', nivel: 3 },
        { nombre: 'Python', nivel: 2 },
        { nombre: 'Django', nivel: 2 },
        { nombre: 'Node.js', nivel: 1 },
        { nombre: 'C#', nivel: 1 },
        { nombre: 'Git y GitHub', nivel: 2 },
      ],
    },
    {
      id: '3d',
      titulo: 'Videojuegos y 3D interactivo',
      color: '#a855f7',
      habilidades: [
        { nombre: 'Three.js', nivel: 2 },
        { nombre: 'Blender', nivel: 1, enFormacion: true },
        { nombre: 'Nomad Sculpt', nivel: 1, enFormacion: true },
        { nombre: 'Unity', nivel: 1, enFormacion: true },
      ],
    },
    {
      id: 'diseno',
      titulo: 'Diseño gráfico',
      color: '#22d3a7',
      habilidades: [
        { nombre: 'Adobe Illustrator', nivel: 3 },
        { nombre: 'Canva', nivel: 3 },
        { nombre: 'Affinity', nivel: 3 },
        { nombre: 'Identidad de marca', nivel: 3 },
        { nombre: 'Contenido para redes', nivel: 3 },
      ],
    },
    {
      id: 'datos',
      titulo: 'Datos y simulación',
      color: '#f0b429',
      habilidades: [
        { nombre: 'MySQL / PostgreSQL', nivel: 1 },
        { nombre: 'Cisco Packet Tracer', nivel: 1 },
        { nombre: 'Simulide', nivel: 1 },
      ],
    },
    {
      id: 'herramientas',
      titulo: 'Productividad',
      color: '#7fa6c4',
      habilidades: [
        { nombre: 'Microsoft Office', nivel: 3 },
        { nombre: 'Google Workspace', nivel: 3 },
        { nombre: 'Notion', nivel: 2 },
        { nombre: 'Visual Studio Code', nivel: 2 },
      ],
    },
  ],
  hago: [
    'Interfaces web y aplicaciones con lógica de negocio en frontend y backend.',
    'Entornos 3D interactivos en el navegador: escenas, animación y visores de modelos.',
    'Simuladores educativos, como un simulador de anatomía y patología.',
    'Prototipos de videojuegos.',
    'Identidades visuales completas: logotipo, paleta, tipografía y aplicaciones.',
  ],
  aptitudes: [
    'Trabajo en equipo',
    'Adaptabilidad a distintos roles',
    'Alto compromiso',
    'Aprendizaje autodidacta',
    'Motivación por seguir aprendiendo',
    'Resolución de problemas complejos',
  ],
  idiomas: [
    { nombre: 'Español', nivel: 'Nativo' },
    { nombre: 'Inglés', nivel: 'Intermedio' },
  ],
};

// ---------------------------------------------------------------------
//  ITCH.IO  (carpeta "Itch.io")
//
//  embed: direccion del juego para "Probar aqui" (https y de itch.io / itch.zone).
//    Como sacarla: en itch.io -> Dashboard -> tu juego -> "Embed options" (o "Edit game"),
//    o en la pagina publica pulsa "Run game", clic derecho -> inspeccionar, y copia el `src`
//    del <iframe> (empieza por https://html-classic.itch.zone/html/...).
//    Mientras este vacio (''), el boton "Probar aqui" no aparece.
//  ratio: forma de la ventana del juego ('16/10' horizontal, '9/16' vertical, etc.)
//  portada / capturas: imagenes en public/portafolio/itch/morphomobile/ (.webp)
// ---------------------------------------------------------------------
export const ITCH = {
  proyectos: [
    {
      id: 'morphomobile',
      titulo: 'MorphoMobile',
      tipo: 'Simulador interactivo',
      color: '#22d3a7',
      url: 'https://andreeby.itch.io/morphomobile',
      embed: '',
      ratio: '16/10',
      descripcion:
        'Simulador de anatomía y patología en español, pensado para ayudar a estudiantes de medicina '
        + 'a explorar y entender el cuerpo humano de forma interactiva.',
      caracteristicas: [
        'Entorno 3D interactivo que corre directo en el navegador.',
        'Diseñado para dispositivos móviles.',
        'Combina lógica de programación con modelado 3D.',
        'Contenido educativo en español.',
      ],
      herramientas: ['Three.js', 'JavaScript', 'HTML', 'CSS'],
      portada: '/portafolio/itch/morphomobile/portada.webp',      
      capturas: [
        // { src: '/portafolio/itch/morphomobile/01.webp', alt: 'Descripcion de la captura' },
      ],
    },
  ],
};

// ---------------------------------------------------------------------
//  PROYECTOS DE DESARROLLO  (carpeta "Desarrollo")
//
//  Formato "caso de estudio": texto a la izquierda, capturas a la derecha.
//  No hay enlaces: no todos los proyectos estan publicados.
//
//  ESTRUCTURA RECOMENDADA DE `secciones` (en este orden):
//    1. Qué es                      -> que es, en una o dos frases, con el tipo de aplicacion
//    2. Qué problema resuelve       -> el problema real, no la tecnologia
//    3. A quién beneficia           -> quien lo usa
//    4. Stack técnico               -> CADA tecnologia con su nombre correcto + PARA QUE la usaste
//    5. Decisiones técnicas         -> el "como" y el "por que" (arquitectura, seguridad, rendimiento)
//    6. Retos y aprendizajes        -> que fue dificil y que aprendiste
//
//  Formato de cada linea del Stack técnico:
//    'Tecnología — qué hace en el proyecto.'
//  (el nombre va primero y completo: "FastAPI", no "API"; "SQLAlchemy (ORM)", no "base de datos")
//
//  Los campos `lenguajes` y `herramientas` son las etiquetas resumidas que se ven abajo:
//    lenguajes:    solo lenguajes (JavaScript, Python, SQL, GLSL, C#, HTML, CSS)
//    herramientas: frameworks, librerias, motores, bases de datos y servicios
//
//  Los comentarios "// VERIFICAR:" marcan datos que deduje del contexto y que debes
//  confirmar o corregir segun lo que realmente hiciste. Borra el comentario al confirmarlo.
//
//  Plantilla:
//  {
//    id: 'mi-proyecto',                       // unico, sin espacios
//    titulo: 'Nombre',
//    tipo: 'Simulador educativo',             // etiqueta corta
//    color: '#35c7f4',                        // color de acento (hex)
//    resumen: 'Una o dos frases.',
//    secciones: [                             // las que quieras, en este orden
//      { titulo: 'Qué es', texto: '...' },
//      { titulo: 'Stack técnico', lista: ['...', '...'] },
//    ],
//    lenguajes: ['JavaScript', 'HTML'],
//    herramientas: ['Three.js'],
//    ratio: '16/10',                          // forma de las capturas (opcional)
//    capturas: [                              // pon aqui tus imagenes (.webp en public/)
//      { src: '/portafolio/desarrollo/mi-proyecto/01.webp', alt: 'Qué se ve en la captura' },
//    ],
//  },
// ---------------------------------------------------------------------
export const PROYECTOS_DESARROLLO = [
  // =====================================================================
  //  MORPHOMOBILE
  // =====================================================================
  {
    id: 'morphomobile',
    titulo: 'MorphoMobile',
    tipo: 'Simulador educativo 3D (WebGL)',
    color: '#22d3a7',
    resumen:
      'Simulador interactivo de anatomía y patología en español, pensado para móviles, '
      + 'que corre en el navegador con gráficos 3D en tiempo real y se distribuye desde itch.io.',
    secciones: [
      {
        titulo: 'Qué es',
        texto:
          'Una aplicación web 3D en tiempo real que permite explorar estructuras anatómicas y sus '
          + 'patologías de forma interactiva. Combina lógica de programación con modelado 3D '
          + 'y está publicada en itch.io como contenido HTML5.',
      },
      {
        titulo: 'Qué problema resuelve',
        texto:
          'Estudiar anatomía y patología suele depender de imágenes planas y de material en otros idiomas. '
          + 'MorphoMobile lleva ese contenido a un formato interactivo, en español, que se puede abrir desde '
          + 'el celular sin instalar nada.',
      },
      {
        titulo: 'A quién beneficia',
        texto:
          'A estudiantes de medicina y áreas de la salud que necesitan repasar y visualizar estructuras '
          + 'y alteraciones del cuerpo humano a su ritmo.',
      },
      {
        titulo: 'Stack técnico',
        lista: [
          'Three.js (WebGL) — motor 3D del navegador: escena, cámara, iluminación y renderizado de los modelos anatómicos en tiempo real.',
          'JavaScript (módulos ES) — lógica de interacción con el modelo y navegación del contenido educativo.',
          'HTML y CSS — interfaz propia, adaptada a pantallas táctiles y a distintos tamaños de móvil.',
          'Blender — modelado y preparación de las mallas anatómicas.', // VERIFICAR: confirma que los modelos de este proyecto se hicieron/prepararon en Blender
          'Formato glTF / GLB — formato de los modelos 3D cargados en la web.', // VERIFICAR: confirma que exportas a .glb
          'itch.io — publicación y distribución del simulador como proyecto HTML5.',
        ],
      },
      {
        titulo: 'Decisiones técnicas',
        lista: [
          'Rendimiento en móvil: modelos con pocos polígonos y escena simple para sostener una buena tasa de cuadros en gama media.',
          'Sin instalación: toda la aplicación corre en el navegador, sin backend ni descargas.',
          'Interfaz táctil primero: controles pensados para el dedo, no para el ratón.',
          'Contenido educativo separado de la lógica, redactado en español.',
        ],
      },
      {
        titulo: 'Retos y aprendizajes',
        texto:
          'Mantener un buen rendimiento 3D en celulares y diseñar una interfaz clara para contenido '
          + 'técnico. Fue mi proyecto más completo: me hizo planear, construir y publicar un producto de principio a fin.',
      },
    ],
    lenguajes: ['JavaScript', 'HTML', 'CSS'],
    herramientas: ['Three.js', 'WebGL', 'glTF / GLB', 'Blender', 'itch.io'],
    ratio: '10/16',
    capturas: [
      { src: '/portafolio/desarrollo/morphomobile/1.webp',  alt: 'Captura de MorphoMobile' },
      { src: '/portafolio/desarrollo/morphomobile/2.webp',  alt: 'Captura de MorphoMobile' },
      { src: '/portafolio/desarrollo/morphomobile/3.webp',  alt: 'Captura de MorphoMobile' },
      { src: '/portafolio/desarrollo/morphomobile/5.webp',  alt: 'Captura de MorphoMobile' },
      { src: '/portafolio/desarrollo/morphomobile/6.webp',  alt: 'Captura de MorphoMobile' },
      { src: '/portafolio/desarrollo/morphomobile/7.webp',  alt: 'Captura de MorphoMobile' },
      { src: '/portafolio/desarrollo/morphomobile/8.webp',  alt: 'Captura de MorphoMobile' },
      { src: '/portafolio/desarrollo/morphomobile/9.webp',  alt: 'Captura de MorphoMobile' },
      { src: '/portafolio/desarrollo/morphomobile/10.webp', alt: 'Captura de MorphoMobile' },
    ],
  },

  // =====================================================================
  //  ESTE PORTAFOLIO
  // =====================================================================
  {
    id: 'portafolio',
    titulo: 'Este portafolio',
    tipo: 'Experiencia web 3D en tiempo real',
    color: '#35c7f4',
    resumen:
      'Una habitación 3D interactiva que flota sobre un lago nocturno: en lugar de una página estática, '
      + 'el portafolio se recorre y se explora. Está hecho con Three.js, shaders propios en GLSL y JavaScript puro, sin frameworks de interfaz.',
    secciones: [
      {
        titulo: 'Qué es',
        texto:
          'Un portafolio dentro de una escena 3D. Una nutria animada camina por la habitación, se sube a la '
          + 'cama y a la silla, y al usar la laptop se abre un escritorio simulado con mis trabajos, '
          + 'un visor holográfico de modelos 3D y esta misma sección.',
      },
      {
        titulo: 'Qué problema resuelve',
        texto:
          'Un currículo o una web convencional dicen lo que sé hacer; este proyecto lo demuestra. '
          + 'Presenta mis habilidades de desarrollo, 3D y diseño dentro de una experiencia que se recuerda.',
      },
      {
        titulo: 'A quién beneficia',
        texto:
          'A quien quiera conocer mi trabajo: equipos y personas que contratan o colaboran, que pueden '
          + 'recorrerlo desde computadora o celular, con controles de teclado, ratón y táctiles.',
      },
      {
        titulo: 'Stack técnico',
        lista: [
          'Three.js — motor 3D: escena, cámara, materiales, luces, raycasting para detectar clics y hover, y carga de modelos con GLTFLoader.',
          'GLSL (shaders de vértices y fragmentos) — cielo con degradado, estrellas parpadeantes, agua con ondas, reflejo y efecto Fresnel, ciudad con ventanas procedurales y hologramas.',
          'GSAP — línea de tiempo de la intro y recorrido de cámara sobre una curva Bézier, además de la puerta interactiva.',
          'Blender + formato glTF/GLB con compresión Draco — modelado de la habitación y exportación ligera para la web.',
          'Nomad Sculpt — esculpido del personaje de la nutria.',
          'JavaScript (módulos ES), HTML y CSS — toda la interfaz (laptop, tutorial, diálogos, visores) sin librerías de UI ni frameworks.',
          'Vite — servidor de desarrollo y empaquetado para producción.',
          'glTF-Transform, meshoptimizer y sharp (Node.js) — script propio que simplifica mallas, cuantiza atributos y comprime texturas a WebP.',
          'GitHub Actions + GitHub Pages — integración y despliegue continuo: cada push a main compila y publica la web.',
          'Web3Forms — envío del formulario de contacto al correo sin servidor propio.',
        ],
      },
      {
        titulo: 'Decisiones técnicas',
        lista: [
          'Una sola escena persistente: la habitación, la nutria, los libros y los hologramas son hijos del mismo modelo, así flotan y se balancean juntos.',
          'Rendimiento en GPU: estrellas, luciérnagas, peces y vehículos usan Points e InstancedMesh con animación calculada en shaders, con muy pocas llamadas de dibujo.',
          'Animación del personaje por código: el cuerpo se mueve con cuaterniones sobre las poses de reposo del rig y la cara usa clips de expresiones exportados desde Blender y cortados en sub-clips con AnimationMixer.',
          'Máquina de estados para la nutria (reposo, caminar, saltar, interactuar, saludar) y búsqueda de rutas A* sobre una cuadrícula para rodear los muebles.',
          'Visor 3D propio con OrbitControls y tres modos de visualización: holograma (shader), real (iluminado) y malla (wireframe).',
          'Pantalla de carga con un solo porcentaje ponderado y el logo dibujado con trazos SVG animados.',
        ],
      },
      {
        titulo: 'Retos y aprendizajes',
        lista: [
          'Rendimiento: limitar la resolución, liberar la memoria de la GPU (geometrías, materiales y texturas) al cerrar cada visor y pausar lo que no se ve.',
          'Accesibilidad: respeta "reducir movimiento", navegación con teclado, foco controlado en las ventanas y lectores de pantalla en los diálogos.',
          'Seguridad: el contenido se escapa antes de mostrarse como HTML, solo se permiten enlaces https y los juegos incrustados van en iframes con sandbox.',
          'Detectar piezas de un modelo importado por su forma (la pantalla de la laptop) en lugar de depender de nombres.',
        ],
      },
    ],
    lenguajes: ['JavaScript', 'GLSL', 'HTML', 'CSS'],
    herramientas: ['Three.js', 'GSAP', 'Vite', 'Blender', 'Nomad Sculpt', 'Draco', 'GitHub Actions'],
    ratio: '16/10',
    capturas: [
      { src: '/portafolio/desarrollo/este-portafolio/1.webp', alt: 'Captura de este portafolio' },
      { src: '/portafolio/desarrollo/este-portafolio/2.webp', alt: 'Captura de este portafolio' },
      { src: '/portafolio/desarrollo/este-portafolio/3.webp', alt: 'Captura de este portafolio' },
      { src: '/portafolio/desarrollo/este-portafolio/4.webp', alt: 'Captura de este portafolio' },
      { src: '/portafolio/desarrollo/este-portafolio/5.webp', alt: 'Captura de este portafolio' },
      { src: '/portafolio/desarrollo/este-portafolio/6.webp', alt: 'Captura de este portafolio' },
      { src: '/portafolio/desarrollo/este-portafolio/7.webp', alt: 'Captura de este portafolio' },
    ],
  },

  // =====================================================================
  //  CUTIE'S FINDER
  // =====================================================================
  {
    id: 'cuties-finder',
    titulo: "Cutie's Finder",
    tipo: 'Videojuego',
    color: '#a855f7',
    resumen:
      'Un pequeño juego donde tu objetivo es "robar" las cosas adorables que te encuentras en tu trabajo.',
    secciones: [
      {
        titulo: 'Qué es',
        texto:
          'Un videojuego hecho en Unity con C#. Parte de una idea sencilla y simpática: recorrer un lugar '
          + 'de trabajo y quedarte con todo lo que sea tierno.',
      },
      {
        titulo: 'Qué problema resuelve',
        texto:
          'Es un proyecto de práctica y de diversión: me sirvió para aprender el ciclo completo de un juego '
          + 'y para convertir una idea pequeña en algo jugable.',
      },
      {
        titulo: 'A quién beneficia',
        texto: 'A quien quiera pasar un rato corto y ligero. Para mí, fue un paso hacia mi meta de terminar un videojuego completo.',
      },
      {
        titulo: 'Stack técnico',
        lista: [
          'Unity — motor de videojuegos: escenas, objetos, física y construcción del juego.',
          'C# — scripts de la lógica del juego: controles del jugador, interacción con los objetos y reglas de recolección.', // VERIFICAR: ajusta a lo que realmente programaste (movimiento, colisiones, puntaje, etc.)
        ],
      },
      {
        titulo: 'Decisiones técnicas',
        lista: [
          'Lógica de juego y controles programados en C#, con scripts asociados a los objetos de la escena.', // VERIFICAR
          'Escenas, objetos y mecánicas montadas en el editor de Unity.',
          'Alcance pequeño a propósito: una mecánica central bien terminada antes de añadir más cosas.', // VERIFICAR: quita esta línea si no aplica
        ],
      },
      {
        titulo: 'Retos y aprendizajes',
        texto:
          'Aprendí el flujo completo de un juego en Unity: desde la idea hasta una versión jugable, '
          + 'y a pensar la mecánica antes de programarla.', // VERIFICAR: reemplaza por tu reto real
      },
    ],
    lenguajes: ['C#'],
    herramientas: ['Unity'],
    ratio: '16/10',
    capturas: [],
  },

  // =====================================================================
  //  CLINICA WEB
  // =====================================================================
  {
    id: 'clinica-web',
    titulo: 'Clínica Web',
    tipo: 'Sistema de gestión médica multiclínica',
    color: '#1EB5E9',
    resumen: 'Sistema web multiclínica de historias clínicas e inventario, con una base de datos aislada por clínica, diseñado para hospitales y centros de salud.',
    secciones: [
      {
        titulo: 'Qué es',
        texto:
          'Una plataforma web integral para clínicas oftalmológicas. Cuenta con un módulo de historias clínicas '
          + 'detalladas (exámenes por ojo, diagnósticos, adendas) y otro de inventario de medicamentos y materiales.',
      },
      {
        titulo: 'Qué problema resuelve',
        texto:
          'Centraliza la operación médica y administrativa. Su arquitectura multi-tenant (varias clínicas en un mismo sistema) '
          + 'aísla los datos de cada una en bases de datos separadas, y permite el reconocimiento seguro de pacientes por cédula.',
      },
      {
        titulo: 'A quién beneficia',
        texto:
          'A médicos, personal de enfermería y administradores de clínicas que necesitan un sistema rápido, '
          + 'seguro y adaptado a las normativas de salud, sin pagar por funciones de facturación que no usan.',
      },
      {
        titulo: 'Stack técnico',
        lista: [
          'Python — lenguaje del backend y de la lógica de negocio.',
          'FastAPI — framework web del backend: rutas, manejo de peticiones y respuestas del sistema.',
          'SQLAlchemy (ORM) — acceso a datos desde Python y conexión a varias bases de datos al mismo tiempo (una por clínica).',
          'MariaDB — base de datos relacional donde se guardan historias clínicas, inventario y usuarios de cada clínica.',
          'SQL — modelado de tablas, relaciones y consultas.',
          'Jinja2 — plantillas HTML renderizadas en el servidor para las pantallas del sistema.',
          'HTML, CSS y JavaScript — interfaz de usuario y comportamiento en el cliente.',
          'Three.js — modelo 3D del ojo en la portada pública.',
        ],
      },
      {
        titulo: 'Decisiones técnicas',
        lista: [
          'Arquitectura multi-tenant con una base de datos por clínica: cada conexión se resuelve según la clínica, para que los datos nunca se mezclen.',
          'Reconocimiento de pacientes por cédula entre módulos, de forma segura.',
          'Control de acceso basado en roles (permisos distintos para médicos, enfermería y administración) con registro de auditoría para cumplir normativas.',
          'Reportes médicos en PDF: versión privada para la clínica y versión de lectura sencilla para el paciente.', // VERIFICAR: añade el nombre de la librería de PDF que usaste (por ejemplo ReportLab o WeasyPrint)
          'Archivos físicos y fotos de pacientes guardados fuera de la carpeta pública, servidos solo a usuarios autorizados.',
          'Gestión segura de sesiones para proteger la información sensible.',
        ],
      },
      {
        titulo: 'Retos y aprendizajes',
        texto:
          'El mayor reto fue diseñar la arquitectura multiclínica desde cero para garantizar que los datos jamás se mezclen. '
          + 'También fue un gran aprendizaje manejar la seguridad de las sesiones y los archivos sensibles de los pacientes.',
      },
    ],
    lenguajes: ['Python', 'SQL', 'JavaScript', 'HTML', 'CSS'],
    herramientas: ['FastAPI', 'SQLAlchemy', 'MariaDB', 'Jinja2', 'Three.js'],
    ratio: '16/10',
    capturas: [
      { src: '/portafolio/desarrollo/clinica-web/1.webp', alt: 'Captura de Clínica Web' },
      { src: '/portafolio/desarrollo/clinica-web/2.webp', alt: 'Captura de Clínica Web' },
      { src: '/portafolio/desarrollo/clinica-web/3.webp', alt: 'Captura de Clínica Web' },
      { src: '/portafolio/desarrollo/clinica-web/4.webp', alt: 'Captura de Clínica Web' },
      { src: '/portafolio/desarrollo/clinica-web/5.webp', alt: 'Captura de Clínica Web' },
      { src: '/portafolio/desarrollo/clinica-web/6.webp', alt: 'Captura de Clínica Web' },
      { src: '/portafolio/desarrollo/clinica-web/7.webp', alt: 'Captura de Clínica Web' },
      { src: '/portafolio/desarrollo/clinica-web/8.webp', alt: 'Captura de Clínica Web' },
      { src: '/portafolio/desarrollo/clinica-web/9.webp', alt: 'Captura de Clínica Web' },
    ],
  },

  // =====================================================================
  //  CONTROL DE LICENCIAS
  // =====================================================================
  {
    id: 'control-licencias',
    titulo: 'Control de Licencias',
    tipo: 'API REST y panel de administración (PWA)',
    color: '#f0b429',
    resumen: 'Servidor de licencias empresariales con una API REST en FastAPI y un panel web instalable (PWA) para gestionar el acceso de empresas y validar claves.',
    secciones: [
      {
        titulo: 'Qué es',
        texto:
          'Un sistema backend con una API REST construida en FastAPI, junto a una Aplicación Web Progresiva (PWA) '
          + 'que sirve como panel de administración para gestionar las licencias de uso de un software.',
      },
      {
        titulo: 'Qué problema resuelve',
        texto:
          'Permite a los desarrolladores controlar quién tiene acceso a su software. Valida empresas mediante su RIF '
          + 'y una clave secreta, y permite bloquear o activar licencias en tiempo real sin necesidad de emitir un nuevo instalador.',
      },
      {
        titulo: 'A quién beneficia',
        texto:
          'A desarrolladores de software que necesitan un sistema de licenciamiento seguro y a las empresas que '
          + 'requieren gestionar el acceso de sus empleados a herramientas específicas.',
      },
      {
        titulo: 'Stack técnico',
        lista: [
          'Python — lenguaje del backend.',
          'FastAPI — framework de la API REST: endpoints públicos de validación y endpoints de administración.',
          'SQLAlchemy (ORM) — modelos y acceso a la base de datos desde Python.',
          'MySQL — base de datos relacional con las empresas, claves y estados de licencia.',
          'bcrypt — hashing de las claves secretas de las empresas, para no guardarlas en texto plano.',
          'JavaScript, HTML y CSS — panel de administración responsivo.',
          'PWA (Aplicación Web Progresiva) — el panel se puede instalar en el celular como una app.', // VERIFICAR: confirma si usaste manifest y service worker
        ],
      },
      {
        titulo: 'Decisiones técnicas',
        lista: [
          'API REST con dos niveles de acceso: endpoints públicos para validar licencias y endpoints de administración protegidos por token.', // VERIFICAR: si el token es JWT, escríbelo (autenticación con JWT)
          'Seguridad de credenciales: las claves de las empresas se guardan como hash con bcrypt; nunca en texto plano.',
          'Licencias activables y bloqueables en tiempo real, sin tener que emitir un nuevo instalador.',
          'Script de instalación que crea la base de datos y sus tablas automáticamente, para desplegar el sistema en un servidor nuevo sin pasos manuales.',
          'Panel de administración responsivo y instalable como PWA.',
        ],
      },
      {
        titulo: 'Retos y aprendizajes',
        texto:
          'Diseñar la validación para que sea rápida y segura a la vez, y separar con claridad lo que es público de lo que solo puede hacer un administrador.', // VERIFICAR: reemplaza por tu reto real
      },
    ],
    lenguajes: ['Python', 'SQL', 'JavaScript', 'HTML', 'CSS'],
    herramientas: ['FastAPI', 'SQLAlchemy', 'MySQL', 'bcrypt', 'PWA'],
    ratio: '1/1',
    capturas: [
      { src: '/portafolio/desarrollo/control-licencias/1.webp', alt: 'Captura de Control de Licencias' },
      { src: '/portafolio/desarrollo/control-licencias/2.webp', alt: 'Captura de Control de Licencias' },
      { src: '/portafolio/desarrollo/control-licencias/3.webp', alt: 'Captura de Control de Licencias' },
      { src: '/portafolio/desarrollo/control-licencias/4.webp', alt: 'Captura de Control de Licencias' },
      { src: '/portafolio/desarrollo/control-licencias/5.webp', alt: 'Captura de Control de Licencias' },
    ],
  },

  // =====================================================================
  //  WEB PROMOCIONAL OFTALMOLOGICA
  // =====================================================================
  {
    id: 'web-clinica-oftalmologica',
    titulo: 'Web Promocional Oftalmológica',
    tipo: 'Sitio web corporativo con 3D',
    color: '#22d3a7',
    resumen: 'Sitio web promocional para una clínica oftalmológica, con diseño responsivo y un modelo 3D del ojo, que destaca servicios, especialistas y tecnología.',
    secciones: [
      {
        titulo: 'Qué es',
        texto:
          'Una página web pública diseñada para la captación de pacientes de una clínica oftalmológica (como la Clínica Santa Lucía). '
          + 'Presenta las especialidades médicas, la tecnología de vanguardia del centro y un formulario para agendar citas o solicitar presupuestos.',
      },
      {
        titulo: 'Qué problema resuelve',
        texto:
          'Le da una presencia digital profesional y moderna a la clínica, facilitando que los pacientes encuentren información sobre '
          + 'tratamientos (como cirugía refractiva o campañas pediátricas) y se pongan en contacto de forma rápida.',
      },
      {
        titulo: 'A quién beneficia',
        texto: 'A la clínica, mejorando su imagen de marca y atrayendo nuevos pacientes; y a los usuarios, que encuentran información médica clara y accesible.',
      },
      {
        titulo: 'Stack técnico',
        lista: [
          'HTML — estructura semántica de las secciones: servicios, cuerpo médico y contacto.',
          'CSS — diseño responsivo adaptado a la identidad visual de la clínica, para computadora y móvil.',
          'JavaScript — interactividad de las secciones y del formulario de citas.',
          'Three.js — slider 3D con un modelo del ojo humano en la portada.',
          'Figma — diseño y prototipo de la interfaz antes de programarla.',
        ],
      },
      {
        titulo: 'Decisiones técnicas',
        lista: [
          'Frontend puro (HTML, CSS y JavaScript, sin frameworks) optimizado para una carga rápida.',
          'Diseño primero en Figma y luego implementación fiel, respetando la identidad visual de la clínica.',
          'Modelo 3D del ojo en la portada como elemento diferenciador, cuidando que no afecte el tiempo de carga.', // VERIFICAR: confirma si optimizaste el modelo (por ejemplo, tamaño o compresión)
          'Formulario de citas y presupuestos para convertir visitas en contactos.',
        ],
      },
      {
        titulo: 'Retos y aprendizajes',
        texto:
          'Integrar un modelo 3D en una web corporativa sin sacrificar velocidad ni claridad, y traducir un diseño de Figma a una página responsiva.', // VERIFICAR: reemplaza por tu reto real
      },
    ],
    lenguajes: ['HTML', 'CSS', 'JavaScript'],
    herramientas: ['Three.js', 'Figma'],
    ratio: '16/10',
    capturas: [
      { src: '/portafolio/desarrollo/web-clinica/1.webp', alt: 'Captura de la Web Oftalmológica' },
      { src: '/portafolio/desarrollo/web-clinica/2.webp', alt: 'Captura de la Web Oftalmológica' },
      { src: '/portafolio/desarrollo/web-clinica/3.webp', alt: 'Captura de la Web Oftalmológica' },
      { src: '/portafolio/desarrollo/web-clinica/4.webp', alt: 'Captura de la Web Oftalmológica' },
      { src: '/portafolio/desarrollo/web-clinica/5.webp', alt: 'Captura de la Web Oftalmológica' },
      { src: '/portafolio/desarrollo/web-clinica/6.webp', alt: 'Captura de la Web Oftalmológica' },
      { src: '/portafolio/desarrollo/web-clinica/7.webp', alt: 'Captura de la Web Oftalmológica' },
      { src: '/portafolio/desarrollo/web-clinica/8.webp', alt: 'Captura de la Web Oftalmológica' },
    ],
  },
];