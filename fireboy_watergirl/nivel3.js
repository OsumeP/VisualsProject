  // ==========================================
  //  DATOS DEL NIVEL 3 (Forest Temple)
  // ==========================================
// Solo datos: la construcción la hace construirNivel() en nivel.js.
// Las coordenadas son píxeles del fondo backgame_level3.png (1013x761, origen arriba a la izquierda),
// que coinciden con los de la captura original Resources/images/nivel3.png.
// Ese fondo lo genera herramientas/preparar_nivel3.py a partir de la captura, quitando lo que
// ahora se dibuja por código (reloj, personajes, gemas y las columnas de luz de los ventiladores).

const NIVEL_3 = {
  id: 'nivel3',                              // Clave de los récords: no cambiarla
  nombre: 'Corrientes de viento',              // Se muestra en el mapa (sin tildes: la fuente no las tiene)
  fondo: 'Resources/images/backgame_level3.png',   // Arte del nivel (las coordenadas de abajo son sus píxeles)

  // Con este tiempo o menos (y todas las gemas) se obtiene la calificación A
  tiempoObjetivoS: 60,

  // Posición inicial (centro del cuerpo) de cada personaje
  aparicion: {
    fuego: { x: 52, y: 662 },
    agua:  { x: 919, y: 662 }
  },

  // Bloques estáticos por esquinas: [xIni, yIni, xFin, yFin]
  paredes: [
    [0, 0, 1006, 30],         // Techo
    [0, 30, 30, 744],         // Pared izquierda
    [976, 30, 1006, 754],     // Pared derecha
    [30, 727, 976, 744],      // Suelo (fondo de las piscinas de abajo)

    // Piso de arriba
    [133, 102, 460, 132],     // Plataforma superior izquierda
    [544, 102, 877, 132],     // Plataforma superior derecha
    [233, 132, 263, 459],     // Pared vertical izquierda
    [746, 132, 776, 459],     // Pared vertical derecha
    [493, 250, 523, 458],     // Poste central (empieza dentro del rombo: por arriba no sobresale)
    [263, 343, 392, 359],     // Plataforma de la lava pequeña
    [263, 332, 266, 343],     //   bordes a la altura de la lava
    [385, 332, 392, 343],
    [619, 343, 746, 360],     // Plataforma del agua pequeña
    [619, 332, 624, 343],     //   bordes a la altura del agua
    [744, 332, 746, 343],
    [159, 460, 848, 489],     // Plataforma principal (la de las puertas)

    // Ventiladores: repisa y rejilla (la corriente está en `ventiladores`)
    [30, 383, 160, 411],      // Repisa izquierda
    [30, 361, 107, 380],      // Rejilla izquierda
    [851, 383, 976, 411],     // Repisa derecha
    [901, 361, 976, 380],     // Rejilla derecha

    // Segundo piso
    [30, 511, 84, 572],       // Escalón izquierdo
    [84, 560, 164, 572],      // Borde izquierdo del agua
    [362, 560, 416, 572],     // Borde derecho del agua
    [30, 574, 416, 589],      // Losa izquierda (fondo del agua)
    [592, 559, 649, 572],     // Borde izquierdo de la lava
    [847, 559, 976, 572],     // Borde derecho de la lava
    [926, 513, 976, 572],     // Escalón derecho
    [592, 574, 976, 589],     // Losa derecha (fondo de la lava)

    // Piso de abajo
    [30, 715, 163, 726],      // Borde izquierdo de la lava
    [438, 639, 570, 722],     // Montículo central
    [871, 715, 976, 726]      // Borde derecho del agua
  ],

  // Rampas triangulares por sus tres vértices: [x1, y1, x2, y2, x3, y3].
  // Los lados inclinados de las piscinas no van aquí: los crea construirNivel() con su `talud`.
  rampas: [
    [439, 639, 439, 720, 358, 720],   // Montículo: lado izquierdo
    [569, 639, 569, 720, 655, 720],   //            lado derecho
    [158, 460, 158, 486, 135, 486],   // Extremo izquierdo de la plataforma principal
                                      // (el derecho es una mata: decorado, no se pisa)
    [490, 408, 490, 458, 442, 458],   // Base del poste central
    [522, 408, 522, 458, 570, 458],
    [508, 204, 412, 281, 600, 281],   // Rombo: mitad de arriba
    [412, 281, 600, 281, 539, 342],   //        mitad de abajo: trapecio (el fondo es plano
    [412, 281, 539, 342, 473, 342]    //        donde se junta con el poste)
  ],

  // Piscinas. tipo: 'lava' | 'agua' | 'acido'
  // esquinas: [xIni, yBorde, xFin, yFondo] del hueco (el fondo es una pared de la lista de arriba).
  // talud: ancho de los lados inclinados (medido en el arte); construirNivel() crea esas
  // rampas para poder entrar y salir caminando, como en el original.
  piscinas: [
    { esquinas: [164, 714, 359, 725], tipo: 'lava', talud: 12 },   // Abajo a la izquierda
    { esquinas: [653, 714, 870, 725], tipo: 'agua', talud: 12 },   // Abajo a la derecha
    { esquinas: [164, 561, 362, 574], tipo: 'agua', talud: 21 },   // Segundo piso, izquierda
    { esquinas: [649, 561, 847, 574], tipo: 'lava', talud: 21 },   // Segundo piso, derecha
    { esquinas: [266, 332, 385, 344], tipo: 'lava', talud: 12 },   // Pequeña, junto a la puerta roja
    { esquinas: [624, 332, 744, 344], tipo: 'agua', talud: 12 }    // Pequeña, junto a la puerta azul
  ],

  // Ventiladores: zona de la corriente, desde el techo hasta la cara de arriba de la rejilla
  // (la rejilla misma es una pared de la lista de arriba). Quien entra sube y flota bajo el techo.
  ventiladores: [
    { esquinas: [32, 31, 107, 361] },    // Izquierdo (gemas azules)
    { esquinas: [901, 31, 974, 361] }    // Derecho (gemas rojas)
  ],

  // Gemas: [x, y] del centro. Rojas solo para Fireboy, azules solo para Watergirl.
  // Centros medidos en la captura del juego original (Resources/images/nivel3.png).
  gemas: {
    fuego: [
      [939, 142],   // Columna de viento derecha
      [940, 220],
      [939, 297],
      [684, 67],    // La más alta
      [607, 246],   // Junto al rombo
      [299, 321],   // Sobre la lava pequeña
      [709, 550],   // Sobre la lava del segundo piso
      [786, 550],
      [375, 654],   // Junto al montículo
      [222, 703],   // Sobre la lava de abajo
      [299, 703]
    ],
    agua: [
      [71, 143],    // Columna de viento izquierda
      [71, 220],
      [71, 297],
      [327, 68],    // La más alta
      [404, 245],   // Junto al rombo
      [712, 322],   // Sobre el agua pequeña
      [225, 551],   // Sobre el agua del segundo piso
      [301, 552],
      [636, 654],   // Junto al montículo
      [712, 704],   // Sobre el agua de abajo
      [815, 704]
    ]
  },

  // Puertas de salida: esquinas de la hoja de cada puerta en el fondo
  puertas: [
    { esquinas: [305, 397, 349, 456], tipo: 'fuego' },
    { esquinas: [657, 397, 701, 456], tipo: 'agua' }
  ],

  // Este nivel no tiene mecanismos, pero construirNivel() espera estas listas
  // (ver nivel1.js y nivel2.js para su formato)
  plataformas: [],
  palancas: [],
  botones: [],
  cajas: []
};

