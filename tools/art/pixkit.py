"""
pixkit — kit mínimo de pixel art procedural para «Para Cielo».

Cada pieza se dibuja en su propia capa, se sombrea (luz desde arriba-izquierda)
y se contornea con una versión oscura de su color (sel-out). Después se compone.
Todo el arte del proyecto se genera con este kit: no hay imágenes de terceros.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

Color = tuple[int, int, int, int]


def C(hexstr: str, a: int = 255) -> Color:
    h = hexstr.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def mix(c1: Color, c2: Color, t: float) -> Color:
    return tuple(int(round(c1[i] * (1 - t) + c2[i] * t)) for i in range(4))  # type: ignore


def darken(c: Color, k: float) -> Color:
    return (int(c[0] * k), int(c[1] * k), int(c[2] * k), c[3])


def lighten(c: Color, k: float) -> Color:
    return (int(c[0] + (255 - c[0]) * k), int(c[1] + (255 - c[1]) * k), int(c[2] + (255 - c[2]) * k), c[3])


class Layer:
    def __init__(self, w: int, h: int):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), dtype=np.uint8)

    # --- primitivas -----------------------------------------------------
    def px(self, x: int, y: int, c: Color) -> None:
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            if c[3] == 255 or self.a[y, x, 3] == 0:
                self.a[y, x] = c
            else:
                self.a[y, x] = blend(self.a[y, x], c)

    def pts(self, pts, c: Color) -> None:
        for x, y in pts:
            self.px(x, y, c)

    def rect(self, x0, y0, x1, y1, c: Color) -> None:
        x0, x1 = sorted((int(x0), int(x1)))
        y0, y1 = sorted((int(y0), int(y1)))
        x0c, y0c = max(0, x0), max(0, y0)
        x1c, y1c = min(self.w - 1, x1), min(self.h - 1, y1)
        if x1c < x0c or y1c < y0c:
            return
        self.a[y0c:y1c + 1, x0c:x1c + 1] = c

    def ellipse(self, cx, cy, rx, ry, c: Color) -> None:
        if rx <= 0 or ry <= 0:
            self.px(cx, cy, c)
            return
        y0, y1 = int(math.floor(cy - ry)), int(math.ceil(cy + ry))
        x0, x1 = int(math.floor(cx - rx)), int(math.ceil(cx + rx))
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                dx = (x + 0.5 - (cx + 0.5)) / (rx + 0.5)
                dy = (y + 0.5 - (cy + 0.5)) / (ry + 0.5)
                if dx * dx + dy * dy <= 1.0:
                    self.px(x, y, c)

    def poly(self, pts, c: Color) -> None:
        img = Image.new('L', (self.w, self.h), 0)
        ImageDraw.Draw(img).polygon([(float(x), float(y)) for x, y in pts], fill=255, outline=255)
        m = np.array(img) > 0
        self.a[m] = c

    def line(self, x0, y0, x1, y1, c: Color) -> None:
        x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
        err = dx + dy
        while True:
            self.px(x0, y0, c)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy

    def thick(self, pts, width: float, c: Color) -> None:
        """Polilínea gruesa con extremos redondeados (para extremidades)."""
        r = width / 2
        for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
            n = max(1, int(math.hypot(x1 - x0, y1 - y0) * 2))
            for i in range(n + 1):
                t = i / n
                self.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r - 0.5, r - 0.5, c)

    def blit(self, other: 'Layer', dx: int = 0, dy: int = 0) -> None:
        h, w = other.h, other.w
        for y in range(h):
            ty = y + dy
            if not 0 <= ty < self.h:
                continue
            row = other.a[y]
            for x in range(w):
                if row[x, 3] == 0:
                    continue
                tx = x + dx
                if 0 <= tx < self.w:
                    self.a[ty, tx] = row[x] if row[x, 3] == 255 else blend(self.a[ty, tx], row[x])

    def blit_fast(self, other: 'Layer', dx: int = 0, dy: int = 0) -> None:
        """Composición vectorizada (alfa binario o semitransparente)."""
        sy0, sx0 = max(0, -dy), max(0, -dx)
        ty0, tx0 = max(0, dy), max(0, dx)
        hh = min(other.h - sy0, self.h - ty0)
        ww = min(other.w - sx0, self.w - tx0)
        if hh <= 0 or ww <= 0:
            return
        src = other.a[sy0:sy0 + hh, sx0:sx0 + ww].astype(np.float32)
        dst = self.a[ty0:ty0 + hh, tx0:tx0 + ww].astype(np.float32)
        sa = src[..., 3:4] / 255.0
        da = dst[..., 3:4] / 255.0
        oa = sa + da * (1 - sa)
        oc = np.where(oa > 0, (src[..., :3] * sa + dst[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-6), 0)
        out = np.concatenate([oc, oa * 255], axis=-1)
        self.a[ty0:ty0 + hh, tx0:tx0 + ww] = np.clip(np.round(out), 0, 255).astype(np.uint8)

    # --- máscaras y efectos -----------------------------------------------
    def mask(self) -> np.ndarray:
        return self.a[..., 3] > 0

    def outline(self, c: Color | None = None, k: float = 0.42, diag: bool = False) -> 'Layer':
        """Contorno exterior de 1 px. Si c es None usa el color vecino oscurecido (sel-out)."""
        m = self.mask()
        grow = dilate(m, diag)
        ring = grow & ~m
        if c is not None:
            self.a[ring] = c
            return self
        # sel-out: color del vecino más cercano oscurecido
        src = self.a.copy()
        ys, xs = np.nonzero(ring)
        for y, x in zip(ys, xs):
            best = None
            for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < self.h and 0 <= xx < self.w and m[yy, xx]:
                    best = src[yy, xx]
                    break
            if best is not None:
                self.a[y, x] = darken(tuple(int(v) for v in best), k)  # type: ignore
                self.a[y, x, 3] = 255
        return self

    def rim(self, light: Color | None, shadow: Color | None, base_only: Color | None = None,
            ldir=(-1, -1), sdir=(1, 1), width_s: int = 1) -> 'Layer':
        """Sombreado de borde: claro en el lado de la luz, oscuro en el opuesto."""
        m = self.mask()
        sel = m.copy()
        if base_only is not None:
            sel = np.all(self.a == np.array(base_only, dtype=np.uint8), axis=-1)
        if shadow is not None:
            s = sel.copy()
            acc = np.zeros_like(m)
            for i in range(1, width_s + 1):
                acc |= sel & ~shift(m, -sdir[0] * i, -sdir[1] * i)
            self.a[acc] = shadow
        if light is not None:
            l = sel & ~shift(m, -ldir[0], -ldir[1])
            self.a[l] = light
        return self

    def recolor(self, old: Color, new: Color) -> None:
        sel = np.all(self.a == np.array(old, dtype=np.uint8), axis=-1)
        self.a[sel] = new

    def clip_to(self, m: np.ndarray) -> None:
        self.a[~m] = 0

    def flip(self) -> 'Layer':
        out = Layer(self.w, self.h)
        out.a = self.a[:, ::-1].copy()
        return out

    def shifted(self, dx: int, dy: int) -> 'Layer':
        out = Layer(self.w, self.h)
        out.blit_fast(self, dx, dy)
        return out

    def copy(self) -> 'Layer':
        out = Layer(self.w, self.h)
        out.a = self.a.copy()
        return out

    def bbox(self):
        ys, xs = np.nonzero(self.a[..., 3])
        if len(xs) == 0:
            return (0, 0, 0, 0)
        return xs.min(), ys.min(), xs.max(), ys.max()

    def image(self) -> Image.Image:
        return Image.fromarray(self.a, 'RGBA')

    def save(self, path, scale: int = 1) -> None:
        img = self.image()
        if scale > 1:
            img = img.resize((self.w * scale, self.h * scale), Image.NEAREST)
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        img.save(path)


def blend(dst, src):
    sa = src[3] / 255.0
    da = dst[3] / 255.0
    oa = sa + da * (1 - sa)
    if oa <= 0:
        return np.array([0, 0, 0, 0], dtype=np.uint8)
    oc = [(src[i] * sa + dst[i] * da * (1 - sa)) / oa for i in range(3)]
    return np.array([int(round(oc[0])), int(round(oc[1])), int(round(oc[2])), int(round(oa * 255))], dtype=np.uint8)


def shift(m: np.ndarray, dx: int, dy: int) -> np.ndarray:
    out = np.zeros_like(m)
    h, w = m.shape
    ys0, ys1 = max(0, dy), min(h, h + dy)
    xs0, xs1 = max(0, dx), min(w, w + dx)
    out[ys0:ys1, xs0:xs1] = m[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx]
    return out


def dilate(m: np.ndarray, diag: bool = False) -> np.ndarray:
    out = m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)
    if diag:
        out |= shift(m, 1, 1) | shift(m, -1, -1) | shift(m, 1, -1) | shift(m, -1, 1)
    return out


def erode(m: np.ndarray) -> np.ndarray:
    return m & shift(m, 1, 0) & shift(m, -1, 0) & shift(m, 0, 1) & shift(m, 0, -1)


def dither_mask(w: int, h: int, level: float, ox: int = 0, oy: int = 0) -> np.ndarray:
    """Matriz Bayer 4x4: True donde el umbral < level (0..1)."""
    bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
    yy, xx = np.mgrid[0:h, 0:w]
    return bayer[(yy + oy) % 4, (xx + ox) % 4] < level


# --- hojas de sprites ---------------------------------------------------------

class Sheet:
    """Empaqueta fotogramas en filas y escribe PNG + JSON (formato src/core/engine/sprites.ts)."""

    def __init__(self, name: str, pad: int = 1, max_w: int = 1024):
        self.name = name
        self.pad = pad
        self.max_w = max_w
        self.frames: list[tuple[str, Layer, int, int, dict]] = []
        self.anims: dict[str, dict] = {}

    def add(self, fname: str, layer: Layer, ax: int, ay: int, points: dict | None = None, trim: bool = True):
        if trim:
            x0, y0, x1, y1 = layer.bbox()
            if x1 == 0 and y1 == 0 and not layer.mask().any():
                x0, y0, x1, y1 = 0, 0, 0, 0
            sub = Layer(x1 - x0 + 1, y1 - y0 + 1)
            sub.a = layer.a[y0:y1 + 1, x0:x1 + 1].copy()
            pts = {k: [v[0] - ax, v[1] - ay] for k, v in (points or {}).items()}
            self.frames.append((fname, sub, ax - x0, ay - y0, pts))
        else:
            pts = {k: [v[0] - ax, v[1] - ay] for k, v in (points or {}).items()}
            self.frames.append((fname, layer, ax, ay, pts))

    def anim(self, name: str, frames: list[str], fps: float, loop: bool = True):
        self.anims[name] = {'frames': frames, 'fps': fps, 'loop': loop}

    def write(self, out_dir: Path, image_name: str | None = None) -> None:
        out_dir.mkdir(parents=True, exist_ok=True)
        # empaquetado por filas ordenado por alto
        order = sorted(range(len(self.frames)), key=lambda i: -self.frames[i][1].h)
        x = y = row_h = 0
        placed = {}
        W = 0
        for i in order:
            _, lay, _, _, _ = self.frames[i]
            if x + lay.w + self.pad > self.max_w:
                x = 0
                y += row_h + self.pad
                row_h = 0
            placed[i] = (x, y)
            x += lay.w + self.pad
            row_h = max(row_h, lay.h)
            W = max(W, x)
        H = y + row_h
        atlas = Layer(max(1, W), max(1, H))
        meta = {'image': image_name or f'{self.name}.png', 'frames': {}, 'anims': self.anims, 'points': {}}
        for i, (fname, lay, ax, ay, pts) in enumerate(self.frames):
            px, py = placed[i]
            atlas.a[py:py + lay.h, px:px + lay.w] = lay.a
            meta['frames'][fname] = {'x': px, 'y': py, 'w': lay.w, 'h': lay.h, 'ax': ax, 'ay': ay}
            if pts:
                meta['points'][fname] = pts
        atlas.save(out_dir / (image_name or f'{self.name}.png'))
        (out_dir / f'{self.name}.json').write_text(json.dumps(meta, separators=(',', ':'), default=lambda o: int(o) if hasattr(o, '__int__') else str(o)), encoding='utf-8')


def contact_sheet(layers: list[tuple[str, Layer]], path, scale: int = 4, cols: int = 8, bg=(24, 28, 52)) -> None:
    """Hoja de revisión ampliada con etiquetas (solo para QC, no se usa en la web)."""
    cw = max(l.w for _, l in layers)
    ch = max(l.h for _, l in layers)
    rows = (len(layers) + cols - 1) // cols
    img = Image.new('RGBA', (cols * (cw + 4) * scale, rows * (ch + 10) * scale), bg + (255,))
    d = ImageDraw.Draw(img)
    for i, (name, l) in enumerate(layers):
        cx = (i % cols) * (cw + 4) * scale
        cy = (i // cols) * (ch + 10) * scale
        im = l.image().resize((l.w * scale, l.h * scale), Image.NEAREST)
        img.alpha_composite(im, (cx + 2 * scale, cy + 2 * scale))
        d.text((cx + 4, cy + (ch + 3) * scale), name, fill=(255, 230, 240, 255))
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    img.save(path)
