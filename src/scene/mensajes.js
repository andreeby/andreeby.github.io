export const MENSAJES = {
  intro: [
    { texto: 'Hola 👋', expresion: 'alegria', duracion: 1.3, prioridad: 2 },
    { texto: 'Soy Andree, tengo 23 años y este es mi cuarto. Pasa y ponte a gusto.', duracion: 3.4, prioridad: 2 },
  ],

  eventos: {
    laptopPista: {
      prioridad: 2,
      enfriamiento: 0,
      variantes: [
        { texto: 'Si abres la laptop, vas a encontrar mis proyectos 👀', expresion: 'curiosidad', duracion: 4.5 },
      ],
    },
    laptopEncendiendo: {
      enfriamiento: 6,
      variantes: [
        { texto: 'Un segundo, la enciendo…' },
        { texto: 'Veamos qué tengo por aquí…' },
        { texto: 'Listo, ahí vamos.' },
        { texto: 'Déjame mostrarte lo que tengo hecho…', expresion: 'alegria' },
      ],
    },
    laptopCerrada: {
      enfriamiento: 20,
      prob: 0.7,
      variantes: [
        { texto: '¿Qué tal? Todavía quedan carpetas por revisar 😄', expresion: 'alegria' },
        { texto: 'Cuando quieras, la abrimos otra vez.' },
      ],
    },
    acostar: {
      enfriamiento: 60,
      prob: 0.8,
      variantes: [
        { texto: 'Me acurruco un momento.' },
        { texto: 'Esta cama está cómoda. Voy a descansar un poco.', expresion: 'alegria' },
        { texto: 'Estoy cansada… me echo una siesta corta y vuelvo.' },
      ],
    },
    dormir: {
      enfriamiento: 30,
      variantes: [
        { texto: 'Zzz… 💤', duracion: 2.5 },
        { texto: 'Zzz… zzz…', duracion: 2.5 },
      ],
    },
    despertar: {
      enfriamiento: 15,
      prob: 0.85,
      variantes: [
        { texto: 'Ya voy, ya voy. Me quedé dormida 😅' },
        { texto: 'Qué sueño… ya estoy despierta.' },
      ],
    },
    subirSilla: {
      enfriamiento: 45,
      prob: 0.7,
      variantes: [
        { texto: 'Desde aquí se ve todo el cuarto.' },
        { texto: 'La silla se mece un poco.' },
      ],
    },
    bajar: {
      enfriamiento: 40,
      prob: 0.35,
      variantes: [
        { texto: 'Voy bajando.' },
        { texto: 'Listo, ya estoy abajo.' },
      ],
    },
  },

  ociososSinLaptop: [
    'En la laptop del escritorio tengo mis proyectos.',
    'Me gusta lo que tengo guardado en esa laptop 💻',
    '¿Ya revisaste la laptop? Puedes abrirla con un clic.',
    'Si no sabes por dónde empezar, abre la laptop.',
    'Ahí dentro hay desarrollo, diseño, modelado 3D y más.',
  ],

  ociosos: [
    'Arrastra para mirar alrededor y usa la rueda para acercarte.',
    'Puedes hacer clic en el suelo y camino hasta allí.',
    'Si haces clic en la cama, salto y me acomodo.',
    'La puerta también se abre con un clic.',
    'Mi cuarto flota sobre un lago. ¿Lo notaste?',
    'A veces saltan peces en el lago. Ojo con ellos 🐟',
    'Las luciérnagas no se quedan quietas ni un segundo.',
    '¿Se te olvidó algo? El botón ? de arriba repite el tutorial.',
    'Tengo 23 años y todavía me emociona cada proyecto nuevo.',
    'Hoy estoy inspirada ✨',
    'Soy curiosa, por eso me gusta crear cosas en 3D.',
    'Si te cansas de mirar, la cama es cómoda… yo la recomiendo 😴',
  ],
};

export const TUTORIAL = {
  etiqueta: 'Tutorial del portafolio',
  omitir: 'Omitir',
  atras: 'Atrás',
  siguiente: 'Siguiente',
  entrar: 'Entrar al cuarto',
  pasos: [
    {
      icono: 'hola',
      titulo: 'Hola, qué bueno verte.',
      texto: 'Soy Andre, tengo 23 años. Desarrollo software, hago diseño gráfico y creo modelos 3D. Esta habitación es mi portafolio: puedes recorrerla, curiosear y abrir mis proyectos.',
    },
    {
      icono: 'mapa',
      titulo: '¿Para qué sirve esta página?',
      texto: 'Reúne mi trabajo en un solo lugar: sistemas y aplicaciones, identidades visuales y publicaciones para marcas, modelos 3D y juegos. Todo está en la laptop del escritorio.',
    },
    {
      icono: 'mover',
      titulo: 'Muévete por el cuarto',
      texto: 'Puedes mirar y desplazarte como prefieras:',
      lista: [
        { clave: 'Arrastrar', desc: 'Gira la cámara' },
        { clave: 'Rueda  ·  + / −', desc: 'Acercar y alejar' },
        { clave: 'W A S D  ·  Flechas', desc: 'Desplazarte' },
        { clave: 'Botones', desc: 'Los de abajo en pantalla (sirven en el móvil)' },
      ],
    },
    {
      icono: 'tocar',
      titulo: 'Interactúa con la nutria',
      texto: 'La nutria soy yo. Puedes hacer clic en las cosas del cuarto:',
      lista: [
        { clave: 'Suelo', desc: 'Camina hasta ahí' },
        { clave: 'Cama', desc: 'Salta, camina hasta la almohada y se acurruca' },
        { clave: 'Silla', desc: 'Salta y se sienta' },
        { clave: 'Puerta', desc: 'Se abre y se cierra' },
        { clave: 'Laptop', desc: 'Abre el portafolio' },
      ],
    },
    {
      icono: 'laptop',
      titulo: 'Empieza por la laptop',
      texto: 'Dentro encontrarás carpetas: Desarrollo, Diseño gráfico, Modelado 3D, Itch.io, Sobre mí y Contacto. Con Esc vuelves al cuarto. Si quieres ver esto otra vez, usa el botón ? de arriba a la derecha.',
    },
  ],
};