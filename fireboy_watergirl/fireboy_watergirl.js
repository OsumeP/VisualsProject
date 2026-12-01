// Módulos de Matter.js usados en todo el proyecto
const { Engine, World, Composite, Bodies, Body, Events } = Matter;
let engine, world;

let estadoPantalla = "inicio"; // "inicio", "mapa", "juego", "pausa", "muerte", "gameover" o "victoria"
let estadoPendiente = null;    // Cambio de pantalla pedido durante un paso de física

let tiempoJuego = 0;           // Segundos de juego simulados (anima los shaders)
let tiempoPartidaMs = 0;       // Reloj de la partida: solo avanza mientras se juega
let acumuladorFisica = 0;      // Milisegundos reales aún no simulados

let tiempoEnPuertasMs = 0;     // Cuánto llevan ambos personajes en su puerta a la vez
let tiempoVictoriaMs = 0;      // Tiempo desde que se ganó (anima la entrada por la puerta)
let tiempoMuerteMs = 0;        // Tiempo desde que murió un personaje (anima el humo)
let resultado = null;          // Datos de la partida ganada: { tiempoMs, gemas, calificacion }

let imgInicio, fuente_juego;
let lienzo;                    // Canvas de p5 (se escala con CSS para llenar la ventana)
let imgMapaNiveles;            // Árbol de niveles (pantalla "mapa")

function preload() {
  imgInicio = loadImage("Resources/images/startgame.png");
  imgMapaNiveles = loadImage("Resources/images/niveles_mapa.png"); // Generado: herramientas/preparar_mapa.py
  cargarFondosNiveles();
  fuente_juego = loadFont("Resources/fonts/space.ttf");
  cargarSprites();
}

function setup() {
  // Lienzo del tamaño exacto del mapa
  lienzo = createCanvas(CONFIG.ANCHO, CONFIG.ALTO, WEBGL);
  ajustarTamanoLienzo();

  // Compilar los shaders cargados en las variables de texto
  shaderLiquido = createShader(vsPiscina, fsPiscina);
  shaderViento = createShader(vsPiscina, fsViento);
  textureMode(NORMAL); // Coordenadas de textura 0..1 en vertex() (las usa el shader de las piscinas)

  engine = Engine.create();
  world = engine.world;

  // Los eventos se registran una sola vez: sobreviven a los reinicios del nivel
  registrarEventosColision(engine);

  construirNivel(listaNiveles()[indiceNivel]);

  iniciarAudio();

  // Si la ventana pierde el foco en plena partida, se pausa sola
  window.addEventListener("blur", () => {
    if (estadoPantalla === "juego") pausarJuego();
  });
}


function draw() {
  background(40);

  // NOTA EN WEBGL: el origen (0,0) está en el centro.
  // Los menús se dibujan desde el centro; el juego se traslada a la esquina superior izquierda.

  if (estadoPantalla === "inicio") {
    pantalla_inicio();
  } else if (estadoPantalla === "mapa") {
    pantalla_mapa();
  } else if (estadoPantalla === "juego") {
    actualizarJuego();
    actualizarParticulas(min(deltaTime, CONFIG.MAX_DELTA_MS));
    dibujarEscenaJuego();
  } else if (estadoPantalla === "muerte") {
    // La física se detiene; el humo sigue y después aparece el game over
    tiempoMuerteMs += deltaTime;
    actualizarParticulas(min(deltaTime, CONFIG.MAX_DELTA_MS));
    dibujarEscenaJuego();
    if (tiempoMuerteMs >= CONFIG.ANIMACION_MUERTE_MS) {
      estadoPantalla = "gameover";
      reproducirMusica("gameover", false);
    }
  } else if (estadoPantalla === "pausa") {
    dibujarEscenaJuego(); // Todo congelado: ni física, ni reloj, ni partículas
    pantalla_pausa();
  } else if (estadoPantalla === "gameover") {
    dibujarEscenaJuego(); // Última imagen de la partida, congelada de fondo
    pantalla_reinicio();
  } else if (estadoPantalla === "victoria") {
    tiempoVictoriaMs += deltaTime;
    actualizarParticulas(min(deltaTime, CONFIG.MAX_DELTA_MS));
    dibujarEscenaJuego();
    if (tiempoVictoriaMs >= CONFIG.ENTRADA_VICTORIA_MS) pantalla_victoria();
  }
}


  // ==========================================
  //  BUCLE DE JUEGO (paso de física fijo)
  // ==========================================

// Simula los pasos de física que correspondan al tiempo real transcurrido.
// Así el juego va a la misma velocidad a 30, 60 o 144 FPS.
function actualizarJuego() {
  acumuladorFisica += min(deltaTime, CONFIG.MAX_DELTA_MS);

  let pasos = 0;
  while (acumuladorFisica >= CONFIG.PASO_FISICA_MS && pasos < CONFIG.MAX_PASOS_POR_FRAME) {
    pasoDeJuego(CONFIG.PASO_FISICA_MS);
    acumuladorFisica -= CONFIG.PASO_FISICA_MS;
    pasos++;

    if (estadoPantalla !== "juego") break; // Murió alguien o ganaron: no seguir simulando
  }

  // Si el equipo va demasiado lento, descartamos el atraso en vez de acumularlo
  if (pasos === CONFIG.MAX_PASOS_POR_FRAME) acumuladorFisica = 0;
}

function pasoDeJuego(dt) {
  for (let p of personajes) p.antesDeFisica(dt);
  for (let caja of listaCajas) caja.antesDeFisica();

  Engine.update(engine, dt);

  for (let p of personajes) p.despuesDeFisica();

  for (let pal of listaPalancas) pal.actualizar();
  for (let plat of listaPlataformas) plat.actualizar();
  for (let pen of listaPendulos) pen.actualizar(dt);
  for (let v of listaVentiladores) v.actualizar(dt);
  for (let puerta of listaPuertas) puerta.actualizar();
  for (let gema of listaGemas) gema.actualizar(dt);

  tiempoJuego += dt / 1000;
  tiempoPartidaMs += dt;

  comprobarVictoria(dt);

  // Los cambios de pantalla se aplican fuera de los eventos de colisión
  if (estadoPendiente) {
    estadoPantalla = estadoPendiente;
    estadoPendiente = null;
  }
}

// Llamado por las entidades (ej: una piscina) cuando un personaje muere:
// se convierte en humo y, al terminar la animación, aparece el game over
function personajeMuere(personaje) {
  if (personaje.muerto) return;
  personaje.muerto = true;
  emitirHumo(personaje.cuerpo.position.x, personaje.cuerpo.bounds.max.y, personaje.colorBrillo);
  detenerMusica();
  reproducirSonido("muerte");
  tiempoMuerteMs = 0;
  estadoPendiente = "muerte";
}

// Se gana cuando cada personaje lleva un momento frente a su puerta, los dos a la vez
function comprobarVictoria(dt) {
  if (estadoPantalla !== "juego") return; // Ya ganaron (o murieron): no registrar dos veces

  if (listaPuertas.length > 0 && listaPuertas.every(p => p.ocupada)) {
    tiempoEnPuertasMs += dt;
  } else {
    tiempoEnPuertasMs = 0;
  }

  if (tiempoEnPuertasMs >= CONFIG.ESPERA_VICTORIA_MS && !estadoPendiente) {
    let gemas = contarGemas();
    resultado = {
      tiempoMs: tiempoPartidaMs,
      gemas: gemas,
      calificacion: calificarPartida(tiempoPartidaMs, nivelActual.tiempoObjetivoS * 1000,
                                     gemas.recogidas, gemas.total)
    };
    resultado.mejora = registrarResultado(nivelActual.id, resultado);
    tiempoVictoriaMs = 0;
    estadoPendiente = "victoria";
    reproducirMusica("victoria", false);
  }
}

// Calificación al estilo del original: A si se cumple el tiempo objetivo y se
// recogen todas las gemas, B si se cumple solo una de las dos, C si ninguna.
function calificarPartida(tiempoMs, objetivoMs, gemasRecogidas, totalGemas) {
  let cumplidos = 0;
  if (tiempoMs <= objetivoMs) cumplidos++;
  if (gemasRecogidas >= totalGemas) cumplidos++;
  return ['C', 'B', 'A'][cumplidos];
}

// Empieza el nivel de la posición `indice` en listaNiveles()
function jugarNivel(indice) {
  indiceNivel = indice;
  iniciarPartida();
}

// Empieza (o reinicia) el nivel indiceNivel desde cero
function iniciarPartida() {
  construirNivel(listaNiveles()[indiceNivel]);
  tiempoPartidaMs = 0;
  tiempoEnPuertasMs = 0;
  resultado = null;
  limpiarParticulas();
  acumuladorFisica = 0;
  estadoPendiente = null;
  estadoPantalla = "juego";
  reanudarAudio();
  reproducirMusica("musica");
}

function pausarJuego() {
  estadoPantalla = "pausa";
  pausarAudio();
}

function continuarJuego() {
  estadoPantalla = "juego";
  acumuladorFisica = 0; // Que el tiempo en pausa no se simule de golpe
  reanudarAudio();
}

function juegoEnPausa() {
  return estadoPantalla === "pausa";
}

// El canvas se dibuja siempre a 1019x769 y el CSS lo escala para llenar la ventana
// sin deformarlo. p5 corrige mouseX/mouseY según ese escalado.
function ajustarTamanoLienzo() {
  let escala = min(windowWidth / CONFIG.ANCHO, windowHeight / CONFIG.ALTO);
  lienzo.style("width", floor(CONFIG.ANCHO * escala) + "px");
  lienzo.style("height", floor(CONFIG.ALTO * escala) + "px");
}

function windowResized() {
  ajustarTamanoLienzo();
}

// Salir de una partida (o del mapa) hacia otra pantalla de menú: sin música de
// nivel, con el audio reanudado (la pausa lo suspende) y el cursor normal
function cambiarAPantallaMenu(estado) {
  detenerMusica();
  reanudarAudio();
  cursor(ARROW);
  estadoPantalla = estado;
}

function irAlMenu() {
  cerrarControles();
  cambiarAPantallaMenu("inicio");
}

function irAlMapa() {
  alEntrarAlMapa();
  cambiarAPantallaMenu("mapa");
}

// Pantallas que dibujan el HUD (y por tanto el altavoz clicable)
function pantallaConHUD() {
  return estadoPantalla !== "inicio" && estadoPantalla !== "mapa";
}


  // ==========================================
  //  ENTRADA
  // ==========================================

function mousePressed() {
  desbloquearAudio();

  if (estadoPantalla === "juego" && clicEnBotonAmarillo(mouseX, mouseY)) {
    pausarJuego(); // Llama a la misma función que la tecla P o ESC
    return; // Interrumpe para que no evalúe otros clics falsos
  }

  // Ajustamos el cursor al centro debido al canvas WEBGL
  let mX = mouseX - width / 2;
  let mY = mouseY - height / 2;

  // El altavoz del HUD silencia en cualquier pantalla del juego que lo muestre
  if (pantallaConHUD() && clicEnAltavoz(mouseX, mouseY)) {
    alternarSilencio();
    return;
  }

  // Botones de menú de la pantalla actual (pausa, game over, victoria, mapa)
  let boton = botonBajo(botonesPantalla(), mX, mY);
  if (boton) {
    boton.accion();
    return;
  }

  if (estadoPantalla === "mapa") {
    // Los nodos del mapa están en coordenadas del lienzo (esquina superior izquierda)
    jugarNodoMapa(nodoMapaBajo(mouseX, mouseY));
  }
}

function mouseMoved() {
  if (estadoPantalla === "mapa") seleccionarNodoConRaton();
}

function pantallaVictoriaVisible() {
  return estadoPantalla === "victoria" && tiempoVictoriaMs >= CONFIG.ENTRADA_VICTORIA_MS;
}

function keyPressed() {
  desbloquearAudio();

  if (keyCode === CONFIG.TECLA_DEPURACION) {
    alternarDepuracion();
    return false; // Evita la acción por defecto del navegador para F2
  }
  if (keyCode === CONFIG.TECLA_SILENCIO) {
    alternarSilencio();
    return;
  }

  let teclaPausa = (keyCode === CONFIG.TECLA_PAUSA || keyCode === ESCAPE);
  if (estadoPantalla === "juego") {
    if (teclaPausa) pausarJuego();
    else for (let p of personajes) p.revisarSalto(keyCode);
  } else if (estadoPantalla === "pausa") {
    if (teclaPausa) continuarJuego();
    else if (key === 'r' || key === 'R') iniciarPartida();
  } else if (estadoPantalla === "gameover" || pantallaVictoriaVisible()) {
    let siguiente = pantallaVictoriaVisible() ? indiceSiguienteNivel() : -1;
    if (key === 'r' || key === 'R') {
      iniciarPartida();
    } else if ((key === 'n' || key === 'N') && siguiente >= 0) {
      jugarNivel(siguiente);
    } else if (keyCode === ESCAPE) {
      irAlMapa();
    }
  } else if (estadoPantalla === "mapa") {
    if (keyCode === ESCAPE) irAlMenu();
    else teclaEnMapa();
  } else if (estadoPantalla === "inicio") {
    teclaEnInicio();
  }
}


  // ==========================================
  //  PANTALLA JUEGO
  // ==========================================

function dibujarEscenaJuego() {
 // Evaluamos si el mouse está sobre el botón amarillo o sobre el altavoz
  if (clicEnBotonAmarillo(mouseX, mouseY) || clicEnAltavoz(mouseX, mouseY)) {
    cursor(HAND); // Cambia el cursor a la mano de selección
  } else {
    cursor(ARROW); // Vuelve al cursor normal si se sale
  }  
  push();
  translate(-width / 2, -height / 2);
  dibujarJuego();
  dibujarHUD();
  if (modoDepuracion) dibujarDepuracion();
  pop();
}

// Solo dibuja: toda la lógica está en pasoDeJuego()
function dibujarJuego() {
  noStroke();

  // Sombra del escenario
  fill(0, 0, 0, 100);
  for (let p of paredesYSuelos) {
    push(); translate(4, 4); dibujarCuerpo(p); pop();
  }

  // Escenario (queda tapado por el fondo; útil si se quita la imagen)
  fill(255, 127, 39);
  for (let p of paredesYSuelos) dibujarCuerpo(p);

  image(imgFondo, 0, 0);

  // Corrientes de viento: detrás de gemas y personajes
  for (let v of listaVentiladores) v.dibujar();
  resetShader();

  for (let bot of listaBotones) bot.dibujar();
  for (let pal of listaPalancas) pal.dibujar();
  for (let plat of listaPlataformas) plat.dibujar();
  for (let pen of listaPendulos) pen.dibujar();
  for (let puerta of listaPuertas) puerta.dibujar();
  for (let gema of listaGemas) gema.dibujar();
  for (let caja of listaCajas) caja.dibujar();

  // Shaders de Piscinas y Personajes
  for (let pisc of piscinas) pisc.dibujar();
  resetShader();

  // Al ganar, los personajes entran por su puerta
  for (let p of personajes) {
    if (estadoPantalla === "victoria") p.dibujarGanando(tiempoVictoriaMs);
    else p.dibujar();
  }
  dibujarParticulas();
}
