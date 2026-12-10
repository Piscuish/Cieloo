"""
Personajes de «Para Cielo»: Sergio y Cielo en proporción chibi.

Continuidad obligatoria (PROMPT_CLAUDE.md):
- Sergio: cabello negro ondulado arriba, low fade lateral, flequillo hacia delante, poca frente,
  sin gafas, sin barba ni bigote. Traje negro, camisa azul intensa, corbata negra, zapatos negros.
- Cielo: rubio claro suelto, sin balaca. Vestido con cuerpo y mangas largas de encaje negro,
  falda blanco marfil en capas con bordes de encaje negro, zapatos negros.

Cada personaje se compone en capas: pelo trasero → cuerpo → cabeza → brazo delantero.
Marco de 48×72; ancla en los pies (24, 68).
"""
from __future__ import annotations

from pixkit import C, Layer, darken, lighten, mix, dither_mask

W, H = 48, 72
AX, AY = 24, 68

# ---------------------------------------------------------------- paletas
SKIN = C('#f7d2b6')
SKIN_SH = C('#e3aa8c')
SKIN_HL = C('#fff0e2')
SKIN_OUT = C('#a1604e')
BLUSH = C('#f2879f', 150)
BLUSH_STRONG = C('#ee6f8e', 200)
MOUTH = C('#8c2f43')
MOUTH_IN = C('#5e1a2a')
TONGUE = C('#e9778a')
WHITE = C('#ffffff')
SWEAT = C('#a8e4ff')

SERGIO = dict(
    hair=C('#1c1924'), hair_hl=C('#4a4462'), hair_hl2=C('#7a7398'), hair_out=C('#08070b'),
    fade=C('#3a3541'), fade2=C('#7d6460'),
    suit=C('#1d1c27'), suit_hl=C('#34334b'), suit_sh=C('#100f17'), suit_out=C('#06050a'),
    shirt=C('#2a5ff0'), shirt_hl=C('#6b9bff'), shirt_sh=C('#1c3fb4'),
    tie=C('#0c0b11'), tie_hl=C('#2e2c3d'),
    shoe=C('#121118'), shoe_hl=C('#6a6884'),
    eye=C('#2b1f42'), eye_dk=C('#140d22'), eye_lo=C('#53407a'), brow=C('#14121a'),
)

CIELO = dict(
    hair=C('#f2d995'), hair_hl=C('#fff4cc'), hair_sh=C('#d4ad66'), hair_dk=C('#b38945'), hair_out=C('#8a6232'),
    lace=C('#1a1720'), lace_hl=C('#433a4d'), lace_sheer=C('#6f5560'), lace_out=C('#07060a'),
    ivory=C('#f7f1e3'), ivory_sh=C('#ddd2ba'), ivory_hl=C('#fffef8'), ivory_out=C('#9a8d74'),
    trim=C('#1b1820'),
    shoe=C('#121118'), shoe_hl=C('#6a6884'),
    eye=C('#3a1f1c'), eye_dk=C('#160b0e'), eye_lo=C('#a0684c'), brow=C('#b8904f'), lash=C('#160b0e'),
)


def new() -> Layer:
    return Layer(W, H)


def finish(l: Layer, out, light=None, shadow=None, base=None) -> Layer:
    if light is not None or shadow is not None:
        l.rim(light, shadow, base_only=base)
    l.outline(out)
    return l


# ---------------------------------------------------------------- brazos y manos

def arm(pts, sleeve, sleeve_hl, sleeve_sh, out, cuff=None, hand=True, width=5, hand_r=2.0) -> Layer:
    """Brazo articulado: hombro → codo → muñeca. Mano redonda al final."""
    l = new()
    l.thick(pts, width, sleeve)
    l.rim(sleeve_hl, sleeve_sh, base_only=sleeve)
    l.outline(out)
    if cuff is not None:
        (x0, y0), (x1, y1) = pts[-2], pts[-1]
        l.px(x1, y1, cuff)
    if hand:
        h = new()
        x, y = pts[-1]
        dx = x - pts[-2][0]
        dy = y - pts[-2][1]
        n = max(1e-6, (dx * dx + dy * dy) ** 0.5)
        hx, hy = x + dx / n * 2.2, y + dy / n * 2.2
        h.ellipse(hx, hy, hand_r, hand_r, SKIN)
        h.rim(SKIN_HL, SKIN_SH, base_only=SKIN)
        h.outline(SKIN_OUT)
        l.blit_fast(h)
    return l


def hand_only(x, y, r=2.0) -> Layer:
    h = new()
    h.ellipse(x, y, r, r, SKIN)
    h.rim(SKIN_HL, SKIN_SH, base_only=SKIN)
    h.outline(SKIN_OUT)
    return h


def leg(pts, color, hl, sh, out, width=6) -> Layer:
    l = new()
    l.thick(pts, width, color)
    l.rim(hl, sh, base_only=color)
    l.outline(out)
    return l


def shoe(x, y, facing, p, heel=False) -> Layer:
    """Zapato negro. facing: 'f' frente, 'r' hacia la derecha, 'l' hacia la izquierda."""
    l = new()
    if facing == 'f':
        l.ellipse(x, y, 3.5 if not heel else 2.5, 2, p['shoe'])
        l.rect(x - (3 if not heel else 2), y, x + (3 if not heel else 2), y + 1, p['shoe'])
    else:
        d = 1 if facing == 'r' else -1
        if heel:
            l.ellipse(x + d, y, 3, 1.5, p['shoe'])
            l.rect(x - d * 2, y, x - d * 2, y + 2, p['shoe'])  # tacón
        else:
            l.ellipse(x + d * 1.5, y, 4, 2, p['shoe'])
            l.rect(x - d * 2, y, x + d * 4, y + 1, p['shoe'])
    l.rim(p['shoe_hl'], None, base_only=p['shoe'])
    l.outline(C('#050408'))
    return l


# ---------------------------------------------------------------- caras

def eyes(l: Layer, p, ex, ey, expr: str, blink: bool, female: bool, facing: str):
    """Dibuja los dos ojos. ex = lista de x izquierda de cada ojo."""
    for i, x in enumerate(ex):
        w = 3 if not (facing == 'r' and i == 1) else 2
        if blink or expr == 'happy':
            if expr == 'happy':  # ^ ^
                l.px(x, ey + 2, p['eye_dk'])
                l.px(x + 1, ey + 1, p['eye_dk'])
                if w == 3:
                    l.px(x + 2, ey + 2, p['eye_dk'])
            else:
                l.rect(x, ey + 2, x + w - 1, ey + 2, p['eye_dk'])
                if female:
                    l.px(x + (w if i == 1 else -1), ey + 1, p['lash'])
            continue
        top = ey
        if expr == 'soft':
            top = ey + 1
        if expr == 'surprised':
            top = ey - 1
        l.rect(x, top, x + w - 1, ey + 3, p['eye'])
        l.rect(x, top, x + w - 1, top, p['eye_dk'])
        if female:
            l.rect(x, top + 1, x + w - 1, top + 1, p['eye_dk'])
        l.px(x + (1 if w == 3 else 0), ey + 3, p['eye_lo'])
        # brillo
        l.px(x, top + 1, WHITE)
        if w == 3 and expr != 'soft':
            l.px(x + 2, ey + 2, lighten(p['eye'], 0.35))
        if female:
            # pestañas
            if i == 0:
                l.px(x - 1, top, p['lash'])
            else:
                l.px(x + w, top, p['lash'])
            l.rect(x, top - 0, x + w - 1, top, p['lash'])


def brows(l: Layer, p, ex, by, expr: str, facing: str):
    for i, x in enumerate(ex):
        w = 3 if not (facing == 'r' and i == 1) else 2
        inner_up = expr in ('nervous', 'surprised')
        if expr == 'nervous':
            # interior levantado
            if i == 0:
                l.px(x, by, p['brow']); l.px(x + 1, by, p['brow']); l.px(x + 2, by - 1, p['brow'])
            else:
                l.px(x, by - 1, p['brow']); l.px(x + 1, by, p['brow'])
                if w == 3:
                    l.px(x + 2, by, p['brow'])
        elif expr == 'surprised':
            l.rect(x, by - 1, x + w - 1, by - 1, p['brow'])
        elif expr in ('soft', 'blush', 'happy'):
            l.rect(x, by, x + w - 1, by, p['brow'])
        else:
            l.rect(x, by, x + w - 1, by, p['brow'])
        _ = inner_up


def mouth(l: Layer, cx, my, expr: str):
    if expr in ('neutral',):
        l.rect(cx - 1, my, cx + 1, my, MOUTH)
    elif expr in ('smile', 'soft', 'blush'):
        l.px(cx - 2, my - 1, MOUTH)
        l.rect(cx - 1, my, cx + 1, my, MOUTH)
        l.px(cx + 2, my - 1, MOUTH)
    elif expr == 'nervous':
        l.px(cx - 2, my, MOUTH); l.px(cx - 1, my - 1, MOUTH); l.px(cx, my, MOUTH); l.px(cx + 1, my - 1, MOUTH); l.px(cx + 2, my, MOUTH)
    elif expr in ('happy', 'talk'):
        w = 2 if expr == 'happy' else 1
        l.rect(cx - w, my - 1, cx + w, my + 1, MOUTH_IN)
        l.rect(cx - w + 1, my + 1, cx + w - 1, my + 1, TONGUE)
        if expr == 'happy':
            l.rect(cx - w, my - 1, cx + w, my - 1, WHITE)
    elif expr == 'surprised':
        l.rect(cx, my - 1, cx + 1, my + 1, MOUTH_IN)


def blush(l: Layer, xs, y, strong: bool):
    for x in xs:
        c = BLUSH_STRONG if strong else BLUSH
        l.rect(x, y, x + 2, y, c)
        if strong:
            l.px(x + 1, y - 1, BLUSH)
            l.px(x, y + 1, BLUSH)
            l.px(x + 2, y + 1, BLUSH)


# ---------------------------------------------------------------- cabezas: Sergio

def sergio_head(facing: str, expr: str, blink: bool, dy: int = 0):
    """Devuelve (capa_trasera, capa_delantera). facing 'f' o 'r'."""
    p = SERGIO
    back = new()
    face = new()
    cy = 22 + dy
    if facing == 'f':
        cx = 24
        # orejas
        for ex_ in (13, 35):
            face.ellipse(ex_, cy + 2, 1.2, 2, SKIN)
        face.ellipse(cx, cy, 11, 10, SKIN)
    else:
        cx = 25
        face.ellipse(15, cy + 2, 1.4, 2.2, SKIN)  # oreja visible (lado trasero)
        face.ellipse(cx, cy, 10.5, 10, SKIN)
        face.px(cx + 11, cy + 3, SKIN)  # punta de nariz en el perfil
    face.rim(SKIN_HL, SKIN_SH, base_only=SKIN)
    face.outline(SKIN_OUT)
    # sombra del pelo sobre la frente
    face.rect(cx - 9, cy - 3, cx + 9, cy - 3, SKIN_SH)

    # ---- pelo: ondulado arriba, flequillo hacia delante en mechones
    hair = new()
    hx = cx - (1 if facing == 'r' else 0)
    hair.ellipse(hx, cy - 8, 12, 7.5, p['hair'])
    hair.rect(cx - 11, cy - 9, cx + 11, cy - 6, p['hair'])
    # volumen ondulado irregular
    bumps = ((hx - 10, cy - 11, 3), (hx - 6, cy - 15, 3.5), (hx - 1, cy - 17, 3.5), (hx + 4, cy - 16, 3.5),
             (hx + 8, cy - 13, 3), (hx + 11, cy - 9, 2.5), (hx - 12, cy - 7, 2))
    for bx, by, r in bumps:
        hair.ellipse(bx, by, r, r - 0.5, p['hair'])
    # mechones del flequillo (triángulos que caen hacia delante, puntas a distinta altura)
    clumps = [(-12, 4, -10, -2), (-8, 5, -6, -3), (-4, 5, -2, -2), (0, 5, 2, -3), (4, 5, 6, -2), (8, 4, 10, -4)]
    if facing == 'r':
        clumps = [(x + 2, w, t + 3, y) for x, w, t, y in clumps]
    for x0, w, tx, ty in clumps:
        hair.poly([(cx + x0, cy - 8), (cx + x0 + w, cy - 8), (cx + tx, cy + ty)], p['hair'])
    m = hair.mask()
    for y in range(cy - 2, H):
        m[y, :] = False
    hair.clip_to(m)
    # brillos: crestas de onda (arcos cortos e irregulares)
    for (x0, y0) in ((hx - 8, cy - 13), (hx - 2, cy - 16), (hx + 4, cy - 14), (hx - 11, cy - 9), (hx + 9, cy - 11)):
        hair.px(x0, y0 + 1, p['hair_hl']); hair.px(x0 + 1, y0, p['hair_hl']); hair.px(x0 + 2, y0, p['hair_hl2'])
        hair.px(x0 + 3, y0 + 1, p['hair_hl'])
    # cada mechón: borde de luz a la izquierda y surco oscuro a la derecha
    for x0, w, tx, ty in clumps:
        hair.line(cx + x0 + 1, cy - 8, cx + (x0 + tx) / 2 + 1, cy + (ty - 8) / 2, p['hair_hl'])
        hair.line(cx + x0 + w, cy - 7, cx + tx + 1, cy + ty + 1, p['hair_out'])
    hair.outline(p['hair_out'])
    face.blit_fast(hair)

    # low fade: patillas cortas con degradado hacia la piel
    sides = (cx - 11, cx + 10) if facing == 'f' else (cx - 10,)
    for sx in sides:
        for y in range(cy - 4, cy + 2):
            k = (y - (cy - 4)) / 6
            for x in (sx, sx + 1):
                if k < 0.35:
                    face.px(x, y, p['fade'])
                elif k < 0.75:
                    if (x + y) % 2 == 0:
                        face.px(x, y, p['fade'])
                    else:
                        face.px(x, y, p['fade2'])
                else:
                    if (x + y) % 3 == 0:
                        face.px(x, y, p['fade2'])

    # ---- rasgos
    if facing == 'f':
        ex, mx = [cx - 7, cx + 5], cx
        bxs = [cx - 10, cx + 7]
    else:
        ex, mx = [cx - 4, cx + 5], cx + 3
        bxs = [cx - 7, cx + 7]
    eyes(face, p, ex, cy, expr, blink, False, facing)
    brows(face, p, ex, cy - 2, expr, facing)
    face.px(mx if facing == 'f' else cx + 9, cy + 3, SKIN_SH)  # nariz
    mouth(face, mx, cy + 6, expr)
    if expr in ('blush', 'nervous', 'happy', 'soft', 'smile'):
        blush(face, bxs, cy + 4, expr in ('blush',))
    if expr == 'nervous':
        sx = cx + 12 if facing == 'f' else cx + 11
        face.px(sx, cy - 5, SWEAT); face.px(sx, cy - 4, SWEAT); face.px(sx - 1, cy - 3, SWEAT); face.px(sx, cy - 3, WHITE)
    return back, face


# ---------------------------------------------------------------- cabezas: Cielo

def cielo_head(facing: str, expr: str, blink: bool, dy: int = 0):
    p = CIELO
    cy = 25 + dy
    cx = 24 if facing == 'f' else 25
    # ---- pelo trasero largo y suelto (detrás del cuerpo)
    back = new()
    back.ellipse(cx - (1 if facing == 'r' else 0), cy - 5, 13, 11, p['hair'])
    top_l, top_r = cx - 12, cx + 11
    if facing == 'r':
        top_l, top_r = cx - 13, cx + 7
    poly = [(top_l, cy - 4), (top_r, cy - 4), (top_r + 1, cy + 10), (top_r, cy + 18),
            (top_r - 2, cy + 21), (top_r - 5, cy + 19), (cx + 1, cy + 21), (top_l + 6, cy + 19),
            (top_l + 2, cy + 21), (top_l, cy + 18), (top_l - 1, cy + 10)]
    back.poly(poly, p['hair'])
    back.rim(p['hair_hl'], p['hair_sh'], base_only=p['hair'])
    # mechones (líneas) en la caída
    for x in range(top_l + 3, top_r - 1, 4):
        back.line(x, cy + 4, x + (1 if x < cx else -1), cy + 22, p['hair_sh'])
    back.outline(p['hair_out'])

    face = new()
    if facing == 'f':
        face.ellipse(cx, cy, 10.5, 9.5, SKIN)
    else:
        face.ellipse(cx, cy, 10, 9.5, SKIN)
        face.px(cx + 10, cy + 3, SKIN)
    face.rim(SKIN_HL, SKIN_SH, base_only=SKIN)
    face.outline(SKIN_OUT)

    # ---- pelo delantero: coronilla + flequillo ladeado + mechones laterales
    hair = new()
    hx = cx - (1 if facing == 'r' else 0)
    hair.ellipse(hx, cy - 6, 12, 7.5, p['hair'])
    hair.ellipse(hx - 3, cy - 10, 8, 5, p['hair'])
    hair.ellipse(hx + 4, cy - 10, 8, 5, p['hair'])
    # flequillo ladeado de izquierda a derecha (raya a la izquierda)
    part = cx - 4 if facing == 'f' else cx - 2
    hair.poly([(part, cy - 12), (cx + 12, cy - 6), (cx + 11, cy - 2), (cx + 8, cy - 4), (cx + 3, cy - 5),
               (cx - 1, cy - 6), (part - 2, cy - 7)], p['hair'])
    hair.poly([(part, cy - 12), (cx - 12, cy - 6), (cx - 11, cy - 2), (cx - 8, cy - 5), (part - 1, cy - 7)], p['hair'])
    # mechones laterales que enmarcan la cara y caen sobre los hombros
    if facing == 'f':
        hair.poly([(cx - 12, cy - 5), (cx - 9, cy - 3), (cx - 10, cy + 5), (cx - 10, cy + 13), (cx - 11, cy + 16),
                   (cx - 14, cy + 13), (cx - 13, cy + 4)], p['hair'])
        hair.poly([(cx + 12, cy - 5), (cx + 9, cy - 2), (cx + 10, cy + 5), (cx + 10, cy + 13), (cx + 11, cy + 16),
                   (cx + 14, cy + 13), (cx + 13, cy + 4)], p['hair'])
    else:
        hair.poly([(cx - 11, cy - 6), (cx - 8, cy - 4), (cx - 9, cy + 6), (cx - 9, cy + 13), (cx - 11, cy + 15),
                   (cx - 13, cy + 10), (cx - 12, cy + 2)], p['hair'])
    hair.rim(p['hair_hl'], p['hair_sh'], base_only=p['hair'])
    # brillo de anillo
    hair.line(hx - 7, cy - 12, hx - 2, cy - 14, p['hair_hl'])
    hair.line(hx + 1, cy - 14, hx + 6, cy - 13, p['hair_hl'])
    hair.px(hx - 4, cy - 12, WHITE)
    # líneas de mechón
    hair.line(part, cy - 11, cx + 6, cy - 4, p['hair_sh'])
    hair.line(part - 1, cy - 10, cx - 9, cy - 4, p['hair_sh'])
    hair.outline(p['hair_out'])
    face.blit_fast(hair)

    if facing == 'f':
        ex, mx = [cx - 7, cx + 5], cx
        bxs = [cx - 10, cx + 7]
    else:
        ex, mx = [cx - 4, cx + 5], cx + 3
        bxs = [cx - 7, cx + 7]
    eyes(face, p, ex, cy, expr, blink, True, facing)
    # cejas finas (asoman bajo el flequillo sólo en un lado)
    face.px(mx if facing == 'f' else cx + 8, cy + 4, SKIN_SH)
    mouth(face, mx, cy + 6, expr)
    if expr in ('blush', 'happy', 'soft', 'smile', 'nervous', 'talk'):
        blush(face, bxs, cy + 4, expr in ('blush',))
    return back, face


# ---------------------------------------------------------------- cuerpos

def sergio_body(pose: str, f: int = 0):
    """Devuelve dict(behind, body, fore, head=(dx,dy), facing, points)."""
    p = SERGIO
    behind, body, fore = new(), new(), new()
    head = (0, 0)
    pts: dict[str, tuple[int, int]] = {}
    facing = 'f'
    breathe = 1 if (pose in ('stand', 'shy', 'chest', 'offer', 'open', 'scratch', 'catch_ready', 'catch') and f % 2 == 1) else 0

    def suit_arm(points, layer):
        layer.blit_fast(arm(points, p['suit'], p['suit_hl'], p['suit_sh'], p['suit_out'], cuff=p['shirt']))

    if pose in ('walk_r', 'walk_r_hold', 'hug_r', 'stand_r', 'reach_r', 'release_r', 'sit_r', 'step_r'):
        facing = 'r'

    if facing == 'f':
        # piernas
        legs = new()
        lx = [19, 29]
        for x in lx:
            legs.blit_fast(leg([(x, 51), (x, 62)], p['suit'], p['suit_hl'], p['suit_sh'], p['suit_out'], width=7))
        body.blit_fast(legs)
        body.blit_fast(shoe(19, 64, 'f', p))
        body.blit_fast(shoe(29, 64, 'f', p))
        # torso (chaqueta)
        t = new()
        oy = breathe
        t.poly([(15, 37 + oy), (18, 34 + oy), (30, 34 + oy), (33, 37 + oy), (33, 52), (15, 52)], p['suit'])
        t.rim(p['suit_hl'], p['suit_sh'], base_only=p['suit'])
        t.outline(p['suit_out'])
        # cuello y camisa en V
        t.rect(22, 31 + oy, 26, 33 + oy, SKIN_SH)
        t.poly([(19, 34 + oy), (29, 34 + oy), (24, 45 + oy)], p['shirt'])
        t.px(21, 34 + oy, p['shirt_hl']); t.px(27, 34 + oy, p['shirt_hl']); t.px(22, 35 + oy, p['shirt_hl']); t.px(26, 35 + oy, p['shirt_hl'])
        t.px(23, 38 + oy, p['shirt_sh']); t.px(25, 38 + oy, p['shirt_sh'])
        # corbata negra
        t.rect(23, 35 + oy, 25, 36 + oy, p['tie'])
        t.rect(23, 37 + oy, 25, 41 + oy, p['tie'])
        t.px(24, 42 + oy, p['tie'])
        t.px(24, 37 + oy, p['tie_hl'])
        # solapas
        t.line(19, 34 + oy, 24, 45 + oy, p['suit_hl'])
        t.line(29, 34 + oy, 24, 45 + oy, p['suit_hl'])
        t.px(19, 37 + oy, p['suit_hl']); t.px(29, 37 + oy, p['suit_hl'])
        # botón y bolsillo
        t.px(24, 46, p['suit_hl'])
        t.line(17, 47, 20, 47, p['suit_sh'])
        t.line(28, 47, 31, 47, p['suit_sh'])
        t.px(24, 50, p['suit_sh']); t.px(24, 51, p['suit_sh'])
        body.blit_fast(t)
        head = (0, breathe)
        sh_l, sh_r = (17, 37 + oy), (31, 37 + oy)

        if pose == 'stand':
            suit_arm([sh_l, (15, 44), (15, 49)], body)
            suit_arm([sh_r, (33, 44), (33, 49)], body)
            pts = {'handL': (15, 52), 'handR': (33, 52)}
        elif pose == 'scratch':
            # mano en la nuca (delante del pelo)
            suit_arm([sh_r, (33, 44), (33, 49)], body)
            dx = 1 if f % 2 else 0
            fore.blit_fast(arm([sh_l, (10, 31), (13 + dx, 22)], p['suit'], p['suit_hl'], p['suit_sh'], p['suit_out'], cuff=p['shirt']))
            pts = {'handL': (13, 20), 'handR': (33, 52)}
        elif pose == 'shy':
            behind.blit_fast(arm([sh_l, (16, 45), (20, 49)], p['suit'], p['suit_hl'], p['suit_sh'], p['suit_out'], hand=False))
            behind.blit_fast(arm([sh_r, (32, 45), (28, 49)], p['suit'], p['suit_hl'], p['suit_sh'], p['suit_out'], hand=False))
            # mangas que asoman a los lados
            body.blit_fast(arm([sh_l, (16, 43)], p['suit'], p['suit_hl'], p['suit_sh'], p['suit_out'], hand=False))
            body.blit_fast(arm([sh_r, (32, 43)], p['suit'], p['suit_hl'], p['suit_sh'], p['suit_out'], hand=False))
            pts = {}
        elif pose == 'chest':
            suit_arm([sh_l, (15, 44), (21, 41 + oy)], body)
            suit_arm([sh_r, (33, 44), (27, 41 + oy)], body)
            pts = {'hold': (24, 40 + oy)}
        elif pose == 'offer':
            suit_arm([sh_l, (16, 44), (20, 46 + oy)], body)
            suit_arm([sh_r, (32, 44), (28, 46 + oy)], body)
            pts = {'hold': (24, 43 + oy)}
        elif pose == 'open':
            suit_arm([sh_l, (15, 44), (15, 49)], body)
            suit_arm([sh_r, (37, 41), (41, 39)], body)
            pts = {'handR': (43, 38)}
        elif pose == 'catch_ready':
            suit_arm([sh_l, (11, 40), (9, 35)], body)
            suit_arm([sh_r, (37, 40), (39, 35)], body)
            pts = {'hold': (24, 30)}
        elif pose == 'catch':
            suit_arm([sh_l, (15, 42), (20, 40 + oy)], body)
            suit_arm([sh_r, (33, 42), (28, 40 + oy)], body)
            pts = {'hold': (24, 38 + oy)}
        elif pose == 'wave':
            suit_arm([sh_l, (15, 44), (15, 49)], body)
            hx = 37 + (f % 2)
            suit_arm([sh_r, (37, 33), (hx, 26)], fore)
            pts = {'handR': (hx, 24)}
        return dict(behind=behind, body=body, fore=fore, head=head, facing=facing, points=pts)

    # ---------------- 3/4 hacia la derecha
    def torso_r(oy=0, body_layer=None):
        t = new()
        t.poly([(16, 37 + oy), (19, 34 + oy), (30, 34 + oy), (32, 37 + oy), (32, 52 + oy), (16, 52 + oy)], p['suit'])
        t.rim(p['suit_hl'], p['suit_sh'], base_only=p['suit'])
        t.outline(p['suit_out'])
        t.rect(24, 31 + oy, 28, 33 + oy, SKIN_SH)
        t.poly([(22, 34 + oy), (31, 34 + oy), (27, 45 + oy)], p['shirt'])
        t.px(24, 34 + oy, p['shirt_hl']); t.px(29, 34 + oy, p['shirt_hl'])
        t.rect(26, 35 + oy, 28, 36 + oy, p['tie']); t.rect(26, 37 + oy, 28, 41 + oy, p['tie']); t.px(27, 42 + oy, p['tie'])
        t.px(27, 37 + oy, p['tie_hl'])
        t.line(22, 34 + oy, 27, 45 + oy, p['suit_hl'])
        t.line(31, 34 + oy, 27, 45 + oy, p['suit_hl'])
        t.px(27, 46 + oy, p['suit_hl'])
        t.line(19, 47 + oy, 22, 47 + oy, p['suit_sh'])
        (body_layer or body).blit_fast(t)

    far_arm = None
    near_arm = None
    if pose in ('walk_r', 'walk_r_hold', 'hug_r', 'stand_r', 'reach_r', 'release_r', 'step_r'):
        # ciclo de caminata: 4 fotogramas (contacto, paso, contacto, paso)
        if pose in ('walk_r', 'walk_r_hold'):
            cyc = [(-4, 4), (0, 0), (4, -4), (0, 0)][f % 4]
            bob = [0, 1, 0, 1][f % 4]
        elif pose == 'step_r':
            cyc, bob = (3, -2), 0
        else:
            cyc, bob = (0, 0), 0
        near_off, far_off = cyc
        hip_n, hip_f = (21, 52 + bob), (27, 52 + bob)
        walking = pose in ('walk_r', 'walk_r_hold')
        lift_n = 1 if (walking and f % 4 == 3) else 0
        lift_f = 1 if (walking and f % 4 == 1) else 0
        fn = (21 + near_off, 63 - lift_n)
        ff = (27 + far_off, 63 - lift_f)
        # pierna lejana detrás
        behind.blit_fast(leg([hip_f, ((hip_f[0] + ff[0]) / 2 + 1, 58 + bob), ff], darken(p['suit'], 0.8), p['suit_hl'], p['suit_sh'], p['suit_out'], width=6))
        behind.blit_fast(shoe(ff[0] + 1, ff[1] + 1, 'r', p))
        body.blit_fast(leg([hip_n, ((hip_n[0] + fn[0]) / 2 + 1, 58 + bob), fn], p['suit'], p['suit_hl'], p['suit_sh'], p['suit_out'], width=6))
        body.blit_fast(shoe(fn[0] + 1, fn[1] + 1, 'r', p))
        torso_r(bob)
        head = (0, bob)
        sh_n, sh_f = (19, 37 + bob), (30, 37 + bob)
        if pose == 'walk_r':
            sw = [4, 0, -4, 0][f % 4]
            behind.blit_fast(arm([sh_f, (31 - sw // 2, 44 + bob), (31 - sw, 49 + bob)], darken(p['suit'], 0.85), p['suit_hl'], p['suit_sh'], p['suit_out'], cuff=p['shirt']))
            suit_arm([sh_n, (18 + sw // 2, 44 + bob), (18 + sw, 49 + bob)], body)
            pts = {'handF': (31 - sw, 52 + bob), 'handN': (18 + sw, 52 + bob)}
        elif pose == 'walk_r_hold':
            sw = [4, 0, -4, 0][f % 4]
            behind.blit_fast(arm([sh_f, (34, 44 + bob), (37, 47 + bob)], darken(p['suit'], 0.85), p['suit_hl'], p['suit_sh'], p['suit_out'], cuff=p['shirt']))
            suit_arm([sh_n, (18 + sw // 2, 44 + bob), (18 + sw, 49 + bob)], body)
            pts = {'handF': (39, 49 + bob)}
        elif pose == 'hug_r':
            pts = {}
        elif pose == 'reach_r':
            behind.blit_fast(arm([sh_f, (33, 44), (34, 49)], darken(p['suit'], 0.85), p['suit_hl'], p['suit_sh'], p['suit_out'], cuff=p['shirt']))
            suit_arm([sh_n, (26, 41), (33, 42)], fore)
            pts = {'handN': (36, 42)}
        elif pose == 'release_r':
            up = f % 2
            behind.blit_fast(arm([sh_f, (35, 36 - up), (38, 30 - up)], darken(p['suit'], 0.85), p['suit_hl'], p['suit_sh'], p['suit_out'], cuff=p['shirt']))
            suit_arm([sh_n, (27, 38 - up), (34, 33 - up)], body)
            pts = {'hold': (38, 27 - up)}
        else:
            behind.blit_fast(arm([sh_f, (33, 44), (34, 49)], darken(p['suit'], 0.85), p['suit_hl'], p['suit_sh'], p['suit_out'], cuff=p['shirt']))
            suit_arm([sh_n, (18, 44), (19, 49)], body)
            pts = {'handN': (19, 52)}
        return dict(behind=behind, body=body, fore=fore, head=head, facing='r', points=pts)

    if pose == 'sit_r':
        oy = 9  # sentado: torso más bajo
        hip = (22, 52 + oy)
        knee = (31, 52 + oy)
        foot = (32, 63)
        behind.blit_fast(leg([(27, 52 + oy), (34, 52 + oy), (35, 63)], darken(p['suit'], 0.8), p['suit_hl'], p['suit_sh'], p['suit_out'], width=6))
        behind.blit_fast(shoe(36, 64, 'r', p))
        body.blit_fast(leg([hip, knee, foot], p['suit'], p['suit_hl'], p['suit_sh'], p['suit_out'], width=7))
        body.blit_fast(shoe(33, 64, 'r', p))
        torso_r(oy)
        suit_arm([(19, 37 + oy), (19, 44 + oy), (25, 48 + oy)], body)
        behind.blit_fast(arm([(30, 37 + oy), (32, 44 + oy), (33, 48 + oy)], darken(p['suit'], 0.85), p['suit_hl'], p['suit_sh'], p['suit_out'], cuff=p['shirt']))
        head = (0, oy)
        pts = {'seat': (22, 61)}
        return dict(behind=behind, body=body, fore=fore, head=head, facing='r', points=pts)

    raise ValueError(pose)


def cielo_body(pose: str, f: int = 0):
    p = CIELO
    behind, body, fore = new(), new(), new()
    pts: dict[str, tuple[int, int]] = {}
    facing = 'r' if pose in ('walk_r', 'walk_r_hold', 'hug_r', 'stand_r', 'reach_r', 'release_r', 'sit_r', 'step_r') else 'f'
    breathe = 1 if (pose in ('stand', 'shy', 'happy', 'clasp') and f % 2 == 1) else 0

    def lace_arm(points, layer, hand=True, dark=False):
        col = darken(p['lace'], 0.85) if dark else p['lace']
        a = arm(points, col, p['lace_hl'], None, p['lace_out'], hand=hand, width=4, hand_r=1.8)
        # textura de encaje: puntos translúcidos
        m = a.mask()
        for y in range(H):
            for x in range(W):
                if m[y, x] and tuple(a.a[y, x]) == col and (x * 3 + y * 2) % 5 == 0:
                    a.a[y, x] = p['lace_sheer']
        layer.blit_fast(a)

    def legs_heels(xs, layer, facing_='f', lifts=(0, 0)):
        for i, x in enumerate(xs):
            l = new()
            l.thick([(x, 58), (x, 64 - lifts[i])], 3, SKIN)
            l.rim(SKIN_HL, SKIN_SH, base_only=SKIN)
            l.outline(SKIN_OUT)
            layer.blit_fast(l)
            layer.blit_fast(shoe(x, 65 - lifts[i], facing_, p, heel=True))

    def bodice(cx, oy, layer, facing_='f'):
        t = new()
        off = 1 if facing_ == 'r' else 0
        t.poly([(cx - 7, 40 + oy), (cx - 4, 37 + oy), (cx + 4, 37 + oy), (cx + 7, 40 + oy), (cx + 6, 48 + oy), (cx - 6, 48 + oy)], p['lace'])
        t.rim(p['lace_hl'], None, base_only=p['lace'])
        # escote de encaje transparente (canesú) + escote corazón opaco
        t.poly([(cx - 4 + off, 37 + oy), (cx + 4 + off, 37 + oy), (cx + 5, 40 + oy), (cx - 5, 40 + oy)], p['lace_sheer'])
        for x in range(cx - 5, cx + 6):
            if (x + oy) % 2 == 0:
                t.px(x, 39 + oy, p['lace'])
        t.px(cx - 1 + off, 41 + oy, p['lace_sheer']); t.px(cx + 1 + off, 41 + oy, p['lace_sheer'])
        # motivo de encaje en el cuerpo
        for (x, y) in ((cx - 3, 43), (cx + 3, 43), (cx, 45), (cx - 4, 46), (cx + 4, 46), (cx - 1, 42), (cx + 2, 44)):
            t.px(x + off, y + oy, p['lace_hl'])
        t.outline(p['lace_out'])
        # cinturón negro
        t.rect(cx - 6, 48 + oy, cx + 6, 49 + oy, p['trim'])
        t.px(cx + off, 48 + oy, p['lace_hl'])
        # cuello
        t.rect(cx - 2, 34 + oy, cx + 2, 36 + oy, SKIN_SH)
        layer.blit_fast(t)

    def skirt(cx, oy, layer, sway=0):
        s = new()
        # capa inferior (más larga)
        s.poly([(cx - 7, 50 + oy), (cx + 7, 50 + oy), (cx + 13 + sway, 59), (cx - 13 + sway, 59)], p['ivory'])
        lower = new()
        lower.a = s.a.copy()
        lower.rim(p['ivory_hl'], p['ivory_sh'], base_only=p['ivory'])
        # festón de encaje negro en el bajo
        for x in range(cx - 13 + sway, cx + 14 + sway):
            lower.px(x, 59, p['trim'])
            if x % 2 == 0:
                lower.px(x, 58, p['trim'])
            if x % 4 == 1:
                lower.px(x, 60, p['trim'])
        lower.outline(p['ivory_out'])
        # capa superior (más corta, con su propio borde de encaje)
        up = new()
        up.poly([(cx - 7, 50 + oy), (cx + 7, 50 + oy), (cx + 11 + sway, 55), (cx - 11 + sway, 55)], p['ivory'])
        up.rim(p['ivory_hl'], p['ivory_sh'], base_only=p['ivory'])
        for x in range(cx - 11 + sway, cx + 12 + sway):
            up.px(x, 55, p['trim'])
            if x % 2 == 1:
                up.px(x, 54, p['trim'])
            if x % 4 == 3:
                up.px(x, 56, p['trim'])
        # pliegues
        for x in (cx - 5, cx, cx + 5):
            up.line(x, 51 + oy, x + (x - cx) // 3 + sway, 53, p['ivory_sh'])
        up.outline(p['ivory_out'])
        lower.blit_fast(up)
        layer.blit_fast(lower)

    if facing == 'f':
        cx = 24
        legs_heels([21, 27], body)
        bodice(cx, breathe, body)
        skirt(cx, 0, body)
        sh_l, sh_r = (18, 40 + breathe), (30, 40 + breathe)
        if pose == 'stand':
            lace_arm([sh_l, (16, 46), (17, 51)], body)
            lace_arm([sh_r, (32, 46), (31, 51)], body)
        elif pose == 'clasp':  # manos juntas delante, tímida
            lace_arm([sh_l, (17, 46), (22, 50)], body)
            lace_arm([sh_r, (31, 46), (26, 50)], body)
        elif pose == 'happy':  # manos juntas en el pecho
            lace_arm([sh_l, (16, 46), (22, 43)], body)
            lace_arm([sh_r, (32, 46), (26, 43)], body)
            pts = {'hold': (24, 43)}
        elif pose == 'wave':
            lace_arm([sh_l, (16, 46), (17, 51)], body)
            hx = 35 + (f % 2)
            lace_arm([sh_r, (35, 35), (hx, 29)], fore)
        elif pose == 'shy':
            lace_arm([sh_l, (16, 46), (19, 51)], behind, hand=False)
            lace_arm([sh_r, (32, 46), (29, 51)], behind, hand=False)
            lace_arm([sh_l, (17, 45)], body, hand=False)
            lace_arm([sh_r, (31, 45)], body, hand=False)
        return dict(behind=behind, body=body, fore=fore, head=(0, breathe), facing='f', points=pts)

    # 3/4 derecha
    cx = 25
    if pose in ('walk_r', 'walk_r_hold', 'hug_r', 'stand_r', 'reach_r', 'release_r', 'step_r'):
        if pose in ('walk_r', 'walk_r_hold'):
            cyc = [(-3, 3), (0, 0), (3, -3), (0, 0)][f % 4]
            bob = [0, 1, 0, 1][f % 4]
        elif pose == 'step_r':
            cyc, bob = (3, -2), 0
        else:
            cyc, bob = (0, 0), 0
        walking = pose in ('walk_r', 'walk_r_hold')
        lifts = (1 if (walking and f % 4 == 3) else 0, 1 if (walking and f % 4 == 1) else 0)
        far = new()
        legs_heels([27 + cyc[1]], far, 'r', (lifts[1],))
        far.recolor(SKIN, SKIN_SH)
        behind.blit_fast(far)
        legs_heels([22 + cyc[0]], body, 'r', (lifts[0],))
        bodice(cx, bob, body, 'r')
        skirt(cx, bob, body, sway=1 if walking and f % 2 == 0 else 0)
        sh_n, sh_f = (20, 40 + bob), (30, 40 + bob)
        if pose == 'walk_r':
            sw = [3, 0, -3, 0][f % 4]
            lace_arm([sh_f, (31 - sw // 2, 46 + bob), (31 - sw, 50 + bob)], behind, dark=True)
            lace_arm([sh_n, (19 + sw // 2, 46 + bob), (19 + sw, 51 + bob)], body)
            pts = {'handN': (19 + sw, 53 + bob), 'handF': (31 - sw, 52 + bob)}
        elif pose == 'walk_r_hold':
            sw = [3, 0, -3, 0][f % 4]
            lace_arm([sh_f, (31 - sw // 2, 46 + bob), (31 - sw, 50 + bob)], behind, dark=True)
            lace_arm([sh_n, (16, 46 + bob), (13, 48 + bob)], body)
            pts = {'handN': (11, 49 + bob)}
        elif pose == 'hug_r':
            pts = {}
        elif pose == 'reach_r':
            lace_arm([sh_f, (31, 46), (31, 50)], behind, dark=True)
            lace_arm([sh_n, (26, 44), (32, 45)], fore)
            pts = {'handN': (35, 45)}
        elif pose == 'release_r':
            up = f % 2
            lace_arm([sh_f, (34, 38 - up), (37, 33 - up)], behind, dark=True)
            lace_arm([sh_n, (27, 41 - up), (33, 36 - up)], body)
            pts = {'hold': (36, 30 - up)}
        else:
            lace_arm([sh_f, (31, 46), (31, 50)], behind, dark=True)
            lace_arm([sh_n, (19, 46), (20, 51)], body)
            pts = {'handN': (20, 53)}
        return dict(behind=behind, body=body, fore=fore, head=(0, bob), facing='r', points=pts)

    if pose == 'sit_r':
        oy = 8
        # piernas dobladas hacia delante (la falda cubre los muslos)
        for i, (x0, x1) in enumerate(((27, 33), (24, 31))):
            l = new()
            l.thick([(x1, 58), (x1 + 1, 64)], 3, SKIN if i else SKIN_SH)
            l.outline(SKIN_OUT)
            (behind if i == 0 else body).blit_fast(l)
            (behind if i == 0 else body).blit_fast(shoe(x1 + 2, 65, 'r', p, heel=True))
        bodice(cx, oy, body, 'r')
        s = new()
        s.poly([(cx - 7, 50 + oy), (cx + 6, 50 + oy), (cx + 12, 57), (cx + 11, 60), (cx - 9, 60)], p['ivory'])
        s.rim(p['ivory_hl'], p['ivory_sh'], base_only=p['ivory'])
        for x in range(cx - 9, cx + 12):
            s.px(x, 60, p['trim'])
            if x % 2 == 0:
                s.px(x, 59, p['trim'])
        s.line(cx - 7, 55 + oy - 8, cx + 11, 56, p['trim'])
        s.outline(p['ivory_out'])
        body.blit_fast(s)
        lace_arm([(20, 40 + oy), (20, 46 + oy), (26, 50 + oy)], body)
        lace_arm([(30, 40 + oy), (32, 46 + oy), (33, 50 + oy)], behind, dark=True)
        return dict(behind=behind, body=body, fore=fore, head=(0, oy), facing='r', points={'seat': (22, 61)})
    raise ValueError(pose)


# ---------------------------------------------------------------- composición

def compose(kind: str, pose: str, f: int, expr: str, blink: bool):
    """Compone un fotograma completo (pelo trasero, cuerpo, cabeza, brazo delantero)."""
    b = sergio_body(pose, f) if kind == 'sergio' else cielo_body(pose, f)
    dx, dy = b['head']
    hb, hf = (sergio_head if kind == 'sergio' else cielo_head)(b['facing'], expr, blink)
    out = Layer(W, H)
    out.blit_fast(hb, dx, dy)
    out.blit_fast(b['behind'])
    out.blit_fast(b['body'])
    out.blit_fast(hf, dx, dy)
    out.blit_fast(b['fore'])
    return out, b['points'], b['facing']


def parts(kind: str, pose: str, f: int):
    """Para la hoja modular: cuerpo y cabezas por separado."""
    return sergio_body(pose, f) if kind == 'sergio' else cielo_body(pose, f)


# ---------------------------------------------------------------- parejas

def _part_layers(kind, pose, f, expr, blink, flip=False):
    b = parts(kind, pose, f)
    hb, hf = (sergio_head if kind == 'sergio' else cielo_head)(b['facing'], expr, blink)
    dx, dy = b['head']
    layers = {'hb': hb.shifted(dx, dy), 'behind': b['behind'], 'body': b['body'], 'hf': hf.shifted(dx, dy), 'fore': b['fore']}
    if flip:
        layers = {k: v.flip() for k, v in layers.items()}
    return layers, b['points']


def couple_hug(f: int, blink: bool):
    """Abrazo: Sergio (izquierda, mira a la derecha) y Cielo (derecha, mira a la izquierda).
    Mejilla con mejilla: la mano de él en la espalda de ella; el brazo de ella sobre su hombro."""
    CW = 72
    out = Layer(CW, H)
    sway = [0, 1, 0, -1][f % 4]
    sx = 4 + sway
    cxo = sx + 17
    S, _ = _part_layers('sergio', 'hug_r', 0, 'happy', blink)
    Cl, _ = _part_layers('cielo', 'hug_r', 0, 'blush' if not blink else 'happy', blink, flip=True)
    cdy = 3
    # orden de profundidad: pelo de ella detrás de todo lo suyo
    out.blit_fast(Cl['hb'], cxo, cdy)
    out.blit_fast(S['behind'], sx); out.blit_fast(S['body'], sx)
    out.blit_fast(Cl['behind'], cxo); out.blit_fast(Cl['body'], cxo)
    # brazo de Sergio: pasa por delante de la cintura de ella y la mano descansa en su espalda
    sa = arm([(sx + 28, 39), (sx + 34, 46), (cxo + 26, 47)], SERGIO['suit'], SERGIO['suit_hl'], SERGIO['suit_sh'], SERGIO['suit_out'], cuff=SERGIO['shirt'])
    t = Layer(CW, H); t.blit_fast(sa); out.blit_fast(t)
    out.blit_fast(S['hf'], sx)
    out.blit_fast(Cl['hf'], cxo, cdy)
    # brazo de Cielo sobre el hombro de Sergio (delante de todo)
    a = arm([(cxo + 21, 41 + cdy), (cxo + 15, 37 + cdy), (sx + 27, 34)], CIELO['lace'], CIELO['lace_hl'], None, CIELO['lace_out'], width=4, hand_r=1.8)
    t = Layer(CW, H); t.blit_fast(a); out.blit_fast(t)
    return out


def couple_walk(f: int, blink: bool):
    """Caminar de la mano hacia la derecha: Sergio detrás-izquierda, Cielo delante-derecha."""
    CW = 80
    out = Layer(CW, H)
    sx, cxo = 4, 4 + 26
    S, sp = _part_layers('sergio', 'walk_r_hold', f, 'smile', blink)
    Cl, cp = _part_layers('cielo', 'walk_r_hold', f, 'smile', blink)
    for k in ('hb', 'behind', 'body', 'hf', 'fore'):
        out.blit_fast(S[k], sx)
    for k in ('hb', 'behind', 'body', 'hf', 'fore'):
        out.blit_fast(Cl[k], cxo)
    # manos entrelazadas en el punto medio
    hx = (sp['handF'][0] + sx + cp['handN'][0] + cxo) / 2
    hy = (sp['handF'][1] + cp['handN'][1]) / 2
    clasp = Layer(CW, H)
    clasp.ellipse(hx, hy, 2.4, 2.0, SKIN)
    clasp.rim(SKIN_HL, SKIN_SH, base_only=SKIN)
    clasp.outline(SKIN_OUT)
    clasp.px(hx, hy, SKIN_SH)
    out.blit_fast(clasp)
    return out, (hx, hy)
