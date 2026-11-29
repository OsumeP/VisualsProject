"""
Prepara el arte del nivel 3 (Forest Temple) a partir de la captura original
Resources/images/nivel3.png (que no se modifica):

  * Resources/images/backgame_level3.png: el fondo sin lo que ahora se dibuja por código:
    los dígitos del reloj (los dibuja el HUD), los dos personajes, las 22 gemas y las dos
    columnas de luz de los ventiladores (el viento se dibujará animado). Las rejillas de los
    ventiladores y las luciérnagas se quedan.

Los huecos se rellenan copiando la pared de ladrillo desplazada un periodo del patrón
(los ladrillos se repiten cada 40 px en horizontal y cada 42 px en vertical). Los dígitos
del reloj se tapan con la madera del marco del nivel 1 (backgame.png, ya limpio), que es
el mismo marco corrido 1 px.

Uso (desde la carpeta del sketch):
    python herramientas/preparar_nivel3.py
"""
import os

import numpy as np
from PIL import Image
from numpy.lib.stride_tricks import sliding_window_view

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGENES = os.path.join(RAIZ, 'Resources', 'images')

ORIGEN = os.path.join(IMAGENES, 'nivel3.png')
FONDO = os.path.join(IMAGENES, 'backgame_level3.png')
FONDO_NIVEL1 = os.path.join(IMAGENES, 'backgame.png')   # Marco del reloj sin dígitos

# Desplazamientos (dx, dy) de donde se copia la pared, en orden de preferencia
DERECHA = [(40, 0), (80, 0), (-40, 0), (-80, 0)]
IZQUIERDA = [(-40, 0), (-80, 0), (40, 0), (80, 0)]
VERTICAL = [(0, -42), (0, -84), (40, 0), (-40, 0)]
# Columnas de viento: ocupan toda la altura, así que se copia de la pared de al lado
# (dos ladrillos más allá) y, a la altura de las plataformas superiores, en diagonal
# (siempre a 80 px: más lejos cambia el sombreado de la pared y se notan los parches)
COLUMNA_IZQ = [(80, 0), (80, 42), (80, -42), (80, 84), (80, -84), (120, 0)]
COLUMNA_DER = [(-80, 0), (-80, 42), (-80, -42), (-80, 84), (-80, -84), (-120, 0)]

MARGEN_GEMA = 9


# Gemas cuya punta toca una piscina (rectángulo del color, como en BORRAR)
GEMAS_SOBRE_PISCINA = [
    (286, 310, 311, 332), (698, 311, 726, 333),
    (211, 540, 239, 562), (287, 540, 315, 563), (697, 539, 721, 561), (773, 539, 798, 561),
    (210, 692, 234, 714), (286, 692, 311, 714), (698, 693, 726, 715), (800, 692, 829, 715),
]
ALTO_ORILLA = 9   # Filas de abajo de la gema que caen sobre la superficie ondulada


def gema(x0, y0, x1, y1, desplazamientos):
    """Zona a borrar de una gema a partir del rectángulo de su color (más contorno y brillo).

    Si su punta toca una piscina (GEMAS_SOBRE_PISCINA), las ALTO_ORILLA filas de abajo no
    van aquí: las rellena parchar_orillas(), porque copiar la superficie de al lado no
    empata (las ondas se repiten cada ~77 px, casi lo mismo que separa las gemas)."""
    abajo = y1 - ALTO_ORILLA if (x0, y0, x1, y1) in GEMAS_SOBRE_PISCINA else y1 + 2
    return [((x0 - MARGEN_GEMA, y0 - MARGEN_GEMA, x1 + MARGEN_GEMA, abajo), desplazamientos)]


def orilla(x0, y0, x1, y1):
    """Franja de la superficie de la piscina bajo una gema."""
    return (x0 - MARGEN_GEMA, y1 - ALTO_ORILLA + 1, x1 + MARGEN_GEMA, y1 + 2)


# Zonas a borrar del fondo: ([xIni, yIni, xFin, yFin] inclusive, desplazamientos)
BORRAR = [
    # Columnas de luz de los ventiladores (de la rejilla al techo)
    # (la luciérnaga que estaba medio dentro de la columna izquierda también se borra:
    # quedaría cortada y el viento la taparía de todos modos)
    ((36, 31, 108, 184), COLUMNA_IZQ),
    ((36, 185, 94, 245), COLUMNA_IZQ),    # (más angosta: a la derecha brilla una luciérnaga)
    ((36, 246, 108, 350), COLUMNA_IZQ),
    ((108, 292, 142, 350), COLUMNA_IZQ),  # Resto del brillo de esa luciérnaga
    ((903, 31, 977, 100), COLUMNA_DER),   # Resplandor de arriba, más ancho
    ((916, 101, 977, 350), COLUMNA_DER),  # (más angosta: a la izquierda brilla una luciérnaga)

    # Personajes de la captura
    ((40, 645, 99, 717), VERTICAL),       # Fireboy
    ((913, 650, 971, 717), VERTICAL),     # Watergirl

    # Gemas fuera de las columnas: color de la gema en la captura + MARGEN_GEMA (contorno
    # oscuro y brillo); por abajo llegan hasta la punta, que toca la superficie de las piscinas
    *gema(313, 56, 341, 79, DERECHA),              # Azul, arriba a la izquierda
    *gema(671, 55, 696, 79, DERECHA),              # Roja, arriba a la derecha
    *gema(389, 233, 418, 257, IZQUIERDA),          # Azul, junto al rombo
    *gema(595, 233, 619, 258, DERECHA),            # Roja, junto al rombo
    *gema(286, 310, 311, 332, DERECHA),            # Roja, sobre la lava pequeña
    *gema(698, 311, 726, 333, IZQUIERDA),          # Azul, sobre el agua pequeña
    *gema(211, 540, 239, 562, DERECHA),            # Azules sobre el agua del segundo piso
    *gema(287, 540, 315, 563, IZQUIERDA),
    *gema(697, 539, 721, 561, DERECHA),            # Rojas sobre la lava del segundo piso
    *gema(773, 539, 798, 561, IZQUIERDA),
    *gema(363, 641, 387, 667, IZQUIERDA),          # Roja, junto al montículo
    *gema(621, 642, 650, 666, DERECHA),            # Azul, junto al montículo
    *gema(210, 692, 234, 714, DERECHA),            # Rojas sobre la lava de abajo
    *gema(286, 692, 311, 714, IZQUIERDA),
    *gema(698, 693, 726, 715, DERECHA),            # Azules sobre el agua de abajo
    *gema(800, 692, 829, 715, IZQUIERDA),
]

ORILLAS = [orilla(*g) for g in GEMAS_SOBRE_PISCINA]
# Filas de la punta de las gemas (= borde de la superficie) en cada piso
FILAS_SUPERFICIE = [332, 562, 714]
FLANCO = 6        # Columnas a cada lado de la franja con las que se busca dónde empata

# Zonas que no son pared de ladrillo: nunca se copia desde ahí
PROTEGER = [
    (126, 96, 470, 140),    # Plataforma superior izquierda
    (540, 96, 888, 140),    # Plataforma superior derecha
    (228, 130, 270, 470),   # Paredes verticales
    (743, 130, 785, 470),
    (92, 190, 145, 240),    # Luciérnagas (con su resplandor)
    (680, 220, 730, 270),
    (860, 238, 915, 292),
    (30, 335, 175, 420),    # Repisas de los ventiladores (con sus plantas)
    (840, 335, 985, 420),
]

# Reloj: rectángulo de la madera que se copia de backgame.png (el mismo marco, corrido
# DESPLAZAMIENTO_RELOJ px) y ancho del borde en el que se mezclan las dos imágenes
ZONA_RELOJ = (452, 0, 553, 30)
DESPLAZAMIENTO_RELOJ = -1
BORDE_RELOJ = 5


def mascara_borrado(alto, ancho):
    m = np.zeros((alto, ancho), bool)
    for (x0, y0, x1, y1), _ in BORRAR:
        m[y0:y1 + 1, x0:x1 + 1] = True
    return m


def mascara_protegida(alto, ancho):
    m = np.zeros((alto, ancho), bool)
    for x0, y0, x1, y1 in PROTEGER:
        m[y0:y1 + 1, x0:x1 + 1] = True
    return m


def rellenar(img, borrado, protegido):
    """Cada píxel borrado toma el de la pared desplazada que no esté borrado ni protegido."""
    salida = img.copy()
    alto, ancho = borrado.shape
    prohibido = borrado | protegido
    sin_origen = 0
    for (x0, y0, x1, y1), desplazamientos in BORRAR:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                for dx, dy in desplazamientos:
                    xo, yo = x + dx, y + dy
                    if 0 <= xo < ancho and 0 <= yo < alto and not prohibido[yo, xo]:
                        salida[y, x] = img[yo, xo]
                        break
                else:
                    sin_origen += 1
    if sin_origen:
        print(f'Aviso: {sin_origen} píxeles sin pared de donde copiar')
    return salida


def parchar_orillas(img, prohibido):
    """Cada franja de superficie se copia del lugar de la imagen (en cualquier piscina) donde
    mejor empatan sus flancos: las columnas a ambos lados y las filas de líquido de abajo."""
    salida = img.copy()
    f = img.astype(float)
    alto, ancho = prohibido.shape
    for x0, y0, x1, y1 in ORILLAS:
        # Ventana = franja + flancos; la franja misma no cuenta para comparar
        vx0, vx1, vy1 = x0 - FLANCO, x1 + FLANCO, y1 + 3
        ventana = f[y0:vy1 + 1, vx0:vx1 + 1]
        peso = np.ones(ventana.shape[:2])
        peso[:y1 - y0 + 1, FLANCO:FLANCO + x1 - x0 + 1] = 0
        alto_v, ancho_v = vy1 - y0 + 1, vx1 - vx0 + 1
        mejor = None
        # Solo se busca a la altura de las superficies de las piscinas
        for oy in sorted({r + k - (y1 - y0) for r in FILAS_SUPERFICIE for k in range(-3, 4)}):
            cand = sliding_window_view(f[oy:oy + alto_v], (alto_v, ancho_v, 3))[0, :, 0]
            d = ((((cand - ventana) ** 2).sum(axis=-1)) * peso).sum(axis=(1, 2))
            libre = ~sliding_window_view(prohibido[oy:oy + alto_v], (alto_v, ancho_v))[0].any(axis=(1, 2))
            if oy == y0:
                libre[vx0] = False
            d[~libre] = np.inf
            ox = int(np.argmin(d))
            if mejor is None or d[ox] < mejor[0]:
                mejor = (d[ox], ox, oy)
        _, ox, oy = mejor
        sx, sy = ox + FLANCO, oy
        salida[y0:y1 + 1, x0:x1 + 1] = img[sy:sy + y1 - y0 + 1, sx:sx + x1 - x0 + 1]
    return salida


def borrar_reloj(img, nivel1):
    """Tapa los dígitos con la madera del marco del nivel 1, que ya no los tiene.

    Se copia el rectángulo entero (copiar solo los píxeles de los dígitos deja su contorno
    marcado, porque la veta de la madera no coincide). El tono se iguala con la diferencia
    media en el borde y el borde se funde gradualmente con la imagen original."""
    x0, y0, x1, y1 = ZONA_RELOJ
    zona = img[y0:y1 + 1, x0:x1 + 1].astype(float)
    parche = nivel1[y0:y1 + 1, x0 + DESPLAZAMIENTO_RELOJ:x1 + 1 + DESPLAZAMIENTO_RELOJ].astype(float)

    # Peso del parche: 1 en el centro, baja a 0 en los bordes laterales e inferior
    # (el borde superior es el de la imagen)
    alto, ancho = zona.shape[:2]
    xs = np.arange(ancho)
    ys = np.arange(alto)
    peso_x = np.clip(np.minimum(xs, ancho - 1 - xs) / BORDE_RELOJ, 0, 1)
    peso_y = np.clip((alto - 1 - ys) / BORDE_RELOJ, 0, 1)
    peso = (peso_y[:, None] * peso_x[None, :])[..., None]

    borde = (peso[..., 0] < 1)
    ajuste = (zona[borde] - parche[borde]).mean(axis=0)
    mezcla = peso * (parche + ajuste) + (1 - peso) * zona

    salida = img.copy()
    salida[y0:y1 + 1, x0:x1 + 1] = np.clip(mezcla, 0, 255).astype(np.uint8)
    return salida


def main():
    original = np.asarray(Image.open(ORIGEN).convert('RGB'))
    nivel1 = np.asarray(Image.open(FONDO_NIVEL1).convert('RGB'))
    alto, ancho = original.shape[:2]

    borrado = mascara_borrado(alto, ancho)
    for x0, y0, x1, y1 in ORILLAS:
        borrado[y0:y1 + 1, x0:x1 + 1] = True
    limpio = rellenar(original, borrado, mascara_protegida(alto, ancho))
    limpio = parchar_orillas(limpio, borrado)
    limpio = borrar_reloj(limpio, nivel1)

    Image.fromarray(limpio).save(FONDO)
    print(f'Fondo limpio: {FONDO} ({ancho}x{alto} px)')


if __name__ == '__main__':
    main()
