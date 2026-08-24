#!/usr/bin/env python3
"""Генерация иконок расширения / Extension icon generation.

Рисует изображение 1024x1024 и уменьшает его до нужных размеров.
Требуется Pillow:  pip install Pillow
Запуск из корня репозитория:  python3 tools/make-icons.py

Draws a 1024x1024 image and downscales it. Requires Pillow.
Run from the repository root.
"""

import os

from PIL import Image, ImageDraw

SIZES = (16, 32, 48, 128)
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir, 'icons')

CANVAS = 1024
BACKGROUND = (22, 22, 22, 255)
BRACKET = (255, 255, 255, 255)
PLAY = (255, 45, 45, 255)

INSET = 150      # отступ уголка от края
ARM = 230        # длина плеча уголка
STROKE = 64      # толщина плеча
RADIUS = 32      # скругление плеча


def draw_corner(draw, x, y, dx, dy):
    """Уголок «развернуть»: два плеча из точки (x, y) в направлении (dx, dy)."""
    horizontal = (x, y, x + dx * ARM, y + dy * STROKE)
    vertical = (x, y, x + dx * STROKE, y + dy * ARM)
    for box in (horizontal, vertical):
        x0, y0, x1, y1 = box
        draw.rounded_rectangle(
            (min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)),
            radius=RADIUS, fill=BRACKET)


def build():
    image = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    draw.rounded_rectangle((0, 0, CANVAS - 1, CANVAS - 1), radius=220, fill=BACKGROUND)

    near, far = INSET, CANVAS - INSET
    draw_corner(draw, near, near, +1, +1)   # верхний левый
    draw_corner(draw, far, near, -1, +1)    # верхний правый
    draw_corner(draw, near, far, +1, -1)    # нижний левый
    draw_corner(draw, far, far, -1, -1)     # нижний правый

    draw.polygon([(430, 366), (430, 658), (680, 512)], fill=PLAY)
    return image


def main():
    image = build()
    os.makedirs(OUT_DIR, exist_ok=True)
    for size in SIZES:
        path = os.path.join(OUT_DIR, 'icon%d.png' % size)
        image.resize((size, size), Image.LANCZOS).save(path, optimize=True)
        print('written', os.path.normpath(path))


if __name__ == '__main__':
    main()
