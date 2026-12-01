  // ==========================================
  //  MENÚS (inicio, game over, victoria, pausa)
  // ==========================================
// Se dibujan desde el centro del lienzo (origen WEBGL). El mapa de niveles está en mapa.js.
// Flujo: inicio -> mapa -> juego; pausa, game over y victoria vuelven al mapa.

// En WEBGL, borrar la profundidad hace que lo siguiente se dibuje por encima de todo
function dibujarEncimaDeTodo() {
  drawingContext.clear(drawingContext.DEPTH_BUFFER_BIT);
}

  // ==========================================
  //  BOTONES
  // ==========================================
// Un botón es { texto, x, y, ancho, alto, accion, tamanoTexto } en coordenadas
// centradas. Cada pantalla tiene su lista (ver botonesPantalla()), que usan tanto
// el dibujo como mousePressed: así lo que se ve y lo que se clica coinciden.

const COLORES_BOTON = {
  borde:      [255, 200, 0],
  fondo:      [90, 45, 10],
  fondoEncima: [255, 200, 40],
  texto:      [255, 255, 255],
  textoEncima: [60, 30, 0]
};

// Coloca una fila de botones centrada en x = 0 a la altura y
function filaDeBotones(botones, y, ancho, alto, separacion) {
  let total = botones.length * ancho + (botones.length - 1) * separacion;
  return botones.map((b, i) => Object.assign({
    x: -total / 2 + ancho / 2 + i * (ancho + separacion),
    y: y, ancho: ancho, alto: alto
  }, b));
}

// Botón de la lista bajo el punto (x, y) en coordenadas centradas, o null
function botonBajo(botones, x, y) {
  return botones.find(b => abs(x - b.x) <= b.ancho / 2 && abs(y - b.y) <= b.alto / 2) || null;
}

function dibujarBoton(b, encima) {
  let c = COLORES_BOTON;
  push();
  noStroke();
  rectMode(CENTER);
  // Borde con un relleno un poco mayor (en WEBGL evitamos stroke)
  fill(...c.borde);
  rect(b.x, b.y, b.ancho + 4, b.alto + 4, 11);
  fill(...(encima ? c.fondoEncima : c.fondo));
  rect(b.x, b.y, b.ancho, b.alto, 10);

  fill(...(encima ? c.textoEncima : c.texto));
  textAlign(CENTER, CENTER);
  textFont(fuente_juego);
  textSize(b.tamanoTexto || 20);
  text(b.texto, b.x, b.y);
  pop();
}

// Dibuja la lista resaltando el botón bajo el ratón (con cursor de mano)
function dibujarBotones(botones) {
  let encima = botonBajo(botones, mouseX - width / 2, mouseY - height / 2);
  for (let b of botones) dibujarBoton(b, b === encima);
  if (encima) cursor(HAND);
}

// Botones activos en la pantalla actual (los que responden al click)
function botonesPantalla() {
  if (estadoPantalla === "inicio") return botonesInicio();
  if (estadoPantalla === "mapa") return botonesMapa();
  if (estadoPantalla === "pausa") return BOTONES_PAUSA;
  if (estadoPantalla === "gameover") return botonesGameOver();
  if (pantallaVictoriaVisible()) return botonesVictoria();
  return [];
}

// En WEBGL el texto no admite stroke(): el borde se simula con copias desplazadas
// (usa el tamaño, la fuente y la alineación actuales)
function textoConContorno(texto, x, y, colorTexto, colorBorde, grosor) {
  fill(...colorBorde);
  for (let [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    text(texto, x + dx * grosor, y + dy * grosor);
  }
  fill(...colorTexto);
  text(texto, x, y);
}

// Oscurece lo de detrás y dibuja el recuadro de madera con borde dorado
function dibujarCuadroMadera(alto, opacidadFondo, ancho = 580) {
  noStroke();
  rectMode(CENTER);
  fill(0, 0, 0, opacidadFondo);
  rect(0, 0, width, height);
  fill(255, 200, 0);
  rect(0, 0, ancho + 8, alto + 8, 22);
  fill(139, 69, 19, 245);
  rect(0, 0, ancho, alto, 20);
}

  // ==========================================
  //  PANTALLA INICIO
  // ==========================================
// Arte de startgame.png (593x581) escalado al ancho del lienzo sin deformarlo: sobra
// por abajo (solo ladrillos), que queda recortado. Sobre el piso: botones y progreso.

let controlesAbiertos = false;   // Panel de controles sobre el menú de inicio

// Gemas del arte (coordenadas de startgame.png): brillan con un pulso
const GEMAS_INICIO = [
  { x: 117, y: 210, color: [255, 90, 40] },
  { x: 480, y: 210, color: [70, 190, 255] }
];

function escalaInicio() {
  return width / imgInicio.width;
}

function botonesInicio() {
  if (controlesAbiertos) {
    return [{ texto: "VOLVER", x: 0, y: 172, ancho: 220, alto: 46, accion: () => cerrarControles() }];
  }
  return [
    { texto: "JUGAR", x: 0, y: 165, ancho: 280, alto: 58, tamanoTexto: 28, accion: () => irAlMapa() },
    { texto: "CONTROLES", x: 0, y: 232, ancho: 280, alto: 44, tamanoTexto: 18, accion: () => abrirControles() },
    { texto: "SONIDO: " + (audio.silenciado ? "NO" : "SI"), x: 0, y: 288, ancho: 280, alto: 44,
      tamanoTexto: 18, accion: () => alternarSilencio() }
  ];
}

function abrirControles() { controlesAbiertos = true; }
function cerrarControles() { controlesAbiertos = false; }

// Teclas del inicio (M, el silencio, se maneja en keyPressed para todas las pantallas)
function teclaEnInicio() {
  if (controlesAbiertos) {
    if (keyCode === ESCAPE || keyCode === ENTER || key === 'c' || key === 'C') cerrarControles();
  } else if (keyCode === ENTER) {
    irAlMapa();
  } else if (key === 'c' || key === 'C') {
    abrirControles();
  }
}

// Niveles completados y gemas máximas (según los récords) sobre el total del juego
function progresoGlobal() {
  let p = { completados: 0, niveles: 0, gemas: 0, totalGemas: 0 };
  for (let nivel of listaNiveles()) {
    let record = recordDeNivel(nivel.id);
    p.niveles++;
    p.totalGemas += nivel.gemas.fuego.length + nivel.gemas.agua.length;
    if (record) {
      p.completados++;
      p.gemas += record.maxGemas;
    }
  }
  return p;
}

function pantalla_inicio() {
  cursor(ARROW); // dibujarBotones lo cambia a mano si hace falta
  push();
  noStroke();
  let e = escalaInicio();
  imageMode(CORNER);
  image(imgInicio, -width / 2, -height / 2, width, imgInicio.height * e);

  // Brillo que late sobre las dos gemas del arte
  let pulso = (sin(millis() / 350) + 1) / 2;
  for (let g of GEMAS_INICIO) {
    let gx = -width / 2 + g.x * e, gy = -height / 2 + g.y * e;
    for (let r = 3; r >= 1; r--) {
      fill(...g.color, (14 + 22 * pulso) / r);
      ellipse(gx, gy, 26 * r + 14 * pulso, 26 * r + 14 * pulso);
    }
  }

  textAlign(CENTER, CENTER);
  textFont(fuente_juego);

  if (controlesAbiertos) {
    pop();
    pantalla_controles();
    return;
  }

  textSize(17);
  textoConContorno("¡Ayuda a estos dos heroes en su aventura por el templo!", 0, 108,
                   [255, 255, 255], [30, 20, 5], 2);

  dibujarBotones(botonesInicio());

  let p = progresoGlobal();
  textSize(15);
  textoConContorno("NIVELES " + p.completados + "/" + p.niveles + "     GEMAS " + p.gemas + "/" + p.totalGemas,
                   0, 338, [255, 215, 0], [30, 20, 5], 2);
  textSize(12);
  textoConContorno("ENTER: jugar   |   C: controles   |   M: sonido", 0, 366,
                   [220, 210, 190], [30, 20, 5], 1);
  pop();
}

// Panel con los controles de cada personaje y las reglas básicas
function pantalla_controles() {
  dibujarEncimaDeTodo();
  push();
  dibujarCuadroMadera(440, 170, 640);

  textAlign(CENTER, CENTER);
  textFont(fuente_juego);
  fill(255, 215, 0);
  textSize(34);
  text("CONTROLES", 0, -180);

  // Una columna por personaje, con el color de su elemento
  let columnas = [
    { x: -160, nombre: "FIREBOY",   color: [255, 120, 60],
      lineas: ["Moverse: flechas izq / der", "Saltar: flecha arriba"] },
    { x: 160,  nombre: "WATERGIRL", color: [90, 190, 255],
      lineas: ["Moverse: A / D  (o F / H)", "Saltar: W  (o T)"] }
  ];
  for (let c of columnas) {
    fill(...c.color);
    textSize(22);
    text(c.nombre, c.x, -120);
    fill(255);
    textSize(14);
    c.lineas.forEach((l, i) => text(l, c.x, -86 + i * 24));
  }

  fill(255, 215, 0);
  textSize(18);
  text("EN LA PARTIDA", 0, -12);
  fill(255);
  textSize(14);
  text("P o ESC: pausa   |   R: reiniciar   |   M: sonido   |   F2: depuracion", 0, 18);

  fill(235, 220, 190);
  textSize(13);
  text("Fireboy no puede tocar el agua y Watergirl no puede tocar la lava.", 0, 62);
  text("El acido verde es mortal para los dos.", 0, 84);
  text("Cada uno recoge las gemas de su color y entra por su puerta.", 0, 106);

  dibujarBotones(botonesInicio());
  pop();
}

  // ==========================================
  //  PANTALLA MAPA (botones; el resto en mapa.js)
  // ==========================================

function botonesMapa() {
  return [{ texto: "< MENU", x: -width / 2 + 85, y: -height / 2 + 40, ancho: 130, alto: 40,
            tamanoTexto: 17, accion: () => irAlMenu() }];
}

  // ==========================================
  //  PANTALLA GAMEOVER
  // ==========================================

function botonesGameOver() {
  return filaDeBotones([
    { texto: "REINTENTAR", accion: () => iniciarPartida() },
    { texto: "MAPA",       accion: () => irAlMapa() }
  ], 50, 220, 48, 24);
}

function pantalla_reinicio() {
  dibujarEncimaDeTodo();
  push();
  dibujarCuadroMadera(320, 180);

  textAlign(CENTER, CENTER);
  textFont(fuente_juego);
  fill(255, 215, 0); // Dorado
  textSize(42);
  text("GAME OVER", 0, -90);

  fill(255);
  textSize(20);
  text("¡Uno de los dos no lo logro!", 0, -25);

  dibujarBotones(botonesGameOver());

  fill(220);
  textSize(14);
  text("R: reintentar   |   ESC: mapa de niveles", 0, 115); // La fuente no tiene tildes
  pop();
}

  // ==========================================
  //  PANTALLA VICTORIA
  // ==========================================

function botonesVictoria() {
  let botones = [];
  let siguiente = indiceSiguienteNivel();
  if (siguiente >= 0) botones.push({ texto: "SIGUIENTE NIVEL", accion: () => jugarNivel(siguiente) });
  botones.push({ texto: "REPETIR", accion: () => iniciarPartida() });
  botones.push({ texto: "MAPA",    accion: () => irAlMapa() });
  return filaDeBotones(botones.map(b => Object.assign({ tamanoTexto: 15 }, b)), 158, 176, 44, 12);
}

function pantalla_victoria() {
  dibujarEncimaDeTodo();
  push();
  dibujarCuadroMadera(440, 160);

  textAlign(CENTER, CENTER);
  textFont(fuente_juego);

  fill(255, 215, 0);
  textSize(38);
  text("NIVEL COMPLETADO", 0, -175);

  fill(255);
  textSize(24);
  text("TIEMPO: " + formatearTiempo(resultado.tiempoMs), 0, -118);
  textSize(16);
  fill(220);
  text("OBJETIVO: " + formatearTiempo(nivelActual.tiempoObjetivoS * 1000) +
       "     MEJOR: " + formatearTiempo(resultado.mejora.record.mejorTiempoMs), 0, -90);

  fill(255);
  textSize(24);
  text("GEMAS: " + resultado.gemas.recogidas + " / " + resultado.gemas.total, 0, -52);

  // Calificación grande, con color según la nota
  let colores = { A: [255, 215, 0], B: [200, 200, 210], C: [205, 127, 50] };
  textSize(20);
  fill(255);
  text("CALIFICACION", 0, -12);
  fill(...colores[resultado.calificacion]);
  textSize(72);
  text(resultado.calificacion, 0, 36);

  // Récord nuevo (no se anuncia en la primera victoria: no había nada que superar)
  let m = resultado.mejora;
  if (!m.primeraVez && (m.tiempo || m.gemas)) {
    fill(255, 215, 0);
    textSize(18);
    text(m.tiempo ? "¡NUEVO RECORD DE TIEMPO!" : "¡NUEVO RECORD DE GEMAS!", 0, 100);
  }

  dibujarBotones(botonesVictoria());

  fill(220);
  textSize(14);
  text((indiceSiguienteNivel() >= 0 ? "N: siguiente   |   " : "") +
       "R: repetir   |   ESC: mapa de niveles", 0, 200);
  pop();
}

  // ==========================================
  //  PANTALLA PAUSA
  // ==========================================

const BOTONES_PAUSA = [
  { texto: "CONTINUAR",       x: 0, y: -20, ancho: 320, alto: 46, accion: () => continuarJuego() },
  { texto: "REINICIAR",       x: 0, y: 40,  ancho: 320, alto: 46, accion: () => iniciarPartida() },
  { texto: "MAPA DE NIVELES", x: 0, y: 100, ancho: 320, alto: 46, accion: () => irAlMapa() }
];

function pantalla_pausa() {
  dibujarEncimaDeTodo();
  push();
  noStroke();
  fill(0, 0, 0, 150);
  rectMode(CENTER);
  rect(0, 0, width, height);

  fill(255, 200, 0);
  rect(0, 10, 424, 324, 22);   // Borde dorado (relleno: en WEBGL evitamos stroke)
  fill(139, 69, 19, 245);
  rect(0, 10, 416, 316, 20);

  textAlign(CENTER, CENTER);
  textFont(fuente_juego);
  fill(255, 215, 0);
  textSize(40);
  text("PAUSA", 0, -95);

  dibujarBotones(BOTONES_PAUSA);

  fill(220);
  textSize(14);
  text("P o ESC: continuar   |   R: reiniciar   |   M: sonido", 0, 150);
  pop();
}
