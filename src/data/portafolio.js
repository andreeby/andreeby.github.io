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
//  Plantilla:
//  {
//    id: 'mi-proyecto',                       // unico, sin espacios
//    titulo: 'Nombre',
//    tipo: 'Simulador educativo',             // etiqueta corta
//    color: '#35c7f4',                        // color de acento (hex)
//    resumen: 'Una o dos frases.',
//    secciones: [                             // las que quieras, en este orden
//      { titulo: 'Qué es', texto: '...' },
//      { titulo: 'Cómo lo hice', lista: ['...', '...'] },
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
  {
    id: 'morphomobile',
    titulo: 'MorphoMobile',
    tipo: 'Simulador educativo',
    color: '#22d3a7',
    resumen:
      'Simulador interactivo de anatomía y patología, en español y pensado para móviles, '
      + 'para que estudiantes de medicina exploren el cuerpo humano de forma visual.',
    secciones: [
      {
        titulo: 'Qué es',
        texto:
          'Una aplicación que corre en el navegador y permite explorar estructuras anatómicas y sus '
          + 'patologías en un entorno 3D interactivo. Combina lógica de programación con modelado 3D '
          + 'y está publicada en itch.io.',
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
        titulo: 'Cómo lo hice',
        lista: [
          'Escena y modelos 3D renderizados en el navegador con Three.js.',
          'Interfaz y lógica de interacción con JavaScript, HTML y CSS.',
          'Modelos anatómicos preparados para ser ligeros y funcionar bien en dispositivos móviles.',
          'Contenido y textos educativos redactados en español.',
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
    herramientas: ['Three.js', 'Blender'],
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
  {
    id: 'portafolio',
    titulo: 'Este portafolio',
    tipo: 'Experiencia web 3D',
    color: '#35c7f4',
    resumen:
      'Una habitación 3D interactiva que flota sobre un lago nocturno: en lugar de una página estática, '
      + 'el portafolio se recorre y se explora.',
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
        titulo: 'Cómo lo hice',
        lista: [
          'Escena en Three.js: la habitación se modeló en Blender y se carga como .glb comprimido con Draco.',
          'Shaders propios en GLSL: cielo, estrellas, agua con reflejos y ondas, ciudad futurista y hologramas.',
          'Personaje animado por código: caminar, saltar, sentarse, dormir y seguir la cámara con la mirada.',
          'Búsqueda de rutas sobre una cuadrícula para que la nutria rodee los muebles.',
          'Interfaz del escritorio en JavaScript, HTML y CSS puros, sin frameworks.',
          'Visor 3D propio con OrbitControls y tres modos: holograma, real y malla.',
        ],
      },
      {
        titulo: 'Retos y aprendizajes',
        lista: [
          'Rendimiento: limitar la resolución, liberar la memoria de la GPU al cerrar cada visor y pausar lo que no se ve.',
          'Accesibilidad: respeta "reducir movimiento", navegación con teclado y foco controlado en las ventanas.',
          'Seguridad: el contenido se escapa antes de mostrarse y solo se permiten enlaces https.',
        ],
      },
    ],
    lenguajes: ['JavaScript', 'GLSL', 'HTML', 'CSS'],
    herramientas: ['Three.js', 'Blender', 'Nomad Sculpt', 'GSAP', 'Vite'],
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
        titulo: 'Cómo lo hice',
        lista: [
          'Lógica de juego y controles programados en C#.',
          'Escenas, objetos y mecánicas montadas en Unity.',
        ],
      },
    ],
    lenguajes: ['C#'],
    herramientas: ['Unity'],
    ratio: '16/10',
    capturas: [],
  },
  {
    id: 'clinica-web',
    titulo: 'Clínica Web',
    tipo: 'Sistema de Gestión Médica',
    color: '#1EB5E9',
    resumen: 'Sistema multiclínica de historias clínicas e inventario, diseñado para hospitales y centros de salud.',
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
          'Centraliza la operación médica y administrativa. Su arquitectura "multi-tenant" permite que varias '
          + 'clínicas usen el mismo sistema con total privacidad, aislando los datos de cada una en bases de datos '
          + 'separadas y permitiendo el reconocimiento seguro de pacientes por cédula.',
      },
      {
        titulo: 'A quién beneficia',
        texto:
          'A médicos, personal de enfermería y administradores de clínicas que necesitan un sistema rápido, '
          + 'seguro y adaptado a las normativas de salud, sin pagar por funciones de facturación que no usan.',
      },
      {
        titulo: 'Cómo lo hice',
        lista: [
          'Backend robusto con Python, FastAPI y SQLAlchemy para conexiones seguras a múltiples bases de datos MariaDB.',
          'Generación de reportes médicos en PDF, tanto privados para la clínica como de fácil lectura para el paciente.',
          'Gestión de archivos físicos y fotos de pacientes guardados de forma segura fuera de la carpeta pública.',
          'Integración de un modelo 3D del ojo con Three.js para la portada pública.',
          'Control de accesos y permisos por roles, con registro de auditoría para cumplir normativas.',
        ],
      },
      {
        titulo: 'Retos y aprendizajes',
        texto:
          'El mayor reto fue diseñar la arquitectura multiclínica desde cero para garantizar que los datos jamás se mezclen. '
          + 'También fue un gran aprendizaje manejar la seguridad de las sesiones y los archivos sensibles de los pacientes.',
      },
    ],
    lenguajes: ['Python', 'HTML', 'CSS', 'JavaScript', 'SQL'],
    herramientas: ['FastAPI', 'MariaDB', 'SQLAlchemy', 'Jinja2', 'Three.js'],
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
  {
    id: 'control-licencias',
    titulo: 'Control de Licencias',
    tipo: 'API y Panel de Administración',
    color: '#f0b429',
    resumen: 'Servidor de licencias empresariales con panel web (PWA) para gestionar el acceso de empresas y validar claves.',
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
        titulo: 'Cómo lo hice',
        lista: [
          'API REST con endpoints públicos para validación y endpoints protegidos por token para administración.',
          'Seguridad basada en hashing de contraseñas con bcrypt para proteger las claves de las empresas.',
          'Panel de administración web responsivo construido como PWA (instalable en el celular).',
          'Generación automática de la base de datos y la estructura de tablas mediante un script de instalación.',
        ],
      },
    ],
    lenguajes: ['Python', 'HTML', 'JavaScript', 'SQL'],
    herramientas: ['FastAPI', 'SQLAlchemy', 'MySQL', 'bcrypt'],
    ratio: '1/1',
    capturas: [
      { src: '/portafolio/desarrollo/control-licencias/1.webp', alt: 'Captura de Control de Licencias' },
      { src: '/portafolio/desarrollo/control-licencias/2.webp', alt: 'Captura de Control de Licencias' },
      { src: '/portafolio/desarrollo/control-licencias/3.webp', alt: 'Captura de Control de Licencias' },
      { src: '/portafolio/desarrollo/control-licencias/4.webp', alt: 'Captura de Control de Licencias' },
      { src: '/portafolio/desarrollo/control-licencias/5.webp', alt: 'Captura de Control de Licencias' },
    ],
  },
  {
    id: 'web-clinica-oftalmologica',
    titulo: 'Web Promocional Oftalmológica',
    tipo: 'Sitio Web Corporativo',
    color: '#22d3a7',
    resumen: 'Sitio web promocional para una clínica oftalmológica, destacando servicios, especialistas y tecnología.',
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
        titulo: 'Cómo lo hice',
        lista: [
          'Diseño moderno y responsivo adaptado a la identidad visual de la clínica.',
          'Secciones interactivas para servicios, cuerpo médico y contacto.',
          'Implementación de un slider 3D con Three.js para mostrar un modelo del ojo humano en la portada.',
          'Desarrollo frontend puro con HTML, CSS y JavaScript optimizado para carga rápida.',
        ],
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