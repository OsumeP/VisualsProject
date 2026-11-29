// --- SHADER PARA EL MOVIMIENTO DEL LÍQUIDO ---
// Shader de Vértices (Pasa la geometría a la pantalla)

let shaderLiquido; // Variable global para guardar el shader compilado

// --- SHADER CORREGIDO PARA WEBGL EN p5.js ---

const vsPiscina = `
  precision highp float;
  attribute vec3 aPosition;
  attribute vec2 aTexCoord;
  varying vec2 vTexCoord;

  // Matrices automáticas que p5.js le envía al shader para calcular posiciones reales
  uniform mat4 uModelViewMatrix;
  uniform mat4 uProjectionMatrix;

  void main() {
    vTexCoord = aTexCoord;
    // Multiplicamos la posición por las matrices para que respete el translate() de JavaScript
    gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
  }
`;

const fsPiscina = `
  precision highp float;
  varying vec2 vTexCoord;

  uniform vec3 uColor;
  uniform float time; // Segundos de juego (tiempoJuego)

  void main() {
    vec2 uv = vTexCoord; // x: 0..1 a lo ancho; y: 0 en el borde superior, 1 en el fondo

    // Superficie ondulada: lo que queda por encima de la ola no se pinta
    float ola = 0.2 + 0.1 * sin(uv.x * 28.0 + time * 3.0)
                    + 0.05 * sin(uv.x * 61.0 - time * 4.3);
    if (uv.y < ola) discard;

    // Más claro arriba y más oscuro en el fondo
    float profundidad = (uv.y - ola) / (1.0 - ola);
    vec3 colorFinal = uColor * (1.15 - 0.45 * profundidad);

    // Brillo en la cresta de la ola
    float cresta = 1.0 - smoothstep(0.0, 0.12, uv.y - ola);
    colorFinal += vec3(0.35) * cresta;

    // Ondulación interna del líquido
    colorFinal += vec3(0.06) * sin(uv.x * 15.0 + time * 4.8)
                + vec3(0.04) * cos(uv.y * 15.0 + time * 3.6);

    gl_FragColor = vec4(colorFinal, 1.0);
  }
`;

// --- SHADER DE LAS CORRIENTES DE VIENTO (ventiladores) ---
// Se dibuja sobre un rectángulo con coordenadas de textura 0..1 (usa el mismo vsPiscina).
// Columna blanca translúcida con rayas que suben y un resplandor bajo el techo.

let shaderViento;

const fsViento = `
  precision highp float;
  varying vec2 vTexCoord;

  uniform float time;     // Segundos de juego (tiempoJuego): en pausa queda quieto
  uniform vec2 uTamano;   // Ancho y alto de la zona en píxeles

  float azar(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  // Ruido de valor suavizado
  float ruido(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(azar(i), azar(i + vec2(1.0, 0.0)), u.x),
               mix(azar(i + vec2(0.0, 1.0)), azar(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  void main() {
    vec2 px = vTexCoord * uTamano;   // Píxeles dentro de la zona (y = 0 en el techo)
    float x = vTexCoord.x;

    // Más densa en el centro, bordes suaves
    float perfil = smoothstep(0.02, 0.36, x) * smoothstep(0.98, 0.64, x);

    // Rayas verticales: ruido estirado a lo alto que se desplaza hacia arriba
    float rayas = 0.6 * ruido(vec2(px.x / 4.0, (px.y + time * 170.0) / 80.0))
                + 0.4 * ruido(vec2(px.x / 2.5 + 17.0, (px.y + time * 240.0) / 40.0));

    // Más tenue junto a la rejilla, más visible hacia arriba
    float altura = 1.0 - vTexCoord.y;
    float columna = perfil * (0.10 + 0.40 * rayas * rayas) * (0.55 + 0.45 * altura);

    // Resplandor bajo el techo, más ancho y que respira despacio
    float anchoNube = smoothstep(0.0, 0.3, x) * smoothstep(1.0, 0.7, x);
    float nube = exp(-pow(px.y / 65.0, 2.0)) * anchoNube
               * (0.42 + 0.14 * ruido(vec2(px.x / 18.0, time * 0.7)));

    float alfa = clamp(columna + nube, 0.0, 0.6);
    gl_FragColor = vec4(0.94, 0.96, 0.90, alfa);
  }
`;
