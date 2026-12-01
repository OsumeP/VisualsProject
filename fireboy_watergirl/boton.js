  // ==========================================
  //  Clase Botón
  // ==========================================

class Boton {
  // Esquinas del sensor. arte (opcional): [xIni, yIni, xFin, yFin] de la tapa del botón
  // cuando el fondo ya lo trae dibujado; al pisarlo, esa tapa se dibuja hundida.
  constructor(xIni, yIni, xFin, yFin, arte) {
    this.arte = arte || null;
    this.ancho = xFin - xIni;
    this.alto = yFin - yIni;
    this.centroX = xIni + (this.ancho / 2);
    this.centroY = yIni + (this.alto / 2);

    this.estaPisado = false; // Se recalcula en cada paso de física

    this.cuerpo = Bodies.rectangle(this.centroX, this.centroY, this.ancho, this.alto, {
      label: 'boton',
      isStatic: true,
      isSensor: true,
      collisionFilter: FILTRO.SENSOR
    });
    this.cuerpo.entidad = this;
    World.add(world, this.cuerpo);
  }

  // Consultado por la plataforma asociada
  estaActivo() {
    return this.estaPisado;
  }

  // Antes de cada paso se apaga; collisionActive lo vuelve a encender si alguien sigue encima
  antesDePasoFisica() {
    this.estaPisado = false;
  }

  alColisionActiva(otra) {
    if (otra && otra.puedeActivarMecanismos) {
      this.estaPisado = true;
    }
  }

  dibujar() {
    if (this.arte) {
      this.dibujarSobreElFondo();
      return;
    }
    this.dibujarPorCodigo();
  }

  // Botón al estilo del original: montículo amarillo sobre el suelo y una tapa encima
  // que se hunde al pisarlo. El suelo está 2 px bajo el borde superior del sensor.
  // Solo rellenos (sin stroke): el contorno es una copia más grande en oscuro.
  dibujarPorCodigo() {
    let cx = this.centroX;
    let suelo = this.centroY - this.alto / 2 + Boton.SUELO_BAJO_SENSOR;
    let hundido = this.estaPisado ? Boton.HUNDIDO : 0;
    let oscuro = [30, 22, 5];

    push();
    noStroke();
    rectMode(CORNER);
    // Tapa (detrás del montículo, que tapa la parte hundida)
    fill(...oscuro);
    rect(cx - 12, suelo - 12 + hundido, 24, 8, 3);
    fill(250, 150, 0);
    rect(cx - 10.5, suelo - 10.5 + hundido, 21, 5, 2);
    fill(255, 200, 80);
    rect(cx - 8.5, suelo - 10 + hundido, 17, 1.5);

    // Montículo trapezoidal
    fill(...oscuro);
    quad(cx - 20, suelo + 1, cx - 13, suelo - 7, cx + 13, suelo - 7, cx + 20, suelo + 1);
    fill(255, 166, 32);
    quad(cx - 17.5, suelo, cx - 11.5, suelo - 5.5, cx + 11.5, suelo - 5.5, cx + 17.5, suelo);
    fill(200, 120, 15);
    rect(cx - 11, suelo - 2, 22, 2);     // Sombra bajo la tapa
    pop();
  }

  // El fondo ya muestra el botón suelto; pisado, su tapa se aplasta hacia abajo
  dibujarSobreElFondo() {
    if (!this.estaPisado) return;
    let [x1, y1, x2, y2] = this.arte;
    let w = x2 - x1, h = y2 - y1, hundido = Boton.HUNDIDO;
    // Lo que queda libre arriba se tapa con la pared de al lado (los ladrillos se repiten cada 40 px)
    image(imgFondo, x1, y1, w, hundido, x1 + Boton.PERIODO_PARED, y1, w, hundido);
    image(imgFondo, x1, y1 + hundido, w, h - hundido, x1, y1, w, h);
  }
}

Boton.HUNDIDO = 4;          // Píxeles que baja la tapa al pisarlo
Boton.PERIODO_PARED = 40;   // Periodo horizontal de los ladrillos del fondo
Boton.SUELO_BAJO_SENSOR = 2; // Botones por código: el suelo está a esta distancia bajo el borde superior del sensor
