  // ==========================================
  //  MAPA DE NIVELES (árbol del juego original)
  // ==========================================
// Fondo: Resources/images/niveles_mapa.png, GENERADO por herramientas/preparar_mapa.py
// desde el árbol original niveles.png (sin el borde amarillo pintado y con los nodos
// sin nivel oscurecidos). Se dibuja a tamaño real, así que las coordenadas de los nodos
// son píxeles de la imagen y también del lienzo (como los fondos de los niveles).
//
// Cada nodo jugable: datos (el nivel), x, y (centro de la gema), vertices (contorno
// negro exterior, en sentido horario) y desbloquea (ids que se abren al completarlo).
// Para agregar un nivel: añadir aquí su nodo, su id en el `desbloquea` del padre y su
// centro en NODOS_CON_NIVEL de preparar_mapa.py (y volver a ejecutar el script).

let _cacheArbol = null;
let nodoSeleccionado = 0;   // Nodo elegido (teclado, o el último bajo el ratón)

const COLOR_FONDO_MAPA = [96, 74, 17];       // Marrón del árbol (rellena el borde del lienzo)
const COLORES_NOTA = { A: [255, 215, 0], B: [205, 210, 220], C: [215, 135, 60] };

// Hexágono con la punta arriba (forma de los nodos normales del árbol).
// Usa Math (no las funciones de p5): se llama ya desde preload().
function verticesHexagono(cx, cy, radio) {
  let v = [];
  for (let i = 0; i < 6; i++) {
    let a = -Math.PI / 2 + i * Math.PI / 3;
    v.push([cx + radio * Math.cos(a), cy + radio * Math.sin(a)]);
  }
  return v;
}

function arbolNiveles() {
  if (!_cacheArbol) {
    _cacheArbol = [
      {
        datos: NIVEL_1,
        x: 521.5, y: 697,
        vertices: verticesHexagono(521.5, 697, 26),
        desbloquea: ['nivel2']
      },
      {
        datos: NIVEL_2,
        x: 567.5, y: 621,
        vertices: verticesHexagono(567.5, 621, 26),
        desbloquea: ['nivel3']
      },
      {
        datos: NIVEL_3,                     // Nodo triangular (gema en forma de pirámide)
        x: 522, y: 547,
        vertices: [[518, 517], [526, 517], [549, 551], [542, 566], [502, 566], [495, 551]],
        desbloquea: []
      }
    ];
  }
  return _cacheArbol;
}

function obtenerNodoNivel(id) {
  return arbolNiveles().find(n => n.datos.id === id);
}

function padresDe(nodo) {
  return arbolNiveles().filter(n => n.desbloquea.includes(nodo.datos.id));
}

// Los nodos raíz (que ningún otro desbloquea) están siempre abiertos;
// el resto, cuando alguno de sus padres ya se completó
function nivelDesbloqueado(id) {
  let nodo = obtenerNodoNivel(id);
  if (!nodo) return false;
  let padres = padresDe(nodo);
  return padres.length === 0 || padres.some(p => recordDeNivel(p.datos.id) !== null);
}

// Índice (en listaNiveles()) del siguiente nivel según el árbol, o -1 si no hay
function indiceSiguienteNivel() {
  let nodo = obtenerNodoNivel(nivelActual.id);
  let siguiente = nodo ? nodo.desbloquea.find(id => nivelDesbloqueado(id)) : undefined;
  return siguiente ? listaNiveles().findIndex(n => n.id === siguiente) : -1;
}

// Índice del nodo (bloqueado o no) bajo el punto (x, y) en coordenadas del lienzo, o -1.
// La usan el click, el cursor y la selección con el ratón, así todo coincide con lo dibujado.
function nodoMapaBajo(x, y) {
  return arbolNiveles().findIndex(n => puntoEnPoligono(x, y, n.vertices));
}

// Regla par-impar: cuenta cuántos lados cruza un rayo horizontal desde el punto
function puntoEnPoligono(x, y, vertices) {
  let dentro = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    let [xi, yi] = vertices[i];
    let [xj, yj] = vertices[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

  // ==========================================
  //  SELECCIÓN Y ENTRADA
  // ==========================================

function nodoDesbloqueadoEn(i) {
  return nivelDesbloqueado(arbolNiveles()[i].datos.id);
}

// Al entrar al mapa: el primer nivel abierto que falte por completar
// o, si ya están todos, el último que se jugó
function alEntrarAlMapa() {
  let arbol = arbolNiveles();
  let pendiente = arbol.findIndex(n => nivelDesbloqueado(n.datos.id) && !recordDeNivel(n.datos.id));
  nodoSeleccionado = pendiente >= 0 ? pendiente : constrain(indiceNivel, 0, arbol.length - 1);
}

// El ratón sobre un nodo lo selecciona (también los bloqueados: así se ve su panel)
function seleccionarNodoConRaton() {
  let i = nodoMapaBajo(mouseX, mouseY);
  if (i >= 0) nodoSeleccionado = i;
}

// Flechas: salta al nodo abierto más cercano en esa dirección
// (penaliza la desviación lateral para que "arriba" no elija uno muy de lado)
function moverSeleccionMapa(dx, dy) {
  let actual = arbolNiveles()[nodoSeleccionado];
  let mejor = -1, mejorPuntaje = Infinity;
  arbolNiveles().forEach((n, i) => {
    if (i === nodoSeleccionado || !nodoDesbloqueadoEn(i)) return;
    let vx = n.x - actual.x, vy = n.y - actual.y;
    let avance = vx * dx + vy * dy;
    if (avance <= 0) return;
    let puntaje = avance + 2 * abs(vx * dy - vy * dx);
    if (puntaje < mejorPuntaje) { mejorPuntaje = puntaje; mejor = i; }
  });
  if (mejor >= 0) nodoSeleccionado = mejor;
}

function jugarNodoMapa(i) {
  if (i >= 0 && nodoDesbloqueadoEn(i)) jugarNivel(i);
}

// Teclas en el mapa (ESC lo maneja keyPressed: vuelve al inicio)
function teclaEnMapa() {
  if (keyCode === LEFT_ARROW) moverSeleccionMapa(-1, 0);
  else if (keyCode === RIGHT_ARROW) moverSeleccionMapa(1, 0);
  else if (keyCode === UP_ARROW) moverSeleccionMapa(0, -1);
  else if (keyCode === DOWN_ARROW) moverSeleccionMapa(0, 1);
  else if (keyCode === ENTER || key === ' ') jugarNodoMapa(nodoSeleccionado);
}

  // ==========================================
  //  DIBUJO
  // ==========================================
// Solo rellenos (en WEBGL las líneas con stroke quedan por delante de lo que se dibuja después)

function pantalla_mapa() {
  push();
  noStroke();
  rectMode(CORNER);
  translate(-width / 2, -height / 2);   // Coordenadas del lienzo: (0,0) arriba a la izquierda

  // El lienzo (1019x769) es unos píxeles mayor que la imagen (1013x761)
  fill(...COLOR_FONDO_MAPA);
  rect(0, 0, width, height);
  image(imgMapaNiveles, 0, 0);

  dibujarCaminosAbiertos();
  arbolNiveles().forEach((n, i) => dibujarNodoMapa(n, i === nodoSeleccionado));

  dibujarTituloMapa();
  dibujarPanelNivel(nodoSeleccionado);

  let bajo = nodoMapaBajo(mouseX, mouseY);
  cursor(bajo >= 0 && nodoDesbloqueadoEn(bajo) ? HAND : ARROW);
  pop();

  // Botón "< MENU" (coordenadas centradas)
  dibujarEncimaDeTodo();
  dibujarBotones(botonesMapa());
}

// Punto del polígono escalado respecto al centro del nodo
function escalarVertices(nodo, escala) {
  return nodo.vertices.map(([x, y]) => [nodo.x + (x - nodo.x) * escala, nodo.y + (y - nodo.y) * escala]);
}

// Anillo entre dos copias escaladas del contorno (dos triángulos por lado)
function dibujarAnillo(nodo, escalaInterior, escalaExterior) {
  let dentro = escalarVertices(nodo, escalaInterior);
  let fuera = escalarVertices(nodo, escalaExterior);
  beginShape(TRIANGLES);
  for (let i = 0; i < fuera.length; i++) {
    let j = (i + 1) % fuera.length;
    vertex(...fuera[i]); vertex(...fuera[j]); vertex(...dentro[j]);
    vertex(...fuera[i]); vertex(...dentro[j]); vertex(...dentro[i]);
  }
  endShape();
}

function dibujarPoligono(vertices) {
  beginShape();
  for (let [x, y] of vertices) vertex(x, y);
  endShape(CLOSE);
}

// Ilumina el canal del camino entre un nodo completado y cada hijo que abrió
function dibujarCaminosAbiertos() {
  let brillo = map(sin(millis() / 400), -1, 1, 150, 230);
  fill(255, 215, 0, brillo);
  for (let padre of arbolNiveles()) {
    if (!recordDeNivel(padre.datos.id)) continue;
    for (let id of padre.desbloquea) {
      let hijo = obtenerNodoNivel(id);
      if (hijo) dibujarSegmento(padre.x, padre.y, hijo.x, hijo.y, 24, 5);   // El canal mide 8 px
    }
  }
}

// Rectángulo de grosor `ancho` de (x1, y1) a (x2, y2), recortado `margen` en cada punta
function dibujarSegmento(x1, y1, x2, y2, margen, ancho) {
  let largo = dist(x1, y1, x2, y2);
  let ux = (x2 - x1) / largo, uy = (y2 - y1) / largo;   // Dirección
  let px = -uy * ancho / 2, py = ux * ancho / 2;         // Mitad del grosor, perpendicular
  let ax = x1 + ux * margen, ay = y1 + uy * margen;
  let bx = x2 - ux * margen, by = y2 - uy * margen;
  quad(ax + px, ay + py, bx + px, by + py, bx - px, by - py, ax - px, ay - py);
}

function dibujarNodoMapa(nodo, seleccionado) {
  let id = nodo.datos.id;
  let record = recordDeNivel(id);
  let pulso = (sin(millis() / 300) + 1) / 2;   // 0..1

  if (!nivelDesbloqueado(id)) {
    // Bloqueado: velo oscuro y candado
    fill(0, 0, 0, 150);
    dibujarPoligono(nodo.vertices);
    dibujarCandado(nodo.x, nodo.y);
  } else if (record) {
    // Completado: franja del color de la nota y la letra en una insignia
    let c = COLORES_NOTA[record.mejorCalificacion];
    fill(...c, 235);
    dibujarAnillo(nodo, 0.72, 0.93);
    dibujarInsigniaNota(nodo, record.mejorCalificacion);
  } else {
    // Disponible: franja amarilla que late, como el nodo resaltado del original
    fill(255, 215 + 25 * pulso, 40 * pulso, 170 + 80 * pulso);
    dibujarAnillo(nodo, 0.72, 0.93);
  }

  // Selección: halo blanco por fuera del contorno
  if (seleccionado) {
    fill(255, 255, 255, 120 + 110 * pulso);
    dibujarAnillo(nodo, 1.04, 1.16);
  }
}

function dibujarCandado(x, y) {
  rectMode(CENTER);
  fill(205, 205, 210);
  rect(x, y + 3, 14, 11, 2);        // Cuerpo
  rect(x - 4.5, y - 4, 2.5, 8);     // Arco: lados...
  rect(x + 4.5, y - 4, 2.5, 8);
  rect(x, y - 8, 11.5, 2.5, 1);     // ...y parte de arriba
  fill(60, 60, 65);
  rect(x, y + 3, 2.5, 5);           // Cerradura
  rectMode(CORNER);
}

function dibujarInsigniaNota(nodo, nota) {
  let bx = nodo.x + 21, by = nodo.y - 20;
  fill(40, 25, 5);
  ellipse(bx, by, 22, 22);
  fill(...COLORES_NOTA[nota]);
  ellipse(bx, by, 18, 18);
  fill(40, 25, 5);
  textFont(fuente_juego);
  textAlign(CENTER, CENTER);
  textSize(13);
  text(nota, bx, by - 1);
}

function dibujarTituloMapa() {
  textFont(fuente_juego);
  textAlign(CENTER, CENTER);
  textSize(30);
  textoConContorno("SELECCIONA UN NIVEL", width / 2, 32, [255, 200, 40], [40, 20, 0], 2);

  textSize(14);
  textoConContorno("Flechas: elegir   |   ENTER o click: jugar   |   ESC: menu",
                   width / 2, height - 18, [235, 225, 200], [40, 20, 0], 1);
}

// Borde izquierdo de los paneles: a la derecha de todos los nodos jugables (la ruta
// 1-2-3 va por el centro), para que el panel nunca tape otro nivel
const X_PANEL_NIVEL = 610;

// Panel con los datos del nivel seleccionado, a la derecha de la ruta y con una
// punta que llega hasta su nodo
function dibujarPanelNivel(i) {
  let nodo = arbolNiveles()[i];
  if (!nodo) return;
  let datos = nodo.datos;
  let abierto = nivelDesbloqueado(datos.id);
  let record = recordDeNivel(datos.id);

  let ancho = 260, alto = 124;
  let x = max(X_PANEL_NIVEL, nodo.x + 44);
  let y = constrain(nodo.y - alto / 2, 60, height - 40 - alto);
  let bordeNodo = max(...nodo.vertices.map(v => v[0]));   // Lado derecho del nodo

  // Punta (desde el panel hasta el nodo) y madera con borde dorado (relleno: sin stroke)
  rectMode(CORNER);
  fill(255, 200, 0);
  triangle(x, nodo.y - 9, x, nodo.y + 9, bordeNodo + 6, nodo.y);
  rect(x - 3, y - 3, ancho + 6, alto + 6, 12);
  fill(110, 55, 15, 245);
  rect(x, y, ancho, alto, 10);

  textFont(fuente_juego);
  textAlign(LEFT, TOP);
  let tx = x + 14, ty = y + 10;

  fill(255, 215, 0);
  textSize(18);
  text("NIVEL " + (i + 1), tx, ty);
  fill(255);
  textSize(15);
  text(datos.nombre.toUpperCase(), tx, ty + 24);

  // Tres renglones de datos; en los de "etiqueta  valor" el valor va alineado a la derecha
  textSize(13);
  let r1 = ty + 52, r2 = ty + 70, r3 = ty + 88, derecha = x + ancho - 14;
  let objetivo = formatearTiempo(datos.tiempoObjetivoS * 1000);
  let renglon = (etiqueta, valor, yy) => {
    text(etiqueta, tx, yy);
    textAlign(RIGHT, TOP);
    text(valor, derecha, yy);
    textAlign(LEFT, TOP);
  };

  fill(225, 215, 190);
  if (!abierto) {
    let padre = padresDe(nodo)[0];
    fill(255, 140, 110);
    text("BLOQUEADO", tx, r1);
    fill(225, 215, 190);
    text("Completa el nivel " + (arbolNiveles().indexOf(padre) + 1), tx, r2);
    text("para abrirlo", tx, r3);
  } else if (record) {
    renglon("MEJOR TIEMPO", formatearTiempo(record.mejorTiempoMs), r1);
    renglon("OBJETIVO", objetivo, r2);
    renglon("GEMAS " + record.maxGemas + "/" + record.totalGemas, "", r3);
    let nota = record.mejorCalificacion;
    textAlign(RIGHT, TOP);
    fill(...COLORES_NOTA[nota]);
    text(nota, derecha, r3);
    fill(225, 215, 190);
    text("CALIFICACION ", derecha - textWidth(nota), r3);
  } else {
    text("AUN SIN COMPLETAR", tx, r1);
    renglon("OBJETIVO", objetivo, r2);
    fill(255, 215, 0);
    text("ENTER o click para jugar", tx, r3);
  }
}
