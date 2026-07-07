#!/usr/bin/env python3
"""Generate the creampie alert GIF — pastry filling with whipped cream."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw

WIDTH, HEIGHT = 320, 320
FRAMES = 24
OUTPUT = Path(__file__).resolve().parent.parent / "assets" / "creampie-alert.gif"

# Palette
BG = (255, 245, 248)
CRUST = (210, 150, 75)
CRUST_DARK = (170, 110, 50)
CRUST_LIGHT = (235, 185, 110)
CREAM = (255, 252, 245)
CREAM_SHADOW = (245, 235, 220)
CREAM_HIGHLIGHT = (255, 255, 255)
PLATE = (240, 235, 230)
PLATE_SHADOW = (210, 200, 195)
CAN = (220, 60, 90)
CAN_TOP = (255, 120, 140)
NOZZLE = (180, 180, 185)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def ease_out_cubic(t: float) -> float:
    return 1 - (1 - t) ** 3


def draw_plate(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = WIDTH // 2, HEIGHT - 58
    draw.ellipse((cx - 118, cy - 22, cx + 118, cy + 22), fill=PLATE_SHADOW)
    draw.ellipse((cx - 115, cy - 26, cx + 115, cy + 18), fill=PLATE)


def draw_crust(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = WIDTH // 2, HEIGHT - 95
    # Outer rim
    draw.pieslice((cx - 95, cy - 55, cx + 95, cy + 75), 200, 340, fill=CRUST_DARK)
    draw.pieslice((cx - 92, cy - 52, cx + 92, cy + 72), 202, 338, fill=CRUST)
    # Crimped edge highlights
    for angle in range(205, 335, 12):
        rad = math.radians(angle)
        x1 = cx + math.cos(rad) * 88
        y1 = cy + math.sin(rad) * 52
        x2 = cx + math.cos(rad) * 94
        y2 = cy + math.sin(rad) * 58
        draw.line((x1, y1, x2, y2), fill=CRUST_LIGHT, width=3)
    # Inner bowl
    draw.ellipse((cx - 72, cy - 8, cx + 72, cy + 48), fill=(195, 130, 60))


def cream_fill_height(progress: float) -> float:
    return ease_out_cubic(progress) * 52


def draw_cream(draw: ImageDraw.ImageDraw, progress: float) -> None:
    cx, cy = WIDTH // 2, HEIGHT - 95
    fill_h = cream_fill_height(progress)
    if fill_h < 1:
        return

    top_y = cy + 20 - fill_h
    bottom_y = cy + 18

    # Main cream mound
    draw.ellipse((cx - 68, top_y - 8, cx + 68, bottom_y + 10), fill=CREAM_SHADOW)
    draw.ellipse((cx - 66, top_y - 10, cx + 66, bottom_y + 6), fill=CREAM)

    # Swirl peaks as it fills
    if progress > 0.35:
        swirl = min(1.0, (progress - 0.35) / 0.65)
        peak_h = 14 * swirl
        draw.ellipse((cx - 22, top_y - peak_h - 6, cx + 22, top_y + 4), fill=CREAM)
        draw.ellipse((cx - 10, top_y - peak_h - 14, cx + 10, top_y - peak_h + 2), fill=CREAM_HIGHLIGHT)

    # Highlights
    draw.ellipse((cx - 40, top_y + 2, cx - 18, top_y + 14), fill=CREAM_HIGHLIGHT)
    if progress > 0.7:
        draw.ellipse((cx + 8, top_y - 6, cx + 28, top_y + 6), fill=CREAM_HIGHLIGHT)


def draw_dispenser(draw: ImageDraw.ImageDraw, progress: float, frame: int) -> None:
    cx = WIDTH // 2 + 55
    top = 28 + math.sin(frame * 0.4) * 2

    # Can body
    draw.rounded_rectangle((cx - 22, top, cx + 22, top + 78), radius=8, fill=CAN)
    draw.rectangle((cx - 22, top, cx + 22, top + 18), fill=CAN_TOP)
    draw.ellipse((cx - 22, top - 6, cx + 22, top + 10), fill=CAN_TOP)

    # Label stripe
    draw.rectangle((cx - 18, top + 30, cx + 18, top + 48), fill=(255, 220, 230))
    draw.text((cx - 14, top + 33), "CREAM", fill=CAN)

    # Nozzle
    draw.rectangle((cx - 6, top + 78, cx + 6, top + 92), fill=NOZZLE)
    draw.polygon([(cx - 8, top + 92), (cx + 8, top + 92), (cx, top + 102)], fill=NOZZLE)

    # Stream while filling
    if 0.05 < progress < 0.92:
        stream_top = top + 102
        pie_cx = WIDTH // 2
        pie_top = HEIGHT - 95 + 20 - cream_fill_height(progress)
        wobble = math.sin(frame * 0.8) * 3
        draw.polygon([
            (cx - 4 + wobble, stream_top),
            (cx + 4 + wobble, stream_top),
            (pie_cx + 18, pie_top + 8),
            (pie_cx + 8, pie_top + 8),
        ], fill=CREAM_HIGHLIGHT)


def draw_sparkles(draw: ImageDraw.ImageDraw, frame: int, progress: float) -> None:
    if progress < 0.85:
        return
    cx, cy = WIDTH // 2, HEIGHT - 130
    for i, (ox, oy) in enumerate([(-50, -20), (55, -15), (-30, -45), (40, -40)]):
        phase = (frame + i * 3) % 8
        if phase < 4:
            size = 3 + (phase % 2)
            x, y = cx + ox, cy + oy
            draw.line((x - size, y, x + size, y), fill=(255, 200, 220), width=2)
            draw.line((x, y - size, x, y + size), fill=(255, 200, 220), width=2)


def render_frame(frame: int) -> Image.Image:
    progress = frame / (FRAMES - 1)
    img = Image.new("RGB", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(img)

    draw_plate(draw)
    draw_crust(draw)
    draw_cream(draw, progress)
    draw_dispenser(draw, progress, frame)
    draw_sparkles(draw, frame, progress)

    return img


def main() -> None:
    frames = [render_frame(i) for i in range(FRAMES)]
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(
        OUTPUT,
        save_all=True,
        append_images=frames[1:],
        duration=110,
        loop=0,
        optimize=True,
    )
    print(f"Wrote {OUTPUT} ({len(frames)} frames)")


if __name__ == "__main__":
    main()