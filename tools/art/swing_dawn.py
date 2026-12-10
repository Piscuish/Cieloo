"""
Escena final «07-columpio»: amanecer junto al lago, Cielo y Sergio de espaldas en un columpio.

Arte ORIGINAL procedural (pixkit). Genera en src/scenes/07-columpio/assets/:
  sky.png        cielo de amanecer con halo solar (960×320, la fila inferior es el horizonte)
  mountains.png  cordilleras lejana/media, colinas con bosque y orilla lejana (960×120)
  lake.png       lago con reflejos del cielo y de las montañas y camino de luz (960×72)
  hill.png       ladera cercana con hierba y flores (960×140)
  dawn.png/json  hoja de sprites: sol, nubes, árbol (tronco, rama, copas animadas),
                 columpio, pareja de espaldas por capas, flores, hierba, pétalos y pájaros.

Coordenadas del mundo (las usa scene.ts): horizonte y=0, sol en (SUN_X, -8),
cresta de la ladera ~y=58, asiento del columpio y=118, centro del columpio x=0.
"""
from __future__ import annotations

import math
import random
from pathlib import Path

import numpy as np

from pixkit import C, Layer, Sheet, darken, lighten, mix, dither_mask, dilate, shift

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src' / 'scenes' / '07-columpio' / 'assets'
REVIEW = ROOT.parent / '_refs_review'

W = 960
SUN_X = 480 + 6          # en coordenadas de imagen (x mundo = SUN_X - 480)
GOLD = C('#ffd27a')
GOLD_L = C('#ffeab0')
RIM = C('#ffcf7f')

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def bayer(h, w, ox=0, oy=0):
    yy, xx = np.mgrid[0:h, 0:w]
    return BAYER[(yy + oy) % 4, (xx + ox) % 4]


def pal_dither(field: np.ndarray, palette: list, ox=0, oy=0) -> np.ndarray:
    """field en [0, len-1] → imagen RGBA con tramado Bayer entre colores vecinos."""
    h, w = field.shape
    f = np.clip(field, 0, len(palette) - 1 - 1e-6)
    base = np.floor(f).astype(int)
    frac = f - base
    idx = base + (bayer(h, w, ox, oy) < frac)
    pal = np.array(palette, dtype=np.uint8)
    return pal[idx]


def noise1(x, seed=0, octaves=4):
    v, amp, freq = 0.0, 1.0, 1.0
    for o in range(octaves):
        v += amp * math.sin(x * 0.021 * freq + seed * 1.7 + o * 2.3) * math.cos(x * 0.013 * freq + seed + o * 0.7)
        amp *= 0.5
        freq *= 2.2
    return v


def rim_back(l: Layer, color=RIM, top=0.62, side=0.38, bottom=0.0) -> Layer:
    """Contraluz: el sol está delante de los personajes; los bordes se encienden."""
    m = l.mask()
    up = m & ~shift(m, 0, 1)        # sin vecino arriba
    lf = m & ~shift(m, 1, 0)
    rt = m & ~shift(m, -1, 0)
    a = l.a.astype(np.float32)
    col = np.array(color[:3], dtype=np.float32)
    for sel, k in ((lf | rt, side), (up, top)):
        a[sel, :3] = a[sel, :3] * (1 - k) + col * k
    if bottom:
        dn = m & ~shift(m, 0, -1)
        a[dn, :3] = a[dn, :3] * (1 - bottom) + col * bottom
    l.a = np.clip(a, 0, 255).astype(np.uint8)
    return l


def tint(l: Layer, color, k: float) -> Layer:
    m = l.mask()
    a = l.a.astype(np.float32)
    a[m, :3] = a[m, :3] * (1 - k) + np.array(color[:3], np.float32) * k
    l.a = a.astype(np.uint8)
    return l


# =============================================================== cielo

SKY_PAL = [C('#6f7fc8'), C('#8a86d0'), C('#a58fd3'), C('#c497cf'), C('#df9fc4'), C('#f0aab4'),
           C('#f8b8a4'), C('#fcc694'), C('#ffd48c'), C('#ffe0a0'), C('#ffecc0')]


def sky():
    h = 320
    yy, xx = np.mgrid[0:h, 0:W].astype(np.float32)
    t = (yy / (h - 1)) ** 1.35                     # 0 arriba, 1 horizonte
    d = np.hypot((xx - SUN_X) * 0.62, (yy - (h + 4)) * 1.0)
    halo = np.exp(-d / 85.0) * 0.55 + np.exp(-d / 26.0) * 0.5
    field = (t * 0.82 + halo * 0.9) * (len(SKY_PAL) - 1)
    # bandas suaves horizontales (cirros) muy tenues
    field += 0.25 * np.sin(yy * 0.19 + np.sin(xx * 0.011) * 2.0) * (t > 0.35)
    img = pal_dither(field, SKY_PAL)
    l = Layer(W, h)
    l.a = img
    return l


# =============================================================== sol y nubes

def sun_sprite():
    r = 11
    l = Layer(2 * r + 3, 2 * r + 3)
    c = r + 1
    for y in range(l.h):
        for x in range(l.w):
            d = math.hypot(x - c, y - c)
            if d <= r + 0.3:
                k = d / r
                col = C('#fff8e6') if k < 0.55 else (C('#fff0c4') if k < 0.8 else (C('#ffe39a') if k < 0.95 else C('#ffd27a')))
                l.px(x, y, col)
    return l, c, c


CLOUD_SIZES = [(150, 30), (96, 22), (64, 15), (122, 26), (190, 36), (78, 18), (44, 11)]


def cloud(w, h, seed):
    rng = random.Random(seed)
    l = Layer(w + 8, h + 8)
    yy, xx = np.mgrid[0:l.h, 0:l.w].astype(np.float32)
    m = np.zeros((l.h, l.w), bool)
    base = h * 0.72 + 3
    # cuerpo: hileras de bultos con alturas distintas (cima ondulada)
    n = max(5, w // 11)
    for i in range(n):
        u = (i + rng.uniform(-0.3, 0.3)) / (n - 1)
        cx = 4 + u * w
        bell = math.sin(u * math.pi) ** 0.7
        r = h * (0.18 + 0.42 * bell) * rng.uniform(0.75, 1.15)
        cy = base - r * rng.uniform(0.35, 0.75)
        m |= ((xx - cx) / (r * 1.35)) ** 2 + ((yy - cy) / r) ** 2 <= 1
    # base irregular y jirones finos a los lados
    for i in range(n * 2):
        cx = rng.uniform(0, w + 6)
        m |= ((xx - cx) / rng.uniform(5, 14)) ** 2 + ((yy - base - rng.uniform(-1, 1.5)) / rng.uniform(1.0, 2.2)) ** 2 <= 1
    for side in (-1, 1):
        cx = (w / 2) + side * (w / 2 - rng.uniform(0, 6))
        m |= ((xx - cx) / rng.uniform(10, 20)) ** 2 + ((yy - base - 1) / 1.2) ** 2 <= 1
    ys = np.where(m.any(axis=1))[0]
    top, bot = ys.min(), ys.max()
    k = (yy - top) / max(1, bot - top)
    pal = [C('#efe0f8'), C('#dcc6ee'), C('#c7ade0'), C('#d9a3c6'), C('#f3b3ad'), C('#ffcf9e')]
    field = 0.6 + k * 4.2 + 0.4 * np.sin(xx * 0.21 + yy * 0.3)
    img = pal_dither(field, pal, seed % 4, seed % 3)
    l.a[m] = img[m]
    under = m & ~shift(m, 0, -1)
    l.a[under] = np.array(C('#ffe3b4'), np.uint8)
    topm = m & ~shift(m, 0, 1)
    l.a[topm] = np.array(C('#f7eefc'), np.uint8)
    # extremos semitransparentes (jirones)
    edge = np.clip(np.minimum(xx, (l.w - 1) - xx) / 16.0, 0.35, 1.0)
    l.a[m, 3] = (255 * edge[m] * (dither_mask(l.w, l.h, 0.0)[m] | (edge[m] > 0.6) | ((xx[m] + yy[m]) % 2 == 0))).astype(np.uint8)
    l.a[m & (l.a[..., 3] == 0)] = 0
    return l


# =============================================================== montañas, lago y ladera

def mountains():
    h = 120
    l = Layer(W, h)
    xs = np.arange(W)

    def valley(x, depth, width):
        return depth * math.exp(-((x - SUN_X) / width) ** 2)

    def cap(x, hgt, floor_h, slope):
        # cerca del sol las cumbres bajan en V: el disco queda a la vista sobre el horizonte
        return min(hgt, floor_h + abs(x - SUN_X) * slope)

    far = [h - cap(x, 78 + 26 * noise1(x * 1.1, 3) - valley(x, 40, 150), 22, 0.55) for x in xs]
    mid = [h - cap(x, 50 + 16 * noise1(x * 1.6, 7) + 8 * abs(math.sin(x * 0.012)) - valley(x, 26, 110), 15, 0.42) for x in xs]
    near = [h - (20 + 6 * noise1(x * 2.6, 11) - valley(x, 6, 60)) for x in xs]
    yy = np.arange(h)[:, None]
    farA = np.array(far)[None, :]
    midA = np.array(mid)[None, :]
    nearA = np.array(near)[None, :]
    # cordillera lejana: rosa lavanda con bruma
    fpal = [C('#f3c2c8'), C('#e3b0c8'), C('#cfa1c6'), C('#bb93c3')]
    ff = np.clip((yy - farA) / 22.0, 0, 1) * 2.2 + 0.4
    fm = yy >= farA
    img = pal_dither(ff, fpal)
    l.a[fm] = img[fm]
    # cresta lejana iluminada
    crest = fm & ~np.vstack([np.zeros((1, W), bool), fm[:-1]])
    l.a[crest] = np.array(C('#ffd9c0'), np.uint8)
    # nieve/roca luminosa: vetas
    for x in range(0, W, 3):
        y0 = int(far[x])
        if 0 <= y0 < h - 4 and (x * 7) % 11 < 4:
            for k in range(2, 6):
                if y0 + k < h:
                    l.a[y0 + k, x] = np.array(C('#f6cbd0'), np.uint8)
    # cordillera media: lavanda/azul con borde dorado en el lado del sol
    mpal = [C('#b89acb'), C('#9c8cc4'), C('#8680bb'), C('#7473ad')]
    mf = np.clip((yy - midA) / 26.0, 0, 1) * 2.6 + 0.3
    mm = yy >= midA
    img = pal_dither(mf, mpal, 1, 2)
    l.a[mm] = img[mm]
    crest = mm & ~np.vstack([np.zeros((1, W), bool), mm[:-1]])
    for y, x in zip(*np.nonzero(crest)):
        k = math.exp(-abs(x - SUN_X) / 230)
        l.a[y, x] = np.array(mix(C('#c8a8d4'), C('#ffcf9a'), k), np.uint8)
        if y + 1 < h and k > 0.35:
            l.a[y + 1, x] = np.array(mix(C('#a993c8'), C('#f2b8a2'), k), np.uint8)
    # laderas con barrancos (líneas diagonales sutiles)
    for x in range(0, W, 7):
        y0 = int(mid[x]) + 3
        for k in range(0, 14):
            yy2, xx2 = y0 + k, x + k // 2
            if 0 <= yy2 < h and 0 <= xx2 < W and l.a[yy2, xx2, 3]:
                if (x // 7) % 3 == 0:
                    l.a[yy2, xx2] = np.array(C('#8f86bf'), np.uint8)
    # colinas cercanas con bosque (verde azulado en sombra, copas doradas)
    rng = random.Random(5)
    forest = Layer(W, h)
    nm = yy >= nearA
    npal = [C('#6f8f86'), C('#5d7c7d'), C('#4f6a74')]
    nf = np.clip((yy - nearA) / 14.0, 0, 1) * 1.9
    img = pal_dither(nf, npal, 2, 1)
    forest.a[nm] = img[nm]
    for _ in range(520):
        x = rng.randrange(W)
        base = int(near[x]) + rng.randint(0, 5)
        th = rng.randint(4, 9)
        dark = C('#4a6a6a') if rng.random() < 0.5 else C('#557a6c')
        for k in range(th):
            half = max(0, int((k / th) * 2.4))
            forest.rect(x - half, base - th + k, x + half, base - th + k, dark)
        lit = math.exp(-abs(x - SUN_X) / 300)
        forest.px(x, base - th, mix(C('#8fb08a'), C('#ffd49a'), lit))
        if rng.random() < 0.5:
            forest.px(x - 1, base - th + 2, mix(C('#7fa284'), C('#f2c48e'), lit * 0.8))
    l.blit_fast(forest)
    # orilla lejana: franja de juncos y luz al ras del agua
    l.rect(0, h - 2, W - 1, h - 1, C('#4b6670'))
    for x in range(W):
        if rng.random() < 0.35:
            l.px(x, h - 3, C('#5c7a72'))
        k = math.exp(-abs(x - SUN_X) / 120)
        if k > 0.2:
            l.px(x, h - 1, mix(C('#4b6670'), C('#ffd9a0'), k))
    return l


def lake(mount: Layer):
    h = 110
    l = Layer(W, h)
    yy, xx = np.mgrid[0:h, 0:W].astype(np.float32)
    t = yy / (h - 1)
    d = np.abs(xx - SUN_X)
    pal = [C('#ffe6b4'), C('#fcd096'), C('#f3b49c'), C('#dda0b4'), C('#b893c4'), C('#9389c4'), C('#7a7fbf'), C('#6974b4')]
    field = (t ** 0.8) * 6.6 + 0.2 - np.exp(-d / (40 + yy * 2.2)) * 2.4 * (1 - t * 0.4)
    # tramado en vetas horizontales (agua): umbral constante a lo largo de trazos de 2–9 px
    rs = np.random.default_rng(12)
    thr = np.zeros((h, W), np.float32)
    for y in range(h):
        x = 0
        while x < W:
            ln = int(rs.integers(2, 10))
            thr[y, x:x + ln] = rs.random()
            x += ln
    f = np.clip(field, 0, len(pal) - 1 - 1e-6)
    base = np.floor(f).astype(int)
    idx = base + (thr < (f - base))
    l.a = np.array(pal, dtype=np.uint8)[idx]
    # reflejo de las montañas: invertido, ondulado y oscurecido
    ref = Layer(W, h)
    for y in range(h):
        sy = mount.h - 1 - int(y * 0.9)
        if sy < 0:
            break
        off = int(round(math.sin(y * 1.3) * (1 + y * 0.04)))
        row = np.roll(mount.a[sy], off, axis=0).copy()
        mk = row[:, 3] > 0
        col = row[:, :3].astype(np.float32)
        col = col * 0.62 + np.array([70, 62, 120], np.float32) * 0.38
        alpha = 0.58 * (1 - y / h) + 0.12
        base = l.a[y, :, :3].astype(np.float32)
        out = base * (1 - alpha) + col * alpha
        l.a[y, mk, :3] = out[mk].astype(np.uint8)
    # camino de luz del sol (estático; el brillo animado se añade en tiempo de ejecución)
    rng = random.Random(9)
    for y in range(1, 70):
        half = 3 + y * 0.55
        for _ in range(int(2 + half * 0.5)):
            x = int(SUN_X + rng.gauss(0, half * 0.55))
            ln = rng.randint(2, 5 + y // 12)
            col = C('#fff3cf') if rng.random() < 0.45 else C('#ffd78e')
            for k in range(ln):
                if 0 <= x + k < W:
                    l.a[y, x + k] = np.array(col, np.uint8)
    l.a[:, :, 3] = 255
    return l


def hill():
    h = 140
    l = Layer(W, h)
    rng = random.Random(21)
    crest = []
    for x in range(W):
        cx = x - 480
        y = 6 + 4 * noise1(x * 1.8, 2) + 0.00018 * cx * cx
        crest.append(y)
    crestA = np.array(crest)[None, :]
    yy, xx = np.mgrid[0:h, 0:W].astype(np.float32)
    m = yy >= crestA
    pal = [C('#d8d07a'), C('#a8c068'), C('#80aa5c'), C('#689656'), C('#557f52'), C('#456a4c'), C('#395a46'), C('#2f4c40')]
    f = np.clip((yy - crestA) / 9.0, 0, 1) * 2.0 + np.clip((yy - crestA - 9) / 110.0, 0, 1) * 5.0
    f += 0.35 * np.sin(xx * 0.05 + yy * 0.11) * np.sin(xx * 0.013)
    img = pal_dither(f, pal, 0, 1)
    l.a[m] = img[m]
    # hierba: briznas con puntas doradas en la cresta (contraluz)
    for x in range(W):
        y0 = int(crest[x])
        if rng.random() < 0.8:
            hgt = rng.randint(1, 4)
            for k in range(hgt):
                c = C('#ffe29a') if k == hgt - 1 else C('#c9cf78')
                l.px(x + (1 if (k == hgt - 1 and rng.random() < 0.3) else 0), y0 - k, c)
    for _ in range(5200):
        x = rng.randrange(W)
        y = rng.randrange(h)
        if not m[y, x]:
            continue
        depth = (y - crest[x]) / h
        hgt = 1 + int(depth * 4 + rng.random() * 2)
        base = l.a[y, x].copy()
        lit = lighten(tuple(int(v) for v in base), 0.22)
        for k in range(hgt):
            if 0 <= y - k < h and m[y - k, x]:
                l.a[y - k, x] = np.array(lit if k == hgt - 1 else base, np.uint8)
    # flores silvestres esparcidas (más grandes cerca)
    cols = [C('#f3a5c4'), C('#ef618d'), C('#fff6ea'), C('#b9a2e8'), C('#ffd27a'), C('#ffb6a1')]
    for _ in range(900):
        x = rng.randrange(W)
        y = rng.randrange(h)
        if not m[y, x] or y - crest[x] < 4:
            continue
        depth = (y - crest[x]) / h
        c = cols[rng.randrange(len(cols))]
        if depth < 0.35 or rng.random() < 0.5:
            l.px(x, y, c)
            if depth > 0.2:
                l.px(x + 1, y, darken(c, 0.85))
        else:
            l.px(x, y, c); l.px(x - 1, y, darken(c, 0.85)); l.px(x + 1, y, darken(c, 0.85))
            l.px(x, y - 1, lighten(c, 0.35)); l.px(x, y + 1, C('#3e6a45'))
    # arbustos en la cresta a los lados
    for bx in (120, 205, 760, 845, 905, 40):
        by = int(crest[bx]) + 2
        b = Layer(W, h)
        for k in range(7):
            b.ellipse(bx + rng.randint(-9, 9), by - rng.randint(0, 6), rng.randint(4, 7), rng.randint(3, 5), C('#4f7a55'))
        b.rim(None, C('#3a5c48'), ldir=(0, -1), sdir=(0, 1))
        rim_back(b, C('#ffd89a'), 0.7, 0.3)
        for _ in range(6):
            b.px(bx + rng.randint(-10, 10), by - rng.randint(0, 8), C('#f7b8cf'))
        b.clip_to(b.mask())
        l.blit_fast(b)
    return l, crest


# =============================================================== árbol

BARK = C('#5d4040'); BARK_D = C('#3f2b31'); BARK_DD = C('#2c1e26'); BARK_H = C('#7c5a4c')
LEAF = [C('#2f5547'), C('#3d6a4f'), C('#4e7f53'), C('#699a58'), C('#8fb862'), C('#c9cf74')]
BLOSSOM = [C('#f7b8cf'), C('#ef8fb3'), C('#fff0f5')]


def trunk():
    w, h = 64, 440
    l = Layer(w, h)
    cx = 30
    for y in range(h):
        k = y / h                                    # 0 arriba
        half = 8 + 5 * k + (9 * (k - 0.9) / 0.1 if k > 0.9 else 0)
        off = int(round(math.sin(y * 0.018) * 2))
        l.rect(cx - half + off, y, cx + half + off, y, BARK)
    # raíces
    for dx, ln in ((-1, 18), (1, 15), (-1, 10), (1, 9)):
        pts = [(cx + dx * 6, h - 8), (cx + dx * (6 + ln * 0.6), h - 3), (cx + dx * (6 + ln), h - 1)]
        l.thick(pts, 4, BARK)
    m = l.mask()
    # corteza: grietas verticales y nudos
    rng = random.Random(3)
    for _ in range(60):
        x = rng.randint(cx - 10, cx + 10)
        y = rng.randint(0, h - 20)
        ln = rng.randint(6, 26)
        for k in range(ln):
            xx = x + int(round(math.sin((y + k) * 0.15) * 1))
            if 0 <= y + k < h and m[y + k, xx]:
                l.a[y + k, xx] = np.array(BARK_D, np.uint8)
    for _ in range(3):
        y = rng.randint(60, h - 80)
        x = cx + rng.randint(-4, 4)
        l.ellipse(x, y, 1.5, 2.5, BARK_D)
        l.px(x, y, BARK_DD)
        l.px(x - 1, y - 3, BARK_H); l.px(x + 1, y + 3, BARK_H)
    # volumen: lado izquierdo en sombra, derecho con luz del sol (contraluz dorado)
    for y in range(h):
        xs = np.nonzero(m[y])[0]
        if len(xs) == 0:
            continue
        x0, x1 = xs.min(), xs.max()
        for x in range(x0, x0 + max(2, (x1 - x0) // 3)):
            if l.a[y, x, 3]:
                l.a[y, x] = np.array(darken(tuple(int(v) for v in l.a[y, x]), 0.72), np.uint8)
        l.a[y, x1] = np.array(C('#f2bd78'), np.uint8)
        if x1 - 1 >= 0:
            l.a[y, x1 - 1] = np.array(C('#b5795a'), np.uint8)
    # musgo en la base
    for _ in range(40):
        x = rng.randint(cx - 14, cx + 14)
        y = rng.randint(h - 40, h - 2)
        if m[y, x]:
            l.px(x, y, C('#5f8a4f') if rng.random() < 0.6 else C('#7ba35a'))
    l.outline(C('#22161d'))
    return l, cx + 1, h - 1


def branch_center(x: float) -> float:
    """Eje de la rama respecto a su ancla (mismo perfil que layout.ts: llano a partir de x≈60)."""
    return -16 * math.exp(-x / 26.0) + math.sin(x * 0.011) * 1.0


def branch(length=560):
    h = 44
    l = Layer(length, h)
    cy = 30
    for x in range(length):
        k = x / length
        half = 7.5 - 4.2 * k + 4.0 * math.exp(-x / 20.0)
        y = cy + branch_center(x)
        l.rect(x, int(round(y - half)), x, int(round(y + half * 0.85)), BARK)
    # punta que se curva hacia arriba y ramitas con brotes
    for k in range(18):
        l.ellipse(length - 1 - k * 0.2, cy - k * 0.6, 2.2 - k * 0.08, 1.6, BARK)
    rng = random.Random(8)
    twigs = []
    for _ in range(12):
        x = rng.randint(70, length - 30)
        up = rng.random() < 0.65
        y0 = cy + branch_center(x) + (-3 if up else 3)
        tip = (x + rng.randint(5, 12), y0 + (-rng.randint(6, 11) if up else rng.randint(5, 9)))
        l.thick([(x, y0), tip], 2, BARK)
        twigs.append(tip)
    m = l.mask()
    for x in range(length):
        ys = np.nonzero(m[:, x])[0]
        if len(ys) == 0:
            continue
        y0, y1 = ys.min(), ys.max()
        l.a[y0, x] = np.array(C('#f6c47e'), np.uint8)
        if y0 + 1 <= y1:
            l.a[y0 + 1, x] = np.array(C('#a1704f'), np.uint8)
        for y in range(max(y0 + 2, y1 - 2), y1 + 1):
            l.a[y, x] = np.array(BARK_D, np.uint8)
        if (x * 7) % 23 < 2 and y1 - y0 > 6:
            yy = rng.randint(y0 + 3, y1 - 3)
            l.px(x, yy, BARK_DD); l.px(x + 1, yy, BARK_D)
    for tx, ty in twigs:
        for dx, dy in ((0, -1), (1, -1), (1, 0)):
            l.px(tx + dx, ty + dy, LEAF[3] if rng.random() < 0.6 else LEAF[4])
    l.outline(C('#22161d'))
    return l, 0, cy


def canopy_clump(seed, w, h, frame, frames=3):
    """Copa: racimos de hojas en contraluz (interior en sombra, bordes dorados) + flores rosas."""
    rng = random.Random(seed)
    l = Layer(w + 8, h + 12)
    clusters = []
    for _ in range(int(w * h / 46)):
        x = rng.uniform(6, w)
        y = rng.uniform(6, h)
        nx = (x - w / 2) / (w / 2)
        ny = (y - h / 2) / (h / 2)
        if nx * nx + (ny * 1.15) ** 2 > 1.0 + rng.uniform(-0.15, 0.1):
            continue
        clusters.append((x, y, rng.uniform(3.2, 6.2), rng.uniform(0, 6.28)))
    # frondas que cuelgan
    for _ in range(max(2, w // 30)):
        x = rng.uniform(w * 0.15, w * 0.9)
        ln = rng.randint(6, 14)
        for k in range(ln):
            clusters.append((x + math.sin(k * 0.6) * 0.8, h * 0.82 + k * 1.3, 2.3 - k * 0.08, rng.uniform(0, 6.28) + k * 0.4))
    clusters.sort(key=lambda c: c[1])
    ph = frame / frames * math.tau
    for x, y, r, p in clusters:
        nx = (x - w / 2) / (w / 2)
        ny = (y - h / 2) / (h / 2)
        edge = min(1.0, math.hypot(nx, ny))
        sway = math.sin(ph + p) * (0.4 + edge * 1.1) + (0.6 if y > h * 0.8 else 0) * math.sin(ph + p * 0.5)
        dx = int(round(sway))
        dy = int(round(math.sin(ph + p + 1.3) * 0.5 * edge))
        lum = 2.2 - ny * 1.1 - (1 - edge) * 0.9 + rng.uniform(-0.3, 0.3)
        i = int(max(0, min(len(LEAF) - 2, round(lum))))
        col = LEAF[i]
        l.ellipse(x + dx, y + dy, r, r * 0.78, col)
        l.ellipse(x + dx - r * 0.25, y + dy - r * 0.3, r * 0.45, r * 0.3, LEAF[min(len(LEAF) - 2, i + 1)])
        l.px(x + dx + r * 0.4, y + dy + r * 0.5, darken(col, 0.7))
    m = l.mask()
    # contraluz dorado en el borde superior y laterales
    rim_back(l, C('#ffd98c'), 0.8, 0.45)
    up2 = m & ~shift(m, 0, 2)
    a = l.a.astype(np.float32)
    a[up2 & ~(m & ~shift(m, 0, 1)), :3] = a[up2 & ~(m & ~shift(m, 0, 1)), :3] * 0.6 + np.array([200, 205, 120]) * 0.4
    l.a = a.astype(np.uint8)
    # flores rosas
    rng2 = random.Random(seed * 3 + 1)
    ys, xs = np.nonzero(m)
    for _ in range(int(len(xs) / 120)):
        i = rng2.randrange(len(xs))
        x, y = xs[i], ys[i]
        c = BLOSSOM[rng2.randrange(3)]
        l.px(x, y, c)
        if rng2.random() < 0.6:
            l.px(x + 1, y, BLOSSOM[1])
            l.px(x, y - 1, BLOSSOM[2])
    l.outline(C('#1f3330'))
    return l


# =============================================================== columpio

WOOD = C('#8a5a3c'); WOOD_D = C('#5f3b2a'); WOOD_H = C('#b07a4c')


def seat():
    w, h = 66, 9
    l = Layer(w, h)
    l.rect(1, 1, w - 2, 5, WOOD)
    l.rect(1, 1, w - 2, 1, C('#f2c27e'))          # canto superior en contraluz
    l.rect(1, 2, w - 2, 2, WOOD_H)
    l.rect(1, 5, w - 2, 5, WOOD_D)
    for x in range(4, w - 4, 9):
        l.px(x, 3, WOOD_D); l.px(x + 1, 4, WOOD_D)
    # nudos de cuerda en los extremos
    for x in (5, w - 6):
        l.rect(x - 1, 0, x + 1, 7, C('#d8b98a'))
        l.px(x, 8, C('#c4a072'))
        l.px(x - 1, 2, C('#a8865c')); l.px(x + 1, 4, C('#a8865c'))
    l.outline(C('#2a1a1c'))
    return l, w // 2, 1        # ancla: centro del canto superior


def rope_loop():
    l = Layer(9, 12)
    l.ellipse(4, 5, 3.5, 5, C('#d8b98a'))
    l.ellipse(4, 5, 1.5, 3, (0, 0, 0, 0))
    l.a[5:7, :, :] = 0
    l.rect(2, 4, 6, 7, C('#c4a072'))
    l.px(3, 5, C('#a8865c')); l.px(5, 6, C('#a8865c'))
    l.outline(C('#2a1a1c'))
    return l, 4, 10


# =============================================================== pareja de espaldas

SK = C('#f0c4a6'); SK_S = C('#c98f78'); SK_D = C('#a8705e')
S_HAIR = C('#1c1924'); S_HAIR2 = C('#2c2836'); S_FADE = C('#4a4048'); S_FADE2 = C('#7d6460')
SUIT = C('#22212e'); SUIT2 = C('#2c2b3c'); SUIT_D = C('#15141d'); SHIRT = C('#2a5ff0')
C_HAIR = C('#e9cf8c'); C_HAIR2 = C('#f6e2a8'); C_HAIR_S = C('#c9a565'); C_HAIR_D = C('#a8843f')
LACE = C('#1d1a24'); LACE2 = C('#3a3245'); IVORY = C('#eee6d4'); IVORY_S = C('#cfc3aa')
OUTL = C('#24141c')
OY = 5                     # margen superior para el pelo y su contorno
CW, CH = 84, 70 + OY
AX, AY = 42, 52 + OY       # centro del canto superior del asiento


class OLayer(Layer):
    """Capa con las coordenadas Y del diseño desplazadas OY píxeles hacia abajo."""

    def __init__(self, w=CW, h=CH):
        super().__init__(w, h)

    def px(self, x, y, c):
        super().px(x, y + OY, c)

    def rect(self, x0, y0, x1, y1, c):
        super().rect(x0, y0 + OY, x1, y1 + OY, c)

    def poly(self, pts, c):
        super().poly([(x, y + OY) for x, y in pts], c)

    def get(self, x, y):
        return self.a[int(y) + OY, int(x)]

    def setp(self, x, y, c):
        self.a[int(y) + OY, int(x)] = np.array(c, np.uint8)


def sergio_body():
    l = OLayer()
    cx = AX - 14                                   # 28
    # torso (espalda de la chaqueta)
    l.poly([(cx - 11, 29), (cx - 7, 25), (cx + 7, 25), (cx + 11, 29), (cx + 10, 56), (cx - 10, 56)], SUIT)
    # costura central y abertura
    for y in range(30, 56):
        l.px(cx, y, SUIT_D)
    l.px(cx - 1, 55, SUIT_D); l.px(cx + 1, 55, SUIT_D)
    # pliegues y luz de cielo (rebote lavanda) arriba de la espalda
    for x in range(cx - 8, cx + 8):
        if x % 3 == 0:
            l.px(x, 27, SUIT2)
    l.line(cx - 6, 34, cx - 3, 44, SUIT_D)
    # brazo izquierdo (pantalla izquierda) bajando hasta la cuerda
    l.thick([(cx - 10, 30), (cx - 13, 38), (cx - 14, 45)], 6, SUIT)
    l.line(cx - 12, 32, cx - 14, 41, SUIT2)
    l.ellipse(AX - 29, 46, 2.2, 2.6, SK_S)          # mano agarrando la cuerda
    l.px(AX - 28, 45, SK)
    # cuello de la camisa azul y cuello de la chaqueta
    l.rect(cx - 4, 22, cx + 4, 24, SK_S)
    l.rect(cx - 5, 24, cx + 5, 25, SHIRT)
    l.rect(cx - 7, 25, cx + 7, 26, SUIT_D)
    return rim_back(l, RIM, 0.6, 0.35)


def sergio_head(frame=0):
    l = OLayer()
    cx = AX - 14
    # orejas
    for sx in (-1, 1):
        l.ellipse(cx + sx * 12, 14, 2, 3, SK_S)
        l.px(cx + sx * 12, 13, SK)
    # cabeza (vista trasera): pelo negro arriba, degradado bajo (low fade) a la nuca
    l.ellipse(cx, 12, 12, 11.5, S_HAIR)
    for y in range(17, 24):
        for x in range(cx - 11, cx + 12):
            if l.get(x, y)[3]:
                k = (y - 17) / 6
                if k > 0.8:
                    c = SK_S
                elif k > 0.5:
                    c = S_FADE2 if (x + y) % 2 else S_FADE
                elif k > 0.2:
                    c = S_FADE if (x + y) % 2 else S_HAIR2
                else:
                    c = S_HAIR2
                l.setp(x, y, c)
    # silueta ondulada: rizos a lo largo del contorno superior
    sw = [0, 1, 0, -1][frame % 4]
    for i, deg in enumerate(range(196, 346, 15)):
        a = math.radians(deg)
        bx = cx + math.cos(a) * 11.6 + (sw if deg in (211, 331) else 0) * 0.6
        by = 12.5 + math.sin(a) * 11.6
        l.ellipse(bx, by, 2.4, 2.1, S_HAIR)
    # volumen: corona algo más clara (luz de cielo) y rizos en forma de C
    for y in range(2, 11):
        for x in range(cx - 9, cx + 10):
            if l.get(x, y)[3] and ((x - cx) ** 2) / 81 + ((y - 6) ** 2) / 16 < 1 and (x + y) % 2 == 0:
                l.setp(x, y, S_HAIR2)
    rng = random.Random(4 + frame // 2)
    for _ in range(9):
        x0 = cx + rng.randint(-8, 7)
        y0 = rng.randint(3, 13)
        d = 1 if x0 > cx else -1
        for k, (dx, dy) in enumerate(((0, 0), (d, 1), (d, 2), (0, 3))):
            if l.get(x0 + dx, y0 + dy)[3]:
                l.setp(x0 + dx, y0 + dy, C('#3a3548') if k < 2 else S_HAIR2)
    return rim_back(l, RIM, 0.75, 0.45)


def sergio_arm():
    """Brazo derecho rodeando a Cielo por los hombros (por encima de su pelo)."""
    l = OLayer()
    l.thick([(AX - 4, 28), (AX + 4, 31), (AX + 13, 31), (AX + 18, 29)], 6, SUIT)
    l.line(AX - 2, 30, AX + 13, 32, SUIT_D)
    l.line(AX + 2, 28, AX + 12, 29, SUIT2)
    l.ellipse(AX + 20, 29, 2.6, 2.2, SK_S)           # mano en el hombro de ella
    l.px(AX + 20, 28, SK); l.px(AX + 21, 28, SK)
    return rim_back(l, RIM, 0.55, 0.25)


def cielo_body(frame=0):
    l = OLayer()
    cx = AX + 11                                   # 53
    # falda marfil que asoma bajo el asiento, con encaje negro (ondea)
    fl = [0, 1, 1, 0, -1, -1][frame % 6]
    l.poly([(cx - 11, 47), (cx + 11, 47), (cx + 13 + fl, 63), (cx - 12 + fl, 63)], IVORY)
    for x in range(cx - 12, cx + 14):
        y = 63 + (1 if (x + frame) % 4 < 2 else 0)
        l.px(x + fl, y, LACE)
        l.px(x + fl, y - 1, LACE2 if x % 2 else IVORY_S)
    for y in range(49, 62, 4):
        l.line(cx - 10, y, cx + 11, y, IVORY_S)
    # cuerpo de encaje negro (espalda) y mangas
    l.poly([(cx - 9, 31), (cx - 5, 28), (cx + 5, 28), (cx + 9, 31), (cx + 8, 50), (cx - 8, 50)], LACE)
    for y in range(30, 50, 2):
        for x in range(cx - 8, cx + 9):
            if (x + y) % 4 == 0 and l.get(x, y)[3]:
                l.setp(x, y, LACE2)
    # brazo derecho hacia la cuerda derecha
    l.thick([(cx + 8, 32), (cx + 11, 39), (cx + 12, 45)], 5, LACE)
    l.line(cx + 10, 34, cx + 12, 42, LACE2)
    l.ellipse(AX + 28, 46, 2.0, 2.4, SK_S)
    l.px(AX + 27, 45, SK)
    return rim_back(l, RIM, 0.5, 0.35)


def cielo_arm():
    """Brazo izquierdo de Cielo rodeando la cintura de Sergio (sobre su chaqueta)."""
    l = OLayer()
    l.thick([(AX + 5, 41), (AX - 3, 44), (AX - 12, 45), (AX - 20, 43)], 4, LACE)
    l.line(AX + 3, 42, AX - 12, 44, LACE2)
    l.ellipse(AX - 22, 43, 2.0, 1.8, SK_S)
    l.px(AX - 22, 42, SK)
    return rim_back(l, C('#f0b98a'), 0.45, 0.2)


def cielo_hair(frame=0):
    """Melena rubia suelta por la espalda; las puntas se mecen con la brisa (6 fotogramas)."""
    l = OLayer()
    ph = frame / 6 * math.tau
    top = 22
    bottom = 49
    for y in range(top, bottom + 1):
        k = (y - top) / (bottom - top)
        wind = math.sin(ph - k * 2.2) * k * 1.6
        x0 = AX + 1 + k * 1.5 + wind * 0.6
        x1 = AX + 21 - k * 0.5 + wind
        l.rect(int(round(x0)), y, int(round(x1)), y, C_HAIR)
    # puntas desiguales
    for i, x in enumerate(range(AX + 3, AX + 21, 3)):
        ln = 2 + (i * 5) % 4
        wx = int(round(math.sin(ph + i) * 1.2))
        for k in range(ln):
            l.px(x + wx + (1 if k > 1 else 0), bottom + 1 + k, C_HAIR if k < ln - 1 else C_HAIR_S)
    # mechones irregulares (sombra y brillo que siguen la caída, longitudes distintas)
    rng = random.Random(77)
    for i in range(7):
        x = AX + 3.5 + i * 2.6 + rng.uniform(-0.6, 0.6)
        y0 = top + rng.randint(1, 6)
        y1 = bottom - rng.randint(0, 9)
        col = [C_HAIR_S, C_HAIR2, C_HAIR_S, C_HAIR][i % 4]
        for y in range(y0, y1):
            k = (y - top) / (bottom - top)
            xx = x + math.sin(ph - k * 2.2) * k * 1.2 + k * 0.8 + math.sin(y * 0.45 + i) * 0.5
            if l.get(xx, y)[3]:
                l.setp(xx, y, col)
    # sombra del borde interior (junto a la espalda de Sergio)
    m = l.mask()
    lf = m & ~shift(m, 1, 0)
    l.a[lf] = np.array(C_HAIR_D, np.uint8)
    # mechón suelto al viento
    wx = int(round(math.sin(ph) * 1.5))
    l.line(AX + 21, 30, AX + 23 + wx, 36, C_HAIR2)
    return rim_back(l, C('#fff2c4'), 0.7, 0.55)


def cielo_head():
    """Cabeza inclinada hacia Sergio, apoyada en su hombro (vista trasera: todo pelo)."""
    l = OLayer()
    hx, hy = AX + 4, 17                             # 46, 17
    ang = math.radians(-14)
    pts = []
    for i in range(48):
        a = i / 48 * math.tau
        x = math.cos(a) * 11.2
        y = math.sin(a) * 10.8
        rx = x * math.cos(ang) - y * math.sin(ang)
        ry = x * math.sin(ang) + y * math.cos(ang)
        pts.append((hx + rx, hy + ry))
    l.poly(pts, C_HAIR)
    # oreja derecha asomando entre el pelo
    l.ellipse(hx + 11, hy + 3, 1.5, 2.2, SK_S)
    # volumen: zona baja en sombra (tramado) y mechones largos curvos hacia la melena
    for y in range(hy - 12, hy + 12):
        for x in range(hx - 12, hx + 13):
            if not l.get(x, y)[3]:
                continue
            k = (y - (hy - 11)) / 22
            if k > 0.62 and (x + y) % 2 == 0:
                l.setp(x, y, C_HAIR_S)
            if k > 0.82:
                l.setp(x, y, C_HAIR_S)
    # dos mechones laterales suaves (sin patrones en la coronilla)
    for i, (ex, x0) in enumerate(((-9, -5), (9, 6))):
        for st in range(12):
            t = st / 12
            x = hx + x0 + (ex - x0) * t * 0.4
            y = hy - 4 + 14 * t
            if l.get(round(x), round(y))[3]:
                l.setp(round(x), round(y), C_HAIR_S)
    m = l.mask()
    dn = m & ~shift(m, 0, -1)
    l.a[dn] = np.array(C_HAIR_S, np.uint8)
    return rim_back(l, C('#fff2c4'), 0.8, 0.5)


def couple_parts():
    """Devuelve las capas en orden de dibujo. Cada capa se contornea por separado."""
    parts = {}
    parts['s_body'] = sergio_body()
    for f in range(4):
        parts[f's_head.{f}'] = sergio_head(f)
    for f in range(6):
        parts[f'c_body.{f}'] = cielo_body(f)
    for f in range(6):
        parts[f'c_hair.{f}'] = cielo_hair(f)
    parts['s_arm'] = sergio_arm()
    parts['c_head'] = cielo_head()
    for k, v in parts.items():
        v.outline(OUTL)
    return parts


def compose_couple(parts, sf=0, hf=0, cb=0, sy=0, cy=0) -> Layer:
    out = Layer(CW, CH + 2)
    order = [('s_body', sy), (f's_head.{sf}', sy), (f'c_body.{cb}', cy),
             (f'c_hair.{hf}', cy), ('s_arm', sy), ('c_head', cy)]
    for name, dy in order:
        out.blit_fast(parts[name], 0, 1 + dy)
    return out


# =============================================================== flores y utilería

def flower_clump(kind, frame, seed):
    rng = random.Random(seed)
    l = Layer(34, 30)
    base = 28
    sway = [0, 1, 0, -1][frame % 4]
    stems = []
    n = {'roses': 5, 'daisies': 7, 'lavender': 6, 'tulips': 4, 'wild': 8, 'grass': 10}[kind]
    for i in range(n):
        x = 4 + i * (26 / max(1, n - 1)) + rng.uniform(-1.5, 1.5)
        hgt = rng.randint(9, 20) if kind != 'grass' else rng.randint(6, 15)
        if kind == 'lavender':
            hgt = rng.randint(14, 22)
        stems.append((x, hgt, rng.uniform(-1.5, 1.5)))
    # hojas en la base
    for _ in range(6):
        x = rng.uniform(5, 29)
        l.thick([(x, base), (x + rng.uniform(-4, 4) + sway * 0.5, base - rng.uniform(4, 8))], 2, C('#4e7f53'))
    for x, hgt, lean in stems:
        tx = x + lean + sway * (hgt / 18)
        ty = base - hgt
        l.line(x, base, tx, ty, C('#4e7f53') if kind != 'grass' else C('#6a9a56'))
        if kind == 'grass':
            l.px(tx, ty, C('#e8d888'))
            continue
        if kind == 'roses':
            c = [C('#ef8fb3'), C('#f3a5c4'), C('#e4688f')][int(x) % 3]
            l.ellipse(tx, ty, 2.4, 2.0, c)
            l.px(tx - 1, ty - 1, lighten(c, 0.4)); l.px(tx, ty, darken(c, 0.75)); l.px(tx + 1, ty, darken(c, 0.8))
            l.px(tx - 2, ty + 2, C('#5d8c55')); l.px(tx + 2, ty + 2, C('#5d8c55'))
        elif kind == 'daisies':
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1)):
                l.px(tx + dx, ty + dy, C('#fffaf0'))
            l.px(tx, ty, C('#ffcf5a'))
        elif kind == 'lavender':
            for k in range(6):
                l.px(tx + (k % 2), ty + k, C('#b9a2e8') if k % 2 else C('#9a82d6'))
        elif kind == 'tulips':
            c = [C('#f7b0a0'), C('#f3a5c4'), C('#ffd0a0')][int(x) % 3]
            l.rect(tx - 1, ty - 1, tx + 1, ty + 2, c)
            l.px(tx - 1, ty - 2, c); l.px(tx + 1, ty - 2, c)
            l.px(tx, ty, darken(c, 0.8)); l.px(tx - 1, ty, lighten(c, 0.3))
        elif kind == 'wild':
            c = [C('#ffd27a'), C('#9fc8ff'), C('#ffb6a1'), C('#fff6ea')][int(x * 3) % 4]
            l.px(tx, ty, c); l.px(tx - 1, ty, darken(c, 0.85)); l.px(tx + 1, ty, darken(c, 0.85)); l.px(tx, ty - 1, lighten(c, 0.3))
    rim_back(l, C('#ffd98c'), 0.55, 0.2)
    l.outline(C('#22382c'))
    return l


def sprig(seed, frame):
    rng = random.Random(seed)
    l = Layer(12, 26)
    ln = rng.randint(10, 22)
    ph = frame / 3 * math.tau
    for k in range(ln):
        sw = math.sin(ph + k * 0.25) * (k / ln) * 1.6
        x = 5 + sw + math.sin(k * 0.7 + seed) * 0.6
        col = LEAF[2 + (k + seed) % 3]
        l.px(x, k, LEAF[1])
        if k % 2 == 0:
            side = 1 if (k // 2) % 2 else -1
            l.px(x + side, k + 1, col)
            l.px(x + side * 2, k + 1, col if k % 4 else LEAF[4])
        if rng.random() < 0.12:
            l.px(x, k, BLOSSOM[k % 2])
    rim_back(l, C('#ffd98c'), 0.5, 0.3)
    l.outline(C('#1f3330'))
    return l


def bird(frame):
    l = Layer(7, 4)
    c = C('#5a4a6e')
    if frame == 0:
        l.pts([(0, 0), (1, 1), (2, 2), (3, 2), (4, 2), (5, 1), (6, 0)], c)
    elif frame == 1:
        l.pts([(0, 2), (1, 2), (2, 2), (3, 2), (4, 2), (5, 2), (6, 2)], c)
    else:
        l.pts([(0, 3), (1, 3), (2, 2), (3, 2), (4, 2), (5, 3), (6, 3)], c)
    return l


def petal(color, frame):
    l = Layer(4, 4)
    shapes = [[(0, 1), (1, 1), (2, 1), (1, 2)], [(1, 0), (1, 1), (2, 1), (2, 2)], [(1, 1), (2, 1)], [(0, 2), (1, 1), (2, 1), (1, 0)]]
    for x, y in shapes[frame]:
        l.px(x, y, color)
    l.px(*shapes[frame][0], lighten(color, 0.35))
    return l


# =============================================================== build

def build():
    OUT.mkdir(parents=True, exist_ok=True)
    s = sky(); s.save(OUT / 'sky.png')
    mt = mountains(); mt.save(OUT / 'mountains.png')
    lk = lake(mt); lk.save(OUT / 'lake.png')
    hl, crest = hill(); hl.save(OUT / 'hill.png')

    sh = Sheet('dawn', max_w=1024)
    sun, sx, sy = sun_sprite(); sh.add('sun', sun, sx, sy)
    for i, (w, h) in enumerate(CLOUD_SIZES):
        sh.add(f'cloud.{i}', cloud(w, h, 40 + i), 0, 0, trim=False)
    tr, tx, ty = trunk(); sh.add('trunk', tr, tx, ty)
    br, bx, by = branch(); sh.add('branch', br, bx, by, trim=False)
    for k, (w, h) in enumerate([(170, 96), (130, 80), (190, 104), (110, 70), (150, 90), (124, 76)]):
        for f in range(3):
            lay = canopy_clump(100 + k, w, h, f)
            sh.add(f'leaf.{k}.{f}', lay, lay.w // 2, lay.h // 2, trim=False)
    st, stx, sty = seat(); sh.add('seat', st, stx, sty)
    rl, rx, ry = rope_loop(); sh.add('ropeloop', rl, rx, ry)
    parts = couple_parts()
    for name, lay in parts.items():
        sh.add(f'cp.{name}', lay, AX, AY, trim=True)
    for i, kind in enumerate(['roses', 'daisies', 'lavender', 'tulips', 'wild', 'grass']):
        for f in range(4):
            sh.add(f'fl.{kind}.{f}', flower_clump(kind, f, 300 + i), 17, 28)
    for f in range(3):
        sh.add(f'bird.{f}', bird(f), 3, 2, trim=False)
    for k in range(4):
        for f in range(3):
            sh.add(f'sprig.{k}.{f}', sprig(11 + k * 7, f), 6, 1, trim=False)
    for ci, c in enumerate([C('#f7b8cf'), C('#ef8fb3'), C('#fff0f5')]):
        for f in range(4):
            sh.add(f'petal.{ci}.{f}', petal(c, f), 1, 1, trim=False)
    sh.write(OUT)

    # revisión: composición estática aproximada
    REVIEW.mkdir(parents=True, exist_ok=True)
    cp = compose_couple(parts)
    cp.save(REVIEW / 'couple_back.png', scale=8)
    frames = [compose_couple(parts, sf=f % 4, hf=f % 6, cb=f % 6, sy=-(f % 2), cy=-((f // 2) % 2)) for f in range(6)]
    strip = Layer(CW * 6, CH + 2)
    for i, fr in enumerate(frames):
        strip.blit_fast(fr, i * CW, 0)
    strip.save(REVIEW / 'couple_frames.png', scale=5)
    print('ok', len(sh.frames), 'frames')


if __name__ == '__main__':
    build()
