"""
Regalos de «Para Cielo» (escena 06): caja con lazo, flores (rosa, peonía, tulipán),
ramo y sobre con carta (v1.2: sin peluches).

Cada regalo se exporta a la carpeta de su propio submódulo para que pueda
modificarse sin tocar los demás:
  src/scenes/06-regalos/assets/box.*
  src/scenes/06-regalos/flores/assets/flores.*
  src/scenes/06-regalos/carta/assets/carta.*

"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np

from pixkit import C, Layer, Sheet, darken, lighten, mix, shift, dither_mask

ROOT = Path(__file__).resolve().parents[2]
G = ROOT / 'src' / 'scenes' / '06-regalos'

OUT = C('#2a0f1c')
PINK = C('#F3A5C4')
PINK2 = C('#EF618D')
PINK3 = C('#b92d61')
CREAM = C('#f6ead2')
CREAM_SH = C('#dcc7a0')
CREAM_HL = C('#fffaf0')
LEAF = C('#3f8a55')
LEAF_HL = C('#6dbb6f')
LEAF_SH = C('#24583a')


# =============================================================== caja

def gift_box():
    sh = Sheet('box')
    W, H = 48, 52
    body_c, body_hl, body_sh = C('#2b4f9a'), C('#4f7bd0'), C('#1a3170')   # azul noche luminoso
    rib, rib_hl, rib_sh = PINK, C('#ffd3e4'), PINK2

    def body_layer():
        l = Layer(W, H)
        l.rect(7, 26, 40, 49, body_c)
        l.rect(7, 26, 40, 27, body_sh)
        # topos dorados
        for (x, y) in ((11, 31), (19, 37), (33, 33), (13, 44), (36, 43), (27, 46)):
            l.px(x, y, C('#ffd27a'))
        l.rect(22, 26, 25, 49, rib)          # cinta vertical
        l.rect(22, 26, 22, 49, rib_hl)
        l.rect(25, 26, 25, 49, rib_sh)
        l.rim(body_hl, body_sh, base_only=body_c)
        l.outline(C('#0b1433'))
        return l

    def lid_layer(dy=0, tilt=0):
        l = Layer(W, H)
        y0 = 19 + dy
        l.poly([(5, y0 + tilt), (42, y0 - tilt), (42, y0 + 7 - tilt), (5, y0 + 7 + tilt)], body_c)
        l.rect(22, y0 - 1, 25, y0 + 7, rib)
        l.rect(22, y0 - 1, 22, y0 + 7, rib_hl)
        l.rim(body_hl, body_sh, base_only=body_c)
        l.outline(C('#0b1433'))
        return l, y0

    def bow_layer(y0, stage):
        """stage 0 = lazo atado; 1..3 = se afloja; 4 = cintas sueltas caídas."""
        l = Layer(W, H)
        cx = 24
        if stage == 0:
            l.ellipse(cx - 6, y0 - 4, 6, 4, rib)
            l.ellipse(cx + 6, y0 - 4, 6, 4, rib)
            l.ellipse(cx - 6, y0 - 4, 2.5, 1.6, rib_sh)
            l.ellipse(cx + 6, y0 - 4, 2.5, 1.6, rib_sh)
            l.thick([(cx - 1, y0 - 1), (cx - 6, y0 + 6)], 1.6, rib)
            l.thick([(cx + 1, y0 - 1), (cx + 7, y0 + 6)], 1.6, rib)
        elif stage in (1, 2, 3):
            k = stage
            l.ellipse(cx - 6 - k, y0 - 4 + k, 6 - k, 4 - k * 0.8, rib)
            l.ellipse(cx + 6 + k, y0 - 4 + k, 6 - k, 4 - k * 0.8, rib)
            l.thick([(cx - 1, y0 - 1), (cx - 8 - k * 2, y0 + 4 + k * 2)], 1.6, rib)
            l.thick([(cx + 1, y0 - 1), (cx + 9 + k * 2, y0 + 4 + k * 2)], 1.6, rib)
        else:
            # cintas sueltas a los lados de la caja
            for s in (-1, 1):
                pts = [(cx + s * 2, y0), (cx + s * 10, y0 + 3), (cx + s * 16, y0 + 10), (cx + s * 18, y0 + 18)]
                l.thick(pts, 1.5, rib)
        l.ellipse(cx, y0 - 2, 2.4, 2.2, rib)
        l.rim(rib_hl, rib_sh, base_only=rib)
        l.outline(PINK3)
        return l

    body = body_layer()
    for stage in range(5):
        lid, y0 = lid_layer()
        full = Layer(W, H)
        full.blit_fast(body)
        full.blit_fast(lid)
        full.blit_fast(bow_layer(y0, stage))
        sh.add(f'untie.{stage}', full, 24, 49)
    # tapa levantándose (sin lazo), 4 fotogramas
    for i, (dy, tilt) in enumerate(((-3, 0), (-8, 1), (-14, 2), (-20, 3))):
        lid, y0 = lid_layer(0, 0)
        full = Layer(W, H + 30)
        b2 = Layer(W, H + 30)
        b2.blit_fast(body, 0, 30)
        l2, y0 = lid_layer(dy, tilt)
        l3 = Layer(W, H + 30)
        l3.blit_fast(l2, 0, 30)
        full.blit_fast(b2)
        # resplandor interior
        if i >= 1:
            g = Layer(W, H + 30)
            g.rect(9, 30 + 26, 38, 30 + 27, C('#fff1bf'))
            full.blit_fast(g)
        full.blit_fast(l3)
        sh.add(f'open.{i}', full, 24, 49 + 30)
    # caja abierta vacía (sin tapa)
    e = Layer(W, H)
    e.blit_fast(body)
    e.rect(9, 26, 38, 27, C('#0e1a44'))
    sh.add('empty', e, 24, 49)
    sh.anim('untie', [f'untie.{i}' for i in range(5)], 6)
    sh.anim('open', [f'open.{i}' for i in range(4)], 8)
    sh.write(G / 'assets')


# =============================================================== flores

def rose(stage: int) -> Layer:
    """Rosa rosa intenso: espiral de pétalos; stage 0 capullo → 4 abierta."""
    l = Layer(15, 15)
    c, hl, shd, dk = C('#e0527f'), C('#ff9cbc'), C('#a92b58'), C('#6e1838')
    cx, cy = 7, 7
    if stage == 0:
        l.ellipse(cx, cy + 2, 2, 3, c)
        l.px(cx, cy - 1, hl)
        l.poly([(cx - 2, cy + 3), (cx, cy + 6), (cx + 2, cy + 3)], LEAF)
    else:
        r = 2 + stage
        l.ellipse(cx, cy, r, r * 0.85, c)
        # espiral
        for t in np.linspace(0, 4.5 * math.pi, 60):
            rr = (t / (4.5 * math.pi)) * (r - 0.6)
            l.px(cx + math.cos(t) * rr, cy + math.sin(t) * rr * 0.85, shd)
        l.px(cx, cy, dk)
        l.rim(hl, None, base_only=c)
        l.px(cx - r + 1, cy - 1, hl)
    l.outline(C('#4a0f24'))
    return l


def peony(stage: int) -> Layer:
    """Peonía rosa pálido: redonda, esponjosa, muchos pétalos con volantes."""
    l = Layer(17, 17)
    c, hl, shd = C('#f7b6cf'), C('#ffe4ee'), C('#d77fa2')
    cx, cy = 8, 8
    if stage == 0:
        l.ellipse(cx, cy + 1, 3, 3, C('#e795b4'))
        l.px(cx - 1, cy, hl)
    else:
        r = 2.5 + stage * 1.2
        # pétalos exteriores ondulados
        for a in np.linspace(0, 2 * math.pi, 9, endpoint=False):
            l.ellipse(cx + math.cos(a) * r * 0.55, cy + math.sin(a) * r * 0.5, r * 0.5, r * 0.45, c)
        l.ellipse(cx, cy, r * 0.7, r * 0.6, c)
        l.rim(hl, shd, base_only=c)
        # volantes interiores
        for a in np.linspace(0, 2 * math.pi, 6, endpoint=False):
            l.px(cx + math.cos(a) * r * 0.35, cy + math.sin(a) * r * 0.3, shd)
        l.ellipse(cx, cy - 0.5, max(1, r * 0.25), max(1, r * 0.2), hl)
        if stage >= 3:
            l.px(cx, cy, C('#ffe08a'))
    l.outline(C('#6b2a45'))
    return l


def tulip(stage: int) -> Layer:
    """Tulipán coral-rosa: copa de tres pétalos, alargado."""
    l = Layer(11, 15)
    c, hl, shd = C('#f4789c'), C('#ffc0d2'), C('#c24770')
    cx = 5
    h = 3 + stage
    top = 12 - h
    l.poly([(cx - 3, top + 1), (cx + 3, top + 1), (cx + 3, 12 - 2), (cx + 1, 12), (cx - 1, 12), (cx - 3, 12 - 2)], c)
    # puntas de pétalos
    l.poly([(cx - 3, top + 1), (cx - 2, top - 1), (cx - 1, top + 1)], c)
    l.poly([(cx + 1, top + 1), (cx + 2, top - 1), (cx + 3, top + 1)], c)
    l.poly([(cx - 1, top + 1), (cx, top - 2 if stage > 1 else top), (cx + 1, top + 1)], hl)
    l.line(cx, top + 1, cx, 11, shd)
    if stage >= 3:
        # se abre un poco
        l.px(cx - 4, top, c); l.px(cx + 4, top, c)
    l.rim(hl, shd, base_only=c)
    l.outline(C('#5a1530'))
    return l


def stem_with_leaves(h: int, side: int = 1) -> Layer:
    l = Layer(9, h + 2)
    l.line(4, 0, 4, h, LEAF)
    l.px(5, 0, LEAF_HL)
    ly = h // 2
    l.poly([(4, ly), (4 + side * 4, ly - 3), (4 + side * 2, ly + 1)], LEAF)
    l.rim(LEAF_HL, LEAF_SH, base_only=LEAF)
    l.outline(C('#0f2a1a'))
    return l


def bouquet() -> Layer:
    """Ramo final: papel crema, lazo rosa, rosas + peonías + tulipanes distinguibles."""
    W, H = 46, 60
    l = Layer(W, H)
    back = Layer(W, H)
    # papel crema (parte trasera, abierto en abanico)
    back.poly([(2, 10), (44, 10), (28, 46), (18, 46)], CREAM_SH)
    back.poly([(4, 8), (20, 6), (23, 46)], CREAM)
    back.poly([(42, 8), (26, 6), (23, 46)], CREAM)
    back.rim(CREAM_HL, CREAM_SH, base_only=CREAM)
    back.outline(C('#5a4630'))
    l.blit_fast(back)
    # tallos
    for x in (17, 20, 23, 26, 29):
        l.line(x, 20, 23 + (x - 23) // 3, 50, LEAF)
    # hojas de relleno
    for (x, y, s) in ((8, 16, -1), (38, 16, 1), (12, 24, -1), (34, 24, 1)):
        lf = Layer(W, H)
        lf.poly([(x, y), (x + s * 6, y - 5), (x + s * 3, y + 2)], LEAF)
        lf.rim(LEAF_HL, LEAF_SH, base_only=LEAF)
        lf.outline(C('#0f2a1a'))
        l.blit_fast(lf)
    # flores: peonías detrás, rosas, tulipanes
    for (fx, fy) in ((10, 10), (33, 9)):
        p = peony(4)
        l.blit_fast(p, fx - 8, fy - 8)
    for (fx, fy) in ((22, 6), (16, 17), (29, 17)):
        r = rose(4)
        l.blit_fast(r, fx - 7, fy - 7)
    for (fx, fy) in ((7, 20), (39, 19), (23, 19)):
        t = tulip(4)
        l.blit_fast(t, fx - 5, fy - 12)
    # papel delantero (cono) que tapa los tallos
    front = Layer(W, H)
    front.poly([(8, 26), (38, 26), (27, 56), (19, 56)], CREAM)
    front.line(23, 28, 23, 55, CREAM_SH)
    front.line(15, 27, 21, 55, CREAM_SH)
    front.rim(CREAM_HL, CREAM_SH, base_only=CREAM)
    front.outline(C('#5a4630'))
    l.blit_fast(front)
    # lazo rosa
    bow = Layer(W, H)
    bow.ellipse(18, 40, 4, 3, PINK)
    bow.ellipse(28, 40, 4, 3, PINK)
    bow.thick([(22, 41), (18, 50)], 1.4, PINK)
    bow.thick([(24, 41), (29, 50)], 1.4, PINK)
    bow.rect(21, 38, 25, 42, PINK)
    bow.rim(C('#ffd3e4'), PINK2, base_only=PINK)
    bow.outline(PINK3)
    l.blit_fast(bow)
    return l


def flores_sheet():
    sh = Sheet('flores')
    for kind, fn in (('rose', rose), ('peony', peony), ('tulip', tulip)):
        for s in range(5):
            fl = fn(s)
            sh.add(f'{kind}.{s}', fl, fl.w // 2, fl.h // 2)
    st = stem_with_leaves(16, 1)
    sh.add('stem.r', st, 4, 0)
    st = stem_with_leaves(16, -1)
    sh.add('stem.l', st, 4, 0)
    b = bouquet()
    sh.add('bouquet', b, 23, 56)
    # versión pequeña del ramo para el bote
    small = Layer(16, 20)
    for (fx, fy, c) in ((4, 4, C('#f7b6cf')), (8, 3, C('#e0527f')), (12, 5, C('#f4789c')), (6, 7, C('#e0527f')), (10, 7, C('#f7b6cf'))):
        small.ellipse(fx, fy, 2, 1.8, c)
    small.poly([(2, 8), (14, 8), (10, 19), (6, 19)], CREAM)
    small.px(7, 12, PINK); small.px(8, 12, PINK); small.px(9, 12, PINK)
    small.rim(None, None)
    small.outline(C('#4a2a2a'))
    sh.add('bouquet_s', small, 8, 19)
    sh.write(G / 'flores' / 'assets')


# =============================================================== carta

def carta_sheet():
    sh = Sheet('carta')
    W, H = 56, 64
    env, env_hl, env_sh = CREAM, CREAM_HL, C('#cbb48a')
    seal = C('#d9416f')

    def envelope(flap_open: float, seal_on: bool, letter_up: int):
        l = Layer(W, H)
        ex0, ex1, ey0, ey1 = 6, 49, 30, 58
        # interior / solapa trasera abierta
        if flap_open > 0:
            ty = ey0 - int(16 * flap_open)
            l.poly([(ex0, ey0), (ex1, ey0), ((ex0 + ex1) // 2, ty)], env_sh)
        # carta que asoma
        if letter_up > 0:
            p = Layer(W, H)
            p.rect(ex0 + 4, ey0 + 2 - letter_up, ex1 - 4, ey1 - 4, C('#fffdf6'))
            for y in range(ey0 + 6 - letter_up, ey1 - 6, 3):
                p.line(ex0 + 8, y, ex1 - 10 - (y % 7), y, C('#d8cdb8'))
            p.outline(C('#8a7a5a'))
            l.blit_fast(p)
        body = Layer(W, H)
        body.rect(ex0, ey0, ex1, ey1, env)
        # pliegues en V inferiores
        body.line(ex0, ey1, (ex0 + ex1) // 2, ey0 + 14, env_sh)
        body.line(ex1, ey1, (ex0 + ex1) // 2, ey0 + 14, env_sh)
        body.rim(env_hl, env_sh, base_only=env)
        body.outline(C('#6b5a3c'))
        l.blit_fast(body)
        if flap_open == 0:
            fl = Layer(W, H)
            fl.poly([(ex0, ey0), (ex1, ey0), ((ex0 + ex1) // 2, ey0 + 15)], C('#efe0c0'))
            fl.rim(env_hl, env_sh)
            fl.outline(C('#6b5a3c'))
            l.blit_fast(fl)
        if seal_on:
            s = Layer(W, H)
            sx, sy = (ex0 + ex1) // 2, ey0 + 14
            s.ellipse(sx, sy, 4.5, 4.2, seal)
            hrt = [(sx - 1, sy - 1), (sx + 1, sy - 1), (sx - 2, sy), (sx - 1, sy), (sx, sy), (sx + 1, sy), (sx + 2, sy), (sx - 1, sy + 1), (sx, sy + 1), (sx + 1, sy + 1), (sx, sy + 2)]
            for (x, y) in hrt:
                s.px(x, y - 1, C('#ffb3c9'))
            s.rim(C('#ff7ea2'), C('#9a1f45'), base_only=seal)
            s.outline(C('#5a0f26'))
            l.blit_fast(s)
        return l

    sh.add('closed', envelope(0, True, 0), 28, 58)
    # icono pequeño para el jardín
    ic = Layer(24, 18)
    ic.rect(1, 2, 22, 15, env)
    ic.line(1, 2, 11, 9, env_sh); ic.line(22, 2, 12, 9, env_sh)
    ic.rim(env_hl, env_sh, base_only=env)
    ic.ellipse(11.5, 9, 2.2, 2, seal)
    ic.px(11, 8, C('#ffb3c9')); ic.px(12, 8, C('#ffb3c9'))
    ic.outline(C('#6b5a3c'))
    sh.add('icon', ic, 12, 16)
    sh.add('seal_off', envelope(0, False, 0), 28, 58)
    sh.add('flap.0', envelope(0.5, False, 0), 28, 58)
    sh.add('flap.1', envelope(1.0, False, 0), 28, 58)
    for i, up in enumerate((6, 14, 22)):
        sh.add(f'letter.{i}', envelope(1.0, False, up), 28, 58)
    # sello suelto (para animarlo al saltar)
    s = Layer(11, 11)
    s.ellipse(5, 5, 4.5, 4.2, seal)
    s.px(4, 4, C('#ffb3c9')); s.px(6, 4, C('#ffb3c9')); s.rect(4, 5, 6, 5, C('#ffb3c9')); s.px(5, 6, C('#ffb3c9'))
    s.rim(C('#ff7ea2'), C('#9a1f45'), base_only=seal)
    s.outline(C('#5a0f26'))
    sh.add('seal', s, 5, 5)
    sh.write(G / 'carta' / 'assets')


# =============================================================== decoración de la carta

def rose_big(stage: int) -> Layer:
    """Rosa rosada grande y detallada para la corona de la carta (0 capullo → 3 abierta)."""
    l = Layer(25, 25)
    base, hl, mid, shd, dk = C('#ec6f97'), C('#ffb3cb'), C('#d9527f'), C('#b33461'), C('#7a1d43')
    cx, cy = 12, 12
    if stage == 0:
        l.ellipse(cx, cy + 2, 3, 4, mid)
        l.poly([(cx - 3, cy + 3), (cx, cy + 8), (cx + 3, cy + 3)], LEAF)
        l.px(cx - 1, cy - 1, hl)
        l.rim(hl, shd, base_only=mid)
        l.outline(C('#4a0f24'))
        return l
    r = [0, 6.5, 8.5, 10.5][stage]
    # pétalos exteriores (5) en abanico
    for i, a in enumerate(np.linspace(-math.pi / 2, 1.5 * math.pi, 5, endpoint=False)):
        px_, py_ = cx + math.cos(a) * r * 0.45, cy + math.sin(a) * r * 0.42
        l.ellipse(px_, py_, r * 0.55, r * 0.5, shd if i % 2 else mid)
    l.ellipse(cx, cy, r * 0.72, r * 0.66, base)
    # copa interior y espiral
    l.ellipse(cx, cy - 0.5, r * 0.45, r * 0.4, mid)
    for t in np.linspace(0.6, 4.2 * math.pi, 90):
        rr = (t / (4.2 * math.pi)) * (r * 0.5)
        l.px(cx + math.cos(t) * rr, cy - 0.5 + math.sin(t) * rr * 0.9, shd if t < 3 * math.pi else dk)
    l.px(cx, cy - 1, dk)
    # bordes iluminados de los pétalos
    for a in np.linspace(math.pi * 1.05, math.pi * 1.9, 7):
        l.px(cx + math.cos(a) * r * 0.7, cy + math.sin(a) * r * 0.64, hl)
    l.rim(hl, None, base_only=base)
    l.outline(C('#4a0f24'))
    return l


def peony_big(stage: int) -> Layer:
    """Peonía grande, esponjosa y de volantes (0 capullo → 3 abierta)."""
    l = Layer(27, 27)
    base, hl, shd, deep = C('#f7bcd3'), C('#fff0f5'), C('#e08aac'), C('#c76a91')
    cx, cy = 13, 13
    if stage == 0:
        l.ellipse(cx, cy + 1, 4, 4, C('#eaa0bd'))
        l.px(cx - 1, cy - 1, hl)
        l.rim(hl, shd)
        l.outline(C('#6b2a45'))
        return l
    r = [0, 7.0, 9.5, 11.5][stage]
    # anillo exterior de volantes
    for a in np.linspace(0, 2 * math.pi, 11, endpoint=False):
        l.ellipse(cx + math.cos(a) * r * 0.62, cy + math.sin(a) * r * 0.55, r * 0.42, r * 0.36, base)
    l.rim(hl, deep, base_only=base)
    # anillo medio
    mid = Layer(27, 27)
    for a in np.linspace(0.3, 2 * math.pi + 0.3, 8, endpoint=False):
        mid.ellipse(cx + math.cos(a) * r * 0.35, cy - 0.5 + math.sin(a) * r * 0.3, r * 0.34, r * 0.3, base)
    mid.rim(hl, shd, base_only=base)
    l.blit_fast(mid)
    # corazón de volantes
    l.ellipse(cx, cy - 1, r * 0.28, r * 0.24, hl)
    for a in np.linspace(0, 2 * math.pi, 7, endpoint=False):
        l.px(cx + math.cos(a) * r * 0.2, cy - 1 + math.sin(a) * r * 0.17, shd)
    if stage >= 2:
        l.px(cx, cy - 1, C('#ffe08a')); l.px(cx + 1, cy - 1, C('#f5c25a'))
    l.outline(C('#6b2a45'))
    return l


def tulip_big(stage: int) -> Layer:
    """Tulipán rosa coral alargado (0 cerrado → 2 entreabierto)."""
    l = Layer(15, 21)
    base, hl, shd = C('#f4789c'), C('#ffc4d5'), C('#c24770')
    cx, bot = 7, 18
    h = [9, 11, 12][stage]
    top = bot - h
    w = [3, 4, 5][stage]
    l.poly([(cx - w, top + 2), (cx + w, top + 2), (cx + w, bot - 3), (cx + 2, bot), (cx - 2, bot), (cx - w, bot - 3)], base)
    l.poly([(cx - w, top + 3), (cx - w + 1, top - 1), (cx - 1, top + 3)], base)
    l.poly([(cx + 1, top + 3), (cx + w - 1, top - 1), (cx + w, top + 3)], base)
    l.poly([(cx - 2, top + 3), (cx, top - 2), (cx + 2, top + 3)], hl)
    l.line(cx, top + 3, cx, bot - 2, shd)
    l.line(cx - w + 1, top + 4, cx - w + 1, bot - 4, hl)
    l.rim(hl, shd, base_only=base)
    l.outline(C('#5a1530'))
    return l


def leaf_big(angle_deg: float, length: int = 11) -> Layer:
    """Hoja lanceolada orientada (para rellenar la corona)."""
    S = 25
    l = Layer(S, S)
    c = S // 2
    a = math.radians(angle_deg)
    dx, dy = math.cos(a), math.sin(a)
    nx, ny = -dy, dx
    tip = (c + dx * length, c + dy * length)
    wmax = length * 0.28
    pts_l, pts_r = [], []
    for i in range(0, 11):
        t = i / 10
        wv = math.sin(t * math.pi) * wmax
        bx, by = c + dx * length * t, c + dy * length * t
        pts_l.append((bx + nx * wv, by + ny * wv))
        pts_r.append((bx - nx * wv, by - ny * wv))
    l.poly(pts_l + pts_r[::-1], LEAF)
    l.line(c, c, tip[0] - dx, tip[1] - dy, LEAF_SH)
    l.rim(LEAF_HL, LEAF_SH, base_only=LEAF)
    l.outline(C('#0f2a1a'))
    return l


def carta_deco():
    sh = Sheet('deco')
    for s in range(4):
        f = rose_big(s); sh.add(f'rose.{s}', f, 12, 12)
        f = peony_big(s); sh.add(f'peony.{s}', f, 13, 13)
    for s in range(3):
        f = tulip_big(s); sh.add(f'tulip.{s}', f, 7, 18)
    for i, ang in enumerate(range(0, 360, 45)):
        sh.add(f'leaf.{i}', leaf_big(ang), 12, 12)
    # capullos pequeños
    for i, col in enumerate((C('#ec6f97'), C('#f7bcd3'))):
        b = Layer(7, 9)
        b.ellipse(3, 3, 2, 2.5, col)
        b.poly([(1, 4), (3, 8), (5, 4)], LEAF)
        b.rim(lighten(col, 0.4), darken(col, 0.25), base_only=col)
        b.outline(C('#4a0f24'))
        sh.add(f'bud.{i}', b, 3, 4)
    # pétalos que caen (4 giros × 3 tonos)
    petal_shapes = [
        [(0, 1), (1, 0), (2, 0), (3, 1), (2, 2), (1, 2)],
        [(1, 0), (2, 1), (2, 2), (1, 3), (0, 2), (0, 1)],
        [(0, 0), (1, 0), (2, 1), (3, 2), (2, 2), (1, 1)],
        [(1, 0), (1, 1), (1, 2), (0, 1), (2, 1)],
    ]
    for ci, col in enumerate((C('#f3a5c4'), C('#ec6f97'), C('#ffe4ee'))):
        for fi, shape in enumerate(petal_shapes):
            p = Layer(5, 5)
            for (x, y) in shape:
                p.px(x + 1, y + 1, col)
            p.px(shape[0][0] + 1, shape[0][1] + 1, lighten(col, 0.45))
            sh.add(f'petal.{ci}.{fi}', p, 2, 2)
    # destellos cálidos
    for i, r in enumerate((1, 2, 3)):
        sp = Layer(9, 9)
        for k in range(-r, r + 1):
            a = 255 if abs(k) < r else 150
            sp.px(4 + k, 4, C('#fff1bf', a)); sp.px(4, 4 + k, C('#fff1bf', a))
        sp.px(4, 4, C('#ffffff'))
        sh.add(f'spark.{i}', sp, 4, 4)
    # corazones discretos
    for i, (col, big) in enumerate(((C('#ef618d'), False), (C('#f3a5c4'), True))):
        h = Layer(9, 8)
        if big:
            pts = [(1, 1), (2, 0), (3, 1), (4, 2), (5, 1), (6, 0), (7, 1)]
            h.ellipse(2.5, 2, 1.8, 1.6, col); h.ellipse(5.5, 2, 1.8, 1.6, col)
            h.poly([(0.6, 2.5), (7.4, 2.5), (4, 6.4)], col)
            h.px(2, 1, C('#ffffff'))
            h.outline(C('#5a0f26'))
        else:
            for (x, y) in [(1, 0), (3, 0), (0, 1), (1, 1), (2, 1), (3, 1), (4, 1), (1, 2), (2, 2), (3, 2), (2, 3)]:
                h.px(x + 2, y + 2, col)
            h.px(3, 2, C('#ffd3e4'))
        sh.add(f'heart.{i}', h, 4, 4)
    sh.write(G / 'carta' / 'assets')


def build():
    gift_box()
    flores_sheet()
    carta_sheet()
    carta_deco()
    print('ok')


if __name__ == '__main__':
    build()
