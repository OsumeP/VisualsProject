  // ==========================================
  //  Clase Ventilador (corriente de viento)
  // ==========================================
// Zona rectangular sobre una rejilla: el personaje que tiene el centro dentro sube hasta
// quedar flotando bajo el techo de la zona, con un leve vaivén, y puede salirse de lado.
// No tiene cuerpo de Matter: el personaje pregunta en su antesDeFisica() si hay viento
// (ventiladorEn) y combina el empuje con su propio movimiento (ver Personaje).
// Ajustes en FISICA_VIENTO (config.js).

class Ventilador {
  // esquinas de la zona de viento: desde el techo (yIni) hasta la cara de arriba de la rejilla (yFin)
  constructor(xIni, yIni, xFin, yFin) {
    this.xIni = xIni;
    this.yIni = yIni;
    this.xFin = xFin;
    this.yFin = yFin;
  }

  // El centro del personaje está sobre la rejilla y sus pies dentro de la columna
  contiene(personaje) {
    let c = personaje.cuerpo;
    let x = c.position.x;
    let pies = c.bounds.max.y;
    return x >= this.xIni && x <= this.xFin &&
           pies >= this.yIni && pies <= this.yFin + FISICA_VIENTO.TOLERANCIA_REJILLA;
  }

  // Altura (de los pies) a la que flota, con el vaivén
  alturaFlotacion() {
    let v = FISICA_VIENTO;
    let fase = TWO_PI * tiempoJuego / v.PERIODO_VAIVEN_S;
    return this.yIni + v.ALTURA_FLOTAR + v.VAIVEN * sin(fase);
  }

  // Nueva velocidad vertical: va hacia la de subida (o la de flotar, cerca de la altura
  // de flotación) con aceleración limitada, así no hay tirones al entrar ni al flotar
  velocidadVertical(personaje, velY) {
    let v = FISICA_VIENTO;
    let distancia = this.alturaFlotacion() - personaje.cuerpo.bounds.max.y; // < 0: aún debe subir
    let objetivo = constrain(distancia * v.RIGIDEZ, -v.VEL_SUBIDA, v.VEL_BAJADA);
    return acercarA(velY, objetivo, v.ACEL);
  }

  // Motas de aire que suben por la columna (por paso de física: en pausa no salen)
  actualizar(dt) {
    let v = FISICA_VIENTO;
    if (random() > v.MOTAS_POR_PASO) return;
    let ancho = this.xFin - this.xIni;
    let velocidad = random(2.2, 3.6);
    let recorrido = random(0.4, 1) * (this.yFin - this.yIni); // Hasta dónde llega antes de apagarse
    emitirParticula({
      x: this.xIni + ancho * random(0.3, 0.7), y: this.yFin - random(0, 20),
      vx: random(-0.15, 0.15), vy: -velocidad,
      vidaMs: recorrido / velocidad * (1000 / 60),
      tam: random(1.5, 3), tamFinal: 1,
      color: [240, 245, 230], alfa: random(70, 130)
    });
  }

  dibujar() {
    push();
    noStroke();
    // p5 (WEBGL) solo activa la mezcla con transparencia si el fill tiene alfa < 255;
    // el color real lo decide el shader
    fill(255, 254);
    shader(shaderViento);
    shaderViento.setUniform('time', tiempoJuego);
    shaderViento.setUniform('uTamano', [this.xFin - this.xIni, this.yFin - this.yIni]);
    beginShape();
    vertex(this.xIni, this.yIni, 0, 0, 0);
    vertex(this.xFin, this.yIni, 0, 1, 0);
    vertex(this.xFin, this.yFin, 0, 1, 1);
    vertex(this.xIni, this.yFin, 0, 0, 1);
    endShape(CLOSE);
    pop();
  }

  dibujarDepuracion() {
    push();
    noFill();
    stroke(0, 200, 255);
    rectMode(CORNERS);
    rect(this.xIni, this.yIni, this.xFin, this.yFin);
    let y = this.alturaFlotacion();
    line(this.xIni, y, this.xFin, y); // Altura de flotación (pies)
    pop();
  }
}

// Ventilador cuya corriente empuja al personaje, o null
function ventiladorEn(personaje) {
  return listaVentiladores.find(v => v.contiene(personaje)) || null;
}
