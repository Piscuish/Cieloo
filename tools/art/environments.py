"""
Escenarios y utilería compartida de «Para Cielo» (arte original procedural).

Jardín nocturno (escenas 02–06) y lago (07–09) por capas para paralaje.
Paleta base: negro, azul noche #07132F, azul luminoso #6FD6FF, ocaso #E6A078, rosa #F3A5C4.
"""
from __future__ import annotations

import json
import math
import random
from pathlib import Path

import numpy as np

from pixkit import C, Layer, Sheet, darken, lighten, mix, dither_mask, dilate, shift

ROOT = Path(__file__).resolve().parents[2]
ENV = ROOT / 'src' / 'environments' / 'assets'

NIGHT = C('#07132F')
DEEP = C('#173C72')
GLOW = C('#6FD6FF')
DUSK = C('#E6A078')
PINK = C('#F3A5C4')
PINK2 = C('#EF618D')
WARM = C('#FFD27A')
WARM2 = C('#FFB35D')


# =============================================================== utilidades

def noise1(x, seed=0, octaves=3):
    v, amp, freq = 0.0, 1.0, 1.0
    for o in range(octaves):
        v += amp * math.sin(x * 0.05 * freq + seed * 1.7 + o * 2.3) * math.cos(x * 0.031 * freq + seed + o)
        amp *= 0.5
        freq *= 2.1
    return v


def ridge(layer: Layer, base_y, amp, color, seed, x0=0, x1=None, rough=1.0):
    x1 = layer.w if x1 is None else x1
    for x in range(x0, x1):
        h = base_y - amp * (0.5 + 0.5 * noise1(x * rough, seed, 4))
        layer.rect(x, int(h), x, layer.h - 1, color)


def blob_tree(layer: Layer, cx, base, r, rng, cols, trunk=True, warm_side=None):
    """Árbol frondoso: copa de racimos de hojas sombreados (luz de luna arriba-izquierda,
    reflejo cálido de los faroles en la parte baja)."""
    dark, mid, light, rim = cols
    if trunk:
        t = Layer(layer.w, layer.h)
        bark = C('#23182a')
        t.poly([(cx - 4, base), (cx + 4, base), (cx + 2, base - r), (cx - 2, base - r)], bark)
        t.thick([(cx, base - r * 0.55), (cx - r * 0.45, base - r * 1.15)], 2.5, bark)
        t.thick([(cx + 1, base - r * 0.5), (cx + r * 0.5, base - r * 1.05)], 2.5, bark)
        t.ellipse(cx - 5, base, 2, 1, bark); t.ellipse(cx + 5, base, 2, 1, bark)  # raíces
        t.rim(C('#44324c'), C('#140d18'), base_only=bark)
        layer.blit_fast(t)
    can = Layer(layer.w, layer.h)
    cy = base - r * 1.45
    # silueta general
    shape = []
    for _ in range(14):
        a = rng.uniform(0, math.pi * 2)
        d = rng.uniform(0.2, 0.7) * r
        shape.append((cx + math.cos(a) * d * 1.2, cy + math.sin(a) * d * 0.75, r * rng.uniform(0.4, 0.6)))
    shape.append((cx, cy, r * 0.8))
    for bx, by, br in shape:
        can.ellipse(bx, by, br, br * 0.85, dark)
    m = can.mask()
    ys, xs = np.nonzero(m)
    y_top, y_bot = ys.min(), ys.max()
    # racimos de hojas: pequeños, sombreados según la altura y el lado
    clumps = []
    for _ in range(int(r * r * 0.55)):
        i = rng.randrange(len(xs))
        clumps.append((xs[i], ys[i], rng.uniform(2.2, 3.6)))
    clumps.sort(key=lambda c: c[1])
    for x, y, cr in clumps:
        k = (y - y_top) / max(1, y_bot - y_top)          # 0 arriba, 1 abajo
        side = (cx - x) / (r * 1.2)                       # >0 a la izquierda (lado de la luna)
        lum = 0.75 - k * 0.8 + side * 0.35 + rng.uniform(-0.15, 0.15)
        col = light if lum > 0.55 else (mid if lum > 0.05 else dark)
        cl = Layer(layer.w, layer.h)
        cl.ellipse(x, y, cr, cr * 0.8, col)
        if col != dark:
            cl.ellipse(x - cr * 0.3, y - cr * 0.35, cr * 0.45, cr * 0.35, lighten(col, 0.18))
        cl.px(x + cr * 0.5, y + cr * 0.6, darken(col, 0.7))
        cl.clip_to(m)
        can.blit_fast(cl)
    # borde de luna (solo arriba-izquierda) y reflejo cálido abajo
    lm = m & ~shift(m, 1, 1)
    yy, xx = np.nonzero(lm)
    for y, x in zip(yy, xx):
        if x < cx + r * 0.4 and y < cy + r * 0.2:
            can.a[y, x] = rim
    if warm_side is not None:
        wm = m & ~shift(m, 0, -2)
        yy, xx = np.nonzero(wm)
        for y, x in zip(yy, xx):
            if (x + y) % 2 == 0:
                can.a[y, x] = warm_side
    # hojas sueltas en el contorno
    yy, xx = np.nonzero(m & ~shift(m, 0, 1))
    for y, x in zip(yy, xx):
        if rng.random() < 0.2 and y + 1 < layer.h:
            can.px(x, y + 1, dark)
    can.outline(C('#040a16'))
    layer.blit_fast(can)


def lamp_post(layer: Layer, x, base, h=46):
    """Farol de jardín: poste de hierro y cristal cálido. Devuelve el centro de la luz."""
    iron, iron_hl = C('#1b1d2b'), C('#3c4160')
    l = Layer(layer.w, layer.h)
    l.rect(x - 1, base - h, x + 1, base, iron)
    l.rect(x - 3, base - 2, x + 3, base, iron)
    l.rect(x - 2, base - 4, x + 2, base - 3, iron)
    # farol
    top = base - h - 10
    l.poly([(x - 5, top + 2), (x + 5, top + 2), (x + 3, top - 1), (x - 3, top - 1)], iron)
    l.rect(x - 4, top + 3, x + 4, top + 10, WARM)
    l.rect(x - 3, top + 4, x + 3, top + 9, C('#fff1bf'))
    l.rect(x, top + 3, x, top + 10, C('#e4a24f'))
    l.rect(x - 4, top + 6, x + 4, top + 6, C('#e4a24f'))
    l.rect(x - 5, top + 11, x + 5, top + 12, iron)
    l.px(x, top - 2, iron); l.px(x, top - 3, iron_hl)
    l.rim(iron_hl, None, base_only=iron)
    l.outline(C('#05060c'))
    layer.blit_fast(l)
    return (x, top + 6)


def grass_blades(layer: Layer, y0, x0, x1, rng, cols, density=0.55, hmax=4):
    for x in range(x0, x1):
        if rng.random() < density:
            h = rng.randint(1, hmax)
            c = cols[rng.randrange(len(cols))]
            for k in range(h):
                layer.px(x + (1 if k == h - 1 and rng.random() < 0.3 else 0), y0 - k, c)


def flower(layer: Layer, x, y, petal, center=WARM, size=1):
    if size <= 1:
        layer.px(x, y, petal)
        layer.px(x - 1, y, darken(petal, 0.8)); layer.px(x + 1, y, darken(petal, 0.8))
        layer.px(x, y - 1, lighten(petal, 0.3))
        layer.px(x, y + 1, darken(petal, 0.7))
    else:
        layer.ellipse(x, y, 1.5, 1.2, petal)
        layer.px(x - 1, y - 1, lighten(petal, 0.4))
        layer.px(x, y, center)


# =============================================================== jardín

GW = 800


def garden():
    rng = random.Random(11)
    out = {}
    lights = {'lamps': [], 'bulbs': []}

    # ---- capa lejana: colinas, árboles diminutos, niebla
    far = Layer(GW, 150)
    ridge(far, 120, 40, C('#0d2150'), 3, rough=0.6)
    ridge(far, 135, 28, C('#0f2a5e'), 8, rough=0.9)
    for i in range(70):
        x = rng.randint(0, GW - 1)
        y = 136 - int(28 * (0.5 + 0.5 * noise1(x * 0.9, 8, 4)))
        hh = rng.randint(4, 9)
        far.poly([(x - 2, y), (x + 2, y), (x, y - hh)], C('#0b1e48'))
    # ventanitas lejanas cálidas
    for x in (128, 141, 520, 532, 690):
        far.rect(x, 128, x + 1, 129, C('#e9a764'))
    # niebla (banda tramada)
    dm = dither_mask(GW, 150, 0.35)
    band = np.zeros((150, GW), bool)
    band[132:150, :] = True
    far.a[band & dm & far.mask()] = C('#1b3a78')
    out['garden_far'] = far

    # ---- capa media: árboles, seto, luces colgantes, faroles
    mid = Layer(GW, 260)
    base = 250
    tree_cols = (C('#0a1f2e'), C('#10324a'), C('#1a4d60'), C('#5aa3b8'))
    trees = [(70, 40), (215, 34), (590, 36), (735, 42), (365, 22), (470, 20)]
    for tx, r in sorted(trees, key=lambda t: t[1]):
        blob_tree(mid, tx, base - (18 if r < 30 else 0), r, rng, tree_cols, warm_side=C('#6a5548'))
    # seto con flores
    hedge = Layer(GW, 260)
    for x in range(0, GW, 9):
        hedge.ellipse(x + 4, base - 16 + int(2 * math.sin(x * 0.3)), 7, 6, C('#123a33'))
    hedge.rect(0, base - 14, GW - 1, base, C('#123a33'))
    hedge.rim(C('#1f5a4d'), C('#0b2621'), base_only=C('#123a33'))
    hm = hedge.mask()
    for _ in range(260):
        x, y = rng.randint(0, GW - 1), rng.randint(base - 20, base - 2)
        if hm[y, x]:
            flower(hedge, x, y, rng.choice([PINK, C('#ffffff'), C('#f7c6d9'), PINK2]))
    hedge.outline(C('#061512'))
    # hueco del arco del jardín en el centro (enmarca a los personajes)
    mid.blit_fast(hedge)
    # arco de rosas
    arch = Layer(GW, 260)
    ax, aw = 400, 64
    for t in np.linspace(0, math.pi, 120):
        x = ax + math.cos(t) * aw / 2
        y = base - 62 - math.sin(t) * 26
        arch.ellipse(x, y, 2, 2, C('#2b2430'))
    for side in (-1, 1):
        arch.rect(ax + side * aw // 2 - 1, base - 62, ax + side * aw // 2 + 1, base, C('#2b2430'))
    arch.rim(C('#4d4256'), None)
    for t in np.linspace(0, math.pi, 46):
        x = ax + math.cos(t) * aw / 2 + rng.uniform(-3, 3)
        y = base - 62 - math.sin(t) * 26 + rng.uniform(-3, 3)
        arch.ellipse(x, y, 2.2, 2, C('#1d4a3c'))
    for side in (-1, 1):
        for y in range(base - 60, base, 4):
            arch.ellipse(ax + side * aw // 2 + rng.uniform(-3, 3), y, 2, 2, C('#1d4a3c'))
    am = arch.mask()
    for _ in range(90):
        x = rng.randint(ax - aw // 2 - 5, ax + aw // 2 + 5)
        y = rng.randint(base - 92, base - 2)
        if am[y, x]:
            flower(arch, x, y, rng.choice([PINK, PINK2, C('#ffd5e5')]), size=2 if rng.random() < 0.3 else 1)
    arch.outline(C('#08060c'))
    mid.blit_fast(arch)
    # faroles
    for lx in (160, 300, 500, 640):
        lights['lamps'].append(lamp_post(mid, lx, base))
    # guirnaldas de bombillas entre árboles
    garlands = [((92, base - 92), (196, base - 82)), ((236, base - 82), (330, base - 70)), ((470, base - 70), (570, base - 84)),
                ((610, base - 84), (712, base - 92))]
    for (x0, y0), (x1, y1) in garlands:
        n = 40
        pts = []
        for i in range(n + 1):
            t = i / n
            x = x0 + (x1 - x0) * t
            y = y0 + (y1 - y0) * t + math.sin(t * math.pi) * 14
            pts.append((x, y))
        for (a, b) in zip(pts[:-1], pts[1:]):
            mid.line(a[0], a[1], b[0], b[1], C('#1a1722'))
        for i in range(2, n - 1, 5):
            x, y = pts[i]
            mid.px(x, y + 1, C('#ffe3a3'))
            mid.px(x, y + 2, C('#ffc86b'))
            lights['bulbs'].append((round(x), round(y + 2)))
    out['garden_mid'] = mid

    # ---- suelo: césped, camino de piedra, macizos de flores
    gnd = Layer(GW, 150)
    g0 = 8  # la línea de los pies está en y = g0
    gnd.rect(0, 0, GW - 1, 149, C('#123a35'))
    # degradado del césped hacia abajo (más oscuro)
    for y in range(150):
        k = y / 150
        dm = dither_mask(GW, 1, k * 0.9, 0, y)[0]
        row = gnd.a[y]
        row[dm] = C('#081d1e')
    # textura de hierba
    for _ in range(2600):
        x, y = rng.randint(0, GW - 1), rng.randint(2, 148)
        gnd.px(x, y, rng.choice([C('#1b4c43'), C('#174238'), C('#0f312c')]))
    grass_blades(gnd, 2, 0, GW, rng, [C('#1f5a4d'), C('#2a6b58'), C('#174238')], 0.8, 4)
    # camino central en perspectiva: adoquines irregulares
    path = Layer(GW, 150)
    path.poly([(374, 0), (426, 0), (474, 149), (326, 149)], C('#2f3650'))
    pm = path.mask()
    stones = Layer(GW, 150)
    y = 1
    row = 0
    while y < 150:
        sh_ = 3 + int(y / 150 * 5)
        w = 52 + (y / 150) * 96
        x0 = 400 - w / 2
        n = 4 + (row % 2)
        sw = w / n
        for k in range(n):
            sx = x0 + k * sw + rng.uniform(-1.5, 1.5) + (sw / 2 if row % 2 else 0) - sw / 4
            tone = rng.choice([C('#56607c'), C('#4d5672'), C('#5f6a86'), C('#48506a')])
            st = Layer(GW, 150)
            st.ellipse(sx + sw / 2, y + sh_ / 2, sw / 2 - 1.3, sh_ / 2 - 0.3, tone)
            st.clip_to(pm)
            st.rim(lighten(tone, 0.22), darken(tone, 0.72), base_only=tone)
            stones.blit_fast(st)
        y += sh_ + 1
        row += 1
    path.blit_fast(stones)
    # charcos de luz cálida de los faroles (suelo y camino)
    for lx in (160, 300, 500, 640):
        for yy in range(0, 70):
            for xx in range(lx - 60, lx + 60):
                d = ((xx - lx) / 58) ** 2 + (yy / 46) ** 2
                if d < 1 and dither_mask(1, 1, (1 - d) * 0.75, xx, yy)[0, 0]:
                    if pm[yy, xx]:
                        c = path.a[yy, xx]
                        path.a[yy, xx] = mix(tuple(int(v) for v in c), C('#c79a72'), 0.45)
                    elif gnd.a[yy, xx, 3]:
                        c = gnd.a[yy, xx]
                        gnd.a[yy, xx] = mix(tuple(int(v) for v in c), C('#3f5a3a'), 0.5)
    # bordes de hierba que invaden el camino
    yy, xx = np.nonzero(pm & ~shift(pm, 2, 0) | pm & ~shift(pm, -2, 0))
    for y_, x_ in zip(yy, xx):
        if rng.random() < 0.5:
            path.px(x_, y_, C('#1f5a4d'))
    gnd.blit_fast(path)
    # matas de hierba y piedrecitas
    for _ in range(160):
        x, y_ = rng.randint(0, GW - 1), rng.randint(6, 145)
        if not pm[min(149, y_), x]:
            hh = 2 + int(y_ / 40)
            for k in range(-1, 2):
                gnd.line(x + k, y_, x + k * 2, y_ - hh, rng.choice([C('#24604f'), C('#1b4c43'), C('#2d7060')]))
    for _ in range(70):
        x, y_ = rng.randint(0, GW - 1), rng.randint(10, 145)
        if not pm[y_, x]:
            gnd.px(x, y_, C('#6b7590')); gnd.px(x + 1, y_, C('#3a425a'))
    # macizos de flores a los lados
    for cx_ in (90, 230, 570, 710):
        bed = Layer(GW, 150)
        bed.ellipse(cx_, 26, 46, 11, C('#173f33'))
        bed.rim(C('#25604c'), C('#0c2620'), base_only=C('#173f33'))
        for _ in range(70):
            x = cx_ + rng.randint(-42, 42)
            y = 26 + rng.randint(-8, 8)
            if ((x - cx_) / 44) ** 2 + ((y - 26) / 10) ** 2 < 1:
                flower(bed, x, y, rng.choice([PINK, PINK2, C('#ffffff'), C('#ffd5e5'), C('#c9b5ff')]), size=2 if rng.random() < 0.35 else 1)
        bed.outline(C('#08140f'))
        gnd.blit_fast(bed)
    out['garden_ground'] = gnd

    # ---- primer plano: hojas y flores oscuras a contraluz en las esquinas
    fg = Layer(GW + 200, 90)
    for side in (0, 1):
        for i in range(26):
            x = (rng.randint(0, 150) if side == 0 else GW + 200 - rng.randint(0, 150))
            y = rng.randint(30, 90)
            leaf = Layer(fg.w, fg.h)
            a = rng.uniform(-0.6, 0.6) + (math.pi / 2 if side == 0 else math.pi / 2)
            L = rng.randint(14, 26)
            pts = [(x, 90), (x + math.cos(a - 0.25) * L * 0.5, 90 - L * 0.5), (x + math.cos(a) * L * 0.25, 90 - L),
                   (x + math.cos(a + 0.25) * L * 0.5 + 3, 90 - L * 0.45)]
            leaf.poly(pts, C('#06151a'))
            leaf.rim(C('#12343a'), None)
            fg.blit_fast(leaf)
        for i in range(8):
            x = (rng.randint(10, 140) if side == 0 else GW + 200 - rng.randint(10, 140))
            y = rng.randint(26, 70)
            fl = Layer(fg.w, fg.h)
            fl.ellipse(x, y, 3, 2.5, C('#c4507a'))
            fl.ellipse(x - 1, y - 1, 1.5, 1.2, C('#f3a5c4'))
            fl.px(x, y, C('#ffe0a0'))
            fl.outline(C('#3b0f22'))
            fg.blit_fast(fl)
    out['garden_fg'] = fg

    # ---- banco de jardín (sprite independiente)
    bench = Layer(64, 34)
    wood, wood_hl, iron = C('#7a4b35'), C('#b07651'), C('#1b1d2b')
    for y in (6, 11):
        bench.rect(4, y, 59, y + 3, wood)
    bench.rect(2, 19, 61, 22, wood)
    for x in (8, 54):
        bench.rect(x, 4, x + 2, 33, iron)
    bench.rect(10, 23, 12, 33, iron); bench.rect(51, 23, 53, 33, iron)
    bench.line(8, 30, 12, 26, iron); bench.line(54, 30, 52, 26, iron)
    bench.rim(wood_hl, C('#55321f'), base_only=wood)
    bench.rim(C('#3c4160'), None, base_only=iron)
    bench.outline(C('#120a08'))
    out['garden_bench'] = bench
    return out, lights


# =============================================================== lago

LW = 960


def lake():
    rng = random.Random(23)
    out = {}
    # montañas lejanas (dos planos) con borde de ocaso
    mt = Layer(LW, 110)
    ridge(mt, 70, 62, C('#2a3f7e'), 5, rough=0.45)
    m1 = mt.mask()
    mt2 = Layer(LW, 110)
    ridge(mt2, 90, 52, C('#1a2c62'), 13, rough=0.7)
    # nieve/luz en crestas
    mt.rim(C('#4f66a8'), None)
    mt2.rim(C('#33508c'), None)
    mt.blit_fast(mt2)
    # bruma inferior tramada con tono ocaso
    dm = dither_mask(LW, 110, 0.4)
    band = np.zeros((110, LW), bool)
    band[96:110, :] = True
    mt.a[band & dm & mt.mask()] = C('#6a5a8a')
    band2 = np.zeros((110, LW), bool)
    band2[104:110, :] = True
    mt.a[band2 & mt.mask() & ~dm] = C('#8a6a86')
    out['lake_mountains'] = mt

    # isla con árboles (silueta)
    isl = Layer(300, 90)
    isl.ellipse(150, 86, 140, 10, C('#0a1430'))
    for i in range(26):
        x = 30 + i * 9 + rng.randint(-3, 3)
        h = rng.randint(14, 34) if 60 < x < 240 else rng.randint(8, 16)
        if rng.random() < 0.55:
            isl.poly([(x - 5, 84), (x + 5, 84), (x, 84 - h)], C('#0a1430'))
            isl.poly([(x - 4, 84 - h * 0.45), (x + 4, 84 - h * 0.45), (x, 84 - h - 3)], C('#0a1430'))
        else:
            isl.ellipse(x, 84 - h * 0.6, h * 0.35, h * 0.45, C('#0a1430'))
    isl.rim(C('#5a3e5c'), None, ldir=(1, -1))
    isl.outline(C('#050a1a'))
    out['lake_island'] = isl

    # prado de la orilla (escena 07) con flores y juncos
    mead = Layer(LW, 120)
    mead.rect(0, 10, LW - 1, 119, C('#10302f'))
    for x in range(LW):
        y = 10 + int(3 * math.sin(x * 0.04) + 2 * math.sin(x * 0.13))
        mead.rect(x, 0, x, y - 1, (0, 0, 0, 0))
    for y in range(120):
        dmr = dither_mask(LW, 1, y / 160, 0, y)[0]
        mead.a[y][dmr & (mead.a[y][:, 3] > 0)] = C('#0b2424')
    for _ in range(2200):
        x, y = rng.randint(0, LW - 1), rng.randint(12, 118)
        if mead.a[y, x, 3]:
            mead.px(x, y, rng.choice([C('#1a4642'), C('#163b38'), C('#0d2a29')]))
    grass_blades(mead, 10, 0, LW, rng, [C('#1f5450'), C('#2a6660'), C('#173f3c')], 0.85, 5)
    for _ in range(240):
        x, y = rng.randint(0, LW - 1), rng.randint(14, 110)
        if mead.a[y, x, 3]:
            flower(mead, x, y, rng.choice([PINK, C('#ffffff'), C('#ffe9a8'), C('#bfe8ff')]), size=2 if rng.random() < 0.2 else 1)
    out['lake_meadow'] = mead

    # juncos de primer plano
    reeds = Layer(LW, 70)
    for i in range(140):
        x = rng.randint(0, LW - 1)
        if 300 < x < 660 and rng.random() < 0.8:
            continue
        h = rng.randint(18, 60)
        bend = rng.uniform(-4, 4)
        reeds.line(x, 69, x + bend, 69 - h, C('#05141a'))
        if rng.random() < 0.4:
            reeds.rect(x + bend - 1, 69 - h, x + bend, 69 - h + 5, C('#2a1a1e'))
    reeds.rim(C('#14343c'), None)
    out['lake_reeds'] = reeds

    # muelle de madera en perfil (escena 08)
    pier = Layer(560, 96)
    wood, wood_hl, wood_sh, wood_dk = C('#6e4632'), C('#a06a4a'), C('#4a2e22'), C('#2d1a14')
    top = 20
    pier.rect(0, top, 539, top + 5, wood)
    for x in range(0, 540, 9):
        pier.line(x, top, x, top + 5, wood_sh)
        pier.px(x + 4, top + 1, wood_hl)
    pier.rect(0, top + 6, 539, top + 8, wood_dk)
    # pilotes que entran en el agua
    for x in range(10, 540, 48):
        pier.rect(x, top + 6, x + 5, 95, wood_sh)
        pier.rect(x, top + 6, x + 1, 95, wood)
        for y in range(top + 30, 95, 6):
            pier.px(x + 3, y, wood_dk)
    # barandilla de cuerda con postes
    for x in range(20, 540, 48):
        pier.rect(x, top - 14, x + 2, top - 1, wood)
        pier.px(x, top - 14, wood_hl)
    for x0 in range(21, 490, 48):
        for i in range(49):
            t = i / 48
            pier.px(x0 + i, top - 11 + math.sin(t * math.pi) * 3, C('#c9b38a'))
    pier.rim(wood_hl, None, base_only=wood)
    pier.outline(C('#120a08'))
    out['lake_pier'] = pier
    pier_lamps = []
    for lx in (116, 404):
        pier_lamps.append(lamp_post(pier, lx, top - 1, h=30))
    out['lake_pier'] = pier

    # bote de madera (escena 08, tamaño normal) en dos capas
    bw, bh = 86, 30
    back = Layer(bw, bh)
    front = Layer(bw, bh)
    hull = C('#7a4a30')
    # interior / borda lejana
    back.poly([(6, 8), (80, 8), (76, 12), (10, 12)], C('#4c2c1e'))
    back.rect(22, 9, 28, 12, C('#8a5a3c'))   # banco izquierdo
    back.rect(58, 9, 64, 12, C('#8a5a3c'))   # banco derecho
    back.outline(C('#170c07'))
    # casco cercano
    front.poly([(2, 10), (84, 10), (78, 22), (70, 26), (16, 26), (8, 22)], hull)
    for y in (14, 18, 22):
        front.line(6, y, 80, y, C('#5b3422'))
    front.rect(2, 10, 84, 11, C('#a86c46'))
    front.rim(C('#b47a52'), C('#4f2e1e'), base_only=hull)
    # remos apoyados
    front.line(30, 9, 12, 27, C('#c9a074'))
    front.line(56, 9, 74, 27, C('#c9a074'))
    front.outline(C('#170c07'))
    out['boat_back'] = back
    out['boat_front'] = front

    # bote mini (final) en dos capas
    mb_back = Layer(44, 14)
    mb_front = Layer(44, 14)
    mb_back.poly([(3, 4), (41, 4), (38, 6), (6, 6)], C('#4c2c1e'))
    mb_back.outline(C('#170c07'))
    mb_front.poly([(1, 5), (43, 5), (39, 10), (34, 12), (10, 12), (5, 10)], hull)
    mb_front.line(4, 8, 40, 8, C('#5b3422'))
    mb_front.rect(1, 5, 43, 5, C('#b47a52'))
    mb_front.rim(C('#b47a52'), C('#4f2e1e'), base_only=hull)
    mb_front.outline(C('#170c07'))
    out['boat_mini_back'] = mb_back
    out['boat_mini_front'] = mb_front
    return out, {'pierLamps': pier_lamps, 'pierTop': top}


# =============================================================== utilería animada

def heart_mask(w: int) -> np.ndarray:
    h = int(round(w * 0.9))
    m = np.zeros((h, w), bool)
    for y in range(h):
        for x in range(w):
            X = (x + 0.5) / w * 2.4 - 1.2
            Y = 1.15 - (y + 0.5) / h * 2.3
            v = (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3
            m[y, x] = v <= 0
    return m


def pixel_heart(w: int, base=C('#ef618d'), hl=C('#ffb9d1'), sh=C('#b92d61'), out_c=C('#5a0f2e')) -> Layer:
    m = heart_mask(w)
    h, ww = m.shape
    l = Layer(ww + 2, h + 2)
    l.a[1:h + 1, 1:ww + 1][m] = base
    l.rim(hl, sh, base_only=base, width_s=max(1, w // 9))
    # brillo
    bx, by = 1 + int(ww * 0.25), 1 + int(h * 0.22)
    l.px(bx, by, C('#ffffff'))
    if w >= 13:
        l.px(bx + 1, by, C('#ffe3ee')); l.px(bx, by + 1, C('#ffe3ee'))
    l.outline(out_c)
    return l


def props_sheet():
    sh = Sheet('props')
    # corazón: tamaños para el latido y el transporte
    for w in (7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 29, 33):
        hrt = pixel_heart(w)
        sh.add(f'heart.{w}', hrt, hrt.w // 2, hrt.h // 2)
    # farolillo de papel (3 parpadeos) y versión lejana
    for i, glowc in enumerate((C('#ffd27a'), C('#ffdf95'), C('#ffc766'))):
        l = Layer(11, 14)
        l.poly([(2, 1), (8, 1), (10, 10), (0, 10)], glowc)
        l.rect(2, 2, 7, 8, lighten(glowc, 0.45))
        l.rect(4, 3, 5, 7, C('#fff8e0'))
        l.line(0, 10, 10, 10, C('#c46a3a'))
        l.rect(4, 11, 6, 12, C('#ff8a3d'))
        l.px(5, 12 + (i % 2), C('#fff0a0'))
        l.outline(C('#7a3a22'))
        sh.add(f'lantern.{i}', l, 5, 12)
        s = Layer(5, 7)
        s.rect(1, 1, 3, 4, glowc); s.px(2, 2, C('#fff8e0')); s.px(2, 5, C('#ff8a3d'))
        s.outline(C('#7a3a22'))
        sh.add(f'lantern_s.{i}', s, 2, 5)
    # medusas bioluminiscentes (4 pulsos x 3 tamaños)
    for size, (rw, rh) in (('l', (11, 7)), ('m', (8, 5)), ('s', (5, 3))):
        for f in range(4):
            sq = [0, 1, 2, 1][f]
            W_, H_ = rw * 2 + 6, rh * 2 + 18
            l = Layer(W_, H_)
            cx = W_ // 2
            cy = rh + 2
            l.ellipse(cx, cy + sq * 0.5, rw - sq * 0.6, rh - sq * 0.3, C('#6FD6FF', 170))
            l.ellipse(cx, cy - 1 + sq * 0.5, rw - 2 - sq * 0.6, rh - 2, C('#b8f0ff', 200))
            l.ellipse(cx - rw // 3, cy - rh // 3, max(1, rw // 4), max(1, rh // 4), C('#ffffff', 230))
            # borde inferior de la campana
            for x in range(cx - rw + 1 + sq, cx + rw - sq):
                l.px(x, cy + rh - 1 + sq // 2, C('#3fb4e6', 220))
            # tentáculos ondulantes
            for k, tx in enumerate(range(cx - rw + 3, cx + rw - 2, max(2, rw // 3))):
                for j in range(rh + 8 + (k % 2) * 3):
                    xx = tx + round(math.sin((j + f * 2 + k) * 0.6) * 1.2)
                    a = max(40, 200 - j * 14)
                    l.px(xx, cy + rh + j, C('#8fe3ff', a))
            sh.add(f'jelly.{size}.{f}', l, cx, cy)
    # luna creciente
    moon = Layer(34, 34)
    moon.ellipse(16, 16, 14, 14, C('#fff4d6'))
    moon.ellipse(22, 12, 13, 13, (0, 0, 0, 0))
    mm = Layer(34, 34)
    mm.ellipse(16, 16, 14, 14, C('#fff4d6'))
    cut = Layer(34, 34)
    cut.ellipse(23, 12, 12.5, 12.5, C('#000000'))
    mm.a[cut.mask()] = 0
    mm.rim(C('#ffffff'), C('#e8cf9a'), base_only=C('#fff4d6'), ldir=(-1, 1), sdir=(1, -1))
    mm.px(8, 20, C('#e8cf9a')); mm.px(10, 24, C('#e8cf9a')); mm.px(7, 15, C('#e8cf9a'))
    sh.add('moon', mm, 17, 17)
    # estrella brillante (4 puntas) en 3 tamaños
    for i, r in enumerate((2, 3, 5)):
        s = Layer(r * 2 + 3, r * 2 + 3)
        c = r + 1
        s.line(c - r, c, c + r, c, C('#cfefff'))
        s.line(c, c - r, c, c + r, C('#cfefff'))
        s.rect(c - 1, c - 1, c + 1, c + 1, C('#ffffff'))
        if r >= 3:
            s.px(c - 1, c - 1, C('#9fe0ff')); s.px(c + 1, c + 1, C('#9fe0ff'))
        sh.add(f'star.{i}', s, c, c)
    sh.write(ENV)


# =============================================================== personajes mini (final)

def mini_couple_sheet():
    """Pareja sentada en el bote, escala mini para el plano general final."""
    from characters import SERGIO as SP, CIELO as CP, SKIN, SKIN_SH, SKIN_OUT, BLUSH
    sh = Sheet('couple_mini')
    for pose in ('look', 'lean'):
        for blink in (0, 1):
            l = Layer(44, 24)
            lean = 1 if pose == 'lean' else 0
            # Sergio (izquierda, mira a la derecha)
            sx = 13 + lean
            l.rect(sx - 3, 12, sx + 3, 19, SP['suit'])
            l.rect(sx - 1, 12, sx + 1, 15, SP['shirt'])
            l.px(sx, 13, SP['tie']); l.px(sx, 14, SP['tie'])
            l.ellipse(sx, 7, 4.2, 4, SKIN)
            l.ellipse(sx - 0.5, 4.5, 4.6, 2.8, SP['hair'])
            l.px(sx + 3, 6, SP['hair']); l.px(sx + 4, 6, SP['hair'])
            l.px(sx - 3, 7, C('#3a3541'))
            l.px(sx + 2, 8, SP['eye_dk'] if not blink else SKIN_SH)
            l.px(sx + 3, 9, C('#f2879f'))
            # Cielo (derecha, mira a la izquierda)
            cx = 31 - lean
            l.rect(cx - 4, 17, cx + 4, 19, CP['ivory'])
            l.rect(cx - 3, 12, cx + 3, 16, CP['lace'])
            l.ellipse(cx + 1, 10, 4.5, 6, CP['hair'])  # melena
            l.ellipse(cx, 8, 3.9, 3.7, SKIN)
            l.ellipse(cx + 0.5, 5, 4.4, 2.6, CP['hair'])
            l.rect(cx + 3, 6, cx + 4, 14, CP['hair'])
            l.px(cx - 2, 9, CP['eye_dk'] if not blink else SKIN_SH)
            l.px(cx - 3, 10, C('#f2879f'))
            l.rim(None, None)
            l.outline(C('#0a0810'))
            sh.add(f'{pose}.{blink}', l, 22, 19)
    sh.write(ENV)


def build():
    ENV.mkdir(parents=True, exist_ok=True)
    g, glights = garden()
    for k, v in g.items():
        v.save(ENV / f'{k}.png')
    lk, lmeta = lake()
    for k, v in lk.items():
        v.save(ENV / f'{k}.png')
    (ENV / 'layout.json').write_text(json.dumps({'garden': glights, 'lake': lmeta, 'gardenWidth': GW, 'lakeWidth': LW},
                                                default=lambda o: int(o) if hasattr(o, '__int__') else o), encoding='utf-8')
    props_sheet()
    mini_couple_sheet()
    print('ok')


if __name__ == '__main__':
    build()
