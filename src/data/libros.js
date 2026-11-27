// src/data/libros.js
// Fuente única de datos de la estantería.
// Para añadir un libro nuevo, copia una línea y cambia sus datos.
//
// portada: ruta de la imagen dentro de /public (ej. '/covers/naruto.jpg')
//          o null para usar la portada de colección generada por código.
//          Si la imagen no existe, también se usa la portada generada.
// color:   color del lomo y las tapas del libro en el estante.
//          También es el fondo de la portada generada (si portada es null).
//          Usa colores vivos: el cuarto es de noche y los oscuros se ven negros.
//
// Al abrir un libro se ve: portada -> creditos -> mi nota -> primer capitulo.
// Lo que no pongas, no aparece (la portada siempre).
//
// creditos: { autor, ilustrador, editorial, revista, anio, genero, tituloOriginal }  (todos opcionales)
// nota:     tu texto sobre lo que te gusto. Deja un salto de linea en blanco para separar parrafos.
// capitulo: { titulo, paginas: ['/manga/naruto/cap1/01.jpg', ...], url: 'https://...', textoEnlace }
//           - paginas: imagenes dentro de /public. Usa SOLO material que tengas permiso de mostrar.
//           - url: enlace a la lectura oficial (la opcion mas segura para el primer capitulo).
//           Puedes usar una, la otra o ambas.

export const MANGAS = [
  { id: 'jujutsu-kaisen',     titulo: 'Jujutsu Kaisen',     autor: 'Gege Akutami',      portada: '/covers/jujutsu-kaisen.jpg',     color: '#3a4fd0', creditos: { autor: 'Gege Akutami', editorial: 'Shueisha', revista: 'Weekly Shonen Jump', anio: '2018' }, nota: '', capitulo: null },
  { id: 'naruto',             titulo: 'Naruto',             autor: 'Masashi Kishimoto', portada: '/covers/naruto.jpg',             color: '#e8761f', creditos: { autor: 'Masashi Kishimoto', editorial: 'Shueisha', revista: 'Weekly Shonen Jump', anio: '1999' }, nota: '', capitulo: null },
  { id: 'naruto-shippuden',   titulo: 'Naruto Shippuden',   autor: 'Masashi Kishimoto', portada: '/covers/naruto-shippuden.jpg',   color: '#d9b81f', creditos: { autor: 'Masashi Kishimoto', editorial: 'Shueisha', revista: 'Weekly Shonen Jump', anio: '2007' }, nota: '', capitulo: null },
  { id: 'kaiju-n8',           titulo: 'Kaiju N8',           autor: 'Naoya Matsumoto',   portada: '/covers/kaiju-n8.jpg',           color: '#2fa36b', creditos: { autor: 'Naoya Matsumoto', editorial: 'Shueisha', revista: 'Shonen Jump+', anio: '2020' }, nota: '', capitulo: null },
  { id: 'spy-x-family',       titulo: 'Spy x Family',       autor: 'Tatsuya Endo',      portada: '/covers/spy-x-family.jpg',       color: '#e0527f', creditos: { autor: 'Tatsuya Endo', editorial: 'Shueisha', revista: 'Shonen Jump+', anio: '2019' }, nota: '', capitulo: null },
  { id: 'shingeki-no-kyojin', titulo: 'Shingeki no Kyojin', autor: 'Hajime Isayama',    portada: '/covers/shingeki-no-kyojin.jpg', color: '#8a9a3a', creditos: { autor: 'Hajime Isayama', editorial: 'Kodansha', revista: 'Bessatsu Shonen Magazine', anio: '2009' }, nota: '', capitulo: null },
  { id: 'chainsaw-man',       titulo: 'Chainsaw Man',       autor: 'Tatsuki Fujimoto',  portada: '/covers/chainsaw-man.jpg',       color: '#d6402b', creditos: { autor: 'Tatsuki Fujimoto', editorial: 'Shueisha', revista: 'Weekly Shonen Jump', anio: '2018' }, nota: '', capitulo: null },
];

export const LIBROS = [
  { id: 'diez-negritos',             titulo: 'Diez Negritos',                autor: 'Agatha Christie',        portada: null,                           color: '#9c2f3c' },
  { id: 'pequeno-ladron-de-sombras', titulo: 'El pequeño ladrón de sombras', autor: null,                     portada: null,                           color: '#6b46a8' },
  { id: 'alas-de-sangre',            titulo: 'Alas de Sangre',               autor: 'Rebecca Yarros',         portada: '/covers/alas-de-sangre.jpg',   color: '#c9a24b' },
  { id: 'divina-comedia',            titulo: 'La Divina Comedia',            autor: 'Dante Alighieri',        portada: null,                           color: '#2f8a64' },
  { id: 'hamlet',                    titulo: 'Hamlet',                       autor: 'William Shakespeare',    portada: null,                           color: '#2d4f94' },
  { id: 'romeo-y-julieta',           titulo: 'Romeo y Julieta',              autor: 'William Shakespeare',    portada: null,                           color: '#b5405a' },
  { id: 'don-quijote',               titulo: 'Don Quijote de la Mancha',     autor: 'Miguel de Cervantes',    portada: null,                           color: '#8a5a32' },
  { id: 'cien-anos-de-soledad',      titulo: 'Cien años de soledad',         autor: 'Gabriel García Márquez', portada: '/covers/cien-anos-de-soledad.jpg', color: '#e6d9b8' },
  { id: 'dona-barbara',              titulo: 'Doña Bárbara',                 autor: 'Rómulo Gallegos',        portada: null,                           color: '#3d7a3a' },
  { id: 'powerless',                 titulo: 'Powerless',                    autor: 'Lauren Roberts',         portada: '/covers/powerless.jpg',        color: '#7a4fc0' },
  { id: 'blood-of-my-monster',       titulo: 'Blood of My Monster',          autor: 'Rina Kent',              portada: '/covers/blood-of-my-monster.jpg', color: '#b0302f' },
];