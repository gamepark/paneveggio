"""
Draws the illustrations of the game options for the platform (app/public/options/*.webp + images.json),
from the images of the game:

    python scripts/prepare-option-images.py

The site shows them in tiles of 260 x 96 to 260 x 130 px, cropped to cover: the images are 1080 x 400 (2.7:1)
and everything that matters stays in the middle 800 px, the part a 2:1 tile keeps.
"""
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / 'app' / 'src' / 'images'
OUT = ROOT / 'app' / 'public' / 'options'
W, H = 1080, 400
SS = 2  # supersampling, for clean edges on rotated cards


def card(path, height):
    image = Image.open(IMAGES / path).convert('RGBA')
    width = round(image.width * height / image.height)
    image = image.resize((width, height), Image.LANCZOS)
    # Rounded corners, as printed (3 mm on 57 x 87 mm)
    mask = Image.new('L', image.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, width - 1, height - 1), radius=round(height * 3 / 87), fill=255)
    image.putalpha(mask)
    return image


def background():
    """The blurred workshop of the game, darkened so the cards stand out."""
    workshop = Image.open(IMAGES / 'workshop.webp').convert('RGB')
    scale = W * SS / workshop.width
    workshop = workshop.resize((W * SS, round(workshop.height * scale)), Image.LANCZOS)
    top = (workshop.height - H * SS) // 2
    workshop = workshop.crop((0, top, W * SS, top + H * SS)).convert('RGBA')
    shade = Image.new('RGBA', workshop.size, (20, 10, 2, 90))
    return Image.alpha_composite(workshop, shade)


def paste(canvas, image, center, angle=0, shadow=True, glow=None):
    """Pastes an image centred on `center` (in output pixels), rotated by `angle` degrees, with a drop shadow."""
    image = image.resize((image.width * SS, image.height * SS), Image.LANCZOS) if image.width * SS <= 2400 else image
    rotated = image.rotate(angle, resample=Image.BICUBIC, expand=True)
    x = round(center[0] * SS - rotated.width / 2)
    y = round(center[1] * SS - rotated.height / 2)
    alpha = rotated.getchannel('A')
    if glow:
        halo = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
        halo.paste(Image.new('RGBA', rotated.size, glow), (x, y), alpha.filter(ImageFilter.MaxFilter(1 + 6 * SS * 2)))
        halo = halo.filter(ImageFilter.GaussianBlur(10 * SS))
        canvas.alpha_composite(halo)
        canvas.alpha_composite(halo)
    if shadow:
        layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
        layer.paste(Image.new('RGBA', rotated.size, (10, 5, 0, 170)), (x + 4 * SS, y + 7 * SS), alpha)
        canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(7 * SS)))
    canvas.alpha_composite(rotated, (max(x, 0), max(y, 0)), (max(-x, 0), max(-y, 0)))


def fan(canvas, images, center, spread, step, radius_y=0.0, lift=None, glow_index=None):
    """A hand of cards fanned around `center`: `spread` degrees between two cards, `step` px between their centres."""
    n = len(images)
    order = [i for i in range(n) if i != glow_index] + ([glow_index] if glow_index is not None else [])
    for i in order:
        image = images[i]
        k = i - (n - 1) / 2
        angle = -k * spread
        x = center[0] + k * step
        y = center[1] + radius_y * k * k
        if lift and i in lift:
            y -= lift[i]
        paste(canvas, image, (x, y), angle, glow=(255, 214, 120, 255) if i == glow_index else None)


def arrow(canvas, points, width=14, head=34, color=(255, 248, 230, 255)):
    """A thick arrow along a polyline (output pixels), outlined in dark brown so it reads on any background."""
    pts = [(x * SS, y * SS) for x, y in points]
    (x1, y1), (x2, y2) = pts[-2], pts[-1]
    a = math.atan2(y2 - y1, x2 - x1)
    h = head * SS
    tip = (x2, y2)
    left = (x2 - h * math.cos(a) + h * 0.6 * math.sin(a), y2 - h * math.sin(a) - h * 0.6 * math.cos(a))
    right = (x2 - h * math.cos(a) - h * 0.6 * math.sin(a), y2 - h * math.sin(a) + h * 0.6 * math.cos(a))
    base = (x2 - h * 0.8 * math.cos(a), y2 - h * 0.8 * math.sin(a))
    body = pts[:-1] + [base]
    layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    outline = (40, 20, 5, 255)
    o = 4 * SS
    draw.line(body, fill=outline, width=width * SS + 2 * o, joint='curve')
    for p in body:
        r = (width * SS + 2 * o) / 2
        draw.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=outline)
    draw.polygon([tip, left, right], fill=outline, outline=outline, width=2 * o)
    draw.line(body, fill=color, width=width * SS, joint='curve')
    r = width * SS / 2
    draw.ellipse((body[0][0] - r, body[0][1] - r, body[0][0] + r, body[0][1] + r), fill=color)
    draw.polygon([tip, left, right], fill=color)
    shadow = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    shadow.paste(Image.new('RGBA', canvas.size, (0, 0, 0, 140)), (3 * SS, 5 * SS), layer.getchannel('A'))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(5 * SS)))
    canvas.alpha_composite(layer)


def curve(p0, p1, p2, steps=24):
    """A quadratic Bézier from p0 to p2, through control point p1."""
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / steps for i in range(steps + 1))]


def pile(canvas, center, count, height, angle=0):
    back = card('cards/back.webp', height)
    for i in range(count):
        paste(canvas, back, (center[0] - i * 1.5, center[1] - i * 3), angle + (i % 3 - 1) * 1.5, shadow=i == 0)


def save(canvas, name):
    image = canvas.resize((W, H), Image.LANCZOS).convert('RGB')
    image.save(OUT / f'{name}.webp', lossless=False, quality=90, method=6)
    return {'src': f'/options/{name}.webp', 'width': W, 'height': H}


STARTERS = ['crafting', 'relation', 'restoration', 'study', 'wood']
CARD_H = 270


def starter(name, height=CARD_H):
    return card(f'cards/starters/en/{name}.webp', height)


def character(number, height=CARD_H):
    return card(f'cards/characters/en/{number:02d}.webp', height)


def random_starting_decks():
    """A starting card dealt from the shuffled ones: backs fanned, one card turned up in front."""
    canvas = background()
    back = card('cards/back.webp', CARD_H - 30)
    fan(canvas, [back] * 4, (540, 210), 9, 95, radius_y=6)
    paste(canvas, starter('restoration', CARD_H), (555, 200), -7)
    return save(canvas, 'setup-random-starting-decks')


def choose_starting_deck():
    """The 5 starting cards side by side, the one chosen lifted and glowing."""
    canvas = background()
    images = [starter(name, CARD_H - 40) for name in STARTERS]
    fan(canvas, images, (540, 215), 5, 150, radius_y=5, lift={2: 25}, glow_index=2)
    return save(canvas, 'setup-choose-starting-deck')


def mulligan():
    """Cards in hand, some returned under the draw pile and as many drawn."""
    canvas = background()
    pile(canvas, (260, 205), 6, CARD_H - 40)
    hand = [character(n, CARD_H - 50) for n in (17, 33, 48, 5, 62, 24, 39)]
    fan(canvas, hand, (690, 215), 6, 55, radius_y=3, lift={1: 30, 4: 30})
    arrow(canvas, curve((520, 85), (440, 30), (355, 85)))
    arrow(canvas, curve((355, 330), (440, 385), (520, 325)))
    return save(canvas, 'setup-mulligan')


def draft():
    """Keep 1 card and pass the rest to the next player."""
    canvas = background()
    hand = [character(n, CARD_H - 50) for n in (20, 52, 8, 41, 66, 29)]
    fan(canvas, hand, (410, 215), 6, 55, radius_y=3, lift={2: 35}, glow_index=2)
    back = card('cards/back.webp', CARD_H - 70)
    fan(canvas, [back] * 5, (820, 210), 4, 14)
    arrow(canvas, curve((610, 200), (650, 200), (730, 200)))
    return save(canvas, 'setup-draft')


LEVELS = ['pianissimo', 'piano', 'forte', 'fortissimo']
DYNAMICS = ['pp', 'p', 'f', 'ff']


def level(index):
    """The title of the Stradivarius board, and the dynamics mark of the level (as on a score) beside it."""
    board = Image.open(IMAGES / 'boards' / 'solo' / f'{LEVELS[index]}-en.webp').convert('RGBA')
    # An empty piece of the board's parchment, stretched and blurred into the background
    canvas = board.crop((1220, 520, 1400, 700)).resize((W * SS, H * SS), Image.LANCZOS).filter(ImageFilter.GaussianBlur(8))
    # The title "Stradivarius": a name, the same in every language (the subtitle, in English, is left out)
    title = board.crop((1460, 440, 2300, 620))
    scale = 0.62 * SS
    title = title.resize((round(title.width * scale), round(title.height * scale)), Image.LANCZOS)
    mask = Image.new('L', title.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, title.width, title.height), radius=30 * SS, fill=255)
    title.putalpha(mask.filter(ImageFilter.GaussianBlur(10 * SS)))
    canvas.alpha_composite(title, (145 * SS, (H * SS - title.height) // 2))
    # The dynamics mark: bold italic serif, in the ink of the board
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype('C:/Windows/Fonts/timesbi.ttf', 230 * SS)
    text = DYNAMICS[index]
    box = draw.textbbox((0, 0), text, font=font)
    x = 822 * SS - (box[0] + box[2]) / 2
    y = 262 * SS - font.getmetrics()[0]
    draw.text((x, y), text, font=font, fill=(52, 36, 24, 255))
    # A frame of the board's dark wood, as around the parchments of the board
    frame = board.crop((0, 1600, 60, 2100)).resize((W * SS, H * SS)).filter(ImageFilter.GaussianBlur(2))
    mask = Image.new('L', canvas.size, 255)
    ImageDraw.Draw(mask).rounded_rectangle((14 * SS, 14 * SS, (W - 14) * SS, (H - 14) * SS), radius=18 * SS, fill=0)
    canvas.paste(frame, (0, 0), mask)
    return save(canvas, f'level-{LEVELS[index]}')


def main():
    images = {
        'option.setup.1': random_starting_decks(),
        'option.setup.2': choose_starting_deck(),
        'option.setup.3': mulligan(),
        'option.setup.4': draft(),
    }
    for index in range(len(LEVELS)):
        images[f'option.level.{index + 1}'] = level(index)
    (OUT / 'images.json').write_text(json.dumps(images, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
