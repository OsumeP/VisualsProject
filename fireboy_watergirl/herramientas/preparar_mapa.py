"""
Prepara el fondo del mapa de niveles a partir del árbol original
Resources/images/niveles.png (que no se modifica):

  * Resources/images/niveles_mapa.png: el mismo árbol con dos cambios:
    - sin el borde amarillo pintado alrededor del primer nodo (el estado de cada nivel
      lo dibuja ahora mapa.js: disponible, completado o bloqueado);
    - con las gemas de los nodos que no tienen nivel oscurecidas, para que no parezcan
      jugables. Los nodos con nivel (NODOS_CON_NIVEL) se dejan tal cual.

El borde amarillo ocupa el lugar de la franja marrón que tienen los demás nodos entre la
gema y el contorno negro exterior: se recolorea a ese marrón conservando su sombreado.

Si se añade un nivel al árbol (arbolNiveles() en mapa.js), añadir aquí el centro de su
nodo y volver a ejecutar.

Uso (desde la carpeta del sketch):
    python herramientas/preparar_mapa.py
"""
import os

import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGENES = os.path.join(RAIZ, 'Resources', 'images')

ORIGEN = os.path.join(IMAGENES, 'niveles.png')
DESTINO = os.path.join(IMAGENES, 'niveles_mapa.png')

# Centros (x, y) de los nodos con nivel, en píxeles de niveles.png (los de mapa.js)
NODOS_CON_NIVEL = [(522, 699), (567, 621), (522, 545)]
RADIO_NODO = 30                 # Alrededor de cada centro no se oscurece nada

# Borde amarillo del primer nodo
CAJA_BORDE = (498, 671, 546, 722)   # x0, y0, x1, y1 (incluye el antialiasing)
MARRON_FRANJA = np.array([96, 74, 17], dtype=float)  # = fondo del mapa
BRILLO_FRANJA = 200.0               # Rojo del amarillo que pasa a ser marrón pleno

OSCURECER_GEMAS = 0.35              # Factor de brillo de las gemas sin nivel


def quitar_borde_amarillo(px):
    x0, y0, x1, y1 = CAJA_BORDE
    zona = px[y0:y1, x0:x1]
    r, g, b = zona[..., 0], zona[..., 1], zona[..., 2]
    # Amarillo (también mezclado con el negro del contorno en el antialiasing): más verde
    # y menos azul relativos que el marrón del fondo (G/R 0.77, B/R 0.18)
    amarillo = (r >= 30) & (g > 0.795 * r) & (b < 0.16 * r)
    factor = np.minimum(1.0, r / BRILLO_FRANJA)[..., None]
    zona[amarillo] = (MARRON_FRANJA * factor)[amarillo]
    return int(amarillo.sum())


def oscurecer_nodos_sin_nivel(px):
    alto, ancho = px.shape[:2]
    yy, xx = np.mgrid[0:alto, 0:ancho]
    conservar = np.zeros((alto, ancho), dtype=bool)
    for cx, cy in NODOS_CON_NIVEL:
        conservar |= (xx - cx) ** 2 + (yy - cy) ** 2 <= RADIO_NODO ** 2

    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    # Gemas: grises (canales parecidos) y no casi negras; el fondo y los caminos son marrones
    gris = (np.abs(r - g) < 14) & (np.abs(g - b) < 14) & (r > 35)
    gemas = gris & ~conservar
    px[gemas] *= OSCURECER_GEMAS
    return int(gemas.sum())


def main():
    imagen = Image.open(ORIGEN).convert('RGB')
    px = np.asarray(imagen, dtype=float).copy()

    n_borde = quitar_borde_amarillo(px)
    n_gemas = oscurecer_nodos_sin_nivel(px)

    Image.fromarray(np.clip(px + 0.5, 0, 255).astype(np.uint8)).save(DESTINO)
    print(f'{os.path.relpath(DESTINO, RAIZ)}: {n_borde} px de borde amarillo, '
          f'{n_gemas} px de gemas oscurecidas')


if __name__ == '__main__':
    main()
