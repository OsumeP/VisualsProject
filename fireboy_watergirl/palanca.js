  // ==========================================
  //  Clase Palanca
  // ==========================================

class Palanca {
  // orientacionInicial: 'izquierda' | 'derecha'. Está activa cuando apunta a la izquierda.
  // base (opcional): [xIni, yIni, xFin, yFin] de la base que ya trae el fondo; si no hay,
  // la base se dibuja por código. La manija gira sobre el centro de la base.
  constructor(x, y, orientacionInicial, base) {
    this.x = x;
    this.y = y;
    this.base = base || null;
    this.estado = orientacionInicial;

    this.anguloActual = (this.estado === 'derecha') ? QUARTER_PI : -QUARTER_PI;
    this.objetivoAngulo = this.anguloActual;

    this.cuerpoSensor = Bodies.rectangle(x, y, 40, 20, {
      label: 'palanca',
      isStatic: true,
      isSensor: true,
      collisionFilter: FILTRO.SENSOR
    });
    this.cuerpoSensor.entidad = this;
    World.add(world, this.cuerpoSensor);
  }

  // Consultado por la plataforma asociada
  estaActivo() {
    return this.estado === 'izquierda';
  }

  // Quien la toca la empuja hacia el lado al que se mueve (sirve aunque ya estuviera encima)
  alColisionActiva(otra) {
    if (otra && otra.puedeActivarMecanismos) {
      let velX = otra.cuerpo.velocity.x;
      if (velX < -1) this.estado = 'izquierda';
      if (velX > 1) this.estado = 'derecha';
    }
  }

  // Se llama en cada paso de física: anima la manija hacia su ángulo objetivo
  actualizar() {
    this.objetivoAngulo = (this.estado === 'derecha') ? QUARTER_PI : -QUARTER_PI;
    this.anguloActual = lerp(this.anguloActual, this.objetivoAngulo, 0.15);
  }

  // Manija de metal con pomo amarillo (como en el original). Solo rellenos: sin stroke.
  dibujar() {
    let L = Palanca.LARGO_MANIJA;
    push();
    noStroke();
    rectMode(CENTER);
    translate(this.x, this.y + Palanca.BAJO_PIVOTE);
    rotate(this.anguloActual);

    fill(30, 22, 5);                     // Contorno de la vara
    rect(0, -L / 2, 7, L + 2, 2);
    fill(150, 150, 145);                 // Vara
    rect(0, -L / 2, 4, L, 1);
    fill(205, 205, 200);                 // Brillo de la vara
    rect(-0.8, -L / 2, 1.2, L - 2);

    fill(30, 22, 5);                     // Pomo
    ellipse(0, -L, 14, 14);
    fill(240, 190, 30);
    ellipse(0, -L, 11, 11);
    fill(255, 235, 140);
    ellipse(-1.5, -L - 1.5, 4, 4);
    pop();

    // La base va delante de la manija: así parece que sale de ella
    if (this.base) {
      let [x1, y1, x2, y2] = this.base;
      image(imgFondo, x1, y1, x2 - x1, y2 - y1, x1, y1, x2 - x1, y2 - y1);
    } else {
      push();
      noStroke();
      rectMode(CENTER);
      fill(30, 22, 5);
      rect(this.x, this.y + 5, 42, 12, 3);
      fill(240, 190, 30);
      rect(this.x, this.y + 5, 38, 8, 2);
      pop();
    }
  }
}

Palanca.LARGO_MANIJA = 24;   // Del pivote al centro del pomo
Palanca.BAJO_PIVOTE = 4;     // El pivote está unos píxeles bajo el borde de la base
