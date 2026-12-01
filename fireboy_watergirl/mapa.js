function pantalla_mapa() {
  push();
  imageMode(CENTER);
  image(imgMapaNiveles, 0, 0, CONFIG.ANCHO, CONFIG.ALTO);

  // Pasamos al sistema de coordenadas (0,0) arriba a la izquierda
  translate(-width / 2, -height / 2);

  for (let nodo of arbolNiveles()) {
    let desbloqueado = nivelDesbloqueado(nodo.datos.id);
    let record = recordDeNivel(nodo.datos.id);

    // 1. Estilo según estado del nivel
    if (record) {
      fill(255, 215, 0, 140);     // Dorado translúcido si ya se completó
      stroke(255, 255, 100);
      strokeWeight(2);
    } else if (desbloqueado) {
      // Efecto de pulso suave para indicar qué nivel toca jugar
      let pulso = map(sin(frameCount * 0.08), -1, 1, 90, 190);
      fill(255, 255, 255, pulso);
      stroke(255);
      strokeWeight(2);
    } else {
      fill(0, 0, 0, 160);         // Oscuro si está bloqueado
      noStroke();
    }

    // 2. Dibujar el polígono exacto
    beginShape();
    for (let [vx, vy] of nodo.vertices) {
      vertex(vx, vy);
    }
    endShape(CLOSE);

    // 3. Letra de calificación (A, B, C) en el centro si ya se ganó
    if (record) {
      noStroke();
      fill(255);
      textAlign(CENTER, CENTER);
      textFont(fuente_juego);
      textSize(18);
      text(record.mejorCalificacion, nodo.x, nodo.y);
    }
  }

  // Cambiar cursor a mano si pasa sobre un nivel desbloqueado
  let sobreNodo = arbolNiveles().some(n =>
    nivelDesbloqueado(n.datos.id) && dist(mouseX, mouseY, n.x, n.y) < 28
  );
  cursor(sobreNodo ? HAND : ARROW);

  pop();
}
